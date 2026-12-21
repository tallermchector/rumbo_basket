import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseFibaGameJson } from "../parser";

describe("FIBA LiveStats JSON Parser (2919661.json real fixture)", () => {
  it("parses raw 2919661.json and matches golden game stats", () => {
    const filePath = path.join(
      process.cwd(),
      "docs",
      "referencia",
      "datos",
      "raw_json_muestra",
      "2919661.json"
    );
    const raw = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    const parsed = parseFibaGameJson(raw, {
      gameId: "2919661",
      fecha: "19.10",
      sede: "Bigua",
    });

    expect(parsed.game.homeTeam).toBe("BIGUA");
    expect(parsed.game.awayTeam).toBe("HEBRAICA Y MACABI");
    expect(parsed.game.homeScore).toBe(92);
    expect(parsed.game.awayScore).toBe(86);

    const bigua = parsed.teamStats.find((t) => t.team === "BIGUA")!;
    expect(bigua.estPossessions).toBeCloseTo(72.15, 1);
    expect(bigua.ortg).toBeCloseTo(127.51, 1);
    expect(bigua.drtg).toBeCloseTo(119.2, 1);
    expect(bigua.efgPct).toBeCloseTo(48.63, 1);
    expect(bigua.orbPct).toBeCloseTo(37.5, 1);

    // PBP must be sorted ascending
    for (let i = 1; i < parsed.pbpEvents.length; i++) {
      expect(parsed.pbpEvents[i].actionNumber).toBeGreaterThanOrEqual(
        parsed.pbpEvents[i - 1].actionNumber
      );
    }

    expect(parsed.shots.length).toBeGreaterThan(100);
    expect(parsed.playerStats.length).toBeGreaterThan(10);
  });
});
