import { it, expect } from "vitest";
import { Run } from "../src/engine/run";
import { starter, prices, worldPrices } from "../src/engine/catalog";
it.skipIf(!import.meta.env.VITE_BALANCE)(
  "measures 60-minute sessions saving for machines and sectors",
  () => {
    for (const active of [false, true]) {
      const results = [];
      for (let session = 0; session < 5; session++) {
        let time = 0,
          gold = 0,
          m = 0,
          w = 0,
          runs = 0;
        const times = [];
        while (time < 3600) {
          const r = new Run(
            runs ? session * 789 + runs : 177,
            undefined,
            "test",
            "",
            w,
            starter(m),
          );
          r.phase = "playing";
          for (let tick = 0; r.live && tick < 36000; tick++) {
            if (active && tick % 60 === 0) {
              for (let i = 0; i < 3; i++) r.use(i);
              r.unleash();
            }
            r.step(0);
          }
          expect(r.live).toBe(false);
          time += r.time;
          runs++;
          gold += r.ore;
          for (const price of [
            prices[1],
            worldPrices[1],
            prices[2],
            worldPrices[2],
          ].slice(times.length)) {
            if (gold < price) break;
            gold -= price;
            if (times.length % 2 === 0) m++;
            else w++;
            times.push(Math.round(time / 60));
          }
        }
        results.push({ runs, times });
      }
      console.log(active ? "abilities" : "idle", JSON.stringify(results));
    }
  },
  180000,
);
