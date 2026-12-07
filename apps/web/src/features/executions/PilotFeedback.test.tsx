import React from "react";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {act,cleanup,fireEvent,render,screen,waitFor} from "@testing-library/react";
import {completeExecution,getExecution,getDailyPlan,submitInspection} from "../../shared/api/api-client";
import {hasPending} from "../fieldwork/outbox";
import {SubmitInspection} from "./SubmitInspection";
import {DailyPlanPage} from "./DailyPlanPage";
vi.mock("../../shared/api/api-client",()=>({getDailyPlan:vi.fn(),getExecution:vi.fn(),completeExecution:vi.fn(),submitInspection:vi.fn(),startGroupExecution:vi.fn()}));
vi.mock("../fieldwork/outbox",()=>({hasPending:vi.fn()}));
const summary={total:1,required:1,remainingRequired:0,documented:1,physicallyPerformed:1,ok:1,minor:0,major:0,info:0};
const group={id:"g1",name:"Vyplněná hala",executionId:"e1",version:2,state:"DRAFT",performerId:"u1",performerName:"Operátor",assignmentStatus:"ASSIGNED",canStart:false,summary,items:[],qrRequired:false};
const plan={plantId:"p1",date:"2026-11-28",today:"2026-11-28",timeZone:"Europe/Prague",groups:[group]};
const execution={id:"e1",performerId:"u1",businessDate:plan.date,version:2,state:"DRAFT",canEdit:true,dayClosed:false,summary};
beforeEach(()=>{vi.mocked(hasPending).mockResolvedValue(false);vi.mocked(getExecution).mockResolvedValue(execution as never);vi.mocked(completeExecution).mockResolvedValue({...execution,state:"READY",version:3} as never);vi.mocked(submitInspection).mockResolvedValue({id:"i1"} as never);});
afterEach(()=>{cleanup();vi.resetAllMocks();vi.useRealTimers();});
function mount(groups=plan.groups){const submitted=vi.fn();render(<SubmitInspection plan={{...plan,groups} as never} actorId="u1" submitted={submitted}/>);return submitted;}
it("completes a documented DRAFT and submits it from the daily plan with the returned version",async()=>{
 const submitted=mount();fireEvent.click(screen.getByRole("checkbox",{name:group.name}));fireEvent.click(screen.getByRole("button",{name:"Dokončit a odeslat inspekci"}));
 await waitFor(()=>expect(submitted).toHaveBeenCalledWith("i1",["e1"]));
 expect(completeExecution).toHaveBeenCalledWith("e1",{expectedVersion:2});
 expect(submitInspection).toHaveBeenCalledWith("p1",expect.objectContaining({"Idempotency-Key":expect.any(String)}),{businessDate:plan.date,executions:[{id:"e1",expectedVersion:3}]});
});
it("excludes incomplete, empty, foreign, submitted and historical DRAFT groups",()=>{
 mount([{...group,id:"incomplete",summary:{...summary,remainingRequired:1}}, {...group,id:"empty",summary:{...summary,documented:0}}, {...group,id:"foreign",performerId:"other"}, {...group,id:"sent",state:"SUBMITTED"}]);
 expect(screen.queryByRole("checkbox")).toBeNull();cleanup();
 render(<SubmitInspection plan={{...plan,date:"2026-11-27"} as never} actorId="u1" submitted={vi.fn()}/>);expect(screen.queryByRole("checkbox")).toBeNull();
});
it("does not complete or submit while the local outbox has unresolved results",async()=>{
 vi.mocked(hasPending).mockResolvedValue(true);mount();fireEvent.click(screen.getByRole("checkbox"));fireEvent.click(screen.getByRole("button",{name:"Dokončit a odeslat inspekci"}));await screen.findByRole("alert");expect(completeExecution).not.toHaveBeenCalled();expect(submitInspection).not.toHaveBeenCalled();
});
it("retains the submission body and key after a lost response without completing twice",async()=>{
 vi.mocked(submitInspection).mockRejectedValueOnce(new Error("Ztracená odpověď")).mockResolvedValueOnce({id:"i1"} as never);
 const submitted=mount();fireEvent.click(screen.getByRole("checkbox"));fireEvent.click(screen.getByRole("button",{name:"Dokončit a odeslat inspekci"}));await screen.findByRole("alert");
 fireEvent.click(screen.getByRole("button",{name:"Dokončit a odeslat inspekci"}));await waitFor(()=>expect(submitted).toHaveBeenCalledOnce());expect(completeExecution).toHaveBeenCalledOnce();expect(vi.mocked(submitInspection).mock.calls[0]).toEqual(vi.mocked(submitInspection).mock.calls[1]);
});
it("can retry after only some selected groups completed without completing the first again",async()=>{
 const second={...group,id:"g2",name:"Druhý okruh",executionId:"e2"};
 let firstCompleted=false,failSecond=true;
 vi.mocked(getExecution).mockImplementation(async(id)=>({...execution,id,state:id==="e1"&&firstCompleted?"READY":"DRAFT",version:id==="e1"&&firstCompleted?3:2}) as never);
 vi.mocked(completeExecution).mockImplementation(async(id)=>{if(id==="e2"&&failSecond){failSecond=false;throw new Error("Konflikt");}if(id==="e1")firstCompleted=true;return {...execution,id,state:"READY",version:3} as never;});
 const submitted=mount([group,second]);for(const c of screen.getAllByRole("checkbox"))fireEvent.click(c);fireEvent.click(screen.getByRole("button",{name:"Dokončit a odeslat inspekci"}));await screen.findByRole("alert");expect(submitInspection).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole("button",{name:"Dokončit a odeslat inspekci"}));await waitFor(()=>expect(submitted).toHaveBeenCalledOnce());expect(vi.mocked(completeExecution).mock.calls.filter(([id])=>id==="e1")).toHaveLength(1);
});
it("never submits after a server refusal to complete",async()=>{
 vi.mocked(completeExecution).mockRejectedValue(new Error("DAY_CLOSED"));mount();fireEvent.click(screen.getByRole("checkbox"));fireEvent.click(screen.getByRole("button",{name:"Dokončit a odeslat inspekci"}));expect(await screen.findByRole("alert")).toHaveProperty("textContent","DAY_CLOSED");expect(submitInspection).not.toHaveBeenCalled();
});
it("hides server-confirmed submitted groups from the work plan",async()=>{
 vi.mocked(getDailyPlan).mockResolvedValue({...plan,groups:[{...group,state:"SUBMITTED"}]} as never);render(<DailyPlanPage plantId="p1" actorId="u1" ownOnly/>);await screen.findByText("100 %");expect(screen.queryByText(group.name)).toBeNull();
});
it("does not resurrect a just-submitted group when a stale plan arrives or the plan refreshes",async()=>{
 vi.mocked(getDailyPlan).mockResolvedValue(plan as never);render(<DailyPlanPage plantId="p1" actorId="u1" ownOnly/>);
 fireEvent.click(await screen.findByRole("checkbox",{name:group.name}));fireEvent.click(screen.getByRole("button",{name:"Dokončit a odeslat inspekci"}));await screen.findByText(/Inspekce byla odeslána/);await screen.findByText("100 %");
 await act(async()=>{window.dispatchEvent(new Event("bps-synced"));});expect(screen.queryByText(group.name)).toBeNull();expect(getDailyPlan).toHaveBeenCalledTimes(3);
});

it("blocks a second click while completion is awaiting acknowledgement",async()=>{
 let finish!:(v:never)=>void;vi.mocked(completeExecution).mockReturnValue(new Promise(resolve=>{finish=resolve;}));
 const submitted=mount();fireEvent.click(screen.getByRole("checkbox"));const button=screen.getByRole("button",{name:"Dokončit a odeslat inspekci"});fireEvent.click(button);fireEvent.click(button);
 await waitFor(()=>expect(completeExecution).toHaveBeenCalledOnce());expect(button).toHaveProperty("disabled",true);
 finish({...execution,state:"READY",version:3} as never);await waitFor(()=>expect(submitted).toHaveBeenCalledOnce());expect(submitInspection).toHaveBeenCalledOnce();
});

it("shows an empty day without claiming any inspections were performed",async()=>{
 vi.mocked(getDailyPlan).mockResolvedValue({...plan,groups:[]} as never);
 render(<DailyPlanPage plantId="p1" actorId="u1" ownOnly/>);
 await screen.findByText("100 %");
 expect(screen.getByText("100 %")).toBeTruthy();
 expect(screen.queryByText("Povinné kontroly")).toBeNull();
 expect(screen.getByRole("button",{name:"Skenovat QR kód"})).toHaveProperty("disabled",true);
 expect(screen.getByRole("button",{name:"Skenovat QR kód"}).querySelector("img")?.getAttribute("src")).toBe("/icons/qr_skenovat_grey-DIlUEVxX.svg");
 expect(screen.getByRole("button",{name:"Odeslat dříve dokončené okruhy"})).toBeTruthy();
});
it("keeps the normal submission controls for filled but not yet submitted work",async()=>{
 vi.mocked(getDailyPlan).mockResolvedValue(plan as never);
 render(<DailyPlanPage plantId="p1" actorId="u1" ownOnly/>);
 await screen.findByRole("checkbox",{name:group.name});
 expect(screen.queryByRole("status",{name:"Dnešní kontroly"})).toBeNull();
});
it("does not show the empty-success card when loading fails",async()=>{
 vi.mocked(getDailyPlan).mockRejectedValue(new Error("Síť není dostupná"));
 render(<DailyPlanPage plantId="p1" actorId="u1" ownOnly/>);
 await screen.findByRole("alert");
 expect(screen.queryByRole("status",{name:"Dnešní kontroly"})).toBeNull();
});
