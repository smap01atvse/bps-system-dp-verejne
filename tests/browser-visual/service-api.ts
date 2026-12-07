// Explicit synthetic browser fixture. Never imported by production code.
const initial=[
 {id:'case-minor',inspectionId:'i1',occurrenceId:'o1',reviewId:'review1',plantId:'p1',taskGroupId:'g1',severity:'MINOR',serviceMode:'INTERNAL',note:'Seřídit řemen motoru.',state:'OPEN',version:1,createdAt:'2026-11-29T10:00:00Z',title:'Kontrola řemenu',deviceName:'HUNNING',reporterName:'Operátor A',operatorValue:'Hluk u řemenu'},
 {id:'case-major',inspectionId:'i1',occurrenceId:'o2',reviewId:'review1',plantId:'p1',taskGroupId:'g1',severity:'MAJOR',serviceMode:'EXTERNAL',note:'Oprava u výrobce.',state:'OPEN',version:1,createdAt:'2026-11-29T10:00:00Z',title:'Kontrola těsnosti',deviceName:'HUNNING',reporterName:'Operátor A',operatorValue:'Únik kapaliny'},
];
export async function serviceApi(path:string,init:RequestInit):Promise<{handled:boolean;data?:unknown}>{
 const role=new URLSearchParams(location.search).get('role')??'OPERATOR',reviewer=role!=='OPERATOR';
 const cases:typeof initial=JSON.parse(sessionStorage.getItem('service-cases')??JSON.stringify(initial));
 const result=(data:unknown)=>({handled:true,data});
 if(path.includes('/reviews')){const items=JSON.parse(sessionStorage.getItem('service-reviews')??'[]');if(init.method==='POST'){const b=JSON.parse(String(init.body));if(!items.some((i:{id:string})=>i.id===b.id)){items.unshift({...b,inspectionId:'i1',revision:b.expectedRevision+1,actorName:'Testovací hodnotitel',actorId:'u5',createdAt:'2026-11-29T10:57:00Z'});sessionStorage.setItem('service-reviews',JSON.stringify(items));}return result({id:b.id});}return result({canReview:reviewer,items});}
 if(path.startsWith('/service-cases?'))return result(cases.filter(c=>c.state==='OPEN').map(c=>({...c,canRepair:reviewer||c.severity==='MINOR'})));
 if(path.startsWith('/service-inspections')){const items=JSON.parse(sessionStorage.getItem('service-inspections')??'[]');if(init.method==='POST'){const b=JSON.parse(String(init.body));if(!items.some((i:{id:string})=>i.id===b.id)){const entry={id:b.id,plantId:b.plantId,actorId:'u1',actorName:'Testovací uživatel',createdAt:'2026-11-29T11:00:00Z',items:b.items.map((i:{faultId:string;repaired:boolean;note:string})=>{const c=cases.find(c=>c.id===i.faultId)!;if(role==='OPERATOR'&&c.severity==='MAJOR')throw Error('Forbidden');c.state=i.repaired?'CLOSED':'OPEN';c.version++;return {...c,id:crypto.randomUUID(),faultId:c.id,reviewNote:c.note,repaired:i.repaired,note:i.note};})};items.unshift(entry);sessionStorage.setItem('service-inspections',JSON.stringify(items));sessionStorage.setItem('service-cases',JSON.stringify(cases));}return result({id:b.id});}return result({page:1,total:items.length,items});}
 if(path.endsWith('/notifications'))return result([]);
 return {handled:false};
}
