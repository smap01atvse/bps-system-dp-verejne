export function Pagination({ page, total, pageSize = 25, busy = false, onPage }: {
  page: number; total: number; pageSize?: number; busy?: boolean; onPage: (page: number) => void;
}) {
  const last = Math.max(1, Math.ceil(total / pageSize));
  const controls = [
    ["První stránka", "sipka_dvojta_leva", 1, page <= 1],
    ["Předchozí stránka", "sipka_leva", page - 1, page <= 1],
    ["Následující stránka", "sipka_prava", page + 1, page >= last],
    ["Poslední stránka", "sipka_dvojta_prava", last, page >= last],
  ] as const;
  return <nav className="pagination" aria-label="Stránkování">
    {controls.map(([label, icon, target, disabled], index) => <span key={label}>
      {index === 2 && <span className="page-number" aria-live="polite" aria-label={`Stránka ${page} z ${last}`}>{page}/{last}</span>}
      <button className="text-button" aria-label={label} title={label} disabled={busy || disabled}
        onClick={() => onPage(target)}><img src={`/icons/${icon}.svg`} alt="" /></button>
    </span>)}
  </nav>;
}
