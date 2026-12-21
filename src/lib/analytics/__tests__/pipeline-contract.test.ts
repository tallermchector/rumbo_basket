import { describe, expect, it } from "vitest";
import { loadPbpEventsFromCsv, resolveFixtureCsvPath } from "@/lib/csv/loader";
import { findPlayerProfile, getPerfilesJugadoresFubb } from "@/lib/data";
import { getPrecomputedSimulation } from "@/lib/analytics/simulator";
import { normalizePersonKey } from "@/lib/utils";

describe("pipeline contract (scripts/salida_fubb)", () => {
  it("normalizes player and team keys without accents or case sensitivity", () => {
    expect(normalizePersonKey("Martín Gómez", "PEÑAROL")).toBe("penarol::martin gomez");
    expect(normalizePersonKey("Ja'heim  Hudson", "Aguada")).toBe("aguada::jaheim hudson");
  });

  it("reads Score_Local and Score_Visita from pbp.csv without zeroing out scores", () => {
    const events = loadPbpEventsFromCsv();
    expect(events.length).toBeGreaterThan(0);
    const hasNonZeroScores = events.some((e) => e.scoreHome > 0 || e.scoreAway > 0);
    expect(hasNonZeroScores).toBe(true);
  });

  it("resolves partidos_lub_26_27.csv dynamically", () => {
    const fixturePath = resolveFixtureCsvPath();
    expect(fixturePath).toBeTruthy();
    expect(fixturePath).toContain("partidos_lub_26_27.csv");
  });

  it("loads perfiles_jugadores_fubb.csv and resolves local photos safely", () => {
    const perfiles = getPerfilesJugadoresFubb();
    expect(perfiles.length).toBeGreaterThan(0);
    const sample = perfiles[0];
    const match = findPlayerProfile(sample.Equipo, sample.Nombre);
    expect(match.profile).not.toBeNull();
    expect(match.profile?.ID_Jugador_FUBB).toBe(sample.ID_Jugador_FUBB);
  });

  it("loads precomputed simulaciones_{ID}.json when present and returns null otherwise", () => {
    const sim = getPrecomputedSimulation(2919707);
    expect(sim).not.toBeNull();
    expect(sim?.meta.partidoId).toBe("2919707");
    expect(sim?.games.length).toBeGreaterThan(0);

    expect(getPrecomputedSimulation(999999999)).toBeNull();
  });
});
