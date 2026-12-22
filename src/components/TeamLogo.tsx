import { getTeamLogoUrl } from "@/lib/team-logos";

const SIZE_CLASSES = {
  xs: "h-4 w-4 text-[8px]",
  sm: "h-5 w-5 text-[9px]",
  md: "h-7 w-7 text-[10px]",
  lg: "h-10 w-10 text-xs",
  xl: "h-14 w-14 text-sm",
} as const;

const SIZE_PX = {
  xs: 16,
  sm: 20,
  md: 28,
  lg: 40,
  xl: 56,
} as const;

export function TeamLogo({
  team,
  slug,
  size = "sm",
  className = "",
  priority = false,
}: {
  team: string;
  slug?: string;
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
  priority?: boolean;
}) {
  const src = getTeamLogoUrl(slug || team);
  const sizeCls = SIZE_CLASSES[size];
  const px = SIZE_PX[size];

  if (src) {
    return (
      <img
        src={src}
        alt={`Escudo ${team}`}
        width={px}
        height={px}
        loading={priority ? "eager" : "lazy"}
        className={`${sizeCls} shrink-0 object-contain ${className}`}
      />
    );
  }

  const initials = team
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <span
      aria-hidden="true"
      className={`${sizeCls} inline-flex shrink-0 items-center justify-center rounded-full bg-slate-100 font-mono font-bold text-slate-600 ${className}`}
    >
      {initials || "RB"}
    </span>
  );
}
