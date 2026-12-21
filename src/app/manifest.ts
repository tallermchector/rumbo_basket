import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rumbo Basket — Analítica LUB 26/27",
    short_name: "Rumbo Basket",
    description:
      "Analítica avanzada, Four Factors, scouting por zonas FIBA, simulador Monte Carlo y fichas individuales de la Liga Uruguaya de Básquetbol 2026/2027.",
    start_url: "/",
    display: "standalone",
    background_color: "#F3F5F8",
    theme_color: "#0A1D37",
    icons: [
      {
        src: "/logos/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/logos/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
