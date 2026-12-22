"use client";

import { useMemo, useState } from "react";
import type { QuintetoRow } from "@/lib/types";

export function LineupsTable({ lineups }: { lineups: QuintetoRow[] }) {
  const [minMinutes, setMinMinutes] = useState(10);

  const filtered = useMemo(
    () => lineups.filter((q) => q.MIN >= minMinutes).slice(0, 12),
    [lineups, minMinutes]
  );

  return (
    <div>
      <div className="no-print mb-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
        <label htmlFor="min-lin" className="font-medium">
          Mínimo juntos: <strong className="font-mono tabular-nums">{minMinutes} min</strong>
        </label>
        <input
          id="min-lin"
          name="min-lin"
          type="range"
          min={3}
          max={40}
          step={1}
          value={minMinutes}
          onChange={(e) => setMinMinutes(Number(e.target.value))}
          className="h-2 w-full max-w-[14rem] flex-1 accent-[#0F3578] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] focus-visible:ring-offset-2 rounded sm:flex-none"
        />
        <span aria-live="polite" className="font-mono tabular-nums text-slate-500">
          {filtered.length} quintetos
        </span>
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label="Tabla de quintetos y eficiencia"
        className="overflow-x-auto rounded-xl border border-slate-200 bg-white"
      >
        <table className="w-full min-w-[540px] border-collapse text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="sticky-col-shadow sticky left-0 z-10 border-b-2 border-slate-900 bg-slate-50 px-3 py-2 text-left font-mono text-xs font-semibold text-slate-600">
                Quinteto
              </th>
              <th className="border-b-2 border-slate-900 px-2.5 py-2 text-right font-mono text-xs font-semibold text-slate-600">
                MIN
              </th>
              <th className="border-b-2 border-slate-900 px-2.5 py-2 text-right font-mono text-xs font-semibold text-slate-600">
                ORtg
              </th>
              <th className="border-b-2 border-slate-900 px-2.5 py-2 text-right font-mono text-xs font-semibold text-slate-600">
                DRtg
              </th>
              <th className="border-b-2 border-slate-900 px-2.5 py-2 text-right font-mono text-xs font-semibold text-slate-600">
                NetRtg
              </th>
              <th className="border-b-2 border-slate-900 px-2.5 py-2 text-right font-mono text-xs font-semibold text-slate-600">
                DRB%
              </th>
              <th className="border-b-2 border-slate-900 px-2.5 py-2 text-right font-mono text-xs font-semibold text-slate-600">
                Clutch ±
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((q) => (
              <tr key={q.Quinteto} className="group border-b border-slate-100 transition-colors duration-150 hover:bg-slate-50/70">
                <td className="sticky-col-shadow sticky left-0 bg-white px-3 py-2 text-xs text-slate-800 group-hover:bg-slate-50">{q.Quinteto}</td>
                <td className="whitespace-nowrap px-2.5 py-2 text-right font-mono text-slate-700">
                  {q.MIN.toFixed(1)}
                </td>
                <td className="whitespace-nowrap px-2.5 py-2 text-right font-mono text-slate-700">
                  {q.ORtg.toFixed(1)}
                </td>
                <td className="whitespace-nowrap px-2.5 py-2 text-right font-mono text-slate-700">
                  {q.DRtg.toFixed(1)}
                </td>
                <td
                  className={`whitespace-nowrap px-2.5 py-2 text-right font-mono font-semibold ${
                    q.NetRtg >= 0 ? "text-[#0F3578]" : "text-[#B91C1C]"
                  }`}
                >
                  {q.NetRtg >= 0 ? "+" : ""}
                  {q.NetRtg.toFixed(1)}
                </td>
                <td className="whitespace-nowrap px-2.5 py-2 text-right font-mono text-slate-700">
                  {q["DRB%"].toFixed(1)}%
                </td>
                <td className="whitespace-nowrap px-2.5 py-2 text-right font-mono text-slate-700">
                  {q.MIN_Clutch > 0
                    ? `${q.PM_Clutch >= 0 ? "+" : ""}${q.PM_Clutch}`
                    : "—"}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-xs text-slate-500">
                  No hay quintetos con al menos {minMinutes} minutos juntos.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
