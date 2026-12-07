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
        roleCode: new URLSearchParams(window.location.search).get("role") === "ADMIN" ? "ADMIN" : "OPERATOR",
        plants: [plant],
      }}
    />
  </>,
);
