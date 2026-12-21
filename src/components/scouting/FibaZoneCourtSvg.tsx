"use client";

import { useState } from "react";
import type { FibaZone } from "@/lib/analytics/zones";

export interface CourtZoneDatum {
  zone: FibaZone;
  fgPct: number;
  diffVsLub: number;
  freqPct: number;
  attempts: number;
}

function zoneColors(diff: number, attempts: number, minSample: number, mode: "offense" | "defense") {
  if (attempts < minSample) {
    return { fill: "#F8FAFC", text: "#475569", stroke: "#94A3B8", dashed: true };
  }
  const effectiveDiff = mode === "defense" ? -diff : diff;
  if (effectiveDiff >= 3.0) {
    return { fill: "#99F6E4", text: "#0F766E", stroke: "#0D9488", dashed: false };
  }
  if (effectiveDiff <= -3.0) {
    return { fill: "#FECACA", text: "#B91C1C", stroke: "#DC2626", dashed: false };
  }
  return { fill: "#E2E8F0", text: "#334155", stroke: "#64748B", dashed: false };
}

/**
 * Media cancha FIBA 15m × 14m interactiva (5 zonas tácticas coloreadas sobre parquet real).
 * - mode="offense": teal cuando FG% >= +3pp vs LUB.
 * - mode="defense": polaridad invertida (teal cuando OPP_FG% <= -3pp vs LUB).
 */
export function FibaZoneCourtSvg({
  zones,
  title,
  mode = "offense",
  minSample = 20,
}: {
  zones: CourtZoneDatum[];
  title: string;
  mode?: "offense" | "defense";
  minSample?: number;
}) {
  const [activeZone, setActiveZone] = useState<FibaZone | null>(null);

  const byZone = new Map(zones.map((z) => [z.zone, z]));
  const get = (z: FibaZone): CourtZoneDatum =>
    byZone.get(z) ?? { zone: z, fgPct: 0, diffVsLub: 0, freqPct: 0, attempts: 0 };

  const aro = get("Aro / Zona Restringida");
  const paint = get("Pintura No Restringida");
  const mid = get("Media Distancia");
  const corner = get("Triple Esquina");
  const top3 = get("Triple Frontal / 45°");

  const cAro = zoneColors(aro.diffVsLub, aro.attempts, minSample, mode);
  const cPaint = zoneColors(paint.diffVsLub, paint.attempts, minSample, mode);
  const cMid = zoneColors(mid.diffVsLub, mid.attempts, minSample, mode);
  const cCorner = zoneColors(corner.diffVsLub, corner.attempts, minSample, mode);
  const cTop3 = zoneColors(top3.diffVsLub, top3.attempts, minSample, mode);

  const fmtDiff = (d: number) => `${d > 0 ? "+" : ""}${d.toFixed(1)}`;
  const activeDatum = activeZone ? get(activeZone) : null;
  const zoneOpacity = (z: FibaZone, base: number) => {
    if (!activeZone) return base;
    return activeZone === z ? Math.min(0.84, base + 0.2) : 0.16;
  };
  const zoneStrokeW = (z: FibaZone) => (activeZone === z ? 2 : 0.9);

  const bindZone = (z: FibaZone) => ({
    className: "court-zone cursor-pointer focus-visible:outline-none",
    role: "button" as const,
    tabIndex: 0,
    "aria-label": `${z}: ${get(z).fgPct.toFixed(1)}% (${fmtDiff(get(z).diffVsLub)} pp vs LUB, n=${get(z).attempts})`,
    "aria-pressed": activeZone === z,
    onMouseEnter: () => setActiveZone(z),
    onFocus: () => setActiveZone(z),
    onBlur: () => setActiveZone(null),
    onClick: () => setActiveZone((prev) => (prev === z ? null : z)),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setActiveZone((prev) => (prev === z ? null : z));
      }
    },
  });

  return (
    <figure className="print-keep rounded-xl border border-[#DCE2EA] bg-white p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <figcaption className="text-xs font-bold uppercase tracking-wide text-slate-700">
          {title}
        </figcaption>
        <span className="text-[10px] font-medium text-slate-500">
          {mode === "defense" ? "Teal = buena defensa" : "Teal = ataque caliente"}
        </span>
      </div>

      <svg
        viewBox="0 0 300 285"
        className="mx-auto w-full max-w-[340px] select-none rounded-md"
        role="group"
        aria-label={title}
        onMouseLeave={() => setActiveZone(null)}
      >
        {/* Cancha parquet FIBA real de fondo */}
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
          height="268"
          fill={cTop3.fill}
          fillOpacity={zoneOpacity(top3.zone, cTop3.dashed ? 0.3 : 0.45)}
          stroke={cTop3.stroke}
          strokeWidth={zoneStrokeW(top3.zone)}
          strokeDasharray={cTop3.dashed ? "4 3" : undefined}
          {...bindZone(top3.zone)}
        />

        {/* Triple Esquina (izquierda y derecha) */}
        <rect
          x="10.5"
          y="12"
          width="20"
          height="66"
          fill={cCorner.fill}
          fillOpacity={zoneOpacity(corner.zone, cCorner.dashed ? 0.32 : 0.56)}
          stroke={cCorner.stroke}
          strokeWidth={zoneStrokeW(corner.zone)}
          strokeDasharray={cCorner.dashed ? "4 3" : undefined}
          {...bindZone(corner.zone)}
        />
        <rect
          x="269.5"
          y="12"
          width="20"
          height="66"
          fill={cCorner.fill}
          fillOpacity={zoneOpacity(corner.zone, cCorner.dashed ? 0.32 : 0.56)}
          stroke={cCorner.stroke}
          strokeWidth={zoneStrokeW(corner.zone)}
          strokeDasharray={cCorner.dashed ? "4 3" : undefined}
          aria-hidden="true"
          className="court-zone cursor-pointer"
          onMouseEnter={() => setActiveZone(corner.zone)}
          onClick={() => setActiveZone((prev) => (prev === corner.zone ? null : corner.zone))}
        />

        {/* Media Distancia (semicírculo 3P) */}
        <path
          d="M 30.5 12 L 30.5 78 A 120 112 0 0 0 269.5 78 L 269.5 12 Z"
          fill={cMid.fill}
          fillOpacity={zoneOpacity(mid.zone, cMid.dashed ? 0.32 : 0.54)}
          stroke={cMid.stroke}
          strokeWidth={zoneStrokeW(mid.zone)}
          strokeDasharray={cMid.dashed ? "4 3" : undefined}
          {...bindZone(mid.zone)}
        />

        {/* Pintura No Restringida */}
        <rect
          x="104.5"
          y="12"
          width="91"
          height="112"
          fill={cPaint.fill}
          fillOpacity={zoneOpacity(paint.zone, cPaint.dashed ? 0.34 : 0.6)}
          stroke={cPaint.stroke}
          strokeWidth={zoneStrokeW(paint.zone)}
          strokeDasharray={cPaint.dashed ? "4 3" : undefined}
          {...bindZone(paint.zone)}
        />

        {/* Aro / Zona Restringida */}
        <circle
          cx="150"
          cy="43"
          r="26"
          fill={cAro.fill}
          fillOpacity={zoneOpacity(aro.zone, cAro.dashed ? 0.35 : 0.66)}
          stroke={cAro.stroke}
          strokeWidth={zoneStrokeW(aro.zone)}
          strokeDasharray={cAro.dashed ? "4 3" : undefined}
          {...bindZone(aro.zone)}
        />

        {/* Labels con pill semitransparente para máxima legibilidad */}
        <g textAnchor="middle" className="pointer-events-none" fontFamily="system-ui, sans-serif">
          <rect x="128" y="45" width="44" height="22" rx="4" fill="#FFFFFF" fillOpacity="0.86" />
          <text x="150" y="55" fontSize="9.5" fontWeight="800" fill={cAro.text}>
            {aro.fgPct.toFixed(1)}%
          </text>
          <text x="150" y="64" fontSize="6.8" fontWeight="600" fill={cAro.text}>
            {fmtDiff(aro.diffVsLub)} pp
          </text>

          <rect x="123" y="84" width="54" height="25" rx="4" fill="#FFFFFF" fillOpacity="0.86" />
          <text x="150" y="96" fontSize="10.5" fontWeight="800" fill={cPaint.text}>
            {paint.fgPct.toFixed(1)}%
          </text>
          <text x="150" y="106" fontSize="7" fontWeight="600" fill={cPaint.text}>
            {fmtDiff(paint.diffVsLub)} · {paint.freqPct.toFixed(0)}%
          </text>

          <rect x="44" y="96" width="48" height="24" rx="4" fill="#FFFFFF" fillOpacity="0.86" />
          <text x="68" y="107" fontSize="9.5" fontWeight="800" fill={cMid.text}>
            {mid.fgPct.toFixed(1)}%
          </text>
          <text x="68" y="116" fontSize="6.8" fontWeight="600" fill={cMid.text}>
            {fmtDiff(mid.diffVsLub)} pp
          </text>

          <rect x="11.5" y="37" width="18" height="12" rx="2" fill="#FFFFFF" fillOpacity="0.86" />
          <text x="20.5" y="45.5" fontSize="6.8" fontWeight="800" fill={cCorner.text}>
            {corner.fgPct.toFixed(0)}%
          </text>
          <rect x="270.5" y="37" width="18" height="12" rx="2" fill="#FFFFFF" fillOpacity="0.86" />
          <text x="279.5" y="45.5" fontSize="6.8" fontWeight="800" fill={cCorner.text}>
            {corner.fgPct.toFixed(0)}%
          </text>

          <rect x="74" y="210" width="152" height="38" rx="6" fill="#FFFFFF" fillOpacity="0.88" />
          <text x="150" y="226" fontSize="13" fontWeight="800" fill={cTop3.text}>
            {top3.fgPct.toFixed(1)}%
          </text>
          <text x="150" y="240" fontSize="8" fontWeight="600" fill={cTop3.text}>
            {fmtDiff(top3.diffVsLub)} pp vs LUB · {top3.freqPct.toFixed(0)}% (n={top3.attempts})
          </text>
        </g>
      </svg>

      {/* Lectura interactiva de la zona enfocada */}
      <div
        aria-live="polite"
        className="mt-2 min-h-[38px] rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600"
      >
        {activeDatum ? (
          <div key={activeDatum.zone} className="court-tooltip flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">{activeDatum.zone}</span>
            <span className="font-mono tabular-nums text-slate-700">
              <strong>{activeDatum.fgPct.toFixed(1)}%</strong> ({fmtDiff(activeDatum.diffVsLub)} pp) ·{" "}
              {activeDatum.freqPct.toFixed(1)}% vol · n={activeDatum.attempts}
            </span>
          </div>
        ) : (
          <div className="flex h-[24px] items-center justify-between text-slate-400">
            <span>Pasá el mouse o tocá una zona para ver el detalle.</span>
            <span className="font-mono text-[10px]">mín. {minSample} tiros</span>
          </div>
        )}
      </div>
    </figure>
  );
}
