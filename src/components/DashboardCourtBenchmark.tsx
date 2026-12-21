"use client";

import { useState } from "react";
import type { ZonaLigaBenchmarkRow } from "@/lib/types";

const ZONE_SHORT: Record<string, string> = {
  "Aro / Zona Restringida": "Aro",
  "Pintura No Restringida": "Pintura",
  "Media Distancia": "Media dist.",
  "Triple Esquina": "Esquina 3P",
  "Triple Frontal / 45°": "Frontal / 45°",
};

function zoneFill(pps: number, active: boolean): { bg: string; text: string; stroke: string } {
  if (active) {
    return { bg: "#0F3578", text: "#FFFFFF", stroke: "#0B285C" };
  }
  if (pps >= 1.2) {
    return { bg: "#D7E6FB", text: "#0F3578", stroke: "#8CAEDB" };
  }
  if (pps >= 1.0) {
    return { bg: "#EBF1FB", text: "#1E3A6E", stroke: "#A8C0E0" };
  }
  return { bg: "#F1F5F9", text: "#334155", stroke: "#B8C4D4" };
}

export function DashboardCourtBenchmark({ zonas }: { zonas: ZonaLigaBenchmarkRow[] }) {
  const defaultZone =
    zonas.reduce<ZonaLigaBenchmarkRow | undefined>(
      (best, z) => (!best || z["Frec_Liga%"] > best["Frec_Liga%"] ? z : best),
      undefined
    )?.Zona ?? zonas[0]?.Zona ?? "";

  const [selectedZone, setSelectedZone] = useState<string>(defaultZone);
  const maxFreq = Math.max(...zonas.map((z) => z["Frec_Liga%"]), 1);
  const byZone = new Map(zonas.map((z) => [z.Zona, z]));
  const active = byZone.get(selectedZone) ?? zonas[0];

  const get = (name: string) =>
    byZone.get(name) ?? {
      Zona: name,
      Intentos: 0,
      Convertidos: 0,
      Puntos: 0,
      "Frec_Liga%": 0,
      "FG_Liga%": 0,
      PPS_Liga: 0,
    };

  const aro = get("Aro / Zona Restringida");
  const paint = get("Pintura No Restringida");
  const mid = get("Media Distancia");
  const corner = get("Triple Esquina");
  const top3 = get("Triple Frontal / 45°");

  const styles = {
    aro: zoneFill(aro.PPS_Liga, selectedZone === aro.Zona),
    paint: zoneFill(paint.PPS_Liga, selectedZone === paint.Zona),
    mid: zoneFill(mid.PPS_Liga, selectedZone === mid.Zona),
    corner: zoneFill(corner.PPS_Liga, selectedZone === corner.Zona),
    top3: zoneFill(top3.PPS_Liga, selectedZone === top3.Zona),
  };

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-[#DCE2EA] bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h2 className="font-display text-xl font-bold leading-tight tracking-tight text-slate-900">
            Mapa espacial de la liga
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Eficiencia y volumen de tiro en las 5 zonas FIBA. Seleccioná una zona para inspeccionarla.
          </p>
        </div>
        {active && (
          <div className="shrink-0 text-right">
            <div className="font-display text-2xl font-extrabold leading-none tabular-nums text-[#0F3578]">
              {active["FG_Liga%"].toFixed(1)}%
            </div>
            <div className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500">
              {active.PPS_Liga.toFixed(2)} PPS
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Media cancha FIBA interactiva */}
        <svg
          viewBox="0 0 300 245"
          className="mx-auto w-full max-w-[300px] select-none"
          role="group"
          aria-label="Cancha FIBA interactiva con benchmark de tiro de la LUB"
        >
          {/* Triple Frontal / 45° */}
          <rect
            x="1"
            y="1"
            width="298"
            height="243"
            rx="4"
            fill={styles.top3.bg}
            stroke={styles.top3.stroke}
            strokeWidth="1.5"
            className="court-zone cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label={`Triple Frontal / 45°: ${top3["FG_Liga%"].toFixed(1)}% TC, ${top3.PPS_Liga.toFixed(2)} PPS`}
            aria-pressed={selectedZone === top3.Zona}
            onClick={() => setSelectedZone(top3.Zona)}
            onMouseEnter={() => setSelectedZone(top3.Zona)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedZone(top3.Zona);
              }
            }}
          />

          {/* Triple Esquina */}
          <rect
            x="1"
            y="1"
            width="26"
            height="62"
            fill={styles.corner.bg}
            stroke={styles.corner.stroke}
            strokeWidth="1.2"
            className="court-zone cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label={`Triple Esquina: ${corner["FG_Liga%"].toFixed(1)}% TC, ${corner.PPS_Liga.toFixed(2)} PPS`}
            aria-pressed={selectedZone === corner.Zona}
            onClick={() => setSelectedZone(corner.Zona)}
            onMouseEnter={() => setSelectedZone(corner.Zona)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedZone(corner.Zona);
              }
            }}
          />
          <rect
            x="273"
            y="1"
            width="26"
            height="62"
            fill={styles.corner.bg}
            stroke={styles.corner.stroke}
            strokeWidth="1.2"
            className="court-zone cursor-pointer"
            aria-hidden="true"
            onClick={() => setSelectedZone(corner.Zona)}
            onMouseEnter={() => setSelectedZone(corner.Zona)}
          />

          {/* Media Distancia */}
          <path
            d="M 27 1 L 27 62 A 132 132 0 0 0 273 62 L 273 1 Z"
            fill={styles.mid.bg}
            stroke={styles.mid.stroke}
            strokeWidth="1.4"
            className="court-zone cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label={`Media Distancia: ${mid["FG_Liga%"].toFixed(1)}% TC, ${mid.PPS_Liga.toFixed(2)} PPS`}
            aria-pressed={selectedZone === mid.Zona}
            onClick={() => setSelectedZone(mid.Zona)}
            onMouseEnter={() => setSelectedZone(mid.Zona)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedZone(mid.Zona);
              }
            }}
          />

          {/* Pintura No Restringida */}
          <rect
            x="101"
            y="1"
            width="98"
            height="112"
            fill={styles.paint.bg}
            stroke={styles.paint.stroke}
            strokeWidth="1.4"
            className="court-zone cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label={`Pintura No Restringida: ${paint["FG_Liga%"].toFixed(1)}% TC, ${paint.PPS_Liga.toFixed(2)} PPS`}
            aria-pressed={selectedZone === paint.Zona}
            onClick={() => setSelectedZone(paint.Zona)}
            onMouseEnter={() => setSelectedZone(paint.Zona)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedZone(paint.Zona);
              }
            }}
          />

          {/* Aro / Zona Restringida */}
          <circle
            cx="150"
            cy="32"
            r="28"
            fill={styles.aro.bg}
            stroke={styles.aro.stroke}
            strokeWidth="1.4"
            className="court-zone cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label={`Aro / Zona Restringida: ${aro["FG_Liga%"].toFixed(1)}% TC, ${aro.PPS_Liga.toFixed(2)} PPS`}
            aria-pressed={selectedZone === aro.Zona}
            onClick={() => setSelectedZone(aro.Zona)}
            onMouseEnter={() => setSelectedZone(aro.Zona)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedZone(aro.Zona);
              }
            }}
          />

          {/* Tablero y aro */}
          <line x1="132" y1="21" x2="168" y2="21" stroke={selectedZone === aro.Zona ? "#FFFFFF" : "#0F172A"} strokeWidth="2.2" className="pointer-events-none" />
          <circle cx="150" cy="28" r="4.5" fill="none" stroke={selectedZone === aro.Zona ? "#FDE047" : "#B91C1C"} strokeWidth="1.8" className="pointer-events-none" />

          {/* Etiquetas sobre cancha */}
          <g textAnchor="middle" className="pointer-events-none font-mono">
            <text x="150" y="45" fontSize="10.5" fontWeight="700" fill={styles.aro.text}>
              {aro["FG_Liga%"].toFixed(0)}%
            </text>
            <text x="150" y="88" fontSize="11" fontWeight="700" fill={styles.paint.text}>
              {paint["FG_Liga%"].toFixed(1)}%
            </text>
            <text x="150" y="100" fontSize="7.5" fill={styles.paint.text} opacity="0.85">
              {paint.PPS_Liga.toFixed(2)} pps
            </text>
            <text x="64" y="100" fontSize="10" fontWeight="700" fill={styles.mid.text}>
              {mid["FG_Liga%"].toFixed(1)}%
            </text>
            <text x="64" y="111" fontSize="7" fill={styles.mid.text} opacity="0.85">
              {mid["Frec_Liga%"].toFixed(0)}% vol
            </text>
            <text x="14" y="37" fontSize="7.5" fontWeight="700" fill={styles.corner.text}>
              {corner["FG_Liga%"].toFixed(0)}%
            </text>
            <text x="286" y="37" fontSize="7.5" fontWeight="700" fill={styles.corner.text}>
              {corner["FG_Liga%"].toFixed(0)}%
            </text>
            <text x="150" y="210" fontSize="13" fontWeight="700" fill={styles.top3.text}>
              {top3["FG_Liga%"].toFixed(1)}%
            </text>
            <text x="150" y="224" fontSize="8.5" fill={styles.top3.text} opacity="0.9">
              {top3.PPS_Liga.toFixed(2)} PPS · {top3["Frec_Liga%"].toFixed(1)}% del volumen
            </text>
          </g>
        </svg>

        {/* Lista interactiva de las 5 zonas */}
        <ul className="divide-y divide-slate-100" aria-label="Benchmark por zona de tiro">
          {zonas.map((z) => {
            const isSelected = z.Zona === selectedZone;
            const ratio = Math.max(0.06, Math.min(1, z["Frec_Liga%"] / maxFreq));
            return (
              <li key={z.Zona}>
                <button
                  type="button"
                  onClick={() => setSelectedZone(z.Zona)}
                  onMouseEnter={() => setSelectedZone(z.Zona)}
                  onFocus={() => setSelectedZone(z.Zona)}
                  aria-pressed={isSelected}
                  className={`w-full rounded-md px-2.5 py-2 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] ${
                    isSelected ? "bg-[#EBF1FB]" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className={`text-xs font-semibold ${isSelected ? "text-[#0F3578]" : "text-slate-800"}`}>
                      {ZONE_SHORT[z.Zona] ?? z.Zona}
                    </span>
                    <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                      {z["FG_Liga%"].toFixed(1)}%
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                      <div
                        className={`bar-scale h-full w-full origin-left rounded-full ${
                          isSelected ? "bg-[#0F3578]" : "bg-slate-400/70"
                        }`}
                        style={{ transform: `scaleX(${ratio})` }}
                      />
                    </div>
                    <span className="shrink-0 font-mono text-[10px] tabular-nums text-slate-500">
                      {z["Frec_Liga%"].toFixed(0)}% vol · {z.PPS_Liga.toFixed(2)} pps
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
