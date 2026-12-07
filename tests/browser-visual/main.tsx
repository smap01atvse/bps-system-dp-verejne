import React from "react";
import { createRoot } from "react-dom/client";
import "../../apps/web/src/appearance";
import { Dashboard } from "../../apps/web/src/app/Dashboard";
import { plant } from "./auth";
createRoot(document.getElementById("root")!).render(
  <>
    <p className="visual-fixture-label">
      Izolovaný vizuální test · syntetická data · bez Entra a SQL
    </p>
    <Dashboard
      me={{
        id: "u1",
        displayName: "Testovací operátor",
        roleCode:(["ADMIN","SUPERVISOR","TECHNICIAN","MANAGER"] as const).find(r=>r===new URLSearchParams(window.location.search).get("role"))??"OPERATOR",
        plants: [plant],
      }}
    />
  </>,
);
