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
    <div className="print-keep rounded-xl border border-[#DCE2EA] bg-white p-4">
      <div className="mb-3 flex items-center justify-between text-xs font-bold uppercase tracking-wide">
        <span className="text-[#0F3578]">{teamA}</span>
        <span className="text-slate-400">Duelo Four Factors</span>
        <span className="text-[#B91C1C]">{teamB}</span>
      </div>
      <div className="space-y-3">
        {rows.map((r) => {
          const max = Math.max(Math.abs(r.aVal), Math.abs(r.bVal), 1);
          const aRatio = Math.min(1, Math.abs(r.aVal) / max);
          const bRatio = Math.min(1, Math.abs(r.bVal) / max);
          const aWins = r.higherIsBetter ? r.aVal > r.bVal : r.aVal < r.bVal;
          const bWins = r.higherIsBetter ? r.bVal > r.aVal : r.bVal < r.aVal;

          return (
            <div key={r.label} className="grid grid-cols-[54px_1fr_92px_1fr_54px] items-center gap-2">
              <span
                className={`text-right font-mono text-xs tabular-nums ${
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
              <span className="text-center text-[11px] font-semibold text-slate-700">{r.label}</span>
              <div className="h-2.5 w-full overflow-hidden rounded-r bg-slate-100">
                <div
                  className={`bar-scale h-full w-full origin-left rounded-r ${bWins ? "bg-[#B91C1C]" : "bg-[#B91C1C]/45"}`}
                  style={{ transform: `scaleX(${bRatio})` }}
                />
              </div>
              <span
                className={`text-left font-mono text-xs tabular-nums ${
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
