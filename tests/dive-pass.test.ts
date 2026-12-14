import { expect, it } from "vitest";
import { Run } from "../src/engine/run";
import { snapshot, restore } from "../src/engine/checkpoint";
import { guidance } from "../src/ui/guidance";
function play(day = "") {
  const r = new Run(177, undefined, "test", day);
  r.phase = "playing";
  return r;
}
it("restores the actual depth reward and pays exactly four early milestones", () => {
  for (const daily of ["", "2026-12-13"]) {
    const r = play(daily);
    for (let n = 1; n <= 5; n++) {
      r.y = n * 62.5 - 0.005;
      r.world.stream(Math.floor(r.y));
      r.world.get(0, Math.ceil(r.y))!.kind = "air";
      r.step(0);
      r.step(0);
      expect(r.depthGold).toBe(daily ? 0 : 100 * Math.min(n, 4));
    }
    const data = snapshot(r);
    expect(restore(data).depthGold).toBe(r.depthGold);
    expect(
      restore(JSON.parse(JSON.stringify({ ...data, depthGold: undefined })))
        .depthGold,
    ).toBe(0);
  }
});
it("keeps daily combo rules while limiting regular bonus spikes", () => {
  for (const day of ["", "2026-12-13"]) {
    const r = play(day);
    r.combo = 89;
    r.break(r.world.get(0, 0)!);
    expect(r.ore).toBe(day ? 99 : 39);
  }
});
it("guides steering and abilities without pausing or blocking warnings", () => {
  const r = play();
  expect(guidance(r, true, true).text).toContain("either side");
  expect(guidance(r, false, true).text).toBe("");
  r.time = 6;
  expect(guidance(r, true, false).ability).toBe(0);
  r.use(0);
  expect(guidance(r, true, false).ability).toBe(-1);
  r.pickup = { row: 3, columns: [2] };
  r.offers = [0];
  expect(guidance(r, true, false).text).toContain("Right");
  r.x = 2;
  expect(guidance(r, true, false).text).toContain("On course");
  r.hull = 1;
  expect(guidance(r, true, false).text).toContain("health");
  expect(r.live).toBe(true);
});
it("rebuilds a missing collision row and drills through reinforced terrain", () => {
  const r = play();
  r.world.rows.delete(0);
  r.step(0);
  expect(r.world.get(0, 0)?.kind).toBe("gold");
  for (const c of r.world.rows.get(0)!) {
    c.kind = "steel";
    c.hp = 3.7;
  }
  for (let i = 0; i < 150; i++) r.step(0);
  expect(r.y).toBeGreaterThan(0);
});
it("rejects invalid coordinates before iterating or paying rewards", () => {
  for (const y of [NaN, Infinity, Number.MAX_VALUE]) {
    const r = play();
    r.y = y;
    expect(() => r.step(0)).toThrow();
    expect(() => r.world.stream(y)).toThrow();
    expect(r.ore).toBe(0);
  }
});
it("spaces queued auto pickups and never opens a modal", () => {
  const r = play();
  r.auto = true;
  r.pending = 2;
  r.step(0);
  expect(r.pending).toBe(1);
  r.step(0);
  expect(r.pending).toBe(1);
  expect(r.live).toBe(true);
});
