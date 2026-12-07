import React from "react";
import {afterEach,expect,it,vi} from "vitest";
import {cleanup,render,screen,within} from "@testing-library/react";
import {AppHeader} from "./AppHeader";
vi.mock("../shared/api/auth",()=>({logout:vi.fn()}));
afterEach(cleanup);
it("shows the signed-in name separately from the role on a shared tablet",()=>{
 render(<AppHeader view="technical" setView={vi.fn()} roleCode="OPERATOR" displayName="Testovací operátor" onError={vi.fn()}/>);
 const identity=screen.getByLabelText("Přihlášený uživatel");
 expect(within(identity).getByText("Testovací operátor")).toBeTruthy();
 expect(within(identity).getByText("Operátor")).toBeTruthy();
 expect(screen.getByRole("button",{name:"Odhlásit"})).toBeTruthy();
});
