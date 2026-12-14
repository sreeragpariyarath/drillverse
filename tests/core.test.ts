import { describe, it, expect, vi, afterEach } from "vitest";
import { Run, upgrades } from "../src/engine/run";
import { World, route, terrain, biome } from "../src/engine/world";
import {
  buy,
  decode,
  fresh,
  settle,
  reward,
  Vault,
  key,
} from "../src/engine/save";

function dive(seed = 177, level = 0) {
  const r = new Run(
    seed,
    upgrades.map(() => level),
  );
  r.phase = "playing";
  return r;
}
function simulate(seed: number, l = 0) {
  const r = dive(seed, l);
  for (let i = 0; i < 90000 && r.phase !== "ended"; i++) {
    if (r.phase === "perk") r.choose(r.offers[0]);
    r.step(0);
  }
  return r;
}
describe("terrain and run lifecycle", () => {
  it("reproduces 2048 strips with a continuous safe lane after onboarding", () => {
    for (let seed = 0; seed < 32; seed++)
      for (let y = 16; y < 1040; y++) {
        const x = route(y),
          k = terrain(x, y, seed);
        if (
          Math.abs(x - route(y - 1)) > 1 ||
          !["rare", "stone", "gold", "dirt"].includes(k) ||
          k !== terrain(x, y, seed)
        )
          throw Error("route");
      }
  });
  it("keeps destruction across seams and bounds retained rows", () => {
    const w = new World(7);
    w.get(0, 15)!.kind = "air";
    for (let i = 0; i <= 22; i++) w.stream(i);
    expect(w.get(0, 15)?.kind).toBe("air");
    w.stream(9000);
    expect(w.rows.size).toBe(41);
  });
  it("freezes all timers and prevents reactivation", () => {
    const r = dive();
    [0, 1, 2].forEach((i) => r.use(i));
    r.step(0);
    expect(r.active.every((t) => t > 0)).toBe(true);
    const cd = r.cd.slice(),
      time = r.time;
    r.reasons.add("blur");
    r.reasons.add("manual");
    r.reasons.delete("manual");
    r.step(1);
    r.use(0);
    expect(r.time).toBe(time);
    expect(r.cd).toEqual(cd);
    r.reasons.clear();
    r.use(0);
    expect(r.cd).toEqual(cd);
    for (let i = 0; i < 1600; i++) {
      if (r.phase === "perk") r.choose(r.offers[0]);
      r.step(0);
    }
    expect(r.cd).toEqual([0, 0, 0]);
  });
  it("does not tunnel past a reinforced seam at max speed", () => {
    const r = dive(5, 10);
    r.y = 14.99;
    r.world.stream(15);
    r.use(1);
    const c = r.world.get(0, 15)!;
    c.kind = "steel";
    c.hp = 3.7;
    r.step(0);
    expect(r.y).toBe(15);
    expect(c.hp).toBeGreaterThan(0);
    for (let i = 0; i < 200; i++) {
      if (r.offers.length) r.choose(r.offers[0]);
      r.step(1);
    }
    expect(c.kind).toBe("air");
    expect(r.x).toBe(7.8);
  });
  it("deduplicates chain hits across seams and drops once", () => {
    const r = dive();
    r.world.stream(16);
    r.y = 15;
    const a = r.world.get(0, 15)!,
      b = r.world.get(0, 16)!;
    a.kind = "gas";
    b.kind = "gold";
    let hits = 0;
    r.emit = (k, x, y) => {
      if (k === "gold" && x === 0 && y === 16) hits++;
    };
    r.break(a);
    r.queue.push(b, b);
    r.step(0);
    expect(hits).toBe(1);
    expect(dive().queue).toEqual([]);
  });
  it("pays bonus only on crossing a combo threshold", () => {
    const r = dive();
    r.combo = 4;
    r.break(r.world.get(0, 0)!);
    expect(r.ore).toBe(14);
    r.break(r.world.get(0, 2)!);
    expect(r.ore).toBe(15);
  });
  it("banks drops and milestone before fatal outcome, no resurrection by repair", () => {
    const r = dive();
    r.y = 62.49;
    r.world.stream(62);
    r.hull = 0.001;
    r.world.get(0, 63)!.kind = "air";
    r.queue.push({ x: 2, y: 62, hp: 1, kind: "gold" });
    r.step(0);
    expect([r.phase, r.cores, r.ore]).toEqual(["ended", 1, 102]);
    r.break({ x: 0, y: 62, hp: 1, kind: "repair" });
    expect(r.hull).toBe(0);
  });
  it("bounds heat, hull and cooldowns, repeats a starter run and earns an upgrade", () => {
    const a = simulate(177),
      b = simulate(177);
    expect([a.phase, a.depth, a.ore]).toEqual(["ended", b.depth, b.ore]);
    expect(a.ore).toBeGreaterThanOrEqual(50);
    expect(a.heat).toBeLessThanOrEqual(100);
    expect(a.hull).toBe(0);
    expect(a.time).toBeGreaterThan(45);
    expect(a.time).toBeLessThan(180);
  });
  it("exercises balance on 20 seeds per configuration", () => {
    for (const level of [0, 5, 10]) {
      const runs = Array.from({ length: 20 }, (_, i) => simulate(i, level));
      expect(
        runs.every(
          (r) => r.phase === "ended" && Number.isFinite(r.depth) && r.ore >= 50,
        ),
      ).toBe(true);
      console.log(
        "level",
        level,
        ...(["time", "depth", "ore"] as const).map((k) => [
          k,
          Math.min(...runs.map((r) => r[k])),
          Math.max(...runs.map((r) => r[k])),
        ]),
      );
    }
    expect([0, 250, 1000, 2500, 5000].map(biome)).toEqual([0, 1, 2, 3, 4]);
  });
});
describe("progress", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("requires exact level and adequate funds, rejects max", () => {
    const s = fresh();
    expect(buy(s, 0, 0)).toBe(false);
    expect(s).toEqual(fresh());
    s.ore = 5000;
    expect(buy(s, 0, 0)).toBe(true);
    expect(buy(s, 0, 0)).toBe(false);
    expect(s.ore).toBe(4950);
    s.levels[0] = 10;
    expect(buy(s, 0, 10)).toBe(false);
  });
  it("settles only the live transaction, daily record separate", () => {
    const s = fresh(),
      r = new Run(4, undefined, "run", "2026-12-12");
    r.ore = 50;
    r.y = 56;
    s.active = reward(r);
    expect(settle(s, reward(r))).toBe(true);
    expect(settle(s, reward(r))).toBe(false);
    expect([s.ore, s.runs, s.best, s.score]).toEqual([50, 1, 0, 224]);
  });
  it("rejects invalid fields", () => {
    for (const prop of [
      { ore: -1 },
      { cores: 1e12 },
      { gems: NaN },
      { settings: {} },
      { levels: [20] },
      { active: {} },
      { found: [30] },
    ])
      expect(() => decode(JSON.stringify({ ...fresh(), ...prop }))).toThrow();
  });
  it("settles an interruption once and protects other writers and future schemas", () => {
    const m = new Map();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => m.set(k, v),
    });
    const a = new Vault();
    const r = dive();
    r.ore = 92;
    a.data.active = reward(r);
    a.write();
    const b = new Vault();
    expect(b.data.ore).toBe(92);
    expect(new Vault().data.runs).toBe(1);
    a.write();
    expect(a.blocked).toBe(true);
    b.write();
    m.set(key, "invalid");
    expect(new Vault().data.ore).toBe(92);
    m.set(key, '{"schemaVersion":5}');
    const c = new Vault();
    c.write();
    expect(m.get(key)).toBe('{"schemaVersion":5}');
  });
  it("reports unavailable storage", () => {
    expect(new Vault().blocked).toBe(true);
  });
});
it("can reach Alien Core using an upgraded drill and timed abilities", () => {
  const best = [];
  for (let i = 0; i < 6; i++) {
    const r = dive(i, 10);
    for (let n = 0; n < 36000 && r.phase !== "ended"; n++) {
      if (r.phase === "perk")
        r.choose(
          r.offers.find((i) => [12, 13, 14, 6].includes(i)) ?? r.offers[0],
        );
      if (n % 60 === 0) for (let i = 0; i < 3; i++) if (!r.active[i]) r.use(i);
      r.step(0);
    }
    best.push(r.depth);
  }
  console.log("boosted", best);
  expect(Math.max(...best)).toBeGreaterThanOrEqual(5000);
}, 30000);
it("reports first dive result for the introductory seed", () => {
  const r = simulate(177);
  console.log("starter", r.time, r.depth, r.ore, r.gems);
  expect(r.ore).toBeGreaterThanOrEqual(50);
});
