import React from "react";
import {afterEach,expect,it,vi} from "vitest";
import {cleanup,render,screen} from "@testing-library/react";
import {ReadingsPage} from "./ReadingsPage";
import {listDevices,listDeviceReadings} from "../../shared/api/api-client";
vi.mock("../../shared/api/api-client",()=>({listDevices:vi.fn(),listDeviceReadings:vi.fn()}));
afterEach(()=>{cleanup();vi.clearAllMocks();});
it.each([
 ["2026-11-27T10:00:00Z","Europe/Prague","11:00:00"],
 ["2026-06-27T10:00:00Z","Europe/Prague","12:00:00"],
 ["2026-11-27T10:00:00Z","America/New_York","5:00:00"],
])("formats original and correction instants %s in plant zone %s",async(instant,zone,localTime)=>{
 vi.mocked(listDevices).mockResolvedValue([{id:"d",name:"Čerpadlo",active:true}] as never);
 const original={id:"r",observedAt:instant,valueHours:"100",reason:null};
 vi.mocked(listDeviceReadings).mockResolvedValue({page:1,total:1,items:[{original,effective:original,corrections:[{...original,id:"c",recordedAt:instant,reason:"Oprava"}]}]} as never);
 render(<ReadingsPage plantId="p" timeZone={zone} canCorrect/>);
 await screen.findByText("100 h · "+new Date(instant).toLocaleString("cs-CZ",{timeZone:zone})+" · Oprava");
 expect(screen.getAllByText(new RegExp(localTime)).length).toBeGreaterThan(0);
 expect(screen.getByText(`Časy jsou uvedeny v časové zóně BPS: ${zone}.`)).toBeTruthy();
});
