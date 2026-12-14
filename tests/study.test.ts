import { it, expect } from "vitest";
import { Run } from "../src/engine/run";
import { starter } from "../src/engine/catalog";
it.skipIf(!import.meta.env.VITE_BALANCE)(
  "measures 180s boost overlap and 5s spikes",
  () => {
    for (const [area, m, lv] of [
      [0, 0, 0],
      [0, 0, 5],
      [0, 0, 10],
      [1, 1, 5],
      [2, 0, 5],
      [2, 1, 5],
      [2, 2, 5],
      [3, 1, 5],
      [0, 1, 5],
      [0, 2, 5],
      [1, 0, 5],
      [1, 2, 5],
    ]) {
      for (const stack of [false, true]) {
        const data: number[][] = [];
        for (let seed = 1; seed <= 20; seed++) {
          const r = new Run(
            seed,
            Array(12).fill(lv),
            "trial",
            "",
            area,
            starter(m),
          );
          r.phase = "playing";
          let peak = 0;
          const history = [0];
          while (r.live && r.time < 180) {
            if (stack && r.ticks % 60 === 0) {
              for (let i = 0; i < 3; i++) r.use(i);
              r.unleash();
            }
            r.step(r.targeted && r.threat ? (r.threat.x > 0 ? -1 : 1) : 0);
            if (r.ticks % 60 === 0) {
              peak = Math.max(
                peak,
                r.ore - history[Math.max(0, history.length - 5)],
              );
              history.push(r.ore);
            }
          }
          data.push([r.ore, r.depth, peak]);
        }
        console.log(
          area,
          m,
          lv,
          stack,
          [0, 1, 2].map((i) => data.map((d) => d[i]).sort((a, b) => a - b)[9]),
          Math.max(...data.map((d) => d[2])),
          Math.max(...data.map((d) => d[0])),
        );
        expect(Math.max(...data.map((d) => d[2]))).toBeLessThan(1500);
        expect(Math.max(...data.map((d) => d[0]))).toBeLessThan(15000);
      }
    }
  },
  120000,
);
