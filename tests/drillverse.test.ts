import { it, expect, vi } from "vitest";
import { Run } from "../src/engine/run";
import { route, themed } from "../src/engine/world";
import { starter, stats } from "../src/engine/catalog";
import { restore, snapshot, validRig } from "../src/engine/checkpoint";
import {
  Vault,
  decode,
  migrate,
  fresh,
  unlock,
  buy,
  reward,
  settle,
  key,
} from "../src/engine/save";
function play(area = 0, m = 0) {
  const r = new Run(177, undefined, "one", "", area, starter(m));
  r.phase = "playing";
  return r;
}
it("preserves old progress, settles old run once, never rewrites old key", () => {
  const old = {
    ...fresh(),
    ore: 13000,
    levels: [1, ...Array(11).fill(0)],
    schemaVersion: 2,
    best: 1090,
    active: { ...reward(play()), ore: 11 },
  };
  const map = new Map([["deepcore.rush.2", JSON.stringify(old)]]);
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => map.set(k, v),
  });
  try {
    const first = new Vault();
    expect(first.data.records[3]).toBe(1090);
    expect(first.data.levels[0]).toBe(1);
    expect(new Vault().data.ore).toBe(13011);
    expect(map.get("deepcore.rush.2")).toBe(JSON.stringify(old));
    const r = new Run(33);
    r.phase = "playing";
    r.step(0);
    first.data.active = reward(r);
    first.data.checkpoint = snapshot(r);
    first.write();
    const v = new Vault();
    expect(v.data.active?.id).toBe("33");
    expect(map.has(key)).toBe(true);
  } finally {
    vi.unstubAllGlobals();
  }
});
it("restores nine combinations including queued damage and moving pickup choices", () => {
  for (let i = 0; i < 9; i++) {
    const r = play(i % 3, Math.floor(i / 3));
    r.use(1);
    r.nextPerk = 1;
    for (let j = 0; j < 200 && !r.pickup; j++) r.step(0);
    expect(r.offers.length).toBeGreaterThan(0);
    r.queue.push(r.world.get(2, 4)!);
    const raw = JSON.stringify(snapshot(r));
    expect(raw.length).toBeLessThan(256 * 1024);
    const other = restore(JSON.parse(raw));
    expect(other.live).toBe(false);
    other.reasons.clear();
    for (let j = 0; j < 200; j++) {
      r.step(-1);
      other.step(-1);
    }
    expect(snapshot(other)).toEqual(snapshot(r));
    expect(other.phase).toBe("playing");
    expect(other.powers.size).toEqual(r.powers.size);
  }
});
it("blocks repeated shield activation and prevents Frenzy recharging itself", () => {
  const r = play();
  r.active[2] = 0.01;
  r.step(0);
  r.use(2);
  expect(r.active[2]).toBe(0);
  r.charge = 100;
  r.unleash();
  r.break(r.world.get(0, 0)!);
  expect(r.charge).toBe(0);
  for (let j = 0; j < 181; j++) r.step(0);
  r.use(2);
  expect(r.active[2]).toBeGreaterThan(0);
});
it("keeps world and machine purchases separate, charges once, rewards missions once", () => {
  const s = fresh();
  s.ore = 50000;
  expect(unlock(s, "area", 2)).toBe(true);
  expect(unlock(s, "area", 2)).toBe(false);
  expect(unlock(s, "machine", 1)).toBe(true);
  buy(s, 0, 0);
  expect(s.other[0][0]).toBe(1);
  expect(s.levels[0]).toBe(0);
  for (let i = 0; i < 2; i++) {
    const a = { ...reward(play(2)), id: String(i), depth: 300 };
    s.active = a;
    settle(s, a);
  }
  expect(s.gems).toBe(5);
});
it("guarantees a connected route in 10,000 sections per launch world", () => {
  for (let w = 0; w < 3; w++)
    for (let seed = 0; seed < 10000; seed++)
      for (let y = 0; y < 16; y++) {
        const row = 16 + seed * 16 + y,
          x = route(row);
        if (
          Math.abs(x - route(row - 1)) > 1 ||
          !["rare", "dirt", "gold", "stone"].includes(themed(x, row, seed, w))
        )
          throw Error("Unsafe route");
      }
});
it("resolves every compatible combination and rejects invalid duplicate slots", () => {
  for (let m = 0; m < 3; m++)
    for (const engine of [-1, 1, 9])
      for (const cutter of [-1, 6, 8])
        for (const left of [-1, 0, 2, 3, 4, 5, 7])
          for (const right of [-1, 0, 2, 3, 4, 5, 7]) {
            const rig = { ...starter(m), gear: [engine, left, right, cutter] };
            expect(validRig(rig)).toBe(left === -1 || left !== right);
            expect(stats(Array(12).fill(10), rig).every(Number.isFinite)).toBe(
              true,
            );
          }
});
import { Lifecycle } from "../src/engine/platform";
it("sends each lifecycle change once even on late initialization", async () => {
  const portal = new Lifecycle(),
    game = { gameplayStart: vi.fn(), gameplayStop: vi.fn() };
  portal.sync(true);
  await portal.load(async () => ({ init: async () => {}, game }));
  portal.sync(true);
  portal.sync(false);
  portal.sync(false);
  expect(game.gameplayStart).toHaveBeenCalledTimes(1);
  expect(game.gameplayStop).toHaveBeenCalledTimes(1);
  const load = portal.load(async () => ({ init: async () => {}, game }));
  portal.dispose();
  await load;
  portal.sync(true);
  expect(game.gameplayStart).toHaveBeenCalledTimes(1);
});
it("awards only the bonus physically crossed, then keeps drilling", () => {
  const r = play(0);
  r.offers = [0, 1, 2];
  r.center = 0;
  r.x = 2;
  r.pickup = { row: 0, columns: [-2, 0, 2] };
  r.offerTime = 0.01;
  r.step(0);
  expect(r.powers.has(2)).toBe(true);
  expect(r.live).toBe(true);
  r.offers = [3, 4, 5];
  r.offerTime = 2;
  r.choose(4);
  r.choose(5);
  expect([...r.powers]).toEqual([2, 4]);
  expect(r.offerTime).toBe(0);
});
it("lets missed pickups pass without granting a random perk or blocking descent", () => {
  const r = play();
  r.offers = [0, 1];
  r.pickup = { row: 0, columns: [-3, -1] };
  r.x = 3;
  r.step(0);
  expect(r.pickup).toBeNull();
  expect(r.offers).toEqual([]);
  expect(r.powers.size).toBe(0);
  const y = r.y;
  for (let i = 0; i < 120; i++) r.step(0);
  expect(r.y).toBeGreaterThan(y);
});
it("imports v3 world records and claimed goals without paying again", () => {
  const data = migrate(
    JSON.stringify({
      ...fresh(),
      schemaVersion: 3,
      progress: undefined,
      records: [300, 50, 0, 0],
      missions: [0, 3],
      ore: 801,
    }),
  );
  expect(data.progress[0]).toBe(300);
  expect(data.progress[3]).toBe(500);
  expect(data.ore).toBe(801);
  expect(data.missions).toEqual([0, 3]);
});
it("leaves the last durable save intact when storage fills during backup", () => {
  const previous = JSON.stringify({ ...fresh(), ore: 493 });
  const store = new Map([[key, previous]]);
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: () => {
      throw new Error("Quota exceeded");
    },
  });
  try {
    const vault = new Vault();
    vault.data.ore = 900;
    vault.write();
    expect(vault.blocked).toBe(true);
    expect(vault.warning).toContain("Session only");
    expect(store.get(key)).toBe(previous);
    expect(new Vault().data.ore).toBe(493);
  } finally {
    vi.unstubAllGlobals();
  }
});
it("continues local play after SDK init failure without sending gameplay events", async () => {
  const portal = new Lifecycle();
  const game = { gameplayStart: vi.fn(), gameplayStop: vi.fn() };
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    await portal.load(async () => ({
      game,
      init: async () => {
        throw Error("offline");
      },
    }));
    portal.sync(true);
    portal.dispose();
    expect(game.gameplayStart).not.toHaveBeenCalled();
    expect(game.gameplayStop).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledOnce();
  } finally {
    warn.mockRestore();
  }
});

it("confirms Double Gems on tip contact and keeps it through other notices and recovery", () => {
  const r = play();
  r.y = 0.29;
  r.pickup = { row: 1, columns: [-2, 0, 2] };
  r.offers = [0, 5, 3];
  for (const x of r.pickup.columns)
    Object.assign(r.world.get(x, 1)!, { kind: "air", hp: 0 });
  r.step(0);
  expect(r.y).toBeLessThan(1);
  expect(r.pickup).toBeNull();
  r.notify("Chain reaction");
  expect(r.acquired?.id).toBe(5);
  r.break({ x: 2, y: 3, hp: 0.65, kind: "cyan" });
  expect(r.gems).toBe(2);
  expect(r.gemGain).toBe(2);
  expect(restore(snapshot(r)).has(5)).toBe(1);
  expect(play().has(5)).toBe(0);
});

it("Soul Harvest blocks direct curses and caps charge without farming secondary breaks", () => {
  const r = play(1, 1);
  r.charge = 95;
  const skull = () => ({ x: 0, y: 2, kind: "fossil" as const, hp: 1 });
  r.break(skull());
  expect(r.charge).toBe(100);
  expect(r.curse).toBe(0);
  r.charge = 0;
  r.break(skull(), true);
  expect(r.charge).toBe(1);
  r.break(skull());
  expect(r.charge).toBe(7);
  const normal = play(1, 0);
  normal.break(skull());
  expect(normal.curse).toBe(4);
});
it("Blizzard Burst breaks adjacent ice once and leaves other terrain alone", () => {
  const r = play(2, 2);
  for (const x of [-2, -1, 0, 1])
    Object.assign(r.world.get(x, 2)!, {
      kind: x === 1 ? "gold" : "loose",
      hp: 0.35,
    });
  r.break(r.world.get(0, 2)!);
  expect(r.slide).toBe(0);
  expect(r.queue.length).toBe(1);
  r.step(0);
  expect(r.world.get(-1, 2)?.kind).toBe("air");
  expect(r.world.get(-2, 2)?.kind).toBe("loose");
  expect(r.world.get(1, 2)?.kind).toBe("gold");
  const normal = play(2, 1);
  normal.break({ x: 0, y: 2, kind: "loose", hp: 0.35 });
  expect(normal.slide).toBe(2);
});
it("special drilling multipliers only apply in the matching world", () => {
  for (const [machine, kind, factor] of [
    [0, "stone", 1.2],
    [2, "hard", 1.3],
  ] as const) {
    const hit = (area: number) => {
      const r = play(area, machine);
      const cell = r.world.get(0, 0)!;
      Object.assign(cell, { kind, hp: 1 });
      r.step(0);
      return 1 - cell.hp;
    };
    expect(hit(3)).toBeGreaterThan(0);
    expect(hit(machine)).toBeCloseTo(factor * hit(3), 6);
  }
});
it("retains original specialist paint indices and upgrades on recovery", () => {
  for (const m of [1, 2]) {
    const r = play(m, m);
    Object.assign(r.rig, {
      paint: m,
      light: m === 1 ? 3 : 4,
      shield: 5,
      trail: 5,
      gear: [-1, 2, -1, -1],
    });
    r.levels[0] = 3;
    const saved = restore(JSON.parse(JSON.stringify(snapshot(r))));
    expect(saved.rig).toEqual(r.rig);
    expect(saved.levels).toEqual(r.levels);
  }
});
it("refreshes only locked old finishes while retaining the purchased loadout", () => {
  const s = fresh();
  s.ore = 25000;
  unlock(s, "machine", 1);
  for (const i of [1, 2])
    Object.assign(s.rigs[i], {
      paint: i,
      light: i === 1 ? 3 : 4,
      shield: 5,
      trail: 5,
    });
  s.other[0][3] = 5;
  const loaded = decode(JSON.stringify(s));
  expect(loaded.rigs[1]).toEqual(s.rigs[1]);
  expect(loaded.rigs[2]).toEqual(starter(2));
  expect(loaded.other).toEqual(s.other);
  expect(loaded.ore).toBe(13000);
});
