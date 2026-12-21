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

  // FIBA half court geometry aligned to public/images/fiba-half-court.jpg (hoop at top)
  const vw = 600;
  const vh = 600;
  const cx0 = 21;   // left sideline (~3.5% of 600)
  const cy0 = 24;   // top baseline (~4.0% of 600)
  const cw = 558;   // court width (15m -> 93% of 600)
  const ch = 543;   // court height (14m -> 90.5% of 600)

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

      <figure className="overflow-hidden rounded-xl border border-[#DCE2EA] bg-white p-3">
        <svg
          viewBox={`0 0 ${vw} ${vh}`}
          className="mx-auto w-full max-w-[540px] rounded-lg"
          role="img"
          aria-label="Mapa de tiros en media cancha FIBA"
        >
          <image
            href="/images/fiba-half-court.jpg"
            x="0"
            y="0"
            width={vw}
            height={vh}
            preserveAspectRatio="xMidYMid slice"
          />

          {/* Errados (debajo) */}
          {filtered
            .filter((s) => s.Anotado === 0)
            .map((s, idx) => {
              const xf = s.X > 50 ? 100 - s.X : s.X;
              const yf = s.X > 50 ? 100 - s.Y : s.Y;
              const sx = Math.max(cx0 + 6, Math.min(cx0 + cw - 6, cx0 + (yf / 100) * cw));
              const sy = Math.max(cy0 + 6, Math.min(cy0 + ch - 6, cy0 + (xf / 50) * ch));
              return (
                <circle
                  key={`m-${idx}`}
                  cx={sx}
                  cy={sy}
                  r="6"
                  fill="#B91C1C"
                  fillOpacity="0.48"
                  stroke="#FFFFFF"
                  strokeOpacity="0.7"
                  strokeWidth="0.9"
                >
                  <title>{`${formatFecha(s.Fecha)} · ${s.Zona} · ${s.Subtipo} (Errado)`}</title>
                </circle>
              );
            })}

          {/* Convertidos (encima, alto contraste sobre parquet) */}
          {filtered
            .filter((s) => s.Anotado === 1)
            .map((s, idx) => {
              const xf = s.X > 50 ? 100 - s.X : s.X;
              const yf = s.X > 50 ? 100 - s.Y : s.Y;
              const sx = Math.max(cx0 + 6, Math.min(cx0 + cw - 6, cx0 + (yf / 100) * cw));
              const sy = Math.max(cy0 + 6, Math.min(cy0 + ch - 6, cy0 + (xf / 50) * ch));
              return (
                <circle
                  key={`c-${idx}`}
                  cx={sx}
                  cy={sy}
                  r="6.6"
                  fill="#0F3578"
                  fillOpacity="0.92"
                  stroke="#FFFFFF"
                  strokeWidth="1.4"
                >
                  <title>{`${formatFecha(s.Fecha)} · ${s.Zona} · ${s.Subtipo} (Convertido)`}</title>
                </circle>
              );
            })}
        </svg>

        <figcaption className="mt-2.5 flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full border border-white bg-[#0F3578] shadow-xs" aria-hidden="true" />
            Convertidos ({made})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full bg-[#B91C1C]/55" aria-hidden="true" />
            Errados ({filtered.length - made})
          </span>
        </figcaption>
      </figure>
    </div>
  );
}
