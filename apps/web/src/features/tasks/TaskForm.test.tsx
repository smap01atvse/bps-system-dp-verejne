import React from "react";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen,waitFor} from "@testing-library/react";
import {TaskForm} from "./TaskForm";
import {publishTaskVersion} from "../../shared/api/api-client";
vi.mock("../../shared/api/api-client",()=>({createTask:vi.fn(),publishTaskVersion:vi.fn(),previewTaskDates:vi.fn()}));
beforeEach(()=>{
 HTMLDialogElement.prototype.showModal=vi.fn(function(this:HTMLDialogElement){this.setAttribute("open","");});HTMLDialogElement.prototype.close=vi.fn();
 vi.mocked(publishTaskVersion).mockResolvedValue({} as Awaited<ReturnType<typeof publishTaskVersion>>);
});
afterEach(()=>{cleanup();vi.clearAllMocks();});
const definition={name:"Kontrola",instructions:"Pokyn",enabled:true,required:true,valueKind:"NONE" as const,unit:null,scale:null,scheduleKind:"RECURRING" as const,intervalUnit:"DAY" as const,intervalCount:1,anchorDate:"2026-11-26",effectiveFromDate:"2026-11-26",revision:2};
function show(effectiveFromDate="2026-11-26"){
 return render(<TaskForm plantId="p" today="2026-11-25" timeZone="Europe/Prague" devices={[]} groups={[]} task={{id:"task",latestVersion:{...definition,effectiveFromDate}}} close={vi.fn()} saved={vi.fn()}/>);
}
it("submits correction retaining future effective date",async()=>{
 show();const date=screen.getByLabelText("Účinné od") as HTMLInputElement;expect(date.value).toBe("2026-11-26");expect(date.min).toBe("2026-11-26");
 fireEvent.change(screen.getByLabelText("Název kontroly"),{target:{value:"Opravená kontrola"}});fireEvent.submit(date.form!);
 await waitFor(()=>expect(publishTaskVersion).toHaveBeenCalledWith("task",expect.objectContaining({name:"Opravená kontrola",effectiveFromDate:"2026-11-26",expectedLatestRevision:2})));
});
it("allows moving future date back to tomorrow and offers tomorrow for an effective version",()=>{
 const view=show("2026-11-30");const date=screen.getByLabelText("Účinné od") as HTMLInputElement;expect(date.value).toBe("2026-11-30");expect(date.min).toBe("2026-11-26");
 fireEvent.change(date,{target:{value:"2026-11-26"}});expect(date.value).toBe("2026-11-26");view.unmount();show("2026-11-25");expect((screen.getByLabelText("Účinné od") as HTMLInputElement).value).toBe("2026-11-26");
});
it("does not publish an untouched effective version merely because tomorrow was suggested",async()=>{
 show("2026-11-25");const date=screen.getByLabelText("Účinné od") as HTMLInputElement;
 fireEvent.submit(date.form!);await waitFor(()=>expect(screen.getByText("Publikovat definici")).toBeTruthy());
 expect(publishTaskVersion).not.toHaveBeenCalled();
});

it.each(["Zrušit", "Zavřít", "Escape"])("asks before discarding task edits through %s and preserves them when cancelled", async (action) => {
 const close=vi.fn();
 render(<TaskForm plantId="p" today="2026-11-25" timeZone="Europe/Prague" devices={[]} groups={[]} task={{id:"task",latestVersion:definition}} close={close} saved={vi.fn()}/>);
 fireEvent.change(screen.getByLabelText("Název kontroly"),{target:{value:"Rozepsaná změna"}});
 if(action==="Escape")fireEvent(screen.getByRole("dialog"),new Event("cancel",{bubbles:true,cancelable:true}));
 else fireEvent.click(screen.getByRole("button",{name:action}));
 expect(close).not.toHaveBeenCalled();expect(screen.getByRole("alertdialog")).toBeTruthy();
 fireEvent.click(screen.getByRole("button",{name:"Pokračovat v úpravě"}));
 expect(screen.getByLabelText("Název kontroly")).toHaveProperty("value","Rozepsaná změna");
 expect(screen.queryByRole("alertdialog")).toBeNull();
 fireEvent.click(screen.getByRole("button",{name:"Zavřít"}));
 fireEvent.click(screen.getByRole("button",{name:"Zahodit změny a zavřít"}));
 expect(close).toHaveBeenCalledOnce();expect(publishTaskVersion).not.toHaveBeenCalled();
});
it("does not ask for an untouched or reverted definition, including a changed preview range",()=>{
 const close=vi.fn();
 render(<TaskForm plantId="p" today="2026-11-25" timeZone="Europe/Prague" devices={[]} groups={[]} task={{id:"task",latestVersion:definition}} close={close} saved={vi.fn()}/>);
 fireEvent.change(screen.getByLabelText("Název kontroly"),{target:{value:"Jiný název"}});
 fireEvent.change(screen.getByLabelText("Název kontroly"),{target:{value:definition.name}});
 fireEvent.change(screen.getByLabelText("Náhled termínů do"),{target:{value:"2027-03-01"}});
 fireEvent.click(screen.getByRole("button",{name:"Zrušit"}));
 expect(close).toHaveBeenCalledOnce();expect(screen.queryByRole("alertdialog")).toBeNull();
});
it("tracks kind changes without named text fields and blocks closing during publication",async()=>{
 const close=vi.fn();let resolve!: (value: Awaited<ReturnType<typeof publishTaskVersion>>)=>void;
 vi.mocked(publishTaskVersion).mockReturnValue(new Promise(r=>{resolve=r;}));
 render(<TaskForm plantId="p" today="2026-11-25" timeZone="Europe/Prague" devices={[]} groups={[]} task={{id:"task",latestVersion:definition}} close={close} saved={vi.fn()}/>);
 fireEvent.change(screen.getByLabelText("Frekvence"),{target:{value:"ONCE"}});
 fireEvent.click(screen.getByRole("button",{name:"Zavřít"}));
 expect(screen.getByRole("alertdialog")).toBeTruthy();
 fireEvent.click(screen.getByRole("button",{name:"Pokračovat v úpravě"}));
 fireEvent.submit((screen.getByLabelText("Název kontroly") as HTMLInputElement).form!);
 await waitFor(()=>expect(publishTaskVersion).toHaveBeenCalled());
 expect(screen.getByRole("button",{name:"Zavřít"})).toHaveProperty("disabled",true);
 expect(close).not.toHaveBeenCalled();resolve({} as Awaited<ReturnType<typeof publishTaskVersion>>);
});
