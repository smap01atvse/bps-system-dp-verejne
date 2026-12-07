import {useEffect,useRef,useState} from 'react';
import {getInspection,getReportReviews,reviewReport} from '../../shared/api/api-client';
import {Modal,Field,ErrorMessage} from '../../shared/components/ui';
import {outcomeLabels} from '../../shared/components/OutcomeBadge';
import {ReportPhotos} from './ReportPhotos';
type Report=Awaited<ReturnType<typeof getInspection>>;
type Reviews=Awaited<ReturnType<typeof getReportReviews>>;
type Body=Parameters<typeof reviewReport>[1];
export const serviceLabels={NONE:'Nepotřebuje servis',INTERNAL:'Vlastní servis',EXTERNAL:'Externí servis'} as const;
export function ReportReviewBanner({report,reviews}:{report:Report;reviews?:Reviews}){
 const r=reviews?.items.find(r=>r.state==='REVIEWED'),counts={NONE:0,INTERNAL:0,EXTERNAL:0};
 for(const item of r?.assessments??[])counts[item.serviceMode??'NONE']++;
 return <div className={`report-banner review-banner ${r?'reviewed':'pending'}`}>
  <div><h3>{reviews?.restricted?'HODNOCENÍ NENÍ V TOMTO POHLEDU DOSTUPNÉ':!reviews?'Načítám hodnocení…':r?'REPORT BYL ZHODNOCEN':'REPORT ČEKÁ NA ZHODNOCENÍ'}</h3>
  {r&&<><small>Hodnotitel: {r.actorName?.trim()||'—'} / Zhodnoceno: {new Date(r.createdAt).toLocaleString('cs-CZ',{timeZone:report.timeZone})}</small><small>Typ opravy: {Object.entries(counts).filter(([,n])=>n).map(([k,n])=>`${n}× ${serviceLabels[k as keyof typeof counts].toLocaleLowerCase('cs-CZ')}`).join(', ')}</small>{reviews?.items[0]?.state==='ARCHIVED'&&<small>Archivovaný report</small>}</>}</div>
  <div><strong>✓ {report.summary.documented}</strong><span>DOKONČENÉ</span></div>
 </div>;
}
export function ReportReviewModal({id,close,saved}:{id:string;close:()=>void;saved:()=>void}){
 const [report,setReport]=useState<Report>(),[reviews,setReviews]=useState<Reviews>(),[rows,setRows]=useState<Body['assessments']>([]),[onlyFaults,setOnlyFaults]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const pending=useRef<Body|undefined>(undefined);
 useEffect(()=>{let live=true;void Promise.all([getInspection(id),getReportReviews(id)]).then(([r,d])=>{if(!live)return;setReport(r);setReviews(d);setRows(r.groups.flatMap(g=>g.items).filter(i=>i.result?.outcome&&i.occurrenceId).map(i=>{const prev=d.items[0]?.assessments.find(a=>a.occurrenceId===i.occurrenceId);return {occurrenceId:i.occurrenceId!,outcome:prev?.outcome??i.result!.outcome! as Body['assessments'][number]['outcome'],serviceMode:prev?.serviceMode??'NONE',comment:prev?.comment??''};}));}).catch(()=>live&&setError('Report se nepodařilo načíst.'));return()=>{live=false;};},[id]);
 function change(index:number,patch:Partial<Body['assessments'][number]>){setRows(all=>all.map((r,i)=>i===index?{...r,...patch}:r));}
 async function save(){if(!reviews)return;setBusy(true);setError('');try{pending.current??={id:crypto.randomUUID(),expectedRevision:reviews.items[0]?.revision??0,state:'REVIEWED',comment:'',assessments:rows};await reviewReport(id,pending.current);pending.current=undefined;saved();close();}catch(e){setError(e instanceof Error?e.message:'Uložení se nezdařilo.');}finally{setBusy(false);}}
 const archived=reviews?.items[0]?.state==='ARCHIVED';
 return <Modal title={`Zhodnocení reportu${report?' / '+new Date(report.submittedAt).toLocaleString('cs-CZ',{timeZone:report.timeZone}):''}`} close={close} closeDisabled={busy} className="report-review-dialog" wide>
 <ErrorMessage message={error}/><p className="review-instructions">Zkontrolujte jednotlivé kontroly a upravte stav nebo označte typ opravy</p>
 <label className="review-filter">Zobrazit<select aria-label="Zobrazit kontroly" value={onlyFaults?'faults':'all'} onChange={e=>setOnlyFaults(e.target.value==='faults')}><option value="faults">Jen závady</option><option value="all">Všechny kontroly</option></select></label>
 <div className="report-review-scroll"><fieldset disabled={busy||!!pending.current||!reviews?.canReview||archived}>
 {rows.map((r,index)=>{const item=report?.groups.flatMap(g=>g.items).find(i=>i.occurrenceId===r.occurrenceId);if(!item||(onlyFaults&&!['MINOR','MAJOR'].includes(item.result?.outcome??'')))return null;
 return <article className="service-card review-item" key={r.occurrenceId}><h3>{item.deviceName} – {item.definition.name}</h3><div className="review-item-meta"><span>{report!.businessDate} · Zaznamenaná hodnota: {item.result?.reading?.valueHours??item.result?.numericValue??'—'} {item.definition.unit??''}</span><ReportPhotos deviceId={item.deviceId} occurrenceId={r.occurrenceId}/></div>
 {item.result?.comment&&<p className="instructions">{item.result.comment}</p>}
 <fieldset className="service-options report-outcomes"><legend>Změnit typ závady</legend>{Object.entries(outcomeLabels).map(([value,label])=><label className={`service-choice outcome-${value}`} key={value}><input type="radio" name={`outcome-${r.occurrenceId}`} checked={r.outcome===value} onChange={()=>change(index,{outcome:value as typeof r.outcome,...(!['MINOR','MAJOR'].includes(value)?{serviceMode:'NONE'}:{})})}/>{label}</label>)}</fieldset>
 <fieldset className="service-options"><legend>Typ opravy</legend>{Object.entries(serviceLabels).map(([value,label])=><label className="service-choice" key={value}><input type="radio" name={`service-${r.occurrenceId}`} checked={(r.serviceMode??'NONE')===value} disabled={value!=='NONE'&&!['MINOR','MAJOR'].includes(r.outcome)} onChange={()=>change(index,{serviceMode:value as typeof r.serviceMode})}/>{label}</label>)}</fieldset>
 <Field label="Poznámka"><textarea value={r.comment??''} maxLength={1000} placeholder="Volitelná poznámka k této kontrole…" onChange={e=>change(index,{comment:e.target.value})}/></Field></article>;})}
 </fieldset>{onlyFaults&&report&&!report.groups.flatMap(g=>g.items).some(i=>['MINOR','MAJOR'].includes(i.result?.outcome??''))&&<p>Report neobsahuje nahlášené závady. Další výsledky zobrazíte volbou Všechny kontroly.</p>}</div>
 <div className="form-actions"><button disabled={busy||!reviews?.canReview||archived||!report} onClick={()=>void save()}>{pending.current?'Zopakovat stejné uložení':'Uložit'}</button></div>
 </Modal>;
}
