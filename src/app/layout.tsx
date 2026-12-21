import type { Metadata } from "next";
import Link from "next/link";
import { Barlow_Condensed, Inter, JetBrains_Mono } from "next/font/google";
import { SiteNav } from "@/components/SiteNav";
import { PageTransition } from "@/components/PageTransition";
import "./globals.css";

const display = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: {
    default: "Rumbo Basket — Analítica LUB 26/27",
    template: "%s | Rumbo Basket",
  },
  description:
    "Analítica avanzada, Four Factors, defensa por 5 zonas FIBA, On/Off, Shot Quality, simulador Monte Carlo y fichas individuales de la Liga Uruguaya de Básquetbol 2026/2027.",
  applicationName: "Rumbo Basket",
  openGraph: {
    title: "Rumbo Basket — Analítica LUB 26/27",
    description:
      "Scouting avanzado, eficiencia por zonas FIBA y simulador Monte Carlo para la Liga Uruguaya de Básquetbol 2026/2027.",
    type: "website",
    locale: "es_UY",
    siteName: "Rumbo Basket",
    images: [
      {
        url: "/logos/rumbo-basket-horizontal-dark.webp",
        width: 1344,
        height: 756,
        alt: "Rumbo Basket — Analítica LUB 26/27",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Rumbo Basket — Analítica LUB 26/27",
    description:
      "Scouting avanzado, eficiencia por zonas FIBA y simulador Monte Carlo para la LUB 2026/2027.",
    images: ["/logos/rumbo-basket-horizontal-dark.webp"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`${display.variable} ${inter.variable} ${mono.variable}`}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <a
          href="#main-content"
          className="no-print sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-[#0B1F3A] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-md focus:outline-none focus:ring-2 focus:ring-white"
        >
          Saltar al contenido principal
        </a>
        <header
          className="site-header sticky top-0 z-30 border-t-[3px] border-t-[#0B1F3A] border-b border-slate-200 bg-white/95 backdrop-blur"
          style={{ viewTransitionName: "persistent-nav" }}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <Link
              href="/"
              aria-label="Rumbo Basket — Inicio"
              className="flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] focus-visible:ring-offset-2"
            >
              <img
                src="/logos/rumbo-basket-horizontal-light.webp"
                alt="Rumbo Basket"
                className="h-8 w-auto object-contain sm:h-9"
              />
              <span className="hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 md:inline">
                LUB 26/27
              </span>
            </Link>
            <SiteNav />
          </div>
        </header>
        <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          <PageTransition>{children}</PageTransition>
        </main>
        <footer className="no-print mt-12 border-t border-slate-200 bg-[#0A1D37] text-slate-300">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-center gap-3">
              <img
                src="/logos/rumbo-basket-square-dark.webp"
                alt="RB"
                className="h-9 w-9 rounded-md object-contain"
              />
              <div>
                <div className="font-display text-lg font-extrabold leading-none tracking-tight text-white">
                  RUMBO <span className="text-[#3898EC]">BASKET</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Analítica avanzada · LUB 2026/2027 · Datos FIBA LiveStats
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-300">
              <Link href="/" className="hover:text-[#3898EC]">
                Tablero
              </Link>
              <Link href="/comparador" className="hover:text-[#3898EC]">
                Comparador
              </Link>
              <Link href="/simulador" className="hover:text-[#3898EC]">
                Simulador
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
