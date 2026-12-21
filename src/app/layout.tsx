import type { Metadata } from "next";
import Link from "next/link";
import { Inter, JetBrains_Mono } from "next/font/google";
import { SiteNav } from "@/components/SiteNav";
import { PageTransition } from "@/components/PageTransition";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "LUB 26/27 Analytics — Scouting FUBB",
  description:
    "Analítica avanzada, Four Factors, defensa por 5 zonas FIBA, On/Off, Shot Quality, arquetipos y fichas individuales de la Liga Uruguaya de Básquetbol 2026/2027.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`${inter.variable} ${mono.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <a
          href="#main-content"
          className="no-print sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-[#0F3578] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-md focus:outline-none focus:ring-2 focus:ring-white"
        >
          Saltar al contenido principal
        </a>
        <header
          className="site-header sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur"
          style={{ viewTransitionName: "persistent-nav" }}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] focus-visible:ring-offset-2"
            >
              <span
                className="inline-block h-3.5 w-3.5 rounded-sm bg-[#0F3578]"
                aria-hidden="true"
              />
              <span className="text-base font-bold tracking-tight text-slate-900" translate="no">
                LUB <span className="text-[#0F3578]">Analytics</span>
              </span>
              <span className="hidden rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600 sm:inline">
                2026/27
              </span>
            </Link>
            <SiteNav />
          </div>
        </header>
        <main id="main-content" className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <PageTransition>{children}</PageTransition>
        </main>
      </body>
    </html>
  );
}
