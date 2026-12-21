/**
 * Utilidades de integridad del dominio LUB 2026/2027 (FUBB / FIBA LiveStats).
 * Paridad exacta con docs/referencia/scripts/lub_utils.py.
 */

export const SANCIONES_LUB_26_27: Record<string, number> = {
  AGUADA: -2,
  LARRAÑAGA: -3,
};

export const EQUIPOS_LUB_26_27 = [
  "AGUADA",
  "ATENAS",
  "BIGUA",
  "D SPORTING",
  "GOES",
  "HEBRAICA Y MACABI",
  "LARRAÑAGA",
  "MALVIN",
  "NACIONAL",
  "PEÑAROL",
  "UNION ATLETICA",
  "URUNDAY UNIVERSITARIO",
] as const;

export function parseMin(v: unknown): number {
  if (v === null || v === undefined) return 0;
  const s = String(v).trim();
  if (!s) return 0;
  if (s.includes(":")) {
    const [a, b] = s.split(":", 2);
    const min = Number(a);
    const sec = Number(b);
    if (!Number.isFinite(min) || !Number.isFinite(sec)) return 0;
    return min + sec / 60;
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

export function formatMin(dec: number): string {
  if (!Number.isFinite(dec) || dec <= 0) return "0:00";
  const m = Math.floor(dec);
  const s = Math.round((dec - m) * 60);
  if (s === 60) return `${m + 1}:00`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Ordena fechas DD.MM en hemisferio sur (Oct -> Jun).
 * - Corrige corrupción histórica de Excel: '19.1' (mes literal 1 dígito) -> mes 10.
 * - Ene-Jul (meses 01..07) suman +12 para ordenarse después de Diciembre (12).
 */
export function sortFechaKey(fechaStr: string): [number, number] {
  const parts = String(fechaStr ?? "").trim().split(".");
  const d = parts[0] && /^\d+$/.test(parts[0]) ? Number.parseInt(parts[0], 10) : 1;
  let m = 10;
  if (parts.length > 1 && /^\d+$/.test(parts[1])) {
    const rawM = parts[1];
    m = rawM === "1" ? 10 : Number.parseInt(rawM, 10);
  }
  const seasonMonth = m <= 7 ? m + 12 : m;
  return [seasonMonth, d];
}

export function sortFechaValue(fechaStr: string): number {
  const [sm, d] = sortFechaKey(fechaStr);
  return sm * 100 + d;
}

export function normalizeFechaStr(fechaStr: string): string {
  const parts = String(fechaStr ?? "").trim().split(".");
  if (parts.length < 2) return String(fechaStr ?? "").trim();
  const d = parts[0].padStart(2, "0");
  const rawM = parts[1];
  const m = rawM === "1" ? "10" : rawM.padStart(2, "0");
  return `${d}.${m}`;
}

export function slugify(text: string): string {
  return String(text ?? "")
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normLast(fullName: string): string {
  const parts = String(fullName ?? "").trim().toUpperCase().split(/\s+/);
  return parts.length > 0 ? parts[parts.length - 1] : "";
}

export function normInitial(name: string): string {
  const s = String(name ?? "").trim().toUpperCase();
  return s.length > 0 ? s[0] : "";
}

export function parseCamInt(cam: unknown): number {
  if (cam === null || cam === undefined) return -1;
  let s = String(cam).trim();
  if (s.endsWith(".0")) s = s.slice(0, -2);
  return /^\d+$/.test(s) ? Number.parseInt(s, 10) : -1;
}

export interface PlayerLookupEntry {
  team: string;
  fullName: string;
  jersey?: string | number | null;
}

export type PlayerLookupMap = Map<string, string>;

/**
 * Índice de 3 niveles para cruzar nombres abreviados ('J. HUDSON')
 * del PBP/Shot Chart al nombre completo del boxscore ('Ja\'heim Hudson').
 * Prioridad:
 *   1. (team, jerseyInt, lastName)
 *   2. (team, initial, lastName)
 *   3. (team, -1, lastName)
 */
export function buildPlayerLookup(players: PlayerLookupEntry[]): PlayerLookupMap {
  const lookup: PlayerLookupMap = new Map();
  for (const p of players) {
    const tm = String(p.team ?? "").trim();
    const full = String(p.fullName ?? "").trim();
    if (!tm || !full) continue;
    const last = normLast(full);
    const ini = normInitial(full);
    const c = parseCamInt(p.jersey);
    if (c >= 0) {
      lookup.set(`${tm}|CAM:${c}|${last}`, full);
    }
    if (ini) {
      lookup.set(`${tm}|INI:${ini}|${last}`, full);
    }
    lookup.set(`${tm}|ANY|${last}`, full);
  }
  return lookup;
}

export function resolveFullName(
  team: string,
  pbpPlayer: unknown,
  jersey: unknown,
  lookup: PlayerLookupMap
): string {
  const raw = pbpPlayer === null || pbpPlayer === undefined ? "" : String(pbpPlayer).trim();
  if (!raw) return "";
  const tm = String(team ?? "").trim();
  const last = normLast(raw);
  const ini = normInitial(raw);
  const c = parseCamInt(jersey);

  if (c >= 0) {
    const byCam = lookup.get(`${tm}|CAM:${c}|${last}`);
    if (byCam) return byCam;
  }
  if (ini) {
    const byIni = lookup.get(`${tm}|INI:${ini}|${last}`);
    if (byIni) return byIni;
  }
  const byLast = lookup.get(`${tm}|ANY|${last}`);
  if (byLast) return byLast;
  return raw;
}

export function safeNum(v: unknown, fallback = 0): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function roundTo(n: number, decimals = 1): number {
  if (!Number.isFinite(n)) return 0;
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}

export function fmtNum(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return n.toFixed(digits);
}

export function fmtSigned(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  const prefix = n > 0 ? "+" : "";
  return `${prefix}${n.toFixed(digits)}`;
}
