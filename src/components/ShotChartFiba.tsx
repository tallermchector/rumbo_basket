"use client";

import { useMemo, useState } from "react";
import type { ShotChartZonaRow } from "@/lib/types";
import { formatFecha } from "@/lib/utils";

export function ShotChartFiba({ shots }: { shots: ShotChartZonaRow[] }) {
  const [zona, setZona] = useState("TODAS");
  const [gameId, setGameId] = useState("TODOS");

  const zonas = useMemo(
    () => Array.from(new Set(shots.map((s) => s.Zona))).sort(),
    [shots]
  );
  const games = useMemo(() => {
    const map = new Map<number, string>();
    for (const s of shots) map.set(s.ID_Partido, `${formatFecha(s.Fecha)} (#${s.ID_Partido})`);
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [shots]);

  const filtered = useMemo(
    () =>
      shots.filter(
        (s) =>
          (zona === "TODAS" || s.Zona === zona) &&
          (gameId === "TODOS" || String(s.ID_Partido) === gameId)
      ),
    [shots, zona, gameId]
  );

  const made = filtered.filter((s) => s.Anotado === 1).length;
  const pct = filtered.length > 0 ? ((made / filtered.length) * 100).toFixed(1) : "0.0";

  // FIBA half court geometry (15m x 14m)
  const cw = 490;
  const ch = 456;
  const cx0 = 115;
  const cy0 = 18;
  const mx = (ym: number) => cx0 + (ym / 15) * cw;
  const my = (xm: number) => cy0 + ch - (xm / 14) * ch;
  const bx = mx(7.5);
  const by = my(1.575);
  const r3x = (6.75 / 15) * cw;
  const r3y = (6.75 / 14) * ch;
  const arcY = my(2.99);
  const cl = mx(0.9);
  const cr = mx(14.1);
  const px1 = mx(5.05);
  const px2 = mx(9.95);
  const pyt = my(5.8);
  const rftx = (1.8 / 15) * cw;
  const rfty = (1.8 / 14) * ch;

  return (
    <div>
      <div className="no-print mb-3 flex flex-wrap items-center gap-3 text-xs">
        <label htmlFor="shot-zona-filter" className="sr-only">
          Filtrar por zona
        </label>
        <select
          id="shot-zona-filter"
          value={zona}
          onChange={(e) => setZona(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-slate-700 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
        >
          <option value="TODAS">Todas las zonas ({shots.length})</option>
          {zonas.map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </select>
        <label htmlFor="shot-game-filter" className="sr-only">
          Filtrar por partido
        </label>
        <select
          id="shot-game-filter"
          value={gameId}
          onChange={(e) => setGameId(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-slate-700 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
        >
          <option value="TODOS">Todos los partidos</option>
          {games.map(([id, label]) => (
            <option key={id} value={String(id)}>
              {label}
            </option>
          ))}
        </select>
        <span aria-live="polite" className="rounded-md bg-slate-100 px-2 py-1 font-mono font-semibold tabular-nums text-slate-700">
          {made}/{filtered.length} ({pct}%)
        </span>
      </div>

      <figure className="overflow-hidden rounded-lg border border-slate-200 bg-white p-3">
        <svg viewBox="0 0 720 512" width="100%" role="img" aria-label="Mapa de tiros en media cancha FIBA">
          <rect x={cx0} y={cy0} width={cw} height={ch} fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.4" />
          <rect x={px1} y={pyt} width={px2 - px1} height={cy0 + ch - pyt} fill="#EEF2F7" stroke="#94A3B8" strokeWidth="1.2" />
          <path d={`M ${bx - rftx} ${pyt} A ${rftx} ${rfty} 0 0 1 ${bx + rftx} ${pyt}`} fill="none" stroke="#94A3B8" strokeWidth="1.2" />
          <line x1={cl} y1={cy0 + ch} x2={cl} y2={arcY} stroke="#64748B" strokeWidth="1.4" />
          <line x1={cr} y1={cy0 + ch} x2={cr} y2={arcY} stroke="#64748B" strokeWidth="1.4" />
          <path d={`M ${cl} ${arcY} A ${r3x} ${r3y} 0 0 1 ${cr} ${arcY}`} fill="none" stroke="#64748B" strokeWidth="1.4" />
          <line x1={bx - 28} y1={my(1.2)} x2={bx + 28} y2={my(1.2)} stroke="#0F172A" strokeWidth="2.4" />
          <circle cx={bx} cy={by} r="7.5" fill="none" stroke="#B91C1C" strokeWidth="2" />

          {filtered
            .filter((s) => s.Anotado === 0)
            .map((s, idx) => {
              const xf = s.X > 50 ? 100 - s.X : s.X;
              const yf = s.X > 50 ? 100 - s.Y : s.Y;
              const sx = Math.max(cx0 + 5, Math.min(cx0 + cw - 5, cx0 + (yf / 100) * cw));
              const sy = Math.max(cy0 + 5, Math.min(cy0 + ch - 5, cy0 + ch - (xf / 50) * ch));
              return (
                <circle key={`m-${idx}`} cx={sx} cy={sy} r="4.8" fill="#B91C1C" fillOpacity="0.38">
                  <title>{`${formatFecha(s.Fecha)} · ${s.Zona} · ${s.Subtipo} (Errado)`}</title>
                </circle>
              );
            })}
          {filtered
            .filter((s) => s.Anotado === 1)
            .map((s, idx) => {
              const xf = s.X > 50 ? 100 - s.X : s.X;
              const yf = s.X > 50 ? 100 - s.Y : s.Y;
              const sx = Math.max(cx0 + 5, Math.min(cx0 + cw - 5, cx0 + (yf / 100) * cw));
              const sy = Math.max(cy0 + 5, Math.min(cy0 + ch - 5, cy0 + ch - (xf / 50) * ch));
              return (
                <circle key={`c-${idx}`} cx={sx} cy={sy} r="5.5" fill="#0F3578" fillOpacity="0.85" stroke="#FFFFFF" strokeWidth="0.9">
                  <title>{`${formatFecha(s.Fecha)} · ${s.Zona} · ${s.Subtipo} (Convertido)`}</title>
                </circle>
              );
            })}

          <circle cx="215" cy="496" r="5" fill="#0F3578" fillOpacity="0.88" />
          <text x="227" y="501" fontSize="13" fill="#0F172A">Convertidos ({made})</text>
          <circle cx="395" cy="496" r="5" fill="#B91C1C" fillOpacity="0.48" />
          <text x="407" y="501" fontSize="13" fill="#0F172A">Errados ({filtered.length - made})</text>
        </svg>
      </figure>
    </div>
  );
}
