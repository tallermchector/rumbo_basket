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
    return { fill: "#F8FAFC", text: "#64748B", dashed: true };
  }
  const effectiveDiff = mode === "defense" ? -diff : diff;
  if (effectiveDiff >= 3.0) {
    return { fill: "#CCFBF1", text: "#0F766E", dashed: false };
  }
  if (effectiveDiff <= -3.0) {
    return { fill: "#FEE2E2", text: "#B91C1C", dashed: false };
  }
  return { fill: "#F1F5F9", text: "#334155", dashed: false };
}

/**
 * Media cancha FIBA 15m × 14m (SVG inline puro) con las 5 zonas tácticas coloreadas.
 * - mode="offense": verde/teal cuando FG% >= +3pp vs LUB.
 * - mode="defense": polaridad invertida (verde/teal cuando OPP_FG% <= -3pp vs LUB).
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
      <svg viewBox="0 0 300 280" className="mx-auto w-full max-w-[340px]" role="img" aria-label={title}>
        {/* Triple Frontal / 45° background */}
        <rect
          x="0"
          y="0"
          width="300"
          height="280"
          fill={cTop3.fill}
          stroke="#94A3B8"
          strokeWidth="1.4"
          strokeDasharray={cTop3.dashed ? "4 3" : undefined}
        />

        {/* Triple Esquina (izquierda y derecha) */}
        <rect
          x="0"
          y="0"
          width="24"
          height="62"
          fill={cCorner.fill}
          stroke="#94A3B8"
          strokeWidth="1.2"
          strokeDasharray={cCorner.dashed ? "4 3" : undefined}
        />
        <rect
          x="276"
          y="0"
          width="24"
          height="62"
          fill={cCorner.fill}
          stroke="#94A3B8"
          strokeWidth="1.2"
          strokeDasharray={cCorner.dashed ? "4 3" : undefined}
        />

        {/* Media Distancia (semicírculo 3P) */}
        <path
          d="M 24 0 L 24 62 A 135 135 0 0 0 276 62 L 276 0 Z"
          fill={cMid.fill}
          stroke="#94A3B8"
          strokeWidth="1.4"
          strokeDasharray={cMid.dashed ? "4 3" : undefined}
        />

        {/* Pintura No Restringida */}
        <rect
          x="101"
          y="0"
          width="98"
          height="116"
          fill={cPaint.fill}
          stroke="#94A3B8"
          strokeWidth="1.4"
          strokeDasharray={cPaint.dashed ? "4 3" : undefined}
        />

        {/* Aro / Zona Restringida */}
        <circle
          cx="150"
          cy="32"
          r="29"
          fill={cAro.fill}
          stroke="#94A3B8"
          strokeWidth="1.4"
          strokeDasharray={cAro.dashed ? "4 3" : undefined}
        />

        {/* Tablero y Aro */}
        <line x1="132" y1="24" x2="168" y2="24" stroke="#0F172A" strokeWidth="2.2" />
        <circle cx="150" cy="31.5" r="5" fill="none" stroke="#B91C1C" strokeWidth="1.8" />

        {/* Labels */}
        <g textAnchor="middle" fontFamily="system-ui, sans-serif">
          <text x="150" y="45" fontSize="11" fontWeight="700" fill={cAro.text}>
            {aro.fgPct.toFixed(1)}%
          </text>
          <text x="150" y="55" fontSize="7.5" fill={cAro.text}>
            {fmtDiff(aro.diffVsLub)} · {aro.freqPct.toFixed(0)}%
          </text>

          <text x="150" y="88" fontSize="11" fontWeight="700" fill={cPaint.text}>
            {paint.fgPct.toFixed(1)}%
          </text>
          <text x="150" y="99" fontSize="7.5" fill={cPaint.text}>
            {fmtDiff(paint.diffVsLub)} · {paint.freqPct.toFixed(0)}%
          </text>

          <text x="64" y="102" fontSize="10" fontWeight="700" fill={cMid.text}>
            {mid.fgPct.toFixed(1)}%
          </text>
          <text x="64" y="112" fontSize="7.2" fill={cMid.text}>
            {fmtDiff(mid.diffVsLub)} · {mid.freqPct.toFixed(0)}%
          </text>

          <text x="12" y="34" fontSize="7.5" fontWeight="700" fill={cCorner.text}>
            {corner.fgPct.toFixed(0)}%
          </text>
          <text x="288" y="34" fontSize="7.5" fontWeight="700" fill={cCorner.text}>
            {corner.fgPct.toFixed(0)}%
          </text>

          <text x="150" y="232" fontSize="13" fontWeight="700" fill={cTop3.text}>
            {top3.fgPct.toFixed(1)}%
          </text>
          <text x="150" y="246" fontSize="8.5" fill={cTop3.text}>
            {fmtDiff(top3.diffVsLub)} pp vs LUB · Frec {top3.freqPct.toFixed(0)}% (n={top3.attempts})
          </text>
        </g>
      </svg>
    </figure>
  );
}
