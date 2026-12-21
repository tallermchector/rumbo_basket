import { describe, expect, it } from "vitest";
import {
  analyzeSingleGamePbp,
  buildPlayerLookup,
  calcDrtg,
  calcEfgPct,
  calcGamePossessionsEst,
  calcOrbPct,
  calcOrtg,
  classifyPlayerArchetype,
  classifyShotZone,
  computePercentile,
  computeShotQuality,
  findSimilarPlayers,
  isGarbageTime,
  resolveFullName,
  sortFechaKey,
  sortFechaValue,
  type ZoneBenchmark,
} from "../index";

const LUB_BENCHMARK_GOLDEN: ZoneBenchmark[] = [
  { zone: "Aro / Zona Restringida", attempts: 3198, made: 2013, points: 4026, freqPct: 32.1, fgPct: 62.9, pps: 1.26 },
  { zone: "Pintura No Restringida", attempts: 1736, made: 694, points: 1388, freqPct: 17.4, fgPct: 40.0, pps: 0.8 },
  { zone: "Media Distancia", attempts: 974, made: 310, points: 620, freqPct: 9.8, fgPct: 31.8, pps: 0.64 },
  { zone: "Triple Esquina", attempts: 778, made: 270, points: 810, freqPct: 7.8, fgPct: 34.7, pps: 1.04 },
  { zone: "Triple Frontal / 45°", attempts: 3269, made: 1068, points: 3204, freqPct: 32.8, fgPct: 32.7, pps: 0.98 },
];

describe("Golden Fixture: Partido 2919661 (BIGUA 92 - 86 HEBRAICA Y MACABI)", () => {
  it("calculates exact Oliver possessions, ORtg, DRtg, NetRtg, eFG% and ORB%", () => {
    const bigua = { pts: 92, fgm: 32, fga: 73, p3m: 7, fta: 22, orb: 15, drb: 29, tov: 6 };
    const hebraica = { pts: 86, fgm: 33, fga: 77, p3m: 8, fta: 17, orb: 17, drb: 25, tov: 5 };

    const poss = calcGamePossessionsEst(bigua, hebraica);
    expect(poss).toBeCloseTo(72.15, 1);

    const ortg = calcOrtg(bigua.pts, poss);
    const drtg = calcDrtg(hebraica.pts, poss);
    const netRtg = ortg - drtg;
    const efg = calcEfgPct(bigua.fgm, bigua.p3m, bigua.fga);
    const orbPct = calcOrbPct(bigua.orb, hebraica.drb);

    expect(ortg).toBeCloseTo(127.51, 1);
    expect(drtg).toBeCloseTo(119.2, 1);
    expect(netRtg).toBeCloseTo(8.31, 1);
    expect(efg).toBeCloseTo(48.63, 1);
    expect(orbPct).toBeCloseTo(37.5, 1);
  });
});

describe("Geometría FIBA de 5 Zonas", () => {
  it("classifies the golden shot X=33.24, Y=60.89 as Triple Frontal / 45° at 7.9m", () => {
    const res = classifyShotZone(33.240001678467, 60.889999389648, "3pt");
    expect(res.zone).toBe("Triple Frontal / 45°");
    expect(res.distM).toBe(7.9);
    expect(res.points).toBe(3);
  });

  it("folds shots from the opposite half-court (x > 50)", () => {
    const leftCorner = classifyShotZone(5, 5, "3pt");
    const foldedCorner = classifyShotZone(95, 95, "3pt");
    expect(leftCorner.zone).toBe("Triple Esquina");
    expect(foldedCorner.zone).toBe("Triple Esquina");
    expect(foldedCorner.distM).toBe(leftCorner.distM);
  });

  it("classifies restricted area, paint and midrange accurately", () => {
    expect(classifyShotZone(5.6, 50, "2pt").zone).toBe("Aro / Zona Restringida");
    expect(classifyShotZone(15, 50, "2pt").zone).toBe("Pintura No Restringida");
    expect(classifyShotZone(20, 25, "2pt").zone).toBe("Media Distancia");
  });
});

describe("sortFechaKey (temporada Oct -> Jun + guarda Excel)", () => {
  it("orders Oct < Dec < Feb and corrects 19.1 -> month 10", () => {
    expect(sortFechaValue("19.10")).toBeLessThan(sortFechaValue("15.12"));
    expect(sortFechaValue("15.12")).toBeLessThan(sortFechaValue("05.02"));
    expect(sortFechaKey("19.1")).toEqual([10, 19]);
    expect(sortFechaKey("19.01")).toEqual([13, 19]);
  });
});

describe("buildPlayerLookup & resolveFullName", () => {
  it("resolves by jersey+lastName, initial+lastName, and fallback lastName", () => {
    const lookup = buildPlayerLookup([
      { team: "GOES", fullName: "Thiago Rodriguez", jersey: "7" },
      { team: "GOES", fullName: "Ja'heim Hudson", jersey: "21" },
      { team: "GOES", fullName: "Juan Rodriguez", jersey: "12" },
    ]);

    expect(resolveFullName("GOES", "T. RODRIGUEZ", "7", lookup)).toBe("Thiago Rodriguez");
    expect(resolveFullName("GOES", "J. HUDSON", "", lookup)).toBe("Ja'heim Hudson");
    expect(resolveFullName("GOES", "J. RODRIGUEZ", "12", lookup)).toBe("Juan Rodriguez");
  });
});

describe("PBP state machine (reverse -> asc, live ball, ATO reset, garbage time)", () => {
  it("sorts descending PBP events, detects live-ball turnover and resets ATO across periods", () => {
    const reversed = [
      // Period 2 shot should NOT count as ATO because period changed
      { gameId: "1", actionNumber: 20, period: 2, clock: "09:40", scoreHome: 10, scoreAway: 8, lead: 2, team: "A", playerShort: "P. ONE", jersey: "1", action: "2pt", subtype: "layup", success: 1 },
      // Period 1 live ball turnover -> steal
      { gameId: "1", actionNumber: 12, period: 1, clock: "01:00", scoreHome: 8, scoreAway: 8, lead: 0, team: "B", playerShort: "P. TWO", jersey: "2", action: "steal", subtype: "", success: 1 },
      { gameId: "1", actionNumber: 11, period: 1, clock: "01:02", scoreHome: 8, scoreAway: 8, lead: 0, team: "A", playerShort: "P. ONE", jersey: "1", action: "turnover", subtype: "badpass", success: 0 },
      // Timeout in period 1
      { gameId: "1", actionNumber: 10, period: 1, clock: "01:15", scoreHome: 8, scoreAway: 8, lead: 0, team: "A", playerShort: "", jersey: "", action: "timeout", subtype: "full", success: 1 },
      // Garbage time Q4 lead > 20
      { gameId: "1", actionNumber: 90, period: 4, clock: "02:00", scoreHome: 95, scoreAway: 70, lead: 25, team: "A", playerShort: "P. ONE", jersey: "1", action: "3pt", subtype: "jumpshot", success: 1 },
    ];

    const summary = analyzeSingleGamePbp(reversed);
    expect(summary.totalTurnoversByTeam["A"]).toBe(1);
    expect(summary.liveBallTurnoversByTeam["A"]).toBe(1);
    // ATO triggered on turnover in period 1 (0 pts), reset before period 2 shot
    expect(summary.atoPossByTeam["A"]).toBe(1);
    expect(summary.atoPtsByTeam["A"]).toBe(0);
    expect(summary.garbageTimeActionNumbers.has(90)).toBe(true);
    expect(isGarbageTime(4, 21)).toBe(true);
    expect(isGarbageTime(4, 20)).toBe(false);
  });
});

describe("Shot Quality (xFG%, xPPS, Shot Making) contra benchmark real LUB", () => {
  it("computes xFG%, xPPS, Shot Making and points over expected", () => {
    const teamZones = [
      { zone: "Aro / Zona Restringida", attempts: 100, made: 70, points: 140 },
      { zone: "Triple Frontal / 45°", attempts: 100, made: 35, points: 105 },
    ];
    const sq = computeShotQuality(teamZones, LUB_BENCHMARK_GOLDEN);
    // Expected made = 62.9 + 32.7 = 95.6 -> xFG% = 47.8
    expect(sq.xFgPct).toBeCloseTo(47.8, 1);
    expect(sq.fgPct).toBeCloseTo(52.5, 1);
    expect(sq.shotMakingFg).toBeCloseTo(4.7, 1);
    // Expected pts = 126 + 98 = 224 -> xPPS = 1.12, real = 245/200 = 1.225
    expect(sq.xPps).toBeCloseTo(1.12, 2);
    expect(sq.pps).toBeCloseTo(1.225, 3);
    expect(sq.pointsOverExpected).toBeCloseTo(21, 1);
    expect(sq.quadrant).toBe("elite");
  });
});

describe("Arquetipos tácticos deterministas y perfiles similares", () => {
  it("returns developing when games < 5 or minTotal < 75", () => {
    const res = classifyPlayerArchetype({
      games: 4,
      minTotal: 100,
      fga: 40,
      fta: 10,
      tov: 5,
      ast: 20,
      reb: 10,
      orb: 2,
      stl: 4,
      p3a: 10,
      paintFga: 15,
      pctAssistedTotal: 40,
      pctAssisted3P: 50,
    });
    expect(res.id).toBe("developing");
    expect(res.validSample).toBe(false);
  });

  it("prioritizes Creador Primario over Stretch Big and Tirador Especialista", () => {
    const creator = classifyPlayerArchetype({
      games: 10,
      minTotal: 280,
      fga: 120,
      fta: 35,
      tov: 20,
      ast: 50, // AST_40 = 7.14 >= 5.0
      reb: 30,
      orb: 5,
      stl: 10,
      p3a: 40,
      paintFga: 50,
      pctAssistedTotal: 35,
      pctAssisted3P: 40,
    });
    expect(creator.id).toBe("primary_creator");
  });

  it("classifies Rim Runner and Catch & Shoot accurately", () => {
    const rimRunner = classifyPlayerArchetype({
      games: 10,
      minTotal: 200,
      fga: 60,
      fta: 20,
      tov: 8,
      ast: 5,
      reb: 50, // REB_40 = 10
      orb: 18, // ORB_40 = 3.6
      stl: 4,
      p3a: 2, // 3PAr = 3.3%
      paintFga: 50, // 83%
      pctAssistedTotal: 80,
      pctAssisted3P: 100,
    });
    expect(rimRunner.id).toBe("rim_runner");

    const cs = classifyPlayerArchetype({
      games: 10,
      minTotal: 200,
      fga: 70,
      fta: 6,
      tov: 5,
      ast: 10,
      reb: 20,
      orb: 3,
      stl: 5,
      p3a: 45, // 3PAr = 64.3%
      paintFga: 15,
      pctAssistedTotal: 85,
      pctAssisted3P: 90,
    });
    expect(cs.id).toBe("catch_and_shoot");
  });

  it("omits similar players when target games < 5", () => {
    const sim = findSimilarPlayers(
      { team: "A", player: "X", games: 3, minTotal: 60, pts40: 15, reb40: 5, ast40: 3, p3ar: 30, ftr: 20, tsPct: 55, tovPct: 12 },
      [
        { team: "B", player: "Y", games: 10, minTotal: 250, pts40: 15, reb40: 5, ast40: 3, p3ar: 30, ftr: 20, tsPct: 55, tovPct: 12 },
      ]
    );
    expect(sim).toEqual([]);
  });
});

describe("Percentiles con polaridad invertida", () => {
  it("gives P99 to the lowest DRtg/TOV% when higherIsBetter is false", () => {
    const drtgs = [95, 102, 108, 115];
    const best = computePercentile(95, drtgs, false);
    const worst = computePercentile(115, drtgs, false);
    expect(best.percentile).toBe(99);
    expect(best.rank).toBe(1);
    expect(best.tier).toBe("elite");
    expect(worst.percentile).toBe(0);
    expect(worst.rank).toBe(4);
    expect(worst.tier).toBe("poor");
  });
});
