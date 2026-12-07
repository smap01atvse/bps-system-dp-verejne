#!/usr/bin/env python3
"""Independent model-stage replay from delivered feature tables, without SQLite.
Does not verify extraction/labels; use analyze.py and the source SQLite for that.
"""
import argparse,json
from pathlib import Path
import numpy as np,pandas as pd
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_recall_curve,average_precision_score,precision_score,recall_score,f1_score,confusion_matrix
FEATURES=['current_minor','current_major','fault_fraction_3','fault_fraction_7','history_count','previous_gap','no_previous','fault_streak']

def run(directory):
    expected=json.loads((directory/'results.json').read_text())
    tr,va,te=[pd.read_csv(directory/(s+'.csv'),parse_dates=['day','target_day']) for s in ['train','validation','test']]
    assert tr.target_day.max()<va.day.min() and va.target_day.max()<te.day.min()
    model=make_pipeline(StandardScaler(),LogisticRegression(C=1,class_weight='balanced',solver='lbfgs',max_iter=2000,random_state=42))
    model.fit(tr[FEATURES],tr.target)
    prior=tr.target.mean(); g=tr.groupby(['plant_id','task_id','epoch']).target.agg(['sum','count']); m=((g['sum']+10*prior)/(g['count']+10)).to_dict()
    def scores(z):return {'constant':np.full(len(z),prior),'persistence':z.current_fault.to_numpy(),
      'task_rate':np.array([m.get((r.plant_id,r.task_id,r.epoch),prior) for r in z.itertuples()]),'logistic':model.predict_proba(z[FEATURES])[:,1]}
    def th(y,s):
        p,r,t=precision_recall_curve(y,s);f=2*p[:-1]*r[:-1]/np.maximum(p[:-1]+r[:-1],1e-300)
        return t[np.flatnonzero(np.isclose(f,f.max(),rtol=0,atol=1e-12))[-1]]
    sv,st=scores(va),scores(te); thresholds={'constant':1.,'persistence':.5,'task_rate':th(va.target,sv['task_rate']),'logistic':th(va.target,sv['logistic'])}
    for name,s in st.items():
        y=te.target;p=(s>=thresholds[name]).astype(int);e=expected['test'][name]
        actual={'AP':average_precision_score(y,s),'precision':precision_score(y,p,zero_division=0),'recall':recall_score(y,p,zero_division=0),'F1':f1_score(y,p,zero_division=0),'threshold':thresholds[name]}
        for k,v in actual.items():assert np.isclose(v,e[k],rtol=0,atol=1e-10),(name,k,v,e[k])
        assert list(confusion_matrix(y,p,labels=[0,1]).ravel())==[e[k] for k in ['TN','FP','FN','TP']]
        np.testing.assert_allclose(s,te['score_'+name],rtol=0,atol=1e-10)
    print('CSV replay passed: four methods, thresholds, scores, metrics and confusion matrices match.')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--results',type=Path,default=Path('results'));run(p.parse_args().results)
