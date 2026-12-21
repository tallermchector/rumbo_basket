export function KpiDeltaCard({
  label,
  value,
  rankText,
  deltaText,
  deltaTone = "neutral",
  subText,
  icon: Icon,
}: {
  label: string;
  value: string;
  rankText?: string;
  deltaText?: string;
  deltaTone?: "good" | "bad" | "neutral";
  subText?: string;
  icon?: React.ElementType;
}) {
  const deltaClass =
    deltaTone === "good"
      ? "bg-[#CCFBF1] text-[#0F766E]"
      : deltaTone === "bad"
        ? "bg-[#FEE2E2] text-[#B91C1C]"
        : "bg-slate-100 text-slate-600";

  return (
    <div className="kpi hover-card rounded-xl border border-[#DCE2EA] bg-white p-3.5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#64748B]">
          {label}
        </span>
        {rankText && (
          <span className="font-mono text-[10px] font-medium tabular-nums text-slate-500">{rankText}</span>
        )}
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {Icon && <Icon className="h-4 w-4 text-[#64748B]" aria-hidden="true" />}
          <span className="font-mono text-2xl font-bold tracking-tight tabular-nums text-[#0F172A]">
            {value}
          </span>
        </div>
        {deltaText && (
          <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${deltaClass}`}>
            {deltaText}
          </span>
        )}
      </div>
      {subText && <p className="mt-1 text-[11px] text-[#64748B]">{subText}</p>}
    </div>
  );
}
