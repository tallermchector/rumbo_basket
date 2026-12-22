export interface DuelRow {
  label: string;
  aVal: number;
  bVal: number;
  aText: string;
  bText: string;
  higherIsBetter: boolean;
}

export function FourFactorsDuel({
  teamA,
  teamB,
  rows,
}: {
  teamA: string;
  teamB: string;
  rows: DuelRow[];
}) {
  return (
    <div className="print-keep rounded-xl border border-[#DCE2EA] bg-white p-3.5 sm:p-4">
      <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 text-xs font-bold uppercase tracking-wide">
        <span className="truncate text-[#0F3578]">{teamA}</span>
        <span className="whitespace-nowrap text-[10px] text-slate-400 sm:text-xs">Duelo Four Factors</span>
        <span className="truncate text-right text-[#B91C1C]">{teamB}</span>
      </div>
      <div className="space-y-3">
        {rows.map((r) => {
          const max = Math.max(Math.abs(r.aVal), Math.abs(r.bVal), 1);
          const aRatio = Math.min(1, Math.abs(r.aVal) / max);
          const bRatio = Math.min(1, Math.abs(r.bVal) / max);
          const aWins = r.higherIsBetter ? r.aVal > r.bVal : r.aVal < r.bVal;
          const bWins = r.higherIsBetter ? r.bVal > r.aVal : r.bVal < r.aVal;

          return (
            <div
              key={r.label}
              className="grid grid-cols-[44px_minmax(0,1fr)_68px_minmax(0,1fr)_44px] items-center gap-1.5 sm:grid-cols-[58px_minmax(0,1fr)_96px_minmax(0,1fr)_58px] sm:gap-2"
            >
              <span
                className={`text-right font-mono text-[11px] tabular-nums sm:text-xs ${
                  aWins ? "font-bold text-[#0F3578]" : "text-slate-600"
                }`}
              >
                {r.aText}
              </span>
              <div className="h-2.5 w-full overflow-hidden rounded-l bg-slate-100">
                <div
                  className={`bar-scale h-full w-full origin-right rounded-l ${aWins ? "bg-[#0F3578]" : "bg-[#0F3578]/45"}`}
                  style={{ transform: `scaleX(${aRatio})` }}
                />
              </div>
              <span className="text-center text-[10px] font-semibold leading-tight text-slate-700 sm:text-[11px]">
                {r.label}
              </span>
              <div className="h-2.5 w-full overflow-hidden rounded-r bg-slate-100">
                <div
                  className={`bar-scale h-full w-full origin-left rounded-r ${bWins ? "bg-[#B91C1C]" : "bg-[#B91C1C]/45"}`}
                  style={{ transform: `scaleX(${bRatio})` }}
                />
              </div>
              <span
                className={`text-left font-mono text-[11px] tabular-nums sm:text-xs ${
                  bWins ? "font-bold text-[#B91C1C]" : "text-slate-600"
                }`}
              >
                {r.bText}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
