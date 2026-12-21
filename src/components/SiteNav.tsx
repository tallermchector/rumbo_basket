"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PrintButton } from "@/components/PrintButton";

const NAV_ITEMS = [
  { href: "/", label: "Tablero LUB", match: (p: string) => p === "/" },
  {
    href: "/#posiciones",
    label: "Equipos",
    match: (p: string) => p.startsWith("/equipos") || p.startsWith("/jugadores"),
  },
  {
    href: "/comparador",
    label: "Comparador",
    match: (p: string) => p.startsWith("/comparador"),
  },
  {
    href: "/simulador",
    label: "Simulador",
    match: (p: string) => p.startsWith("/simulador"),
  },
];

export function SiteNav() {
  const pathname = usePathname() || "/";

  return (
    <nav aria-label="Navegación principal" className="flex items-center gap-1.5 sm:gap-3 text-sm font-medium text-slate-700">
      {NAV_ITEMS.map((item) => {
        const active = item.match(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`relative rounded-md px-2 py-1 text-xs sm:text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] focus-visible:ring-offset-1 ${
              active
                ? "font-semibold text-[#0F3578] bg-[#EFF6FF]"
                : "text-slate-700 hover:bg-slate-100 hover:text-[#0F3578]"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
      <Link
        href="/admin"
        aria-current={pathname.startsWith("/admin") ? "page" : undefined}
        className={`rounded-md px-2 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] focus-visible:ring-offset-1 ${
          pathname.startsWith("/admin")
            ? "bg-slate-200 text-slate-900"
            : "text-slate-500 hover:bg-slate-100 hover:text-[#0F3578]"
        }`}
      >
        Admin
      </Link>
      <PrintButton />
    </nav>
  );
}
