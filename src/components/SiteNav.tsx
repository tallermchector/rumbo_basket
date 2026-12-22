"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Printer, ShieldCheck, X } from "lucide-react";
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
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  function openDrawer() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    setOpen(true);
  }

  function closeDrawer() {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open) return;
    dialog.close();
    setOpen(false);
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => setOpen(false);
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, []);

  // Cierra el drawer al cambiar de ruta
  useEffect(() => {
    closeDrawer();
  }, [pathname]);

  return (
    <>
      {/* Navegación inline en escritorio (md+) */}
      <nav
        aria-label="Navegación principal"
        className="hidden items-center gap-1.5 text-sm font-medium text-slate-700 md:flex lg:gap-2"
      >
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] focus-visible:ring-offset-1 ${
                active
                  ? "nav-link-active"
                  : "text-slate-700 hover:bg-slate-100 hover:text-[#0F3578]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
        <div className="mx-1 h-5 w-px bg-slate-200" aria-hidden="true" />
        <Link
          href="/admin"
          aria-current={pathname.startsWith("/admin") ? "page" : undefined}
          className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] focus-visible:ring-offset-1 ${
            pathname.startsWith("/admin")
              ? "nav-link-active text-xs"
              : "text-slate-500 hover:bg-slate-100 hover:text-[#0F3578]"
          }`}
        >
          Admin
        </Link>
        <PrintButton />
      </nav>

      {/* Disparador compacto en móvil (< md) */}
      <div className="flex items-center gap-1.5 md:hidden">
        <button
          type="button"
          onClick={openDrawer}
          aria-label="Abrir menú de navegación"
          aria-expanded={open}
          aria-controls="mobile-nav-drawer"
          className="btn-press inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-800 hover:border-[#0F3578]/40 hover:text-[#0F3578] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Drawer móvil accesible con <dialog> nativo */}
      <dialog
        ref={dialogRef}
        id="mobile-nav-drawer"
        aria-label="Menú de navegación"
        className="nav-drawer no-print md:hidden"
        onClick={(e) => {
          if (e.target === dialogRef.current) closeDrawer();
        }}
      >
        <div className="nav-drawer-panel flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <img
                  src="/logos/rumbo-basket-horizontal-light.webp"
                  alt="Rumbo Basket"
                  width={120}
                  height={30}
                  className="h-7 w-auto object-contain"
                />
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Cerrar menú"
                className="btn-press inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Navegación móvil" className="mt-4 flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeDrawer}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[44px] items-center rounded-lg px-3.5 py-2.5 text-base font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] ${
                      active
                        ? "border-l-[3px] border-l-[#0F3578] bg-[#EBF1FB] font-semibold text-[#0F3578]"
                        : "text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="mt-6 space-y-2 border-t border-slate-200 pt-4">
            <Link
              href="/admin"
              onClick={closeDrawer}
              aria-current={pathname.startsWith("/admin") ? "page" : undefined}
              className={`flex min-h-[44px] items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] ${
                pathname.startsWith("/admin")
                  ? "bg-slate-200 font-semibold text-slate-900"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#0F3578]"
              }`}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Panel de administración
            </Link>
            <button
              type="button"
              onClick={() => {
                closeDrawer();
                setTimeout(() => window.print(), 120);
              }}
              className="btn-press flex min-h-[44px] w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:border-[#0F3578] hover:text-[#0F3578] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Exportar PDF A4
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
