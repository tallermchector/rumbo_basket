"use client";

import { useMemo, useState } from "react";
import type { ShotChartZonaRow } from "@/lib/types";
import { formatFecha } from "@/lib/utils";

type ResultFilter = "TODOS" | "MADE" | "MISS";

const ZONE_ORDER = [
  "Aro / Zona Restringida",
  "Pintura No Restringida",
  "Media Distancia",
  "Triple Esquina",
  "Triple Frontal / 45°",
];

const ZONE_SHORT: Record<string, string> = {
  "Aro / Zona Restringida": "Aro / Restringida",
  "Pintura No Restringida": "Pintura",
  "Media Distancia": "Media dist.",
  "Triple Esquina": "Triple esquina",
  "Triple Frontal / 45°": "Triple frontal / 45°",
};

function periodLabel(p: number): string {
  if (p <= 4) return `Q${p}`;
  return `OT${p > 5 ? p - 4 : ""}`;
}

function projectShot(
  s: ShotChartZonaRow,
  cx0: number,
  cy0: number,
  cw: number,
  ch: number
) {
  const xf = s.X > 50 ? 100 - s.X : s.X;
  const yf = s.X > 50 ? 100 - s.Y : s.Y;
  const sx = Math.max(cx0 + 7, Math.min(cx0 + cw - 7, cx0 + (yf / 100) * cw));
  const sy = Math.max(cy0 + 7, Math.min(cy0 + ch - 7, cy0 + (xf / 50) * ch));
  return { sx, sy };
}

function shotPoints(s: ShotChartZonaRow): number {
  if (s.Anotado !== 1) return 0;
  if (s.Puntos_Tiro > 0) return s.Puntos_Tiro;
  return String(s.Tipo).toLowerCase().includes("3") ? 3 : 2;
}

export function ShotChartFiba({ shots }: { shots: ShotChartZonaRow[] }) {
  const [zona, setZona] = useState("TODAS");
  const [gameId, setGameId] = useState("TODOS");
  const [result, setResult] = useState<ResultFilter>("TODOS");
  const [period, setPeriod] = useState("TODOS");
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);
  const [activeShotKey, setActiveShotKey] = useState<string | null>(null);
  const [pinnedShotKey, setPinnedShotKey] = useState<string | null>(null);

  const zonas = useMemo(
    () =>
      Array.from(new Set(shots.map((s) => s.Zona))).sort(
        (a, b) => ZONE_ORDER.indexOf(a) - ZONE_ORDER.indexOf(b)
      ),
    [shots]
  );

  const games = useMemo(() => {
    const map = new Map<number, string>();
    for (const s of shots) map.set(s.ID_Partido, `${formatFecha(s.Fecha)} (#${s.ID_Partido})`);
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [shots]);

  const periods = useMemo(
    () => Array.from(new Set(shots.map((s) => Number(s.Periodo) || 1))).sort((a, b) => a - b),
    [shots]
  );

  // Base slice (without result filter) so the Made/Miss counts stay informative
  const baseFiltered = useMemo(
    () =>
      shots.filter(
        (s) =>
          (zona === "TODAS" || s.Zona === zona) &&
          (gameId === "TODOS" || String(s.ID_Partido) === gameId) &&
          (period === "TODOS" || String(s.Periodo) === period)
      ),
    [shots, zona, gameId, period]
  );

  const filtered = useMemo(
    () =>
      baseFiltered.filter((s) => {
        if (result === "MADE") return s.Anotado === 1;
        if (result === "MISS") return s.Anotado === 0;
        return true;
      }),
    [baseFiltered, result]
  );

  const madeCount = useMemo(
    () => baseFiltered.filter((s) => s.Anotado === 1).length,
    [baseFiltered]
  );
  const missCount = baseFiltered.length - madeCount;

  const stats = useMemo(() => {
    const att = filtered.length;
    const made = filtered.filter((s) => s.Anotado === 1).length;
    const pts = filtered.reduce((acc, s) => acc + shotPoints(s), 0);
    const distSum = filtered.reduce((acc, s) => acc + (Number(s.Dist_M) || 0), 0);
    return {
      att,
      made,
      miss: att - made,
      pct: att > 0 ? (made / att) * 100 : 0,
      pts,
      pps: att > 0 ? pts / att : 0,
      avgDist: att > 0 ? distSum / att : 0,
    };
  }, [filtered]);

  const zoneBreakdown = useMemo(() => {
    const map = new Map<string, { zona: string; att: number; made: number; pts: number }>();
    for (const s of filtered) {
      const curr = map.get(s.Zona) ?? { zona: s.Zona, att: 0, made: 0, pts: 0 };
      curr.att += 1;
      if (s.Anotado === 1) {
        curr.made += 1;
        curr.pts += shotPoints(s);
      }
      map.set(s.Zona, curr);
    }
    return Array.from(map.values()).sort(
      (a, b) => ZONE_ORDER.indexOf(a.zona) - ZONE_ORDER.indexOf(b.zona)
    );
  }, [filtered]);

  const maxZoneAtt = useMemo(
    () => Math.max(...zoneBreakdown.map((z) => z.att), 1),
    [zoneBreakdown]
  );

  // FIBA half court geometry aligned to public/images/fiba-half-court.jpg (hoop at top)
  const vw = 600;
  const vh = 600;
  const cx0 = 21;
  const cy0 = 24;
  const cw = 558;
  const ch = 543;

  const indexedShots = useMemo(
    () =>
      filtered.map((s, idx) => ({
        key: `${s.ID_Partido}-${s.ActionNumber}-${idx}`,
        shot: s,
        ...projectShot(s, cx0, cy0, cw, ch),
      })),
    [filtered]
  );

  const selectedKey = activeShotKey ?? pinnedShotKey;
  const selectedItem = useMemo(
    () => (selectedKey ? indexedShots.find((it) => it.key === selectedKey) ?? null : null),
    [indexedShots, selectedKey]
  );

  const missItems = indexedShots.filter((it) => it.shot.Anotado === 0);
  const madeItems = indexedShots.filter((it) => it.shot.Anotado === 1);

  return (
    <div className="space-y-3">
      {/* Barra de controles */}
      <div className="no-print grid grid-cols-1 gap-2 text-xs sm:flex sm:flex-wrap sm:items-center">
        <div
          role="group"
          aria-label="Filtrar por resultado del tiro"
          className="grid w-full grid-cols-3 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-0.5 sm:inline-flex sm:w-auto"
        >
          {(
            [
              { id: "TODOS", label: `Todos (${baseFiltered.length})` },
              { id: "MADE", label: `Anotados (${madeCount})`, tone: "text-teal-800" },
              { id: "MISS", label: `Errados (${missCount})`, tone: "text-red-700" },
            ] as Array<{ id: ResultFilter; label: string; tone?: string }>
          ).map((opt) => {
            const active = result === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setResult(opt.id)}
                className={`btn-press min-h-[38px] rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] sm:min-h-0 sm:px-2.5 sm:text-xs ${
                  active
                    ? "bg-white font-semibold text-slate-900 shadow-xs"
                    : `${opt.tone ?? "text-slate-600"} hover:text-slate-900`
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <label htmlFor="shot-zona-filter" className="sr-only">
            Filtrar por zona
          </label>
          <select
            id="shot-zona-filter"
            name="shot-zona"
            value={zona}
            onChange={(e) => {
              setZona(e.target.value);
              setPinnedShotKey(null);
            }}
            className="col-span-2 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-slate-700 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] sm:w-auto sm:py-1.5"
          >
            <option value="TODAS">Todas las zonas</option>
            {zonas.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>

          <label htmlFor="shot-period-filter" className="sr-only">
            Filtrar por período
          </label>
          <select
            id="shot-period-filter"
            name="shot-period"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              setPinnedShotKey(null);
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-slate-700 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] sm:w-auto sm:py-1.5"
          >
            <option value="TODOS">Todos los cuartos</option>
            {periods.map((p) => (
              <option key={p} value={String(p)}>
                {periodLabel(p)}
              </option>
            ))}
          </select>

          <label htmlFor="shot-game-filter" className="sr-only">
            Filtrar por partido
          </label>
          <select
            id="shot-game-filter"
            name="shot-game"
            value={gameId}
            onChange={(e) => {
              setGameId(e.target.value);
              setPinnedShotKey(null);
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-slate-700 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] sm:w-auto sm:py-1.5"
          >
            <option value="TODOS">Todos los partidos</option>
            {games.map(([id, label]) => (
              <option key={id} value={String(id)}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPIs vivos del recorte */}
      <div
        aria-live="polite"
        className="grid grid-cols-2 gap-2 rounded-xl border border-[#DCE2EA] bg-slate-50/70 p-2.5 text-center sm:grid-cols-4"
      >
        <div>
          <div className="font-mono text-base font-extrabold tabular-nums text-slate-900">
            {stats.pct.toFixed(1)}%
          </div>
          <div className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
            TC ({stats.made}/{stats.att})
          </div>
        </div>
        <div>
          <div className="font-mono text-base font-extrabold tabular-nums text-teal-700">
            {stats.pts}
          </div>
          <div className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
            PTS en cancha
          </div>
        </div>
        <div>
          <div className="font-mono text-base font-extrabold tabular-nums text-[#0F3578]">
            {stats.pps.toFixed(2)}
          </div>
          <div className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
            PPS (pts/tiro)
          </div>
        </div>
        <div>
          <div className="font-mono text-base font-extrabold tabular-nums text-slate-700">
            {stats.avgDist.toFixed(1)} m
          </div>
          <div className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
            Distancia prom.
          </div>
        </div>
      </div>

      {/* Grid: Cancha interactiva + desglose por 5 zonas sincronizado */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <figure className="relative overflow-hidden rounded-xl border border-[#DCE2EA] bg-white p-3">
          <div className="relative mx-auto w-full max-w-[520px]">
            <svg
              viewBox={`0 0 ${vw} ${vh}`}
              className="w-full rounded-lg"
              role="img"
              aria-label="Mapa de tiros en media cancha FIBA"
              onMouseLeave={() => setActiveShotKey(null)}
            >
              <image
                href="/images/fiba-half-court.jpg"
                x="0"
                y="0"
                width={vw}
                height={vh}
                preserveAspectRatio="xMidYMid slice"
              />

              {/* Errados: cruz roja (×) nítida con halo blanco — legible sobre parquet y daltonismo-segura */}
              {missItems.map((it) => {
                const dim = hoveredZone !== null && it.shot.Zona !== hoveredZone;
                const isActive = selectedItem?.key === it.key;
                const d = isActive ? 7.2 : 5.4;
                return (
                  <g
                    key={it.key}
                    className="shot-marker cursor-pointer"
                    data-active={isActive ? "true" : "false"}
                    opacity={dim ? 0.14 : isActive ? 1 : 0.88}
                    role="button"
                    tabIndex={0}
                    aria-label={`Errado: ${it.shot.Zona}, ${Number(it.shot.Dist_M || 0).toFixed(1)}m, ${formatFecha(it.shot.Fecha)}`}
                    onMouseEnter={() => setActiveShotKey(it.key)}
                    onFocus={() => setActiveShotKey(it.key)}
                    onBlur={() => setActiveShotKey(null)}
                    onClick={() =>
                      setPinnedShotKey((prev) => (prev === it.key ? null : it.key))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setPinnedShotKey((prev) => (prev === it.key ? null : it.key));
                      }
                    }}
                  >
                    <line
                      x1={it.sx - d}
                      y1={it.sy - d}
                      x2={it.sx + d}
                      y2={it.sy + d}
                      stroke="#FFFFFF"
                      strokeWidth="4.2"
                      strokeLinecap="round"
                    />
                    <line
                      x1={it.sx + d}
                      y1={it.sy - d}
                      x2={it.sx - d}
                      y2={it.sy + d}
                      stroke="#FFFFFF"
                      strokeWidth="4.2"
                      strokeLinecap="round"
                    />
                    <line
                      x1={it.sx - d}
                      y1={it.sy - d}
                      x2={it.sx + d}
                      y2={it.sy + d}
                      stroke="#DC2626"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <line
                      x1={it.sx + d}
                      y1={it.sy - d}
                      x2={it.sx - d}
                      y2={it.sy + d}
                      stroke="#DC2626"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}

              {/* Convertidos: círculo sólido teal (#0F766E) con borde blanco de alto contraste */}
              {madeItems.map((it) => {
                const dim = hoveredZone !== null && it.shot.Zona !== hoveredZone;
                const isActive = selectedItem?.key === it.key;
                return (
                  <circle
                    key={it.key}
                    cx={it.sx}
                    cy={it.sy}
                    r={isActive ? 8.6 : 6.8}
                    fill="#0F766E"
                    fillOpacity={dim ? 0.14 : 0.94}
                    stroke="#FFFFFF"
                    strokeWidth={isActive ? 2.4 : 1.7}
                    className="shot-marker cursor-pointer"
                    data-active={isActive ? "true" : "false"}
                    role="button"
                    tabIndex={0}
                    aria-label={`Convertido: ${it.shot.Zona}, ${Number(it.shot.Dist_M || 0).toFixed(1)}m, ${formatFecha(it.shot.Fecha)}`}
                    onMouseEnter={() => setActiveShotKey(it.key)}
                    onFocus={() => setActiveShotKey(it.key)}
                    onBlur={() => setActiveShotKey(null)}
                    onClick={() =>
                      setPinnedShotKey((prev) => (prev === it.key ? null : it.key))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setPinnedShotKey((prev) => (prev === it.key ? null : it.key));
                      }
                    }}
                  />
                );
              })}
            </svg>

            {/* Inspector interactivo del tiro (hover o clic) */}
            {selectedItem && (
              <div
                key={selectedItem.key}
                className={`court-tooltip absolute bottom-2 left-2 right-2 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-md backdrop-blur-xs sm:bottom-3 sm:left-3 sm:right-3 ${
                  pinnedShotKey === selectedItem.key ? "pointer-events-auto" : "pointer-events-none"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 font-bold ${
                      selectedItem.shot.Anotado === 1 ? "text-teal-700" : "text-red-700"
                    }`}
                  >
                    <span
                      className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-extrabold text-white ${
                        selectedItem.shot.Anotado === 1 ? "bg-teal-700" : "bg-red-600"
                      }`}
                    >
                      {selectedItem.shot.Anotado === 1 ? "✓" : "×"}
                    </span>
                    {selectedItem.shot.Anotado === 1
                      ? `Convertido (+${shotPoints(selectedItem.shot)} pts)`
                      : "Errado"}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] tabular-nums text-slate-500">
                      {formatFecha(selectedItem.shot.Fecha)} · {periodLabel(Number(selectedItem.shot.Periodo) || 1)}
                    </span>
                    {pinnedShotKey === selectedItem.key && (
                      <button
                        type="button"
                        onClick={() => {
                          setPinnedShotKey(null);
                          setActiveShotKey(null);
                        }}
                        aria-label="Cerrar detalle del tiro"
                        className="rounded px-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-600">
                  <span className="font-semibold text-slate-800">{selectedItem.shot.Zona}</span>
                  <span className="font-mono tabular-nums">
                    {Number(selectedItem.shot.Dist_M || 0).toFixed(1)} m
                  </span>
                  {selectedItem.shot.Subtipo && (
                    <span className="capitalize text-slate-500">
                      {selectedItem.shot.Subtipo}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          <figcaption className="mt-2.5 flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-3 w-3 rounded-full border-2 border-white bg-teal-700 shadow-xs"
                aria-hidden="true"
              />
              Convertidos ({stats.made})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="font-mono text-sm font-black leading-none text-red-600" aria-hidden="true">
                ×
              </span>
              Errados ({stats.miss})
            </span>
            <span className="hidden text-[11px] text-slate-400 sm:inline">
              Pasá el mouse o hacé clic sobre un tiro para ver el detalle
            </span>
          </figcaption>
        </figure>

        {/* Desglose interactivo por las 5 zonas FIBA */}
        <div className="flex flex-col rounded-xl border border-[#DCE2EA] bg-white p-3.5">
          <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Desglose por zona
            </h3>
            <span className="text-[10px] text-slate-500">Hover para aislar tiros</span>
          </div>

          <ul className="divide-y divide-slate-100" onMouseLeave={() => setHoveredZone(null)}>
            {zoneBreakdown.length === 0 ? (
              <li className="py-6 text-center text-xs text-slate-500">
                No hay tiros para el filtro seleccionado.
              </li>
            ) : (
              zoneBreakdown.map((z) => {
                const fg = z.att > 0 ? (z.made / z.att) * 100 : 0;
                const pps = z.att > 0 ? z.pts / z.att : 0;
                const freq = filtered.length > 0 ? (z.att / filtered.length) * 100 : 0;
                const barRatio = z.att / maxZoneAtt;
                const isSelected = zona === z.zona;
                const isHovered = hoveredZone === z.zona;
                return (
                  <li key={z.zona}>
                    <button
                      type="button"
                      onMouseEnter={() => setHoveredZone(z.zona)}
                      onFocus={() => setHoveredZone(z.zona)}
                      onBlur={() => setHoveredZone(null)}
                      onClick={() =>
                        setZona((prev) => (prev === z.zona ? "TODAS" : z.zona))
                      }
                      aria-pressed={isSelected}
                      className={`w-full rounded-lg px-2 py-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] ${
                        isSelected
                          ? "bg-[#EBF1FB]"
                          : isHovered
                            ? "bg-slate-50"
                            : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-800">
                          {ZONE_SHORT[z.zona] ?? z.zona}
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-slate-900">
                          {fg.toFixed(1)}%{" "}
                          <span className="font-normal text-slate-500">
                            ({z.made}/{z.att})
                          </span>
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="bar-scale h-full origin-left rounded-full bg-teal-700"
                            style={{ transform: `scaleX(${Math.max(0.04, barRatio)})` }}
                          />
                        </div>
                        <span className="w-24 text-right font-mono text-[10px] tabular-nums text-slate-500">
                          {freq.toFixed(0)}% vol · {pps.toFixed(2)} PPS
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
