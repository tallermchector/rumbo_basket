import type { ArchetypeResult } from "@/lib/analytics/archetypes";

const TONE_MAP: Record<ArchetypeResult["tone"], string> = {
  primary: "border-[#0F3578]/25 bg-[#EFF6FF] text-[#0F3578]",
  teal: "border-[#0F766E]/25 bg-[#CCFBF1] text-[#0F766E]",
  sky: "border-[#0369A1]/25 bg-[#E0F2FE] text-[#0369A1]",
  amber: "border-[#B45309]/25 bg-[#FEF3C7] text-[#B45309]",
  slate: "border-slate-300 bg-slate-100 text-slate-600",
};

export function ArchetypeBadge({ archetype }: { archetype: ArchetypeResult }) {
  return (
    <span
      title={archetype.description}
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${TONE_MAP[archetype.tone]}`}
    >
      {archetype.label}
    </span>
  );
}
