"use client";

import Link from "next/link";
import { startTransition, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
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

  const sorted = useMemo(() => {
    const copy = [...teams];
    copy.sort((a, b) => (asc ? a[sortKey] - b[sortKey] : b[sortKey] - a[sortKey]));
    return copy;
  }, [teams, sortKey, asc]);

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
        className="sticky top-0 z-10 border-b-2 border-slate-900 bg-slate-50/90 px-2.5 py-2.5 text-right font-mono text-xs font-semibold text-slate-600 backdrop-blur-sm"
      >
        <button
          type="button"
          onClick={() => toggle(k, defaultAsc)}
          className={`inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors duration-150 hover:text-[#0F3578] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] ${
            active ? "bg-[#EFF6FF] text-[#0F3578]" : ""
          }`}
        >
          {label}
          <Icon className="h-3 w-3 opacity-75" aria-hidden="true" />
        </button>
      </th>
    );
  };

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-xs">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="sticky top-0 z-20 border-b-2 border-slate-900 bg-slate-50/90 px-3 py-2.5 text-left font-mono text-xs font-semibold text-slate-600 backdrop-blur-sm">
              Equipo
            </th>
            <th className="sticky top-0 z-10 border-b-2 border-slate-900 bg-slate-50/90 px-2 py-2.5 text-center font-mono text-xs font-semibold text-slate-600 backdrop-blur-sm">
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
          {sorted.map((t, idx) => (
            <tr
              key={t.equipo}
              className="border-b border-slate-100 transition-colors duration-150 even:bg-slate-50/55 hover:bg-[#EFF6FF]/60"
            >
              <td className="whitespace-nowrap px-3 py-2.5">
                <span className="mr-2 font-mono text-xs tabular-nums text-slate-400">
                  {idx + 1}
                </span>
                <Link
                  href={`/equipos/${t.slug}`}
                  className="rounded font-semibold text-slate-900 transition-colors duration-150 hover:text-[#0F3578] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
                >
                  {t.equipo}
                </Link>
                {t.sancion !== 0 && (
                  <span className="ml-1.5 rounded border border-red-100 bg-red-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#B91C1C]">
                    {t.sancion}
                  </span>
                )}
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
              <td
                className={`whitespace-nowrap px-2.5 py-2.5 text-right font-mono font-semibold tabular-nums ${
                  t.netRtg >= 0 ? "text-[#0F3578]" : "text-[#B91C1C]"
                }`}
              >
                {t.netRtg >= 0 ? "+" : ""}
                {t.netRtg.toFixed(1)}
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
          ))}
        </tbody>
      </table>
    </div>
  );
}
