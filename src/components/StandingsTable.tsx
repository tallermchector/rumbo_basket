"use client";

import Link from "next/link";
import { startTransition, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Search, X } from "lucide-react";
import { TeamLogo } from "@/components/TeamLogo";
import type { TeamSummary } from "@/lib/types";

type SortKey =
  | "ptsTabla"
  | "netRtg"
  | "ortg"
  | "drtg"
  | "efg"
  | "tov"
  | "orb"
  | "drb"
  | "ftr"
  | "pace"
  | "atoPpp"
  | "tovVivaPct";

export function StandingsTable({ teams }: { teams: TeamSummary[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("ptsTabla");
  const [asc, setAsc] = useState(false);
  const [query, setQuery] = useState("");

  const maxAbsNet = useMemo(
    () => Math.max(...teams.map((t) => Math.abs(t.netRtg)), 1),
    [teams]
  );

  const filteredAndSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? teams.filter((t) => t.equipo.toLowerCase().includes(q))
      : teams;
    const copy = [...filtered];
    copy.sort((a, b) => (asc ? a[sortKey] - b[sortKey] : b[sortKey] - a[sortKey]));
    return copy;
  }, [teams, query, sortKey, asc]);

  function toggle(key: SortKey, defaultAsc = false) {
    startTransition(() => {
      if (sortKey === key) {
        setAsc((prev) => !prev);
      } else {
        setSortKey(key);
        setAsc(defaultAsc);
      }
    });
  }

  const Th = ({
    label,
    k,
    defaultAsc = false,
  }: {
    label: string;
    k: SortKey;
    defaultAsc?: boolean;
  }) => {
    const active = sortKey === k;
    const ariaSort = active ? (asc ? "ascending" : "descending") : "none";
    const Icon = active ? (asc ? ArrowUp : ArrowDown) : ArrowUpDown;
    return (
      <th
        aria-sort={ariaSort}
        className="sticky top-0 z-10 border-b-2 border-slate-900 bg-slate-50/95 px-2.5 py-2.5 text-right font-mono text-xs font-semibold text-slate-600 backdrop-blur-sm"
      >
        <button
          type="button"
          onClick={() => toggle(k, defaultAsc)}
          className={`inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors duration-150 hover:text-[#0F3578] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] ${
            active ? "bg-[#EBF1FB] text-[#0F3578]" : ""
          }`}
        >
          {label}
          <Icon className="h-3 w-3 opacity-75" aria-hidden="true" />
        </button>
      </th>
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <div className="relative w-full max-w-xs">
          <label htmlFor="filter-team" className="sr-only">
            Filtrar equipo
          </label>
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="filter-team"
            name="filter-team"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar equipo…"
            autoComplete="off"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-150 focus-visible:border-[#0F3578] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]/25 sm:py-1.5 sm:text-xs"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Limpiar filtro"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-slate-500 lg:hidden">
            Deslizá la tabla para ver más métricas
          </span>
          <span className="font-mono text-[11px] tabular-nums text-slate-500" aria-live="polite">
            {filteredAndSorted.length} de {teams.length} equipos
          </span>
        </div>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Tabla de posiciones y eficiencia LUB"
        className="overflow-x-auto rounded-xl border border-[#DCE2EA] bg-white"
      >
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="sticky-col-shadow sticky left-0 top-0 z-20 border-b-2 border-slate-900 bg-slate-50/95 px-2.5 py-2.5 text-left font-mono text-xs font-semibold text-slate-600 backdrop-blur-sm sm:px-3">
                Equipo
              </th>
              <th className="sticky top-0 z-10 border-b-2 border-slate-900 bg-slate-50/95 px-2 py-2.5 text-center font-mono text-xs font-semibold text-slate-600 backdrop-blur-sm">
                PJ (G-P)
              </th>
              <Th label="PTS" k="ptsTabla" />
              <Th label="ORtg" k="ortg" />
              <Th label="DRtg" k="drtg" defaultAsc />
              <Th label="NetRtg" k="netRtg" />
              <Th label="eFG%" k="efg" />
              <Th label="TOV%" k="tov" defaultAsc />
              <Th label="ORB%" k="orb" />
              <Th label="DRB%" k="drb" />
              <Th label="FTr" k="ftr" />
              <Th label="Pace" k="pace" />
              <Th label="ATO" k="atoPpp" />
              <Th label="Viva%" k="tovVivaPct" defaultAsc />
            </tr>
          </thead>
          <tbody>
            {filteredAndSorted.map((t, idx) => {
              const netRatio = Math.min(1, Math.abs(t.netRtg) / maxAbsNet);
              return (
                <tr
                  key={t.equipo}
                  className="group border-b border-slate-100 transition-colors duration-150 even:bg-slate-50/50 hover:bg-[#EBF1FB]/55"
                >
                  <td className="sticky-col-shadow sticky left-0 z-10 whitespace-nowrap bg-white px-2.5 py-2.5 transition-colors duration-150 group-even:bg-slate-50 group-hover:bg-[#EBF1FB]/80 sm:px-3">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <span className="inline-block w-4 shrink-0 text-right font-mono text-xs tabular-nums text-slate-400">
                        {idx + 1}
                      </span>
                      <TeamLogo team={t.equipo} slug={t.slug} size="sm" />
                      <Link
                        href={`/equipos/${t.slug}`}
                        className="rounded py-0.5 text-xs font-semibold text-slate-900 transition-colors duration-150 hover:text-[#0F3578] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] sm:text-sm"
                      >
                        {t.equipo}
                      </Link>
                      {t.sancion !== 0 && (
                        <span className="rounded border border-red-100 bg-red-50 px-1 py-0.5 font-mono text-[10px] font-semibold text-[#B91C1C] sm:px-1.5 sm:text-[11px]">
                          {t.sancion}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-2 py-2.5 text-center font-mono text-xs tabular-nums text-slate-700">
                    {t.pj} ({t.pg}-{t.pp})
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {t.ptsTabla}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                    {t.ortg.toFixed(1)}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                    {t.drtg.toFixed(1)}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div
                        className="relative hidden h-1.5 w-12 overflow-hidden rounded-full bg-slate-100 md:block"
                        aria-hidden="true"
                      >
                        <div className="absolute inset-y-0 left-1/2 w-px bg-slate-300" />
                        <div
                          className={`bar-scale absolute inset-y-0 w-1/2 rounded-full ${
                            t.netRtg >= 0
                              ? "left-1/2 origin-left bg-[#0F3578]"
                              : "right-1/2 origin-right bg-[#B91C1C]"
                          }`}
                          style={{ transform: `scaleX(${netRatio})` }}
                        />
                      </div>
                      <span
                        className={`w-11 text-right font-mono font-semibold tabular-nums ${
                          t.netRtg >= 0 ? "text-[#0F3578]" : "text-[#B91C1C]"
                        }`}
                      >
                        {t.netRtg >= 0 ? "+" : ""}
                        {t.netRtg.toFixed(1)}
                      </span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                    {t.efg.toFixed(1)}%
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                    {t.tov.toFixed(1)}%
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                    {t.orb.toFixed(1)}%
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                    {t.drb.toFixed(1)}%
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                    {t.ftr.toFixed(1)}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                    {t.pace.toFixed(1)}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                    {t.atoPpp.toFixed(2)}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                    {t.tovVivaPct.toFixed(1)}%
                  </td>
                </tr>
              );
            })}
            {filteredAndSorted.length === 0 && (
              <tr>
                <td colSpan={14} className="px-4 py-8 text-center text-sm text-slate-500">
                  No se encontraron equipos para &ldquo;{query}&rdquo;. Probá limpiar el filtro.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
