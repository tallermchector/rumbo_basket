export function TacticalKeysBox({
  title = "Claves tácticas en 30 segundos",
  items,
  tone = "primary",
}: {
  title?: string;
  items: string[];
  tone?: "primary" | "rival";
}) {
  if (items.length === 0) return null;
  const borderColor = tone === "rival" ? "border-l-[#B91C1C]" : "border-l-[#0F3578]";

  return (
    <section
      className={`tactical rounded-lg border border-[#DCE2EA] border-l-4 ${borderColor} bg-[#F8FAFC] p-4`}
    >
      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">{title}</h2>
      <ul className="mt-2 space-y-1.5 text-sm text-[#334155]">
        {items.map((item, idx) => (
          <li key={idx} className="flex gap-2 leading-snug">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
