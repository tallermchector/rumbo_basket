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
        {/* Media cancha FIBA interactiva sobre parquet real */}
        <svg
          viewBox="0 0 300 250"
          className="mx-auto w-full max-w-[300px] select-none rounded-lg"
          role="group"
          aria-label="Cancha FIBA interactiva con benchmark de tiro de la LUB"
        >
          <image
            href="/images/fiba-half-court.jpg"
            x="0"
            y="0"
            width="300"
            height="300"
            preserveAspectRatio="xMidYMid slice"
          />

          {/* Triple Frontal / 45° */}
          <rect
            x="10.5"
            y="12"
            width="279"
            height="236"
            fill={styles.top3.bg}
            fillOpacity={selectedZone === top3.Zona ? 0.68 : 0.3}
            stroke={styles.top3.stroke}
            strokeWidth="1.1"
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
            x="10.5"
            y="12"
            width="20"
            height="66"
            fill={styles.corner.bg}
            fillOpacity={selectedZone === corner.Zona ? 0.72 : 0.36}
            stroke={styles.corner.stroke}
            strokeWidth="1"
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
            x="269.5"
            y="12"
            width="20"
            height="66"
            fill={styles.corner.bg}
            fillOpacity={selectedZone === corner.Zona ? 0.72 : 0.36}
            stroke={styles.corner.stroke}
            strokeWidth="1"
            className="court-zone cursor-pointer"
            aria-hidden="true"
            onClick={() => setSelectedZone(corner.Zona)}
            onMouseEnter={() => setSelectedZone(corner.Zona)}
          />

          {/* Media Distancia */}
          <path
            d="M 30.5 12 L 30.5 78 A 120 112 0 0 0 269.5 78 L 269.5 12 Z"
            fill={styles.mid.bg}
            fillOpacity={selectedZone === mid.Zona ? 0.7 : 0.32}
            stroke={styles.mid.stroke}
            strokeWidth="1.1"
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
            x="104.5"
            y="12"
            width="91"
            height="112"
            fill={styles.paint.bg}
            fillOpacity={selectedZone === paint.Zona ? 0.74 : 0.38}
            stroke={styles.paint.stroke}
            strokeWidth="1.1"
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
            cy="43"
            r="26"
            fill={styles.aro.bg}
            fillOpacity={selectedZone === aro.Zona ? 0.8 : 0.44}
            stroke={styles.aro.stroke}
            strokeWidth="1.1"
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

          {/* Etiquetas sobre cancha */}
          <g textAnchor="middle" className="pointer-events-none font-mono">
            <text x="150" y="55" fontSize="10.5" fontWeight="800" fill={styles.aro.text}>
              {aro["FG_Liga%"].toFixed(0)}%
            </text>
            <text x="150" y="96" fontSize="11" fontWeight="800" fill={styles.paint.text}>
              {paint["FG_Liga%"].toFixed(1)}%
            </text>
            <text x="150" y="107" fontSize="7.4" fontWeight="600" fill={styles.paint.text} opacity="0.9">
              {paint.PPS_Liga.toFixed(2)} pps
            </text>
            <text x="68" y="106" fontSize="10" fontWeight="800" fill={styles.mid.text}>
              {mid["FG_Liga%"].toFixed(1)}%
            </text>
            <text x="68" y="117" fontSize="7" fontWeight="600" fill={styles.mid.text} opacity="0.9">
              {mid["Frec_Liga%"].toFixed(0)}% vol
            </text>
            <text x="20.5" y="45" fontSize="7.5" fontWeight="800" fill={styles.corner.text}>
              {corner["FG_Liga%"].toFixed(0)}%
            </text>
            <text x="279.5" y="45" fontSize="7.5" fontWeight="800" fill={styles.corner.text}>
              {corner["FG_Liga%"].toFixed(0)}%
            </text>
            <rect
              x="76"
              y="194"
              width="148"
              height="38"
              rx="6"
              fill={selectedZone === top3.Zona ? "#0F3578" : "#FFFFFF"}
              fillOpacity={selectedZone === top3.Zona ? 0.85 : 0.82}
            />
            <text x="150" y="211" fontSize="13" fontWeight="800" fill={styles.top3.text}>
              {top3["FG_Liga%"].toFixed(1)}%
            </text>
            <text x="150" y="224" fontSize="8" fontWeight="600" fill={styles.top3.text} opacity="0.92">
              {top3.PPS_Liga.toFixed(2)} PPS · {top3["Frec_Liga%"].toFixed(1)}% vol.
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
                  className={`w-full min-h-[44px] rounded-md px-2.5 py-2 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] ${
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
