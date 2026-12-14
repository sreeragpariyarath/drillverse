import { it, expect } from "vitest";
import { Run } from "../src/engine/run";
import { starter } from "../src/engine/catalog";
it("offers combo and health perks in every world", () => {
  for (let area = 0; area < 4; area++) {
    const ids = [10, 6, 7, 20, 21];
    const counts = ids.map(() => 0);
    for (let seed = 1; seed <= 100; seed++) {
      const r = new Run(seed, Array(12).fill(0), "trial", "", area, starter(0));
      r.phase = "playing";
      const offered = new Set<number>();
      while (r.live && r.depth < 500 && r.time < 120) {
        r.step(0);
        for (const id of r.offers) offered.add(id);
      }
      ids.forEach((id, i) => {
        if (offered.has(id)) counts[i]++;
      });
    }
    console.log(area, counts);
    expect(Math.min(...counts)).toBeGreaterThan(0);
  }
}, 60000);
