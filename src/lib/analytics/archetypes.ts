/**
 * Capa 5: Arquetipos Tácticos Deterministas de Jugador + Perfiles Similares.
 * Paridad exacta con docs/referencia/skill/references/analitica_avanzada.md.
 */

export type ArchetypeId =
  | "developing"
  | "primary_creator"
  | "on_ball_scorer"
  | "stretch_big"
  | "rim_runner"
  | "catch_and_shoot"
  | "three_and_d"
  | "connector";

export interface ArchetypeResult {
  id: ArchetypeId;
  label: string;
  description: string;
  tone: "primary" | "teal" | "sky" | "amber" | "slate";
  validSample: boolean;
}

export interface ArchetypeInput {
  games: number;
  minTotal: number;
  position?: string;
  fga: number;
  fta: number;
  tov: number;
  ast: number;
  reb: number;
  orb: number;
  stl: number;
  p3a: number;
  paintFga: number; // Aro + Pintura No Restringida
  pctAssistedTotal: number; // 0..100
  pctAssisted3P: number; // 0..100
  deltaDrtgOnOff?: number | null;
}

const BIG_POSITION_RE = /\b(PF|C|4|5|F\/C|P|AP)\b/i;

/**
 * Orden estricto de prioridad (primer criterio cumplido):
 *   1. Creador Primario
 *   2. Anotador con Balón
 *   3. Stretch Big
 *   4. Interior Finalizador / Rim Runner
 *   5. Tirador Especialista (C&S)
 *   6. 3&D / Especialista Perimetral
 *   7. Conector / Rol Híbrido
 */
export function classifyPlayerArchetype(input: ArchetypeInput): ArchetypeResult {
  if (input.games < 5 || input.minTotal < 75) {
    return {
      id: "developing",
      label: "Muestra en desarrollo",
      description: `Requiere al menos 5 PJ y 75 min totales (actual: ${input.games} PJ, ${input.minTotal.toFixed(0)} min).`,
      tone: "slate",
      validSample: false,
    };
  }

  const m = input.minTotal;
  const usage40 = ((input.fga + 0.44 * input.fta + input.tov) / m) * 40;
  const ast40 = (input.ast / m) * 40;
  const reb40 = (input.reb / m) * 40;
  const orb40 = (input.orb / m) * 40;
  const stl40 = (input.stl / m) * 40;
  const p3ar = input.fga > 0 ? (input.p3a / input.fga) * 100 : 0;
  const pctPaint = input.fga > 0 ? (input.paintFga / input.fga) * 100 : 0;
  const isBigPos = BIG_POSITION_RE.test(input.position ?? "");

  if (ast40 >= 5.0 && (usage40 >= 16.0 || input.pctAssistedTotal <= 45)) {
    return {
      id: "primary_creator",
      label: "Creador Primario",
      description: "Inicia el ataque y genera ventajas con balón; definir cobertura de PnR (drop, hedge, blitz o cambio).",
      tone: "primary",
      validSample: true,
    };
  }

  if (usage40 >= 18.0 && input.pctAssistedTotal <= 50 && ast40 < 5.0) {
    return {
      id: "on_ball_scorer",
      label: "Anotador con Balón",
      description: "Finalizador autónomo de alto volumen; cargar ayudas en su mano hábil y negar aclarados.",
      tone: "amber",
      validSample: true,
    };
  }

  if ((reb40 >= 7.0 || isBigPos) && p3ar >= 30) {
    return {
      id: "stretch_big",
      label: "Stretch Big",
      description: "Abre la cancha desde el 4/5; no hundir al interno defensor en pick-and-pop.",
      tone: "sky",
      validSample: true,
    };
  }

  if (pctPaint >= 65 && p3ar < 15 && (reb40 >= 7.5 || orb40 >= 2.2)) {
    return {
      id: "rim_runner",
      label: "Interior Finalizador / Rim Runner",
      description: "Vive del aro, continuaciones y rebote ofensivo; bloquear rebote y cortar pase lob/pocket.",
      tone: "teal",
      validSample: true,
    };
  }

  if (p3ar >= 50 && (input.pctAssisted3P >= 75 || input.pctAssistedTotal >= 70)) {
    return {
      id: "catch_and_shoot",
      label: "Tirador Especialista (C&S)",
      description: "Amenaza de catch-and-shoot; no ayudar desde su esquina ni darle closeouts cortos.",
      tone: "sky",
      validSample: true,
    };
  }

  const goodDefense = stl40 >= 1.5 || (input.deltaDrtgOnOff !== null && input.deltaDrtgOnOff !== undefined && input.deltaDrtgOnOff <= -2.0);
  if (p3ar >= 35 && goodDefense && usage40 < 16.0) {
    return {
      id: "three_and_d",
      label: "3&D / Especialista Perimetral",
      description: "Complemento de espaciado y defensa en el punto de ataque; atacar en closeout si le falta bote.",
      tone: "teal",
      validSample: true,
    };
  }

  return {
    id: "connector",
    label: "Conector / Rol Híbrido",
    description: "Jugador de pegamento y lectura de ventajas secundarias; revisar su zona caliente individual.",
    tone: "slate",
    validSample: true,
  };
}

export interface PlayerSimilarityVector {
  team: string;
  player: string;
  games: number;
  minTotal: number;
  pts40: number;
  reb40: number;
  ast40: number;
  p3ar: number;
  ftr: number;
  tsPct: number;
  tovPct: number;
}

export interface SimilarPlayerMatch {
  team: string;
  player: string;
  distance: number;
  similarityPct: number;
}

const SIM_KEYS: Array<keyof Pick<PlayerSimilarityVector, "pts40" | "reb40" | "ast40" | "p3ar" | "ftr" | "tsPct" | "tovPct">> = [
  "pts40",
  "reb40",
  "ast40",
  "p3ar",
  "ftr",
  "tsPct",
  "tovPct",
];

/**
 * Distancia euclídea estandarizada (z-score) sobre PTS_40, REB_40, AST_40, 3PAr, FTr, TS%, TOV%.
 * Retorna array vacío si el jugador objetivo tiene PJ < 5.
 */
export function findSimilarPlayers(
  target: PlayerSimilarityVector,
  population: PlayerSimilarityVector[],
  topN = 3
): SimilarPlayerMatch[] {
  if (target.games < 5 || target.minTotal < 75) return [];

  const pool = population.filter((p) => p.games >= 5 && p.minTotal >= 75);
  if (pool.length < 2) return [];

  const stats: Record<string, { mean: number; std: number }> = {};
  for (const k of SIM_KEYS) {
    const vals = pool.map((p) => p[k]);
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
    stats[k] = { mean, std: Math.sqrt(variance) || 1 };
  }

  const scored: SimilarPlayerMatch[] = [];
  for (const p of pool) {
    if (p.team === target.team && p.player === target.player) continue;
    let sumSq = 0;
    for (const k of SIM_KEYS) {
      const zt = (target[k] - stats[k].mean) / stats[k].std;
      const zp = (p[k] - stats[k].mean) / stats[k].std;
      sumSq += (zt - zp) ** 2;
    }
    const distance = Math.sqrt(sumSq);
    const similarityPct = Math.max(0, Math.min(99, Math.round(100 / (1 + distance * 0.25))));
    scored.push({
      team: p.team,
      player: p.player,
      distance,
      similarityPct,
    });
  }

  return scored.sort((a, b) => a.distance - b.distance).slice(0, topN);
}
