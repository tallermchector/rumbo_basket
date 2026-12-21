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
      <svg viewBox="0 0 300 285" className="mx-auto w-full max-w-[340px] rounded-md" role="img" aria-label={title}>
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
          fillOpacity={cTop3.dashed ? 0.35 : 0.48}
          stroke="#475569"
          strokeWidth="0.8"
          strokeDasharray={cTop3.dashed ? "4 3" : undefined}
        />

        {/* Triple Esquina (izquierda y derecha) */}
        <rect
          x="10.5"
          y="12"
          width="20"
          height="66"
          fill={cCorner.fill}
          fillOpacity={cCorner.dashed ? 0.35 : 0.58}
          stroke="#475569"
          strokeWidth="0.8"
          strokeDasharray={cCorner.dashed ? "4 3" : undefined}
        />
        <rect
          x="269.5"
          y="12"
          width="20"
          height="66"
          fill={cCorner.fill}
          fillOpacity={cCorner.dashed ? 0.35 : 0.58}
          stroke="#475569"
          strokeWidth="0.8"
          strokeDasharray={cCorner.dashed ? "4 3" : undefined}
        />

        {/* Media Distancia (semicírculo 3P) */}
        <path
          d="M 30.5 12 L 30.5 78 A 120 112 0 0 0 269.5 78 L 269.5 12 Z"
          fill={cMid.fill}
          fillOpacity={cMid.dashed ? 0.35 : 0.56}
          stroke="#475569"
          strokeWidth="0.8"
          strokeDasharray={cMid.dashed ? "4 3" : undefined}
        />

        {/* Pintura No Restringida */}
        <rect
          x="104.5"
          y="12"
          width="91"
          height="112"
          fill={cPaint.fill}
          fillOpacity={cPaint.dashed ? 0.35 : 0.62}
          stroke="#475569"
          strokeWidth="0.8"
          strokeDasharray={cPaint.dashed ? "4 3" : undefined}
        />

        {/* Aro / Zona Restringida */}
        <circle
          cx="150"
          cy="43"
          r="26"
          fill={cAro.fill}
          fillOpacity={cAro.dashed ? 0.35 : 0.68}
          stroke="#475569"
          strokeWidth="0.8"
          strokeDasharray={cAro.dashed ? "4 3" : undefined}
        />

        {/* Labels con halo sutil para legibilidad sobre parquet */}
        <g textAnchor="middle" fontFamily="system-ui, sans-serif">
          <text x="150" y="54" fontSize="10.5" fontWeight="800" fill={cAro.text}>
            {aro.fgPct.toFixed(1)}%
          </text>
          <text x="150" y="64" fontSize="7.2" fontWeight="600" fill={cAro.text}>
            {fmtDiff(aro.diffVsLub)} · {aro.freqPct.toFixed(0)}%
          </text>

          <text x="150" y="96" fontSize="11" fontWeight="800" fill={cPaint.text}>
            {paint.fgPct.toFixed(1)}%
          </text>
          <text x="150" y="107" fontSize="7.5" fontWeight="600" fill={cPaint.text}>
            {fmtDiff(paint.diffVsLub)} · {paint.freqPct.toFixed(0)}%
          </text>

          <text x="68" y="108" fontSize="10" fontWeight="800" fill={cMid.text}>
            {mid.fgPct.toFixed(1)}%
          </text>
          <text x="68" y="118" fontSize="7.2" fontWeight="600" fill={cMid.text}>
            {fmtDiff(mid.diffVsLub)} · {mid.freqPct.toFixed(0)}%
          </text>

          <text x="20.5" y="45" fontSize="7.5" fontWeight="800" fill={cCorner.text}>
            {corner.fgPct.toFixed(0)}%
          </text>
          <text x="279.5" y="45" fontSize="7.5" fontWeight="800" fill={cCorner.text}>
            {corner.fgPct.toFixed(0)}%
          </text>

          <rect x="74" y="210" width="152" height="38" rx="6" fill="#FFFFFF" fillOpacity="0.82" />
          <text x="150" y="226" fontSize="13" fontWeight="800" fill={cTop3.text}>
            {top3.fgPct.toFixed(1)}%
          </text>
          <text x="150" y="240" fontSize="8.2" fontWeight="600" fill={cTop3.text}>
            {fmtDiff(top3.diffVsLub)} pp vs LUB · {top3.freqPct.toFixed(0)}% (n={top3.attempts})
          </text>
        </g>
      </svg>
    </figure>
  );
}
