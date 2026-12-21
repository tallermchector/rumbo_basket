export const SANCIONES_LUB_26_27: Record<string, number> = {
  AGUADA: -2,
  "LARRAÑAGA": -3,
};

export function slugify(text: string): string {
  return String(text ?? "")
    .toLowerCase()
    .trim()
    .replaceAll("á", "a")
    .replaceAll("é", "e")
    .replaceAll("í", "i")
    .replaceAll("ó", "o")
    .replaceAll("ú", "u")
    .replaceAll("ñ", "n")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function parseMin(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const s = String(value).trim();
  if (!s) return 0;
  if (s.includes(":")) {
    const [m, sec] = s.split(":", 2);
    const mm = Number(m);
    const ss = Number(sec);
    if (Number.isFinite(mm) && Number.isFinite(ss)) return mm + ss / 60;
    return 0;
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Orden cronológico para temporada hemisferio sur (Oct -> Jun).
 * Mantiene Fecha siempre como string y corrige el caso '19.1' -> octubre ('19.10').
 */
export function sortFechaKey(fecha: string): number {
  const parts = String(fecha ?? "").trim().split(".");
  const d = Number(parts[0]) || 1;
  const rawM = parts[1] ?? "10";
  const m = rawM === "1" ? 10 : Number(rawM) || 10;
  const seasonMonth = m <= 7 ? m + 12 : m;
  return seasonMonth * 100 + d;
}

export function formatFecha(fecha: string): string {
  const parts = String(fecha ?? "").trim().split(".");
  const d = (parts[0] ?? "1").padStart(2, "0");
  const rawM = parts[1] ?? "10";
  const m = rawM === "1" ? "10" : rawM.padStart(2, "0");
  return `${d}/${m}`;
}

export function num(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Clave normalizada para cruzar nombres de jugadores entre CSVs
 * (ej. boxscore_jugadores.csv vs perfiles_jugadores_fubb.csv),
 * eliminando acentos, mayúsculas y espacios repetidos.
 */
export function normalizePersonKey(nombre: string, equipo?: string): string {
  const norm = (s: string) =>
    String(s ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/['’`]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const n = norm(nombre);
  return equipo ? `${norm(equipo)}::${n}` : n;
}
