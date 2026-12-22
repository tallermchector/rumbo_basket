import type { Metadata, Viewport } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import { Inter, JetBrains_Mono } from "next/font/google";
import { SiteNav } from "@/components/SiteNav";
import { PageTransition } from "@/components/PageTransition";
import "./globals.css";

const display = localFont({
  src: [
    { path: "./fonts/barlow-condensed-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/barlow-condensed-700.woff2", weight: "700", style: "normal" },
    { path: "./fonts/barlow-condensed-800.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-display",
  display: "swap",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f3f5f8",
};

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
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <a
          href="#main-content"
          className="no-print sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-[#0B1F3A] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-md focus:outline-none focus:ring-2 focus:ring-white"
        >
          Saltar al contenido principal
        </a>
        <header
          className="site-header safe-top-pad sticky top-0 z-30 border-t-[3px] border-t-[#0B1F3A] border-b border-slate-200 bg-white/95 backdrop-blur"
          style={{ viewTransitionName: "persistent-nav" }}
        >
          <div className="safe-x-pad mx-auto flex max-w-7xl items-center justify-between gap-3 py-2.5">
            <Link
              href="/"
              aria-label="Rumbo Basket — Inicio"
              className="flex min-w-0 shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] focus-visible:ring-offset-2"
            >
              <img
                src="/logos/rumbo-basket-horizontal-light.webp"
                alt="Rumbo Basket"
                width={144}
                height={36}
                className="h-8 w-auto object-contain sm:h-9"
                fetchPriority="high"
              />
              <span
                translate="no"
                className="hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 lg:inline"
              >
                LUB 26/27
              </span>
            </Link>
            <SiteNav />
          </div>
        </header>
        <main id="main-content" className="safe-x-pad mx-auto w-full max-w-7xl flex-1 py-5 sm:py-6">
          <PageTransition>{children}</PageTransition>
        </main>
        <footer className="no-print safe-bottom-pad mt-10 border-t border-slate-200 bg-[#0A1D37] text-slate-300">
          <div className="safe-x-pad mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 py-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <img
                src="/logos/rumbo-basket-square-dark.webp"
                alt=""
                width={36}
                height={36}
                loading="lazy"
                className="h-9 w-9 shrink-0 rounded-md object-contain"
              />
              <div>
                <div
                  translate="no"
                  className="font-display text-lg font-extrabold leading-none tracking-tight text-white"
                >
                  RUMBO <span className="text-[#3898EC]">BASKET</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Analítica avanzada de la Liga Uruguaya de Básquetbol 2026/2027
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-300">
              <Link href="/" className="rounded py-1 hover:text-[#3898EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3898EC]">
                Tablero
              </Link>
              <Link href="/comparador" className="rounded py-1 hover:text-[#3898EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3898EC]">
                Comparador
              </Link>
              <Link href="/simulador" className="rounded py-1 hover:text-[#3898EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3898EC]">
                Simulador
              </Link>
              <Link href="/admin" className="rounded py-1 text-slate-400 hover:text-[#3898EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3898EC]">
                Admin
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
