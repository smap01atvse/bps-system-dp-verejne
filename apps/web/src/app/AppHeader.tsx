import { logout } from "../shared/api/auth";
import { Icon, roleLabels } from "../shared/components/ui";
export function AppHeader({ view, setView, roleCode, displayName, onError }: {
  view: "technical" | "operations" | "service";
  setView: (view: "technical" | "operations" | "service") => void;
  roleCode: string;
  displayName: string;
  onError: (message: string) => void;
}) {
  const canOperate = roleCode !== "OPERATOR";
  return (
      <header className="app-header">
        <img
          className="brand-logo"
          src="/engineering.svg"
          alt="EFG Engineering"
        />
        <nav className="view-switch" aria-label="Pohled aplikace">
          <button
            aria-pressed={view === "technical"}
            onClick={() => setView("technical")}
          >
            Technický pohled
          </button>
          {canOperate && (
            <button
              aria-pressed={view === "operations"}
              onClick={() => setView("operations")}
            >
              Správa provozu
            </button>
          )}
          {<button aria-pressed={view === "service"} onClick={() => setView("service")}>Servisní inspekce</button>}
        </nav>
        <div className="account">
          <img className="account-icon" src="/icons/uzivatel_grey.svg" alt="" />
          <span className="account-identity" aria-label="Přihlášený uživatel"><strong>{displayName}</strong><small>{roleLabels[roleCode]}</small></span>
          <button
            className="text-button logout-button"
            aria-label="Odhlásit"
            onClick={() =>
              void logout().catch(() => onError("Odhlášení se nezdařilo."))
            }
          >
            <Icon name="logout" />
          </button>
        </div>
      </header>
  );
}
