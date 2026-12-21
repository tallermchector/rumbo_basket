import { describe, expect, it } from "vitest";
import { getPartidos } from "@/lib/data";
import { num, sortFechaKey } from "@/lib/utils";
import {
  buildSimulationSnapshot,
  runMonteCarloFromSnapshot,
  simulatePartido,
} from "../simulator";

describe("Monte Carlo Simulator & Backtest estricto", () => {
  it("es determinista: misma semilla produce exactamente los mismos resultados", () => {
    const r1 = simulatePartido(2919707, { sims: 500, seed: 4242, form: "sea", homeAdv: 2.0 });
    const r2 = simulatePartido(2919707, { sims: 500, seed: 4242, form: "sea", homeAdv: 2.0 });

    expect(r1).not.toBeNull();
    expect(r2).not.toBeNull();
    expect(r1!.mode).toBe("future");
    expect(r1!.summary).toEqual(r2!.summary);
    expect(r1!.runs.slice(0, 15)).toEqual(r2!.runs.slice(0, 15));
    expect(r1!.players[0]?.pts).toEqual(r2!.players[0]?.pts);
  });

  it("excluye 2919731 y toda fecha >= 17.12 (cero fuga de datos en backtest)", () => {
    const snap = buildSimulationSnapshot(2919731);
    expect(snap).not.toBeNull();
    expect(snap!.mode).toBe("backtest");

    const targetKey = sortFechaKey("17.12");
    expect(snap!.targetFechaKey).toBe(targetKey);
    expect(snap!.preGameIds).not.toContain(2919731);

    const allPartidos = getPartidos();
    const byId = new Map(allPartidos.map((p) => [num(p.ID_Partido), p]));
    for (const id of snap!.preGameIds) {
      const g = byId.get(id);
      expect(g, `Partido ${id} debe existir en partidos.csv`).toBeDefined();
      expect(sortFechaKey(g!.Fecha)).toBeLessThan(targetKey);
    }

    // Ningún partido con fecha >= 17.12 puede estar incluido
    const leaked = allPartidos.filter(
      (p) => sortFechaKey(p.Fecha) >= targetKey && snap!.preGameIds.includes(num(p.ID_Partido))
    );
    expect(leaked).toHaveLength(0);
    expect(snap!.actual).not.toBeNull();
    expect(snap!.actual!.ptsLocal).toBeGreaterThan(0);
    expect(snap!.actual!.ptsVisitante).toBeGreaterThan(0);
  });

  it("probabilidades suman 100%, percentiles ordenados y evaluación real presente en backtest", () => {
    const snap = buildSimulationSnapshot(2919731)!;
    const res = runMonteCarloFromSnapshot(snap, { sims: 1000, seed: 2919731 });

    expect(res.runs).toHaveLength(1000);
    expect(res.summary.homeWinPct + res.summary.awayWinPct).toBeCloseTo(100, 1);

    for (const m of [res.summary.homePts, res.summary.awayPts, res.summary.margin, res.summary.total]) {
      expect(m.min).toBeLessThanOrEqual(m.p10);
      expect(m.p10).toBeLessThanOrEqual(m.p25);
      expect(m.p25).toBeLessThanOrEqual(m.median);
      expect(m.median).toBeLessThanOrEqual(m.p75);
      expect(m.p75).toBeLessThanOrEqual(m.p90);
      expect(m.p90).toBeLessThanOrEqual(m.max);
    }

    expect(res.actual).not.toBeNull();
    expect(res.evaluation).not.toBeNull();
    expect(typeof res.evaluation!.correctWinner).toBe("boolean");
    expect(res.evaluation!.teamMae).toBeGreaterThanOrEqual(0);
    expect(res.players.length).toBeGreaterThan(0);
    expect(res.players.some((p) => p.actual !== null)).toBe(true);
  });
});
