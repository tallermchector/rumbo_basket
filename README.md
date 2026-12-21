# LUB Analytics (Next.js App Router + pnpm)

Aplicación web de analítica y scouting para la **Liga Uruguaya de Básquetbol (LUB) 2026/2027**, alimentada directamente por los 11 CSV procesados en `data/` (provenientes de `salida_fubb/` de `tallermchector/analizador_basket`).

## Inicio rápido con pnpm

```bash
pnpm install
pnpm dev
```

Abrí `http://localhost:3000`.

## Build de producción

```bash
pnpm build
pnpm start
```

## Rutas incluidas

- `/` — Tablero general LUB: posiciones con sanciones FUBB (`AGUADA: -2`, `LARRAÑAGA: -3`), Four Factors, `ORtg`/`DRtg`/`NetRtg`, `Pace`, `ATO_PPP` y `TOV_Viva%`.
- `/equipos/[slug]` — Scouting colectivo: rankings, Temporada vs. Últimos 5 PJ, 5 zonas FIBA vs. media LUB, quintetos filtrables, rotación y duplas `Asistente → Anotador`.
- `/jugadores/[equipo]/[slug]` — Ficha individual estilo Basketmática: promedios, últimos 5, Per-40, avanzadas, tiros asistidos vs. creados solos, récords, FODA automático, mapa de tiros FIBA interactivo y 3 perfiles similares.
- `/comparador` — Cruce pre-partido Equipo A vs. Equipo B (precargado `GOES` vs. `PEÑAROL`) con antecedente directo.
