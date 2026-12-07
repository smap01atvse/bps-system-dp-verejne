import {useEffect,useState} from 'react';
import {getDeviceResources,getFieldFile} from '../../shared/api/api-client';
import {MediaIcon} from '../fieldwork/MediaIcon';
import {Modal} from '../../shared/components/ui';
export function ReportPhotos({deviceId,occurrenceId}:{deviceId:string;occurrenceId:string}){
 const [files,setFiles]=useState<{id:string;title:string}[]>([]),[open,setOpen]=useState(false),[images,setImages]=useState<{id:string;title:string;src:string}[]>([]),[error,setError]=useState('');
 useEffect(()=>{let live=true;void getDeviceResources(deviceId,{occurrenceId}).then(d=>live&&setFiles(d.files.filter(f=>f.kind==='CONTROL'))).catch(()=>live&&setError('Fotografie nelze načíst.'));return()=>{live=false;};},[deviceId,occurrenceId]);
 async function show(){setOpen(true);try{setImages(await Promise.all(files.map(async f=>{const b=await getFieldFile(f.id);return {...f,src:`data:${b.mime};base64,${b.base64}`};})));}catch{setError('Fotografie nelze načíst.');}}
 return <><button type="button" className="text-button report-photo-count" disabled={!files.length} aria-label={`Fotografie kontroly: ${files.length}`} onClick={()=>void show()}><MediaIcon name="camera"/> {files.length}</button>{error&&<span role="alert">{error}</span>}{open&&<Modal title="Fotografie kontroly" close={()=>setOpen(false)} className="photo-lightbox">{images.map(i=><figure key={i.id}><img className="field-photo" src={i.src} alt={i.title}/><figcaption>{i.title}</figcaption></figure>)}</Modal>}</>;
}
