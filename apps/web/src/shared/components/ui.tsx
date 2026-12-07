import { useEffect, useId, useRef, type ReactNode } from "react";
export function Modal({
  title,
  children,
  close,
  wide = false,
  closeDisabled = false,
  className = "",
}: {
  title: string;
  wide?: boolean;
  closeDisabled?: boolean;
  className?: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className={`${wide ? "wide-dialog" : ""} ${className}`.trim() || undefined}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!closeDisabled) close();
      }}
      aria-labelledby={titleId}
    >
      <header className="modal-heading">
        <h2 id={titleId}>{title}</h2>
        <button
          type="button"
          className="icon"
          onClick={close}
          aria-label="Zavřít"
          disabled={closeDisabled}
        >
          ×
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export const roleLabels: Record<string, string> = {
  OPERATOR: "Operátor",
  SUPERVISOR: "Vedoucí provozu",
  TECHNICIAN: "Servisní technik",
  MANAGER: "Manažer",
  ADMIN: "Administrátor",
};
export function ErrorMessage({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="error">
      {message}
    </p>
  ) : null;
}

export function Icon({ name }: { name: "edit" | "logout" }) {
  return (
    <img
      className="ui-icon"
      src={`/icons/${name === "edit" ? "upravit_blue" : "odejit_grey"}.svg`}
      alt=""
      aria-hidden="true"
    />
  );
}
