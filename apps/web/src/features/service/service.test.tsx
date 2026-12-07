import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {api} from '../../shared/api/auth';
import {ReportReviewModal,ReportReviewBanner} from './ReportReviewPanel';
import {ServiceInspectionsPage} from './ServiceInspectionsPage';
import {ServiceInspectionHistory} from './ServiceInspectionHistory';
vi.mock('../../shared/api/auth',()=>({api:vi.fn()}));
HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');};
afterEach(()=>{cleanup();vi.clearAllMocks();});
const items=[['o1','MINOR','Řemen'],['o2','OK','Tlak'],['o3','MAJOR','Únik'],['o4','INFO','Odstávka']].map(([id,outcome,name])=>({occurrenceId:id,deviceId:'d',deviceName:'Motor',definition:{name,unit:null},result:{outcome,comment:'Záznam'}}));
const report={id:'r',submittedAt:'2026-11-29T10:00:00Z',businessDate:'2026-11-29',timeZone:'Europe/Prague',summary:{documented:4},groups:[{items}]};
function setup(){vi.mocked(api).mockImplementation(async(path)=>{if(path.endsWith('/reviews'))return {canReview:true,items:[]};if(path.includes('/resources'))return {files:[],documents:[]};return report;});}
it('defaults to reported faults, keeps all outcomes and saves full per-item service decisions',async()=>{
 setup();const saved=vi.fn();render(<ReportReviewModal id="r" close={vi.fn()} saved={saved}/>);
 await screen.findByText('Motor – Řemen');expect(screen.queryByText('Motor – Tlak')).toBeNull();expect(screen.getByLabelText('Zobrazit kontroly')).toHaveProperty('value','faults');
 const card=screen.getByText('Motor – Řemen').closest('article')!;expect(within(card).getByRole('radio',{name:'Mírná závada'})).toHaveProperty('checked',true);fireEvent.click(within(card).getByRole('radio',{name:'Vlastní servis'}));
 fireEvent.change(screen.getByLabelText('Zobrazit kontroly'),{target:{value:'all'}});expect(screen.getByText('Motor – Tlak')).toBeTruthy();expect(screen.getByText('Motor – Odstávka')).toBeTruthy();
 expect(within(screen.getByText('Motor – Tlak').closest('article')!).getByRole('radio',{name:'Vlastní servis'})).toHaveProperty('disabled',true);
 fireEvent.click(screen.getByRole('button',{name:'Uložit'}));await waitFor(()=>expect(saved).toHaveBeenCalled());
 const body=JSON.parse(String(vi.mocked(api).mock.calls.find(c=>c[1]?.method==='POST')![1]!.body));expect(body.assessments).toHaveLength(4);expect(body.assessments[0].serviceMode).toBe('INTERNAL');expect(items[0]!.result.outcome).toBe('MINOR');
});
it('service inspection defaults to No, disables major faults for operator, submits editable rows together and retries exact body',async()=>{
 const cases=[{id:'f1',version:1,title:'Řemen',deviceName:'Motor',severity:'MINOR',serviceMode:'INTERNAL',note:'Seřídit',canRepair:true,createdAt:'2026-11-29T10:00:00Z'},{id:'f2',version:1,title:'Únik',deviceName:'Motor',severity:'MAJOR',serviceMode:'EXTERNAL',note:'Výrobce',canRepair:false,createdAt:'2026-11-29T10:00:00Z'}];
 vi.mocked(api).mockImplementation(async(path,init)=>{if(init?.method==='POST')throw new Error('Nejistá odpověď');return cases;});
 render(<ServiceInspectionsPage plantId="p"/>);await screen.findByText('Motor – Řemen');expect(screen.getAllByPlaceholderText('Volitelná poznámka…')[0]).toHaveProperty('value','Seřídit');expect(screen.queryByText(/Poznámka z hodnocení:/)).toBeNull();const cards=screen.getAllByRole('radio',{name:'Ne'});expect(cards[0]).toHaveProperty('checked',true);expect(cards[1]).toHaveProperty('disabled',true);
 fireEvent.click(screen.getAllByRole('radio',{name:'Ano'})[0]!);fireEvent.click(screen.getByRole('button',{name:'Odeslat inspekci'}));await screen.findByText('Nejistá odpověď');const first=vi.mocked(api).mock.calls.find(c=>c[1]?.method==='POST')![1]!.body;
 expect(JSON.parse(String(first)).items).toEqual([{faultId:'f1',expectedVersion:1,repaired:true,note:'Seřídit'}]);fireEvent.click(screen.getByRole('button',{name:'Zopakovat odeslání'}));await waitFor(()=>expect(vi.mocked(api).mock.calls.filter(c=>c[1]?.method==='POST')).toHaveLength(2));expect(vi.mocked(api).mock.calls.filter(c=>c[1]?.method==='POST')[1]![1]!.body).toBe(first);
});
it('review banner shows reviewer, date and repair counts',()=>{
 render(<ReportReviewBanner report={report as never} reviews={{canReview:true,items:[{state:'REVIEWED',actorName:'Testovací hodnotitel',createdAt:'2026-11-29T10:00:00Z',assessments:[{serviceMode:'NONE'},{serviceMode:'INTERNAL'},{serviceMode:'EXTERNAL'}]}]} as never}/>);
 expect(screen.getByText('REPORT BYL ZHODNOCEN')).toBeTruthy();expect(screen.getByText(/Hodnotitel: Testovací hodnotitel/)).toBeTruthy();expect(screen.getByText(/1× vlastní servis/)).toBeTruthy();
});
it('unreviewed banner shows waiting state',()=>{render(<ReportReviewBanner report={report as never} reviews={{canReview:true,items:[]}}/>);expect(screen.getByText('REPORT ČEKÁ NA ZHODNOCENÍ')).toBeTruthy();});

it('service history combines repair counts and shows a proportional progress bar',async()=>{
 vi.mocked(api).mockResolvedValue({total:1,page:1,items:[{id:'12345678-aaaa',createdAt:'2026-11-29T10:00:00Z',actorName:'Testovací hodnotitel',items:[{id:'i1',repaired:true},{id:'i2',repaired:false}]}]});
 render(<ServiceInspectionHistory plantId="p" plantName="Rapotín BPS"/>);
 await screen.findByText('1/2');expect(screen.getByRole('columnheader',{name:'Opraveno celkem'})).toBeTruthy();expect(screen.queryByRole('columnheader',{name:'Závady'})).toBeNull();expect(screen.queryByRole('columnheader',{name:'Opravené'})).toBeNull();
 expect(screen.getByRole('progressbar',{name:'Opraveno celkem'})).toHaveProperty('value',1);expect(screen.getByRole('progressbar')).toHaveProperty('max',2);expect(screen.getByText('Rapotín BPS')).toBeTruthy();
});
it('a repair note starts with the reviewer note and can be edited before submission',async()=>{
 vi.mocked(api).mockImplementation(async(_path,init)=>init?.method==='POST'?{id:'sent'}:[{id:'f',version:1,title:'Řemen',deviceName:'Motor',severity:'MINOR',serviceMode:'INTERNAL',note:'Zkontrolovat napnutí',canRepair:true,createdAt:'2026-11-29T10:00:00Z'}]);
 render(<ServiceInspectionsPage plantId="p"/>);const note=await screen.findByPlaceholderText('Volitelná poznámka…');expect(note).toHaveProperty('value','Zkontrolovat napnutí');
 fireEvent.change(note,{target:{value:'Řemen napnut a ověřen'}});fireEvent.click(screen.getByRole('button',{name:'Odeslat inspekci'}));await screen.findByRole('status');
 expect(JSON.parse(String(vi.mocked(api).mock.calls.find(c=>c[1]?.method==='POST')![1]!.body)).items[0].note).toBe('Řemen napnut a ověřen');
});
