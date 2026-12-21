import fs from "node:fs";
import path from "node:path";
import { readCsvFile } from "./csv/loader";
import type {
  BoxscoreJugadorRow,
  ConexionAsistenciaRow,
  EquipoPartidoRow,
  PartidoRow,
  PerfilJugadorFubbRow,
  QuintetoRow,
  ShotChartZonaRow,
  TeamSummary,
  TendenciaPbpEquipoRow,
  TiroAsistidoJugadorRow,
  ZonaEquipoRow,
  ZonaJugadorRow,
  ZonaLigaBenchmarkRow,
} from "./types";
import {
  SANCIONES_LUB_26_27,
  normalizePersonKey,
  num,
  parseMin,
  slugify,
  sortFechaKey,
} from "./utils";

function readCsv<T>(filename: string): T[] {
  return readCsvFile<T>(filename);
}

export function getPartidos(): PartidoRow[] {
  return [...readCsv<PartidoRow>("partidos.csv")].sort(
    (a, b) => sortFechaKey(a.Fecha) - sortFechaKey(b.Fecha)
  );
}

export function getEquiposPartido(): EquipoPartidoRow[] {
  return readCsv<EquipoPartidoRow>("equipos_por_partido.csv");
}

export function getBoxscoreJugadores(): BoxscoreJugadorRow[] {
  return readCsv<BoxscoreJugadorRow>("boxscore_jugadores.csv");
}

export function getQuintetos(): QuintetoRow[] {
  return readCsv<QuintetoRow>("quintetos.csv");
}

export function getConexionesAsistencias(): ConexionAsistenciaRow[] {
  return readCsv<ConexionAsistenciaRow>("conexiones_asistencias.csv");
}

export function getTendenciasPbpEquipo(): TendenciaPbpEquipoRow[] {
  return readCsv<TendenciaPbpEquipoRow>("tendencias_pbp_equipo.csv");
}

export function getTirosAsistidosJugador(): TiroAsistidoJugadorRow[] {
  return readCsv<TiroAsistidoJugadorRow>("tiros_asistidos_jugador.csv");
}

export function getShotChartZonas(): ShotChartZonaRow[] {
  return readCsv<ShotChartZonaRow>("shot_chart_zonas.csv");
}

export function getZonasLigaBenchmark(): ZonaLigaBenchmarkRow[] {
  return readCsv<ZonaLigaBenchmarkRow>("zonas_liga_benchmark.csv");
}

export function getZonasPorEquipo(): ZonaEquipoRow[] {
  return readCsv<ZonaEquipoRow>("zonas_por_equipo.csv");
}

export function getZonasPorJugador(): ZonaJugadorRow[] {
  return readCsv<ZonaJugadorRow>("zonas_por_jugador.csv");
}

export function getPerfilesJugadoresFubb(): PerfilJugadorFubbRow[] {
  return readCsv<PerfilJugadorFubbRow>("perfiles_jugadores_fubb.csv");
}

/**
 * Resuelve la URL pública de la foto de un jugador priorizando copia local
 * en `public/fotos_jugadores/`, con fallback a la URL oficial de Genius Sports.
 */
export function resolvePlayerPhotoUrl(profile: PerfilJugadorFubbRow | null): string | null {
  if (!profile) return null;
  if (profile.Foto_Local) {
    const basename = path.basename(profile.Foto_Local.replace(/\\/g, "/"));
    if (basename && /^[a-zA-Z0-9._-]+$/.test(basename)) {
      const publicPath = path.join(process.cwd(), "public", "fotos_jugadores", basename);
      if (fs.existsSync(publicPath)) {
        return `/fotos_jugadores/${basename}`;
      }
    }
  }
  const remote = String(profile.URL_Foto ?? "").trim();
  if (remote.startsWith("https://") || remote.startsWith("http://")) {
    return remote;
  }
  return null;
}

export function findPlayerProfile(
  equipo: string,
  jugador: string
): { profile: PerfilJugadorFubbRow | null; photoUrl: string | null } {
  const perfiles = getPerfilesJugadoresFubb();
  if (perfiles.length === 0) return { profile: null, photoUrl: null };

  const teamPlayerKey = normalizePersonKey(jugador, equipo);
  const nameOnlyKey = normalizePersonKey(jugador);

  const exact = perfiles.find((p) => normalizePersonKey(p.Nombre, p.Equipo) === teamPlayerKey);
  const profile = exact ?? perfiles.find((p) => normalizePersonKey(p.Nombre) === nameOnlyKey) ?? null;

  return {
    profile,
    photoUrl: resolvePlayerPhotoUrl(profile),
  };
}

function assignRanks<T>(items: T[], getVal: (x: T) => number, asc = false): number[] {
  const indexed = items.map((x, i) => ({ i, v: getVal(x) }));
  indexed.sort((a, b) => (asc ? a.v - b.v : b.v - a.v));
  const ranks = new Array<number>(items.length).fill(1);
  for (let k = 0; k < indexed.length; k++) {
    if (k > 0 && indexed[k].v === indexed[k - 1].v) {
      ranks[indexed[k].i] = ranks[indexed[k - 1].i];
    } else {
      ranks[indexed[k].i] = k + 1;
    }
  }
  return ranks;
}

export function getTeamSummaries(): TeamSummary[] {
  const eq = getEquiposPartido();
  const tend = new Map(getTendenciasPbpEquipo().map((t) => [t.Equipo, t]));
  const byTeam = new Map<string, EquipoPartidoRow[]>();
  for (const r of eq) {
    const arr = byTeam.get(r.Equipo) ?? [];
    arr.push(r);
    byTeam.set(r.Equipo, arr);
  }

  const base: TeamSummary[] = [];
  for (const [equipo, rows] of byTeam.entries()) {
    const pj = rows.length;
    const pg = rows.reduce((s, r) => s + num(r.Gano), 0);
    const pp = pj - pg;
    const avg = (fn: (r: EquipoPartidoRow) => number) =>
      rows.reduce((s, r) => s + fn(r), 0) / Math.max(1, pj);
    const sancion = SANCIONES_LUB_26_27[equipo.toUpperCase()] ?? 0;
    const ptsDeportivos = pg * 2 + pp;
    const t = tend.get(equipo);

    base.push({
      equipo,
      slug: slugify(equipo),
      codigo: rows[0]?.Codigo ?? equipo.slice(0, 3),
      pj,
      pg,
      pp,
      ptsDeportivos,
      sancion,
      ptsTabla: ptsDeportivos + sancion,
      dif: rows.reduce((s, r) => s + num(r.Dif), 0),
      ptsF: avg((r) => num(r.PTS)),
      ptsC: avg((r) => num(r.PTS_Rival)),
      pace: avg((r) => num(r.Posesiones_Est)),
      ortg: avg((r) => num(r.ORtg)),
      drtg: avg((r) => num(r.DRtg)),
      netRtg: avg((r) => num(r.NetRtg)),
      efg: avg((r) => num(r["eFG%"])),
      tov: avg((r) => num(r["TOV%"])),
      orb: avg((r) => num(r["ORB%"])),
      drb: avg((r) => num(r["DRB%"])),
      ftr: avg((r) => num(r.FTr)),
      p3ar: avg((r) => num(r["3PAr"])),
      ast: avg((r) => num(r["AST%"])),
      atoPpp: num(t?.ATO_PPP),
      atoPos: num(t?.ATO_Posesiones),
      atoPts: num(t?.ATO_Puntos),
      tovVivaPct: num(t?.["TOV_Viva%"]),
      clutchMin: num(t?.Clutch_MIN),
      clutchPm: num(t?.Clutch_PM),
      rkOrtg: 1,
      rkDrtg: 1,
      rkNet: 1,
      rkEfg: 1,
      rkTov: 1,
      rkOrb: 1,
      rkDrb: 1,
      rkFtr: 1,
    });
  }

  const rOrtg = assignRanks(base, (x) => x.ortg, false);
  const rDrtg = assignRanks(base, (x) => x.drtg, true);
  const rNet = assignRanks(base, (x) => x.netRtg, false);
  const rEfg = assignRanks(base, (x) => x.efg, false);
  const rTov = assignRanks(base, (x) => x.tov, true);
  const rOrb = assignRanks(base, (x) => x.orb, false);
  const rDrb = assignRanks(base, (x) => x.drb, false);
  const rFtr = assignRanks(base, (x) => x.ftr, false);

  base.forEach((x, i) => {
    x.rkOrtg = rOrtg[i];
    x.rkDrtg = rDrtg[i];
    x.rkNet = rNet[i];
    x.rkEfg = rEfg[i];
    x.rkTov = rTov[i];
    x.rkOrb = rOrb[i];
    x.rkDrb = rDrb[i];
    x.rkFtr = rFtr[i];
  });

  return base.sort((a, b) => b.ptsTabla - a.ptsTabla || b.dif - a.dif);
}

export function getTeamDetail(slug: string) {
  const summaries = getTeamSummaries();
  const summary = summaries.find((t) => t.slug === slug);
  if (!summary) return null;

  const games = getEquiposPartido()
    .filter((r) => r.Equipo === summary.equipo)
    .sort((a, b) => sortFechaKey(a.Fecha) - sortFechaKey(b.Fecha));
  const last5 = games.slice(-5);
  const avg5 = (fn: (r: EquipoPartidoRow) => number) =>
    last5.reduce((s, r) => s + fn(r), 0) / Math.max(1, last5.length);

  const l5Summary = {
    n: last5.length,
    ortg: avg5((r) => num(r.ORtg)),
    drtg: avg5((r) => num(r.DRtg)),
    netRtg: avg5((r) => num(r.NetRtg)),
    efg: avg5((r) => num(r["eFG%"])),
    tov: avg5((r) => num(r["TOV%"])),
    orb: avg5((r) => num(r["ORB%"])),
    drb: avg5((r) => num(r["DRB%"])),
    ftr: avg5((r) => num(r.FTr)),
    p3ar: avg5((r) => num(r["3PAr"])),
    ast: avg5((r) => num(r["AST%"])),
    pace: avg5((r) => num(r.Posesiones_Est)),
  };

  const zones = getZonasPorEquipo()
    .filter((z) => z.Equipo === summary.equipo)
    .sort((a, b) => b.Intentos - a.Intentos);

  const lineups = getQuintetos()
    .filter((q) => q.Equipo === summary.equipo)
    .sort((a, b) => b.MIN - a.MIN);

  const assists = getConexionesAsistencias()
    .filter((a) => a.Equipo === summary.equipo)
    .sort((a, b) => b.Asistencias - a.Asistencias)
    .slice(0, 10);

  const box = getBoxscoreJugadores().filter(
    (r) => r.Equipo === summary.equipo && parseMin(r.MIN) > 0
  );
  const byPlayer = new Map<string, BoxscoreJugadorRow[]>();
  for (const r of box) {
    const arr = byPlayer.get(r.Jugador) ?? [];
    arr.push(r);
    byPlayer.set(r.Jugador, arr);
  }

  const roster = Array.from(byPlayer.entries())
    .map(([jugador, rows]) => {
      const pj = rows.length;
      const tmin = rows.reduce((s, r) => s + parseMin(r.MIN), 0);
      const pts = rows.reduce((s, r) => s + num(r.PTS), 0);
      const fga = rows.reduce((s, r) => s + num(r.FGA), 0);
      const fta = rows.reduce((s, r) => s + num(r.FTA), 0);
      const ts = fga + 0.44 * fta > 0 ? (pts / (2 * (fga + 0.44 * fta))) * 100 : 0;
      const lastRow = rows[rows.length - 1];
      const { profile, photoUrl } = findPlayerProfile(summary.equipo, jugador);
      return {
        jugador,
        slug: slugify(jugador),
        camiseta: num(lastRow?.Camiseta),
        posicion: lastRow?.Posicion || profile?.Posicion || "—",
        photoUrl,
        nacionalidad: profile?.Nacionalidad || "",
        altura: profile?.Altura || "",
        pj,
        min: tmin / pj,
        pts: pts / pj,
        reb: rows.reduce((s, r) => s + num(r.REB), 0) / pj,
        ast: rows.reduce((s, r) => s + num(r.AST), 0) / pj,
        eff: rows.reduce((s, r) => s + num(r.EFF), 0) / pj,
        ts,
        pm: rows.reduce((s, r) => s + num(r.PlusMinus), 0) / pj,
      };
    })
    .sort((a, b) => b.min - a.min);

  return { summary, l5Summary, games, zones, lineups, assists, roster };
}

interface LeagueFeatRow {
  jugador: string;
  equipo: string;
  slug: string;
  teamSlug: string;
  pts40: number;
  reb40: number;
  ast40: number;
  p3ar: number;
  ftr: number;
  ts: number;
  tovPct: number;
}

function getLeagueFeatures(): LeagueFeatRow[] {
  const box = getBoxscoreJugadores().filter((r) => parseMin(r.MIN) > 0);
  const map = new Map<string, BoxscoreJugadorRow[]>();
  for (const r of box) {
    const k = `${r.Equipo}__${r.Jugador}`;
    const arr = map.get(k) ?? [];
    arr.push(r);
    map.set(k, arr);
  }
  const out: LeagueFeatRow[] = [];
  for (const [, rows] of map.entries()) {
    if (rows.length < 5) continue;
    const tmin = rows.reduce((s, r) => s + parseMin(r.MIN), 0);
    if (tmin <= 0) continue;
    const pts = rows.reduce((s, r) => s + num(r.PTS), 0);
    const reb = rows.reduce((s, r) => s + num(r.REB), 0);
    const ast = rows.reduce((s, r) => s + num(r.AST), 0);
    const fga = rows.reduce((s, r) => s + num(r.FGA), 0);
    const p3a = rows.reduce((s, r) => s + num(r["3PA"]), 0);
    const fta = rows.reduce((s, r) => s + num(r.FTA), 0);
    const tov = rows.reduce((s, r) => s + num(r.TOV), 0);
    const denTs = 2 * (fga + 0.44 * fta);
    const denTov = fga + 0.44 * fta + tov;
    out.push({
      jugador: rows[0].Jugador,
      equipo: rows[0].Equipo,
      slug: slugify(rows[0].Jugador),
      teamSlug: slugify(rows[0].Equipo),
      pts40: (pts / tmin) * 40,
      reb40: (reb / tmin) * 40,
      ast40: (ast / tmin) * 40,
      p3ar: fga > 0 ? (p3a / fga) * 100 : 0,
      ftr: fga > 0 ? (fta / fga) * 100 : 0,
      ts: denTs > 0 ? (pts / denTs) * 100 : 0,
      tovPct: denTov > 0 ? (tov / denTov) * 100 : 0,
    });
  }
  return out;
}

export function getAllPlayerPaths(): Array<{ equipo: string; slug: string }> {
  const box = getBoxscoreJugadores().filter((r) => parseMin(r.MIN) > 0);
  const seen = new Set<string>();
  const out: Array<{ equipo: string; slug: string }> = [];
  for (const r of box) {
    const eq = slugify(r.Equipo);
    const sl = slugify(r.Jugador);
    const k = `${eq}/${sl}`;
    if (!seen.has(k)) {
      seen.add(k);
      out.push({ equipo: eq, slug: sl });
    }
  }
  return out;
}

export function getPlayerDetail(teamSlug: string, playerSlug: string) {
  const allBox = getBoxscoreJugadores().filter(
    (r) => slugify(r.Equipo) === teamSlug && slugify(r.Jugador) === playerSlug && parseMin(r.MIN) > 0
  );
  if (allBox.length === 0) return null;

  const rows = [...allBox].sort((a, b) => sortFechaKey(a.Fecha) - sortFechaKey(b.Fecha));
  const equipo = rows[0].Equipo;
  const jugador = rows[0].Jugador;
  const camiseta = num(rows[rows.length - 1].Camiseta);
  const posicion = rows[rows.length - 1].Posicion || "—";

  const pj = rows.length;
  const tmin = rows.reduce((s, r) => s + parseMin(r.MIN), 0);
  const pts = rows.reduce((s, r) => s + num(r.PTS), 0);
  const fgm = rows.reduce((s, r) => s + num(r.FGM), 0);
  const fga = rows.reduce((s, r) => s + num(r.FGA), 0);
  const p2m = rows.reduce((s, r) => s + num(r["2PM"]), 0);
  const p2a = rows.reduce((s, r) => s + num(r["2PA"]), 0);
  const p3m = rows.reduce((s, r) => s + num(r["3PM"]), 0);
  const p3a = rows.reduce((s, r) => s + num(r["3PA"]), 0);
  const ftm = rows.reduce((s, r) => s + num(r.FTM), 0);
  const fta = rows.reduce((s, r) => s + num(r.FTA), 0);
  const reb = rows.reduce((s, r) => s + num(r.REB), 0);
  const ast = rows.reduce((s, r) => s + num(r.AST), 0);
  const tov = rows.reduce((s, r) => s + num(r.TOV), 0);
  const rob = rows.reduce((s, r) => s + num(r.ROB), 0);
  const tap = rows.reduce((s, r) => s + num(r.TAP), 0);
  const eff = rows.reduce((s, r) => s + num(r.EFF), 0);
  const pmAvg = rows.reduce((s, r) => s + num(r.PlusMinus), 0) / pj;
  const ptsPintura = rows.reduce((s, r) => s + num(r.PTS_Pintura), 0);
  const pts2daOp = rows.reduce((s, r) => s + num(r.PTS_2da_Op), 0);
  const ptsContra = rows.reduce((s, r) => s + num(r.PTS_Contraataque), 0);
  const tapRec = rows.reduce((s, r) => s + num(r.TAP_Rec), 0);
  const { profile, photoUrl } = findPlayerProfile(equipo, jugador);

  const l5 = rows.slice(-5);
  const l5Min = l5.reduce((s, r) => s + parseMin(r.MIN), 0);
  const l5P2m = l5.reduce((s, r) => s + num(r["2PM"]), 0);
  const l5P2a = l5.reduce((s, r) => s + num(r["2PA"]), 0);
  const l5P3m = l5.reduce((s, r) => s + num(r["3PM"]), 0);
  const l5P3a = l5.reduce((s, r) => s + num(r["3PA"]), 0);
  const l5Ftm = l5.reduce((s, r) => s + num(r.FTM), 0);
  const l5Fta = l5.reduce((s, r) => s + num(r.FTA), 0);
  const l5Eff = l5.reduce((s, r) => s + num(r.EFF), 0) / Math.max(1, l5.length);

  const efg = fga > 0 ? ((fgm + 0.5 * p3m) / fga) * 100 : 0;
  const ts = fga + 0.44 * fta > 0 ? (pts / (2 * (fga + 0.44 * fta))) * 100 : 0;
  const ftr = fga > 0 ? (fta / fga) * 100 : 0;
  const p3ar = fga > 0 ? (p3a / fga) * 100 : 0;
  const tovPct = fga + 0.44 * fta + tov > 0 ? (tov / (fga + 0.44 * fta + tov)) * 100 : 0;
  const astBp = tov > 0 ? ast / tov : ast;
  const ppt = fga > 0 ? pts / fga : 0;

  // Match assisted shots & zones
  const assisted =
    getTirosAsistidosJugador().find((r) => r.Equipo === equipo && r.Jugador === jugador) ?? null;
  const zones = getZonasPorJugador()
    .filter((r) => r.Equipo === equipo && r.Jugador === jugador)
    .sort((a, b) => b.Intentos - a.Intentos);

  // Match shot_chart_zonas using Jugador_Completo first, fallback camiseta + last name
  const last = jugador.toUpperCase().split(/\s+/).pop() ?? "";
  const shots = getShotChartZonas().filter((s) => {
    if (s.Equipo !== equipo) return false;
    if (s.Jugador_Completo && s.Jugador_Completo === jugador) return true;
    const sLast = (s.Jugador || "").toUpperCase().split(/\s+/).pop() ?? "";
    return sLast === last && (!camiseta || num(s.Camiseta) === camiseta);
  });

  // Records
  const bestOf = (key: keyof BoxscoreJugadorRow) => {
    let best = rows[0];
    for (const r of rows) {
      if (num(r[key]) > num(best[key])) best = r;
    }
    return { val: num(best[key]), rival: best.Rival, fecha: best.Fecha };
  };
  const records = [
    { label: "Puntos", ...bestOf("PTS") },
    { label: "Triples convertidos", ...bestOf("3PM") },
    { label: "Rebotes", ...bestOf("REB") },
    { label: "Asistencias", ...bestOf("AST") },
    { label: "Recuperaciones", ...bestOf("ROB") },
    { label: "Tapones", ...bestOf("TAP") },
    { label: "Valoración (EFF)", ...bestOf("EFF") },
  ];

  // Automated SWOT grounded in real metrics
  const fort: string[] = [];
  const deb: string[] = [];
  const opo: string[] = [];
  const ame: string[] = [];
  if (ts >= 58) fort.push(`Alta eficiencia real de tiro (${ts.toFixed(1)}% TS% · ${ppt.toFixed(2)} PPT).`);
  else if (ts < 51) deb.push(`Eficiencia real baja (${ts.toFixed(1)}% TS% · ${ppt.toFixed(2)} PPT).`);
  if (p2a >= 15 && (p2m / p2a) * 100 >= 55) fort.push(`Sólida definición de 2 puntos (${((p2m / p2a) * 100).toFixed(1)}% en ${p2m}/${p2a}).`);
  if (p3a >= 20 && (p3m / p3a) * 100 >= 36) fort.push(`Amenaza exterior probada (${((p3m / p3a) * 100).toFixed(1)}% en ${p3m}/${p3a}).`);
  else if (p3a >= 15 && (p3m / p3a) * 100 < 30) {
    deb.push(`Bajo acierto exterior (${((p3m / p3a) * 100).toFixed(1)}% en ${p3m}/${p3a}).`);
    opo.push("Reducir intentos forzados de triple y atacar más el aro.");
  }
  if (tovPct <= 10) fort.push(`Excelente cuidado del balón (${tovPct.toFixed(1)}% TOV% · AST/BP ${astBp.toFixed(2)}).`);
  else if (tovPct >= 16) deb.push(`Tasa de pérdidas elevada (${tovPct.toFixed(1)}% TOV%).`);
  if (ast / pj >= 4) fort.push(`Generación de juego destacada (${(ast / pj).toFixed(1)} AST/PJ).`);
  if (reb / pj >= 6.5) fort.push(`Presencia fuerte en el rebote (${(reb / pj).toFixed(1)} REB/PJ).`);
  if (fta >= 15 && (ftm / fta) * 100 >= 80) fort.push(`Fiabilidad en libres (${((ftm / fta) * 100).toFixed(1)}%).`);
  else if (fta >= 15 && (ftm / fta) * 100 < 62) {
    deb.push(`Margen de mejora en libres (${((ftm / fta) * 100).toFixed(1)}%).`);
    opo.push("Capitalizar mejor los viajes a la línea para elevar su TS%.");
  }
  if (l5Eff >= eff / pj + 2.5) opo.push(`Forma en alza: ${l5Eff.toFixed(1)} EFF en los últimos 5 PJ vs. ${(eff / pj).toFixed(1)} de temporada.`);
  else if (l5Eff <= eff / pj - 2.5) ame.push(`Tendencia reciente a la baja: ${l5Eff.toFixed(1)} EFF en los últimos 5 PJ vs. ${(eff / pj).toFixed(1)}.`);
  if (p3a >= 15 && p3a < 50 && (p3m / p3a) * 100 >= 42) ame.push(`Muestra corta en triples (${p3a} intentos): posible regresión hacia la media.`);
  if (fort.length === 0) fort.push(`Aporte estable en rotación (${(eff / pj).toFixed(1)} EFF/PJ en ${(tmin / pj).toFixed(1)} min).`);
  if (deb.length === 0) deb.push("Sin debilidades críticas visibles en la muestra actual.");
  if (opo.length === 0) opo.push(`Sostener su ritmo de producción (${((pts / tmin) * 40).toFixed(1)} PTS/40 min) ante defensas cerradas.`);
  if (ame.length === 0) ame.push("Mantener eficacia frente a ayudas defensivas específicas.");

  // 3 similar players by z-score Euclidean distance
  const league = getLeagueFeatures();
  const me = league.find((x) => x.equipo === equipo && x.jugador === jugador);
  const similar: LeagueFeatRow[] = [];
  if (me) {
    const keys: Array<keyof LeagueFeatRow> = ["pts40", "reb40", "ast40", "p3ar", "ftr", "ts", "tovPct"];
    const means = keys.map((k) => league.reduce((s, r) => s + Number(r[k]), 0) / league.length);
    const stds = keys.map((k, idx) => {
      const variance =
        league.reduce((s, r) => s + (Number(r[k]) - means[idx]) ** 2, 0) / league.length;
      return Math.sqrt(variance) || 1;
    });
    const dist = (a: LeagueFeatRow, b: LeagueFeatRow) =>
      Math.sqrt(
        keys.reduce((s, k, idx) => s + ((Number(a[k]) - Number(b[k])) / stds[idx]) ** 2, 0)
      );
    similar.push(
      ...league
        .filter((x) => !(x.equipo === equipo && x.jugador === jugador))
        .sort((a, b) => dist(me, a) - dist(me, b))
        .slice(0, 3)
    );
  }

  return {
    equipo,
    teamSlug,
    jugador,
    camiseta,
    posicion: posicion !== "—" ? posicion : profile?.Posicion || "—",
    photoUrl,
    profile: profile
      ? {
          idFubb: profile.ID_Jugador_FUBB,
          fechaNacimiento: profile.Fecha_Nacimiento,
          nacionalidad: profile.Nacionalidad,
          altura: profile.Altura,
          urlPerfil: profile.URL_Perfil,
        }
      : null,
    pj,
    pmAvg,
    season: {
      min: tmin / pj,
      pts: pts / pj,
      p2Pct: p2a > 0 ? (p2m / p2a) * 100 : 0,
      p3Pct: p3a > 0 ? (p3m / p3a) * 100 : 0,
      tlPct: fta > 0 ? (ftm / fta) * 100 : 0,
      reb: reb / pj,
      ast: ast / pj,
      rob: rob / pj,
      tap: tap / pj,
      tov: tov / pj,
      eff: eff / pj,
      ptsPintura: ptsPintura / pj,
      pts2daOp: pts2daOp / pj,
      ptsContra: ptsContra / pj,
      tapRec: tapRec / pj,
      totals: { p2m, p2a, p3m, p3a, ftm, fta },
    },
    last5: {
      n: l5.length,
      min: l5Min / Math.max(1, l5.length),
      pts: l5.reduce((s, r) => s + num(r.PTS), 0) / Math.max(1, l5.length),
      p2Pct: l5P2a > 0 ? (l5P2m / l5P2a) * 100 : 0,
      p3Pct: l5P3a > 0 ? (l5P3m / l5P3a) * 100 : 0,
      tlPct: l5Fta > 0 ? (l5Ftm / l5Fta) * 100 : 0,
      reb: l5.reduce((s, r) => s + num(r.REB), 0) / Math.max(1, l5.length),
      ast: l5.reduce((s, r) => s + num(r.AST), 0) / Math.max(1, l5.length),
      rob: l5.reduce((s, r) => s + num(r.ROB), 0) / Math.max(1, l5.length),
      tap: l5.reduce((s, r) => s + num(r.TAP), 0) / Math.max(1, l5.length),
      tov: l5.reduce((s, r) => s + num(r.TOV), 0) / Math.max(1, l5.length),
      eff: l5Eff,
    },
    per40: {
      pts: (pts / tmin) * 40,
      reb: (reb / tmin) * 40,
      ast: (ast / tmin) * 40,
      rob: (rob / tmin) * 40,
      tap: (tap / tmin) * 40,
      tov: (tov / tmin) * 40,
      eff: (eff / tmin) * 40,
    },
    advanced: { efg, ts, ftr, p3ar, tovPct, astBp, ppt },
    assisted,
    zones,
    shots,
    records,
    swot: { fort, deb, opo, ame },
    similar,
  };
}
