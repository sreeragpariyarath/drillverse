import { it, expect } from "vitest";
import { Run } from "../src/engine/run";
import { starter, machines } from "../src/engine/catalog";
it.skipIf(!import.meta.env.VITE_BALANCE)(
  "runs 1,000 unsteered expeditions on each starter machine",
  () => {
    for (let m = 0; m < 3; m++) {
      const sample: number[][] = [];
      for (let i = 0; i < 1000; i++) {
        const r = new Run(i, undefined, String(i), "", i % 3, starter(m));
        r.phase = "playing";
        while (r.live && r.time < 360) r.step(0);
        if (!Number.isFinite(r.depth) || r.ore < 0 || r.world.rows.size !== 41)
          throw Error("Unstable seed " + i);
        sample.push([Math.round(r.time), r.depth, r.ore]);
      }
      console.log(
        machines[m],
        "seconds, metres, Gold p10/50/90",
        ...[0, 1, 2].map((k) => {
          const list = sample.map((a) => a[k]).sort((a, b) => a - b);
          return [list[99], list[499], list[899]];
        }),
      );
      expect(sample.length).toBe(1000);
    }
  },
  300000,
);
