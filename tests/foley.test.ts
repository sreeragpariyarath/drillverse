import { expect, it } from "vitest";
import { synth } from "../src/audio/foley";
import { strength } from "../src/engine/world";
import type { Signal } from "../src/engine/run";
it("keeps impact, reward and ability samples finite and audible without clipping", () => {
  const cues = [
    ...Object.keys(strength),
    "Magnet",
    "Shield",
    "Overdrive",
    "click",
    "blast",
    "zone",
    "buy",
    "damage",
    "end",
  ] as Signal[];
  for (const cue of cues) {
    const data = synth(cue);
    const peak = data.reduce((n, v) => Math.max(n, Math.abs(v)), 0);
    expect(peak, cue).toBeGreaterThan(0.1);
    expect(peak, cue).toBeLessThan(1);
    expect(Math.abs(data.at(-1)!)).toBeLessThan(0.01);
  }
  expect(synth("Shield")).not.toEqual(synth("Magnet"));
});

import { bonuses } from "../src/rendering/bonuses";
import { perks } from "../src/engine/run";
it("covers every perk with a distinct bounded sound per family", () => {
  expect(bonuses.length).toBe(perks.length);
  const families = new Set(bonuses.map((b) => b[0]));
  const signatures = new Set<string>();
  for (const family of families) {
    const pcm = synth("bonus", family);
    expect(pcm.every(Number.isFinite)).toBe(true);
    const peak = pcm.reduce((p, x) => Math.max(p, Math.abs(x)), 0);
    expect(peak).toBeGreaterThan(0.1);
    expect(peak).toBeLessThan(1);
    expect(Math.abs(pcm.at(-1)!)).toBe(0);
    signatures.add(pcm.filter((_, i) => i % 500 === 0).join());
  }
  expect(signatures.size).toBe(families.size);
});
