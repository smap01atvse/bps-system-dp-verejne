import React from "react";
import {afterEach,expect,it,vi} from "vitest";
import {cleanup,render,screen} from "@testing-library/react";
import {TasksPage} from "./TasksPage";
import {listTasks,listDevices,listTaskGroups} from "../../shared/api/api-client";
vi.mock("../../shared/api/api-client",()=>({listTasks:vi.fn(),listDevices:vi.fn(),listTaskGroups:vi.fn(),scheduleTaskTomorrow:vi.fn()}));
afterEach(()=>{cleanup();vi.clearAllMocks();});
it.each([
 ["DAY",1,"Každý den"], ["DAY",3,"Každé 3 dny"], ["WEEK",2,"Každé 2 týdny"],
 ["MONTH",5,"Každých 5 měsíců"], ["YEAR",10,"Každých 10 let"], ["ONCE",null,"Jednorázově"],
])("explains calendar interval %s %s without implying occurrences per period",async(unit,count,label)=>{
 const version={id:"v",revision:1,name:"Kontrola",required:true,enabled:true,scheduleKind:unit==="ONCE"?"ONCE":"RECURRING",intervalUnit:unit,intervalCount:count};
 vi.mocked(listTasks).mockResolvedValue({items:[{id:"t",currentVersion:version,latestVersion:version,lastResult:null}],page:1,total:1,today:"2026-11-27",timeZone:"Europe/Prague"} as never);
 vi.mocked(listDevices).mockResolvedValue([]);vi.mocked(listTaskGroups).mockResolvedValue([]);
 render(<TasksPage plantId="p" canManage/>);
 expect(await screen.findByText(label!)).toBeTruthy();expect(screen.queryByText(/×/)).toBeNull();
});

it.each([true,false])("shows the future definition interval and required marker (%s) before it takes effect",async(required)=>{
 const version={id:"v",revision:1,name:"Budoucí kontrola",required,enabled:true,scheduleKind:"RECURRING",intervalUnit:"DAY",intervalCount:3,effectiveFromDate:"2026-11-28"};
 vi.mocked(listTasks).mockResolvedValue({items:[{id:"t",currentVersion:null,latestVersion:version,lastResult:null}],page:1,total:1,today:"2026-11-27",timeZone:"Europe/Prague"} as never);
 vi.mocked(listDevices).mockResolvedValue([]);vi.mocked(listTaskGroups).mockResolvedValue([]);
 render(<TasksPage plantId="p" canManage/>);
 const frequency=await screen.findByText("Každé 3 dny");
 expect(frequency.getAttribute("title")).toContain("28. 11. 2026");
 expect(screen.queryByAltText("Povinná kontrola")!==null).toBe(required);
 expect(screen.getByAltText("Neaktivní")).toBeTruthy();
});
it("keeps the current definition visible when a different future definition is published",async()=>{
 const current={id:"v1",revision:1,name:"Dnešní kontrola",required:false,enabled:true,scheduleKind:"RECURRING",intervalUnit:"DAY",intervalCount:1,effectiveFromDate:"2026-11-26"};
 const latest={...current,id:"v2",revision:2,name:"Budoucí kontrola",required:true,intervalCount:3,effectiveFromDate:"2026-11-28"};
 vi.mocked(listTasks).mockResolvedValue({items:[{id:"t",currentVersion:current,latestVersion:latest,lastResult:null}],page:1,total:1,today:"2026-11-27",timeZone:"Europe/Prague"} as never);
 vi.mocked(listDevices).mockResolvedValue([]);vi.mocked(listTaskGroups).mockResolvedValue([]);
 render(<TasksPage plantId="p" canManage/>);
 expect(await screen.findByText("Každý den")).toBeTruthy();
 expect(screen.getByText("Dnešní kontrola")).toBeTruthy();
 expect(screen.queryByText("Každé 3 dny")).toBeNull();
 expect(screen.queryByAltText("Povinná kontrola")).toBeNull();
});
