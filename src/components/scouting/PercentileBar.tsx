import type { PercentileTier } from "@/lib/analytics/formulas";

const TIER_STYLES: Record<PercentileTier, { bar: string; pill: string }> = {
  elite: {
    bar: "bg-[#0F766E]",
    pill: "bg-[#CCFBF1] text-[#0F766E]",
  },
  good: {
    bar: "bg-[#0369A1]",
    pill: "bg-[#E0F2FE] text-[#0369A1]",
  },
  mid: {
    bar: "bg-[#64748B]",
    pill: "bg-[#F1F5F9] text-[#475569]",
  },
  low: {
    bar: "bg-[#B45309]",
    pill: "bg-[#FEF3C7] text-[#B45309]",
  },
  poor: {
    bar: "bg-[#B91C1C]",
    pill: "bg-[#FEE2E2] text-[#B91C1C]",
  },
};

export function PercentileBar({
  valueLabel,
  percentile,
  tier,
  rankLabel,
  lowSample = false,
}: {
  valueLabel: string;
  percentile: number;
  tier: PercentileTier;
  rankLabel?: string;
  lowSample?: boolean;
}) {
  const styles = TIER_STYLES[tier];
  const pct = Math.max(0, Math.min(99, Math.round(percentile)));

  return (
    <div className={`flex items-center gap-2 ${lowSample ? "opacity-45" : ""}`}>
      <span className="w-12 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
        {valueLabel}
      </span>
      <span
        className="relative h-1.5 flex-1 min-w-[64px] overflow-hidden rounded-full bg-slate-200"
        aria-label={`Percentil ${pct}`}
      >
        <span className="absolute inset-y-0 left-1/2 z-10 w-px bg-slate-400/80" />
        <span
          className={`bar-scale block h-full w-full origin-left rounded-full ${styles.bar}`}
          style={{ transform: `scaleX(${Math.max(0.04, pct / 100)})` }}
        />
      </span>
      <span
        className={`inline-flex min-w-[34px] justify-center rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${styles.pill}`}
      >
        {rankLabel ?? `P${pct}`}
      </span>
    </div>
  );
}
