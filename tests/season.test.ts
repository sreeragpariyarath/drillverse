import { it, expect } from "vitest";
import { contracts } from "../src/engine/contracts";
import { fresh, reward, settle, decode } from "../src/engine/save";
import { restore, snapshot } from "../src/engine/checkpoint";
import { Run } from "../src/engine/run";
it("banks contract and mastery rewards once, resets at UTC midnight and Monday", () => {
  const s = fresh(),
    now = Date.UTC(2026, 11, 13, 23, 59);
  const score = {
    ...reward(new Run(12)),
    depth: 9000,
    blocks: 9000,
    combo: 90,
    gems: 500,
    ore: 10000,
  };
  s.active = score;
  expect(settle(s, score, now)).toBe(true);
  expect(s.gems).toBe(554);
  expect(s.mastery).toEqual([9000, 0, 0]);
  expect(settle(s, score, now)).toBe(false);
  const loaded = decode(JSON.stringify(s));
  for (const period of ["day", "week"] as const) {
    expect(
      contracts(period, loaded[period], now).every((c) => c.value === c.target),
    ).toBe(true);
    expect(
      contracts(period, loaded[period], now + 60000).every(
        (c) => c.value === 0,
      ),
    ).toBe(true);
  }
  const again = { ...score, id: "next" };
  loaded.active = again;
  settle(loaded, again, now);
  expect(loaded.gems).toBe(1054);
});
it("loads saves before mastery without losing purchased worlds", () => {
  const s = {
    ...fresh(),
    ore: 458,
    worlds: [0, 1, 3],
    mastery: undefined,
    day: undefined,
    week: undefined,
  };
  expect(decode(JSON.stringify(s))).toMatchObject({
    ore: 458,
    worlds: s.worlds,
    mastery: [0, 0, 0],
  });
});
it("prioritizes unseen bonuses after checkpoint recovery", () => {
  const r = new Run(177);
  r.phase = "playing";
  r.pending = 1;
  r.step(0);
  expect(r.offers.length).toBeGreaterThan(0);
  const next = restore(snapshot(r));
  expect(next.exposure).toEqual(r.exposure);
  next.reasons.clear();
  next.offers = [];
  next.pickup = null;
  next.lastPickup = -100;
  next.pending = 1;
  next.step(0);
  expect(next.offers.some((i) => r.offers.includes(i))).toBe(false);
});
for (const [region, y] of [40, 110, 310, 750, 1300].entries())
  it("persists expedition attack " + region, () => {
    const r = new Run(177);
    r.phase = "playing";
    r.y = y;
    r.world.stream(y);
    r.step(0);
    expect(r.threat?.region).toBe(region);
    r.threat!.remaining = 1;
    const resumed = restore(snapshot(r));
    resumed.reasons.clear();
    resumed.step(0);
    expect(resumed.losses[1]).toBe(10 + region * 3);
    resumed.step(0);
    expect(resumed.losses[1]).toBe(10 + region * 3);
  });
