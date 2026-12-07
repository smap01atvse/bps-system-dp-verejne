export const outcomeLabels: Record<string, string> = {
  OK: "Bez závady",
  MINOR: "Mírná závada",
  MAJOR: "Závažná závada",
  INFO: "Informace",
};
export function OutcomeBadge({
  outcome,
}: {
  outcome: string | null | undefined;
}) {
  return (
    <span className={`outcome-badge outcome-${outcome ?? "empty"}`}>
      <span aria-hidden="true" className="status-square" />
      {outcome ? (outcomeLabels[outcome] ?? outcome) : "Nevyplněno"}
    </span>
  );
}
