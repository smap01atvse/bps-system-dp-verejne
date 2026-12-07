#!/usr/bin/env python3
"""Offline retrospective experiment. Never writes the input SQLite database."""
import argparse, hashlib, json, platform, sqlite3, sys
from pathlib import Path
import importlib.metadata as md
import numpy as np
import pandas as pd
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (average_precision_score, precision_score, recall_score,
 f1_score, accuracy_score, confusion_matrix, precision_recall_curve)
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
SEED=42
FEATURES=['current_minor','current_major','fault_fraction_3','fault_fraction_7',
          'history_count','previous_gap','no_previous','fault_streak']

def report_day(s):
    t=pd.Timestamp(s)
    return (t.tz_convert('Europe/Prague') if t.tzinfo is not None else t).normalize().tz_localize(None)

def daily_rows(raw):
    rows=[]
    for (plant,task,day),g in raw.groupby(['plant_id','task_id','day'],sort=True):
        conflict=g.status.nunique()!=1 or ('name_signature' in g and g.name_signature.nunique()!=1)
        rows.append(dict(plant_id=int(plant),task_id=int(task),day=day,
            status=-1 if conflict else int(g.status.iloc[0]),conflict=conflict,
            name_signature=g.name_signature.iloc[0] if 'name_signature' in g else 'unchanged',
            source_count=len(g),source_ids=';'.join(map(str,sorted(g.result_id))),
            report_ids=';'.join(map(str,sorted(g.report_id.unique())))))
    d=pd.DataFrame(rows).sort_values(['plant_id','task_id','day']).reset_index(drop=True)
    d['epoch']=d.groupby(['plant_id','task_id']).name_signature.transform(lambda s:s.ne(s.shift()).cumsum())
    return d

def features_and_targets(d):
    out=[]
    for _,g in d.groupby(['plant_id','task_id','epoch'] if 'epoch' in d else ['plant_id','task_id']):
        g=g.sort_values('day').to_dict('records'); hist=[];prev=None;streak=0
        for i,r in enumerate(g):
            s=r['status']; physical=s in [1,2,3]
            if not physical:
                # INFO/conflict is not a negative. It interrupts consecutive-fault streak.
                streak=0;prev=r['day'];continue
            f=int(s in [2,3]);streak=streak+1 if f else 0;hist.append(f)
            row=dict(r,current_minor=int(s==2),current_major=int(s==3),
                fault_fraction_3=float(np.mean(hist[-3:])),fault_fraction_7=float(np.mean(hist[-7:])),
                history_count=min(len(hist)-1,20),previous_gap=min((r['day']-prev).days,30) if prev is not None else 0,
                no_previous=int(prev is None),fault_streak=min(streak,7),current_fault=f,
                target_day=pd.NaT,target=np.nan,gap=np.nan)
            if i+1<len(g):
                n=g[i+1];gap=(n['day']-r['day']).days
                if n['status'] in [1,2,3] and 1<=gap<=7:
                    row.update(target_day=n['day'],target=int(n['status'] in [2,3]),gap=gap)
            out.append(row);prev=r['day']
    return pd.DataFrame(out).sort_values(['day','plant_id','task_id']).reset_index(drop=True)

def threshold(y,s):
    p,r,t=precision_recall_curve(y,s)
    f=np.divide(2*p[:-1]*r[:-1],p[:-1]+r[:-1],out=np.zeros(len(t)),where=p[:-1]+r[:-1]>0)
    return float(t[np.flatnonzero(np.isclose(f,f.max(),rtol=0,atol=1e-12))[-1]])

def metrics(y,s,t):
    y=np.asarray(y,dtype=int);s=np.asarray(s); pred=(s>=t).astype(int)
    tn,fp,fn,tp=map(int,confusion_matrix(y,pred,labels=[0,1]).ravel())
    return dict(n=len(y),positives=int(y.sum()),threshold=float(t),AP=float(average_precision_score(y,s)) if y.sum() else None,
       precision=float(precision_score(y,pred,zero_division=0)),recall=float(recall_score(y,pred,zero_division=0)),
       F1=float(f1_score(y,pred,zero_division=0)),accuracy=float(accuracy_score(y,pred)),TN=tn,FP=fp,FN=fn,TP=tp)

def run(db,out):
    out.mkdir(parents=True,exist_ok=True); before=hashlib.sha256(db.read_bytes()).hexdigest()
    con=sqlite3.connect(db.resolve().as_uri()+'?mode=ro',uri=True)
    assert con.execute('pragma quick_check').fetchone()[0]=='ok'
    raw=pd.read_sql_query('''SELECT f.Id result_id,f.Task_Id task_id,f.Name result_name,f.Status status,f.Done done,
        f.Report_id report_id,r.Date report_date,r.Location_id plant_id,r.Reviewed reviewed,
        t.Id definition_id,t.TaskUnits_Id device_id FROM FinishedTasks f JOIN Reports r ON r.Id=f.Report_id
        LEFT JOIN Tasks t ON t.Id=f.Task_Id''',con)
    con.close(); raw['day']=raw.report_date.map(report_day); raw=raw[raw.day>=pd.Timestamp('2026-07-14')].copy()
    assert raw.status.isin([0,1,2,3]).all() and raw.done.eq(1).all()
    raw['plant_id']=raw.plant_id.astype(int)
    raw['name_signature']=raw.result_name.map(lambda s:hashlib.sha256(' '.join(s.split()).encode()).hexdigest()[:16])
    raw=raw.drop(columns='result_name')
    primary=raw[raw.plant_id.isin([1,2])].copy();d=daily_rows(primary);a=features_and_targets(d)
    start,end=d.day.min(),d.day.max();span=(end-start).days+1
    val_start=start+pd.Timedelta(days=int(span*.6)); test_start=start+pd.Timedelta(days=int(span*.8))
    eligible=a[a.target.notna()].copy();eligible.target=eligible.target.astype(int)
    tr=eligible[(eligible.day<val_start)&(eligible.target_day<val_start)].copy()
    va=eligible[(eligible.day>=val_start)&(eligible.day<test_start)&(eligible.target_day<test_start)].copy()
    te=eligible[eligible.day>=test_start].copy()
    assert tr.target_day.max()<va.day.min() and va.target_day.max()<te.day.min()
    for z in [tr,va,te]:assert z.target.nunique()==2 and (z.target_day>z.day).all()
    model=make_pipeline(StandardScaler(),LogisticRegression(C=1,class_weight='balanced',solver='lbfgs',max_iter=2000,random_state=SEED))
    model.fit(tr[FEATURES],tr.target)
    prevalence=float(tr.target.mean());rates=tr.groupby(['plant_id','task_id','epoch']).target.agg(['sum','count'])
    rate_map=((rates['sum']+10*prevalence)/(rates['count']+10)).to_dict()
    def scores(z):
        return dict(constant=np.full(len(z),prevalence),persistence=z.current_fault.to_numpy(),
          task_rate=np.array([rate_map.get((r.plant_id,r.task_id,r.epoch),prevalence) for r in z.itertuples()]),
          logistic=model.predict_proba(z[FEATURES])[:,1])
    sv=scores(va);st=scores(te);ths=dict(constant=1.0,persistence=.5,
       task_rate=threshold(va.target,sv['task_rate']),logistic=threshold(va.target,sv['logistic']))
    res={name:metrics(te.target,s,ths[name]) for name,s in st.items()}
    validation={name:metrics(va.target,s,ths[name]) for name,s in sv.items()}
    te=te.reset_index(drop=True)
    for name,s in st.items():te['score_'+name]=s;te['prediction_'+name]=(s>=ths[name]).astype(int)
    subgroup={}
    groups={'previous_OK':te.current_fault.eq(0),'previous_fault':te.current_fault.eq(1),'gap_1_day':te.gap.eq(1),
      'Rapotin':te.plant_id.eq(1),'Vyskov':te.plant_id.eq(2)}
    for name,mask in groups.items():
        z=te.loc[mask]; subgroup[name]={m:metrics(z.target,z['score_'+m],ths[m]) for m in st} if len(z) else {}
    # Chronological circular moving-block bootstrap, keeping all rows per calendar day together.
    days=pd.date_range(te.day.min(),te.day.max()); idx=[np.flatnonzero(te.day.eq(day)) for day in days]
    rng=np.random.default_rng(SEED); boot=[]
    for _ in range(1000):
        selected=[]
        while len(selected)<len(days):
            k=int(rng.integers(len(days))); selected.extend([(k+j)%len(days) for j in range(7)])
        rows=np.concatenate([idx[j] for j in selected[:len(days)]])
        y=te.target.to_numpy()[rows]
        if not len(y) or y.sum()==0 or y.sum()==len(y):continue
        lg=average_precision_score(y,st['logistic'][rows]);ps=average_precision_score(y,st['persistence'][rows])
        boot.append((lg,ps,lg-ps))
    ci={n:list(map(float,np.quantile(np.array(boot)[:,i],[.025,.975]))) for i,n in enumerate(['logistic_AP','persistence_AP','difference_AP'])}
    # Prefix invariance: no future row can change an earlier feature vector.
    prefix=d[d.day<test_start];fpre=features_and_targets(prefix)
    allpre=a[a.day<test_start];cols=['plant_id','task_id','day']+FEATURES
    pd.testing.assert_frame_equal(fpre[cols].reset_index(drop=True),allpre[cols].reset_index(drop=True))
    assert hashlib.sha256(db.read_bytes()).hexdigest()==before
    # Counts and concentration include all selected sites, without identifying people.
    all_daily=daily_rows(raw); fault_daily=all_daily[all_daily.status.isin([2,3])]
    concentration=fault_daily.groupby(['plant_id','task_id']).size().sort_values(ascending=False)
    plant=raw.groupby('plant_id').agg(results=('result_id','size'),reports=('report_id','nunique'),faults=('status',lambda s:s.isin([2,3]).sum()))
    plant['fault_share']=plant.faults/plant.results;plant.to_csv(out/'plant_summary.csv')
    flow={'selected_results':len(raw),'selected_reports':int(raw.report_id.nunique()),'selected_days':int(raw.day.nunique()),
       'selected_tasks':int(raw.task_id.nunique()),'missing_current_definition':int(raw.definition_id.isna().sum()),
       'status_counts':{int(k):int(v) for k,v in raw.status.value_counts().items()},
       'primary_results':len(primary),'excluded_other_sites':len(raw)-len(primary),
       'primary_daily_rows':len(d),'collapsed_repeated_rows':len(primary)-len(d),'conflicting_daily_groups':int(d.conflict.sum()),
       'definition_changes':int(d.groupby(['plant_id','task_id']).epoch.max().sub(1).sum()),
       'primary_INFO_days':int(d.status.eq(0).sum()),'physical_feature_rows':len(a),'eligible_pairs':len(eligible),
       'no_eligible_target':len(a)-len(eligible),'purged_boundary_pairs':len(eligible)-len(tr)-len(va)-len(te),
       'daily_fault_records_all_sites':len(fault_daily),'top5_tasks_daily_fault_records':int(concentration.head(5).sum()),
       'top5_share':float(concentration.head(5).sum()/len(fault_daily))}
    splits={}
    for name,z in [('train',tr),('validation',va),('test',te)]:
        splits[name]=dict(n=len(z),positive=int(z.target.sum()),feature_min=str(z.day.min().date()),feature_max=str(z.day.max().date()),
          target_min=str(z.target_day.min().date()),target_max=str(z.target_day.max().date()),days=int(z.day.nunique()))
    coef=pd.DataFrame({'feature':FEATURES,'standardized_coefficient':model[-1].coef_[0]});coef.to_csv(out/'coefficients.csv',index=False)
    monthly=raw.assign(month=raw.day.dt.strftime('%Y-%m')).groupby('month').agg(n=('result_id','size'),faults=('status',lambda x:x.isin([2,3]).sum()))
    monthly.to_csv(out/'monthly.csv');d.to_csv(out/'daily_primary.csv',index=False)
    for name,z in [('train',tr),('validation',va),('test',te)]:z.to_csv(out/(name+'.csv'),index=False)
    raw.to_csv(out/'selected_results.csv',index=False)
    summary=dict(source_sha256=before,cutoff='2026-07-14',first_day=str(raw.day.min().date()),last_day=str(raw.day.max().date()),
       validation_start=str(val_start.date()),test_start=str(test_start.date()),flow=flow,splits=splits,test=res,validation=validation,
       subgroups=subgroup,bootstrap=dict(block_days=7,requested=1000,valid=len(boot),percentile_95=ci),
       versions={k:md.version(k) for k in ['numpy','pandas','scikit-learn','scipy','matplotlib']},python=platform.python_version(),
       checks=['input_sha256_unchanged','future_prefix_invariance','train_labels_before_validation','validation_labels_before_test','target_strictly_future','known_statuses_only'])
    (out/'results.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
    plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'axes.spines.top':False,'axes.spines.right':False})
    blue='#004982';orange='#F58625';green='#4BAF32'
    fig,ax=plt.subplots(figsize=(7.2,3.6));ax.bar(monthly.index,monthly.faults/monthly.n*100,color=blue)
    for i,(month,row) in enumerate(monthly.iterrows()):ax.text(i,row.faults/row.n*100+.1,f'{int(row.faults)}/{int(row.n)}',ha='center',fontsize=9)
    ax.set_ylabel('Záznamy se závadou (%)');ax.set_xlabel('Měsíc reportu');ax.set_ylim(0,max(monthly.faults/monthly.n*100)*1.25)
    fig.tight_layout();fig.savefig(out/'monthly_faults.png',dpi=220);plt.close(fig)
    fig,ax=plt.subplots(figsize=(7.2,4.1))
    for name,label,color in [('logistic','Logistická regrese',blue),('persistence','Přenos posledního stavu',orange),('task_rate','Historický podíl kontroly',green)]:
        p,r,_=precision_recall_curve(te.target,st[name]);ax.step(r,p,where='post',label=f'{label} (AP {res[name]["AP"]:.3f})',color=color)
    ax.axhline(te.target.mean(),color='gray',linestyle='--',label=f'Podíl pozitivních cílů ({te.target.mean():.3f})')
    ax.set(xlabel='Recall',ylabel='Precision',xlim=(0,1),ylim=(0,1.04));ax.legend(loc='upper right',fontsize=8)
    fig.tight_layout();fig.savefig(out/'precision_recall.png',dpi=220);plt.close(fig)
    fig,ax=plt.subplots(figsize=(7.2,3.7));c=coef.sort_values('standardized_coefficient');ax.barh(c.feature,c.standardized_coefficient,color=blue)
    ax.axvline(0,color='gray',lw=.8);ax.set_xlabel('Koeficient po standardizaci příznaku');fig.tight_layout();fig.savefig(out/'coefficients.png',dpi=220);plt.close(fig)
    print(json.dumps({'flow':flow,'splits':splits,'test':res,'bootstrap':ci,'subgroup_previous_OK':subgroup['previous_OK']},indent=2))

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--db',required=True,type=Path);p.add_argument('--out',required=True,type=Path);args=p.parse_args();run(args.db,args.out)
