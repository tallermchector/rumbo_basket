# Contrato de Datos del Pipeline LUB 2026/2027 (para Next.js App Router)

Este documento describe exactamente qué archivos, columnas, tipos y reglas generan los 9 scripts Python del pipeline **`pipeline_lub_01_a_07`**, para que cualquier agente de IA pueda consumirlos directamente desde una aplicación **Next.js (App Router, TypeScript, Tailwind CSS)** sin necesidad de base de datos ni Playwright.

## 1. Flujo de ejecución y mapa de scripts

| Script | Rol | Entradas principales | Salidas generadas |
| :--- | :--- | :--- | :--- |
| `00_actualizar_fixture.py` | Actualiza el calendario oficial (`competitionId=48785`) fusionando partidos nuevos o finalizados sin duplicar por `ID_Partido`. | FIBA `competition/48785.json` (fallback HTML `fubb.org.uy/calendario`) | `partidos_lub_26_27.csv` |
| `00_ejecutar_todo.py` | Orquestador maestro en un solo comando (`00 → 01 → 02 → 03 → 04 [12 equipos] → 06 → 07`). | `partidos_lub_26_27.csv` y salidas previas | Ejecuta todo el pipeline y muestra resumen con tiempos |
| `01_descargar_base.py` | Descarga JSON de FIBA LiveStats (`data/{ID}/data.json`, caché en `raw_json/`) y calcula Four Factors, `ORtg`/`DRtg`/`NetRtg` y `Posesiones_Est` (fórmula Oliver). | `partidos_lub_26_27.csv` (`Estado == "Finalizado"`) | `salida_fubb/raw_json/{id}.json`, `partidos.csv`, `equipos_por_partido.csv`, `boxscore_jugadores.csv`, `shot_chart.csv`, `pbp.csv`, `lub_26_27_completo.xlsx` |
| `02_analitica_pbp.py` | Analítica Play-by-Play: stints de 5 jugadores (sin garbage time por defecto), duplas `Asistente → Anotador`, ATO, pérdidas de pelota viva, clutch y tiros asistidos. | `pbp.csv`, `boxscore_jugadores.csv`, `partidos.csv` | `salida_fubb/quintetos.csv`, `conexiones_asistencias.csv`, `tendencias_pbp_equipo.csv`, `tiros_asistidos_jugador.csv` |
| `03_zonificacion_tiros.py` | Convierte coordenadas `(X, Y)` de `0–100` a metros FIBA (`14×15 m`), clasifica en 5 zonas tácticas y cruza nombre completo de jugador. | `shot_chart.csv`, `boxscore_jugadores.csv` | `salida_fubb/shot_chart_zonas.csv`, `zonas_liga_benchmark.csv`, `zonas_por_equipo.csv`, `zonas_por_jugador.csv` |
| `04_reporte_scouting.py` | Genera fichas colectivas HTML (1 por equipo con `--equipo <EQ>` o `TODOS`) con rankings LUB, Four Factors, SVG de zonas, quintetos y rotación. | `equipos_por_partido.csv`, `tendencias_pbp_equipo.csv`, `zonas_por_equipo.csv`, `quintetos.csv`, `conexiones_asistencias.csv`, `boxscore_jugadores.csv` | `reportes_scouting/scouting_equipo_{slug}.html` |
| `05_ejecutar_pipeline.py` | Orquestador alternativo con flags (`--skip-download`, `--skip-reports`, `--simular <ID>`, `--perfiles`, `--descargar-fotos`, `--jugador-id`). | Mismos que `00_ejecutar_todo.py` | Ejecuta la secuencia `01 → 02 → 03 → 04 → 06 → 07` |
| `06_simulador_backtest.py` | Motor Monte Carlo reproducible (1.000 corridas por defecto). Si el partido ya se jugó, activa **modo `backtest` estricto sin fuga de datos** (excluye ese partido y fechas `>= target`). | `partidos.csv`, `equipos_por_partido.csv`, `boxscore_jugadores.csv`, `partidos_lub_26_27.csv` | `salida_fubb/simulaciones_{ID}.json`, `salida_fubb/simulaciones_{ID}.csv` |
| `07_descargar_perfiles_fubb.py` | Extrae biografía oficial y foto `img.player-face` (Genius Sports) desde `fubb.org.uy/jugador/{id}?competitionId=48785` (con fallback a Playwright si la lista se carga por JS). | `fubb.org.uy`, `salida_fubb/partidos.csv` | `salida_fubb/perfiles_jugadores_fubb.csv`, `salida_fubb/fotos_jugadores/*.png` |

---

## 2. Reglas críticas de lectura para Next.js (`src/lib/`)

1. **Codificación:** todos los CSV se escriben en **UTF-8 con BOM (`utf-8-sig`)**. Limpiar el BOM antes de parsear con `papaparse`.
2. **Columna `Fecha` siempre como `string`:** nunca permitir auto-tipado numérico (`dynamicTyping: false` para `Fecha`), porque `"19.10"` se convertiría en `19.1`.
3. **Ordenamiento cronológico (hemisferio sur):** convertir `DD.MM` asignando año `2026` si `mes >= 8` y `2027` si `mes < 8`.
4. **Sanciones administrativas oficiales FUBB en tabla de posiciones:** aplicar **`AGUADA: -2`** y **`LARRAÑAGA: -3`** sobre los puntos (`G * 2 + P * 1`) y mostrarlas con etiqueta visual + nota al pie.
5. **Cruce de jugadores (`Jugador + Equipo`):**
   * `boxscore_jugadores.csv`, `tiros_asistidos_jugador.csv`, `zonas_por_jugador.csv`, `quintetos.csv` y `conexiones_asistencias.csv` usan **nombre completo** (`Ja'heim Hudson`).
   * `shot_chart.csv` y `pbp.csv` usan **nombre abreviado** (`J. HUDSON`).
   * **Usar siempre `shot_chart_zonas.csv`**, que ya incluye la columna pre-resuelta `Jugador_Completo`.
   * Para cruzar con `perfiles_jugadores_fubb.csv`, normalizar acentos/mayúsculas por `Nombre + Equipo`.
6. **Coordenadas FIBA (`shot_chart_zonas.csv`):** `X` e `Y` están normalizadas en `0–100` sobre cancha completa (`28×15 m`). Para dibujar media cancha (`14×15 m`): si `X > 50`, espejar `xHalf = 100 - X` y `yHalf = 100 - Y`. El aro está a `1.575 m` de la línea de fondo.
7. **Seguridad de datos en simulaciones (`06_simulador_backtest.py`):** respetar `meta.modo` (`"future"` o `"backtest"`). En modo `"backtest"`, todos los promedios de `preGame` excluyen estrictamente el partido evaluado y fechas posteriores.

---

## 3. Esquema exacto de cada archivo de salida

### `partidos_lub_26_27.csv` (generado/actualizado por `00_actualizar_fixture.py`)

`Fecha` (string `DD.MM`), `Fase`, `ID_Partido`, `Local`, `Visitante`, `Resultado_o_Hora`, `Estado` (`Finalizado` | `Programado`), `Sede`, `URL_Partido`.

### `salida_fubb/partidos.csv` (`01_descargar_base.py`)

`ID_Partido`, `Fecha` (string), `Fase`, `Sede`, `Local`, `Cod_Local`, `PTS_Local`, `Visitante`, `Cod_Visitante`, `PTS_Visitante`, `DT_Local`, `DT_Visitante`, `Q1_Local`, `Q1_Visita`, `Q2_Local`, `Q2_Visita`, `Q3_Local`, `Q3_Visita`, `Q4_Local`, `Q4_Visita`, `OT_Local`, `OT_Visita`, `En_OT` (`0`|`1`), `Cambios_Liderazgo`, `Empates`, `Arbitro_1`, `Arbitro_2`, `Arbitro_3`, `URL_Partido`.

### `salida_fubb/equipos_por_partido.csv` (`01_descargar_base.py`) — 2 filas por partido

`ID_Partido`, `Fecha` (string), `Condicion` (`Local`|`Visitante`), `Equipo`, `Codigo`, `Rival`, `Gano` (`0`|`1`), `PTS`, `PTS_Rival`, `Dif`, `FGM`, `FGA`, `TC%`, `2PM`, `2PA`, `2P%`, `3PM`, `3PA`, `3P%`, `FTM`, `FTA`, `TL%`, `RO`, `RD`, `REB_Tot`, `REB_Equipo`, `AST`, `TOV`, `ROB`, `TAP`, `FP`, `FR`, `PTS_Pintura`, `PTS_Tras_Perdida`, `PTS_2da_Oportunidad`, `PTS_Contraataque`, `PTS_Banco`, `Max_Ventaja`, `Max_Racha`, `Min_Ganando`, `Posesiones_Est`, `eFG%`, `TS%`, `TOV%`, `ORB%`, `DRB%`, `FTr`, `3PAr`, `AST%`, `ORtg`, `DRtg`, `NetRtg`, `EFF`.

### `salida_fubb/boxscore_jugadores.csv` (`01_descargar_base.py`)

`ID_Partido`, `Fecha` (string), `Equipo`, `Rival`, `Condicion`, `Jugador` (nombre completo), `Camiseta`, `Posicion`, `Titular` (`0`|`1`), `MIN` (`MM:SS`), `PTS`, `FGM`, `FGA`, `TC%`, `2PM`, `2PA`, `2P%`, `3PM`, `3PA`, `3P%`, `FTM`, `FTA`, `TL%`, `RO`, `RD`, `REB`, `AST`, `TOV`, `ROB`, `TAP`, `TAP_Rec`, `FP`, `FR`, `PTS_Pintura`, `PTS_2da_Op`, `PTS_Contraataque`, `PlusMinus`, `EFF`, `eFG%`, `TS%`.

### `salida_fubb/shot_chart.csv` y `shot_chart_zonas.csv` (`01` y `03`)

* Base (`shot_chart.csv`): `ID_Partido`, `Fecha` (string), `Equipo`, `Jugador` (abreviado), `Camiseta`, `Periodo`, `Tipo` (`2pt`|`3pt`), `Subtipo`, `Anotado` (`0`|`1`), `X`, `Y`, `ActionNumber`.
* Enriquecido (`shot_chart_zonas.csv`): agrega **`Jugador_Completo`**, **`Zona`**, **`Dist_M`** y **`Puntos_Tiro`** (`0`, `2` o `3`).

Valores exactos de `Zona`:

* `Aro / Zona Restringida`
* `Pintura No Restringida`
* `Media Distancia`
* `Triple Esquina`
* `Triple Frontal / 45°`

### `salida_fubb/pbp.csv` (`01_descargar_base.py`)

`ID_Partido`, `Periodo`, `Reloj` (`MM:SS`), `Score_Local`, `Score_Visita`, `Ventaja`, `Equipo`, `Jugador` (abreviado), `Camiseta`, `Accion`, `Subtipo`, `Exito` (`0`|`1`), `Qualifiers` (lista separada por comas), `ActionNumber`.

### `salida_fubb/quintetos.csv` (`02_analitica_pbp.py`)

`Equipo`, `Quinteto` (5 nombres completos separados por `" | "`), `MIN`, `PTS_Favor`, `PTS_Contra`, `PlusMinus`, `ORtg`, `DRtg`, `NetRtg`, `DRB%`, `MIN_Clutch`, `PM_Clutch`. *(Sin garbage time de Q4 con `|Ventaja| > 20` por defecto; mínimo 3.0 min).*

### `salida_fubb/conexiones_asistencias.csv` (`02_analitica_pbp.py`)

`Equipo`, `Asistente`, `Anotador`, `Asistencias`, `2PT`, `3PT`.

### `salida_fubb/tendencias_pbp_equipo.csv` (`02_analitica_pbp.py`) — 1 fila por equipo

`Equipo`, `ATO_Posesiones`, `ATO_Puntos`, `ATO_PPP`, `TOV_Totales`, `TOV_Pelota_Viva`, `TOV_Viva%`, `Clutch_MIN`, `Clutch_PM`, `2P_Asist%`, `3P_Asist%`.

### `salida_fubb/tiros_asistidos_jugador.csv` (`02_analitica_pbp.py`)

`Equipo`, `Jugador`, `2P_Conv`, `2P_Asist`, `2P_Asist%`, `3P_Conv`, `3P_Asist`, `3P_Asist%`, `Tiros_GT_Excluidos`.

### `salida_fubb/zonas_liga_benchmark.csv` (`03_zonificacion_tiros.py`) — 5 filas

`Zona`, `Intentos`, `Convertidos`, `Puntos`, `Frec_Liga%`, `FG_Liga%`, `PPS_Liga`.

### `salida_fubb/zonas_por_equipo.csv` (`03_zonificacion_tiros.py`) — 60 filas (`12 × 5`)

`Equipo`, `Zona`, `Intentos`, `Convertidos`, `Puntos`, `Tot_Equipo`, `Frec_Liga%`, `FG_Liga%`, `PPS_Liga`, `Frec%`, `FG%`, `PPS`, `Dif_FG%_vs_LUB`.

### `salida_fubb/zonas_por_jugador.csv` (`03_zonificacion_tiros.py`)

`Equipo`, `Jugador`, `Zona`, `Intentos`, `Convertidos`, `Puntos`, `Tot_Jugador`, `Frec_Liga%`, `FG_Liga%`, `PPS_Liga`, `Frec%`, `FG%`, `PPS`, `Dif_FG%_vs_LUB`.

### `salida_fubb/simulaciones_{ID}.csv` (`06_simulador_backtest.py`) — 1 fila por corrida (1.000 filas)

`Sim`, `Local_PTS`, `Visita_PTS`, `Dif_Loc_Vis`, `Pace`, `OT`, `Loc_eFG`, `Vis_eFG`, `Loc_3P`, `Vis_3P`, `Loc_TOV`, `Vis_TOV`, `Loc_Pintura`, `Vis_Pintura`, `L_Q1`, `L_Q2`, `L_Q3`, `L_Q4`, `V_Q1`, `V_Q2`, `V_Q3`, `V_Q4`.

### `salida_fubb/simulaciones_{ID}.json` (`06_simulador_backtest.py`)

Estructura JSON lista para consumir desde Server Components o Route Handlers (`/api/simular/[partidoId]`):

* `meta`: `{ partidoId, fecha, modo ("future"|"backtest"), partidosEntrenamiento, simulaciones, semilla, localia, local, visitante, ligaOrtgPre }`
* `preGame`: `{ local, visitante }` con `pj, w, l, ortg, drtg, pace, efg, p3, tl, tovPct, orbPct, drbPct, ftr, paint, fb, ptst`
* `summary`: `{ localWins, visitaWins, localWinPct, visitaWinPct, otCount, closeCount, blowoutCount, localPts, visitaPts, total, marginLocVis, pace, localQAvg, visitaQAvg }` *(cada métrica de distribución incluye `mean, med, min, max, p10, p25, p75, p90`)*
* `players`: diccionario `{ [NombreJugador]: { pts, reb, ast, m3, tov, eff } }` con `mean, med, min, max, p10, p25, p75, p90` para los top 8 de cada equipo (`>= 2 PJ` previos)
* `realEvaluation`: `null` en modo `"future"`, o `{ realLocalPts, realVisitaPts, realMargin, realTotal, acertoGanador, errorLocal, errorVisita, errorMargen, errorTotal }` en modo `"backtest"`
* `games`: arreglo con las 1.000 corridas individuales (mismas claves que `simulaciones_{ID}.csv`)

### `salida_fubb/perfiles_jugadores_fubb.csv` (`07_descargar_perfiles_fubb.py`)

`ID_Jugador_FUBB`, `Competition_ID`, `Nombre`, `Equipo`, `Camiseta`, `Posicion`, `Fecha_Nacimiento`, `Nacionalidad`, `Altura`, `URL_Foto` (URL oficial Genius Sports `img.player-face`), `Foto_Local` (ruta en `salida_fubb/fotos_jugadores/`), `URL_Perfil`.

---

## 4. Mapeo recomendado de vistas en Next.js App Router

| Ruta Next.js | Archivos consumidos |
| :--- | :--- |
| `/` (Tablero LUB) | `partidos.csv`, `equipos_por_partido.csv`, `tendencias_pbp_equipo.csv`, `zonas_liga_benchmark.csv` |
| `/equipos/[slug]` (Scouting colectivo) | `equipos_por_partido.csv`, `tendencias_pbp_equipo.csv`, `zonas_por_equipo.csv`, `quintetos.csv`, `conexiones_asistencias.csv`, `boxscore_jugadores.csv`, `perfiles_jugadores_fubb.csv` |
| `/jugadores/[equipo]/[slug]` (Ficha Basketmática) | `boxscore_jugadores.csv`, `tiros_asistidos_jugador.csv`, `zonas_por_jugador.csv`, `shot_chart_zonas.csv`, `perfiles_jugadores_fubb.csv` (+ `fotos_jugadores/*.png`) |
| `/comparador` (Pre-partido espejo) | `equipos_por_partido.csv`, `tendencias_pbp_equipo.csv`, `zonas_por_equipo.csv`, `partidos.csv` |
| `/simulador` y `/simulador/[partidoId]` | `partidos_lub_26_27.csv`, `simulaciones_{ID}.json` / `simulaciones_{ID}.csv`, `equipos_por_partido.csv`, `boxscore_jugadores.csv` |