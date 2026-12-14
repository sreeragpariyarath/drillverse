import { it, expect } from "vitest";
import { Run } from "../src/engine/run";
import { starter } from "../src/engine/catalog";
it.skipIf(!import.meta.env.VITE_BALANCE)(
  "compares unattended ability use in specialist worlds",
  () => {
    for (const dodge of [false, true])
      for (const area of [1, 2])
        for (const level of [0, 5, 10]) {
          const samples: number[][] = [];
          for (let seed = 1; seed <= 20; seed++) {
            const r = new Run(
              seed,
              Array(12).fill(level),
              "trial",
              "",
              area,
              starter(area),
            );
            r.phase = "playing";
            while (r.live && r.time < 600) {
              if (r.ticks % 60 === 0) {
                for (let i = 0; i < 3; i++) r.use(i);
                r.unleash();
              }
              r.step(
                dodge && r.targeted && r.threat ? (r.threat.x > 0 ? -1 : 1) : 0,
              );
            }
            samples.push([r.depth, r.ore, Math.round(r.time)]);
          }
          const medians = [0, 1, 2].map(
            (k) => samples.map((v) => v[k]).sort((a, b) => a - b)[9],
          );
          console.log(
            dodge,
            area,
            level,
            medians,
            "peak Gold",
            Math.max(...samples.map((v) => v[1])),
          );
          expect(medians[0]).toBeGreaterThan(0);
          if (!dodge)
            expect(medians[1]).toBeLessThan(level === 10 ? 20000 : 9000);
        }
  },
  180000,
);

import { restore, snapshot } from "../src/engine/checkpoint";
import { themed, route } from "../src/engine/world";
function encounter(area: number) {
  const r = new Run(177, Array(12).fill(0), "trial", "", area, starter(area));
  r.phase = "playing";
  r.y = area === 0 ? 80 : area === 1 ? 62.5 : 75;
  r.world.stream(Math.floor(r.y));
  r.step(0);
  return r;
}
for (const area of [0, 1, 2]) {
  it(
    "locks a lane and preserves one strike across pause and resume in " + area,
    () => {
      const r = encounter(area);
      expect(r.threat?.x).toBe(0);
      expect(r.pickup).toBeNull();
      r.threat!.remaining = 1;
      r.reasons.add("manual");
      r.step(0);
      expect(r.threat!.remaining).toBe(1);
      const resumed = restore(snapshot(r));
      resumed.reasons.delete("manual");
      const hp = resumed.hull;
      resumed.step(0);
      expect(hp - resumed.hull).toBeGreaterThan(area === 0 ? 16 : 24);
      if (area === 0) expect(resumed.heat).toBeGreaterThanOrEqual(15);
      const after = restore(snapshot(resumed));
      after.reasons.delete("manual");
      after.step(0);
      expect(resumed.hull - after.hull).toBeLessThan(1);
    },
  );
  it("allows dodging and blocking in " + area, () => {
    const r = encounter(area);
    for (let j = 0; j < 60; j++) r.step(1);
    expect(r.targeted).toBe(false);
    r.threat!.remaining = 1;
    const hp = r.hull;
    r.step(0);
    expect(hp - r.hull).toBeLessThan(1);
    const b = encounter(area);
    b.threat!.remaining = 1;
    b.active[2] = 4;
    const before = b.hull;
    b.step(0);
    expect(b.hull).toBe(before);
    expect(b.active[2]).toBeLessThan(1);
  });
  it(
    "places avoidable traps and rewards no duplicate contact in " + area,
    () => {
      const r = encounter(area);
      const kind = area === 0 ? "vent" : area === 1 ? "hex" : "spikes";
      let count = 0;
      for (let y = 0; y < 500; y++)
        for (let x = -8; x <= 8; x++)
          if (themed(x, y, 177, area) === kind) {
            expect(x).not.toBe(route(y));
            expect(y).toBeGreaterThanOrEqual(area === 0 ? 40 : 25);
            count++;
          }
      expect(count).toBeGreaterThan(30);
      const c = { x: 0, y: r.y, hp: 1, kind } as const;
      const hp = r.hull;
      r.break({ ...c }, true);
      expect(r.hull).toBe(hp);
      r.break(c);
      expect(r.hull).toBeLessThan(hp);
      const hit = r.hull;
      r.break(c);
      expect(r.hull).toBe(hit);
    },
  );
}
for (const area of [0, 1, 2]) {
  it(
    "restores the first patrol and gives a safe escape in sector " + area,
    () => {
      const r = new Run(177, undefined, "trial", "", area, starter(area));
      r.phase = "playing";
      r.y = 40;
      r.world.stream(40);
      r.step(0);
      expect(r.threat?.patrol).toBe(true);
      const resumed = restore(JSON.parse(JSON.stringify(snapshot(r))));
      expect(resumed.threat).toEqual(r.threat);
      resumed.reasons.clear();
      for (let j = 0; j < 50; j++) resumed.step(-1);
      expect(resumed.targeted).toBe(false);
      resumed.threat!.remaining = 1;
      const hp = resumed.hull;
      resumed.step(0);
      expect(hp - resumed.hull).toBeLessThan(1);
      r.threat!.remaining = 1;
      const start = r.hull;
      r.step(0);
      expect(start - r.hull).toBeGreaterThan(7);
    },
  );
  it("reserves the route and allows remote clearing in sector " + area, () => {
    const kind = (["saw", "grasp", "icicles"] as const)[area];
    const r = encounter(area);
    let count = 0;
    for (let y = 0; y < 450; y++)
      for (let x = -8; x <= 8; x++)
        if (themed(x, y, 177, area) === kind) {
          count++;
          expect(x).not.toBe(route(y));
          expect(y).toBeGreaterThanOrEqual(65);
        }
    expect(count).toBeGreaterThan(20);
    const hp = r.hull;
    const c = { x: 0, y: 100, kind, hp: 1 };
    r.break({ ...c }, true);
    expect(r.hull).toBe(hp);
    r.break(c);
    expect(r.hull).toBeLessThan(hp);
  });
}
it("reserves full Gold payouts for direct hits in all modes", () => {
  for (const area of [0, 1, 2, 3]) {
    const r = new Run(177, Array(12).fill(10), "trial", "", area, starter(0));
    r.frenzy = 5;
    r.combo = 29;
    r.powers.add(4);
    r.powers.add(11);
    const gold = () => ({ kind: "gold" as const, hp: 0.55, x: 0, y: 1 });
    r.break(gold(), false, true);
    expect(r.ore).toBeLessThanOrEqual(5);
    r.break(gold(), true);
    expect(r.ore).toBeLessThanOrEqual(8);
    r.break(gold());
    expect(r.ore).toBeGreaterThan(18);
  }
});
