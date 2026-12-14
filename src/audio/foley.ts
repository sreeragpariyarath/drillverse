import type { Signal } from "../engine/run";
// Each strike combines a pitched body, filtered fracture noise and secondary
// impacts. Bake once per cue, then vary speed and position at playback.
import type { bonuses } from "../rendering/bonuses";
export type Family = (typeof bonuses)[number][0];
const chords: Record<Family, number[]> = {
  repair: [392, 494, 587, 784],
  ice: [1760, 1318, 2093],
  speed: [220, 440, 880],
  power: [110, 165, 330],
  magnet: [784, 523, 392, 784],
  shield: [196, 294, 392],
  gold: [988, 1318],
  violet: [659, 988, 1318, 1976],
  rare: [784, 1175, 1568, 1976],
  rock: [147, 220],
  blast: [165, 82],
  chain: [494, 740, 988, 1480],
  combo: [523, 659, 784, 1047],
};
export function synth(k: Signal, family?: Family) {
  const rate = 24000;
  const blast = k === "blast" || k === "end";
  const out = new Float32Array(
    rate * (blast ? 1.25 : k === "click" ? 0.13 : 0.8),
  );
  let seed = 911;
  const rand = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296;
  function layer(
    start: number,
    d: number,
    from: number,
    to: number,
    level: number,
    noise = 0,
    attack = 0.002,
  ) {
    let phase = 0,
      low = 0;
    const offset = Math.round(rate * start);
    for (let i = 0; i < d * rate && offset + i < out.length; i++) {
      const t = i / rate,
        u = t / d,
        f = to + (from - to) * (1 - u) ** 4;
      phase += (Math.PI * 2 * f) / rate;
      low += Math.min(0.98, (6 * f) / rate) * (rand() * 2 - 1 - low);
      const v = noise ? low * noise : Math.sin(phase);
      out[offset + i] +=
        level * v * Math.min(1, t / attack) * Math.exp(-5 * u) * (1 - u ** 8);
    }
  }
  const metal = (t: number, f: number, g: number) => {
    [1, 1.496, 2.71, 4.24].forEach((r, i) =>
      layer(t, 0.42 - i * 0.08, f * r * 1.008, f * r, g / (1 + i)),
    );
  };
  if (k === "bonus" && family) {
    const heavy = family === "rock" || family === "blast" || family === "power";
    const sweep =
      family === "speed" || family === "magnet" || family === "shield";
    const glass =
      family === "violet" ||
      family === "ice" ||
      family === "rare" ||
      family === "gold";
    layer(0, heavy ? 0.48 : 0.15, heavy ? 225 : 442, heavy ? 47 : 124, 0.44);
    if (heavy) layer(0.01, 0.45, 3200, 150, 0.57, 2);
    if (sweep)
      layer(
        0,
        0.59,
        family === "magnet" ? 1450 : 100,
        family === "magnet" ? 195 : 1200,
        0.22,
        0,
        0.055,
      );
    if (family === "ice") layer(0, 0.36, 6500, 1400, 0.32, 1);
    chords[family].forEach((hz, i) => {
      const start =
        0.018 +
        i * (family === "chain" ? 0.042 : family === "repair" ? 0.097 : 0.073);
      if (glass || heavy) metal(start, hz, 0.235);
      else {
        layer(start, 0.45, hz * 0.88, hz, 0.32, 0, 0.009);
        layer(start + 0.01, 0.36, hz * 2.01, hz * 2, 0.095);
      }
    });
  } else if (k === "click") {
    layer(0, 0.048, 3800, 700, 0.5, 1);
    layer(0.012, 0.11, 350, 133, 0.42);
    layer(0.021, 0.06, 1820, 1400, 0.08);
  } else if (blast || k === "damage") {
    layer(0, 0.14, 7400, 440, 0.85, 1);
    layer(0.012, blast ? 0.97 : 0.42, 127, 33, 0.81);
    layer(0.015, blast ? 1.2 : 0.45, 520, 95, 0.78, 3);
    for (let j = 0; j < 14; j++)
      layer(
        0.06 + rand() ** 2 * 0.68,
        0.112,
        1400 + rand() * 3000,
        260,
        0.22,
        1,
      );
    if (k === "damage") metal(0.035, 258, 0.34);
    if (k === "end") layer(0.23, 0.97, 335, 54, 0.55);
  } else if (["Magnet", "Shield", "Overdrive", "rift", "relic"].includes(k)) {
    const shield = k === "Shield",
      turbo = k === "Overdrive";
    layer(0, 0.75, 160, 3800, 0.79, 2, 0.12);
    for (let j = 0; j < 4; j++)
      layer(
        j * 0.036,
        0.62,
        shield ? 968 : turbo ? 48 : 180 + j * 80,
        shield ? 330 + j * 2 : turbo ? 228 + j * 3 : 1210,
        0.19,
        0,
        0.037,
      );
    if (shield) metal(0.12, 654, 0.29);
    if (turbo) layer(0.04, 0.56, 114, 41, 0.8);
  } else if (
    [
      "gold",
      "cyan",
      "violet",
      "rare",
      "repair",
      "bonus",
      "buy",
      "chest",
      "zone",
      "ice",
    ].includes(k)
  ) {
    const f =
      k === "gold"
        ? 784
        : k === "violet"
          ? 523
          : k === "cyan" || k === "ice"
            ? 988
            : 659;
    layer(0, 0.082, 7300, 620, 0.34, 1);
    layer(0, 0.137, 238, 85, 0.38);
    const notes =
      k === "gold"
        ? [1, 1.5]
        : k === "repair"
          ? [0.5, 0.75, 1]
          : k === "cyan" || k === "violet"
            ? [1, 1.25, 2]
            : [0.5, 0.75, 1, 1.25, 1.5];
    notes.forEach((v, i) => metal(0.007 + i * 0.063, f * v, 0.205));
  } else {
    const hard = k === "steel" || k === "hard",
      dirt = k === "dirt";
    layer(0, 0.18, hard ? 4900 : 1900, 160, 0.65, 1);
    layer(0.004, 0.23, hard ? 234 : 156, dirt ? 65 : 39, dirt ? 0.32 : 0.58);
    layer(0.016, 0.36, 520, 180, 0.46, 2);
    if (hard) metal(0.009, k === "steel" ? 685 : 363, 0.17);
    if (k === "lava" || k === "gas") layer(0.03, 0.72, 3300, 600, 0.46, 1);
    for (let j = 0; j < (dirt ? 4 : 9); j++) {
      const t = 0.015 + rand() ** 2 * 0.27,
        f = rand() * 1400 + 400;
      layer(t, 0.063, f * 2, f, 0.22, 1);
      layer(t, 0.055, f, f * 0.4, 0.053);
    }
  }
  // Early reflections from the shaft walls.
  for (let i = 0; i < out.length; i++)
    out[i] = Math.tanh(
      out[i] + 0.18 * (out[i - 1439] || 0) + 0.1 * (out[i - 2503] || 0),
    );
  // Fade the reflection tail to silence at the sample boundary.
  for (let i = 0; i < 240; i++) out[out.length - 1 - i] *= i / 240;
  return out;
}
