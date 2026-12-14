export const zones = [
  "Surface Mines",
  "Fossil Depths",
  "Crystal Caverns",
  "Magma Abyss",
  "Alien Core",
];
export const biome = (d: number) =>
  d >= 5000 ? 4 : d >= 2500 ? 3 : d >= 1000 ? 2 : d >= 250 ? 1 : 0;
export const clamp = (v: number, a = 0, b = 100) => Math.max(a, Math.min(v, b));
export function hash(x: number, y: number, s: number) {
  let n =
    Math.imul(x + 97, 374761393) ^
    Math.imul(y + 173, 668265263) ^
    Math.imul(s, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export const strength = {
  air: 0,
  dirt: 0.12,
  stone: 0.6,
  hard: 2.1,
  steel: 3.7,
  gold: 0.55,
  violet: 0.65,
  cyan: 0.5,
  rare: 1,
  gas: 0.3,
  loose: 0.35,
  fossil: 1,
  chest: 0.75,
  repair: 0.55,
  ice: 0.5,
  lava: 1,
  hex: 1,
  spikes: 1,
  vent: 0.65,
  saw: 0.8,
  grasp: 0.7,
  icicles: 0.6,
  relic: 0.8,
  rift: 0.6,
};
export type Kind = keyof typeof strength;
export type Cell = { x: number; y: number; kind: Kind; hp: number };
export const route = (y: number) => Math.round(4 * Math.sin(y * 0.115));
const intro: Record<string, Kind> = {
  "0,0": "gold",
  "0,1": "cyan",
  "0,2": "stone",
  "0,3": "gold",
  "0,4": "gas",
  "1,4": "gold",
  "-1,4": "violet",
  "0,10": "violet",
  "1,10": "violet",
  "-1,10": "gold",
  "-3,-4": "gold",
  "3,-3": "violet",
  "4,-4": "violet",
  "5,-5": "violet",
  "2,-2": "violet",
  "-6,-2": "gold",
  "-6,-1": "gold",
  "-7,1": "cyan",
  "-6,1": "cyan",
  "6,-4": "chest",
  "2,0": "gold",
  "3,0": "gold",
  "-4,2": "gold",
  "-5,2": "gold",
  "5,2": "lava",
  "6,1": "lava",
  "7,1": "lava",
  "-3,1": "gas",
  "-2,1": "gold",
  "4,3": "cyan",
  "-2,3": "violet",
  "-2,0": "stone",
};
export function terrain(x: number, y: number, seed: number): Kind {
  if (y < 5) {
    if (y < 0 && Math.abs(x) <= 1 + Math.floor((-y - 1) / 3)) return "air";
    if (intro[[x, y].join()]) return intro[[x, y].join()];
    if (y < 0) return hash(x, y, 13) < 0.18 ? "air" : "stone";
    return hash(x, y, 7) < 0.16 ? "hard" : "stone";
  }
  const b = biome(y * 4),
    r = hash(x, y, seed);
  if (x === route(y))
    return y % 33 === 0
      ? "rare"
      : r < 0.21
        ? "gold"
        : r < 0.43
          ? "dirt"
          : "stone";
  if (r < 0.06) return "air";
  if (r < 0.075) return "repair";
  if (r < 0.094) return "ice";
  if (r < 0.105) return "rare";
  if (r < 0.113) return "chest";
  if (r < 0.153) return "gas";
  if (r < 0.19) return "cyan";
  if (r < 0.228 + (b === 2 ? 0.09 : 0)) return "violet";
  if (r > 0.985 && b >= 4) return "relic";
  if (r > 0.94 && b >= 4) return "rift";
  if (r > 0.951 && b === 1) return "fossil";
  if (r > 0.89 && b === 1) return "loose";
  if (r > 0.97 || (b === 3 && r > 0.85)) return "lava";
  if (r > 0.88 && b >= 1) return "steel";
  if (r > 0.71) return "hard";
  if (hash(Math.floor(x / 2), Math.floor(y / 2), seed + 3) < 0.22 || r < 0.273)
    return "gold";
  return r < 0.43 ? "dirt" : "stone";
}
// Streaming strips, 17 lanes centered on the initial drill.
export class World {
  rows = new Map<number, Cell[]>();
  constructor(
    readonly seed: number,
    readonly area = 3,
  ) {
    this.stream(0);
  }
  get(x: number, y: number) {
    return this.rows.get(y)?.[x + 8];
  }
  stream(center: number) {
    if (!Number.isSafeInteger(center) || Math.abs(center) > 250000000)
      throw new RangeError("Invalid terrain row");
    for (const y of this.rows.keys())
      if (y < center - 18 || y > center + 22) this.rows.delete(y);
    for (let y = center - 18; y <= center + 22; y++)
      if (!this.rows.has(y))
        this.rows.set(
          y,
          Array.from({ length: 17 }, (_, i) => {
            const x = i - 8,
              kind = themed(x, y, this.seed, this.area);
            return { x, y, kind, hp: strength[kind] };
          }),
        );
  }
}

export function themed(x: number, y: number, seed: number, area: number): Kind {
  const k = terrain(x, y, seed);
  if (area === 3 || x === route(y)) return k;
  const roll = hash(x, y, seed + 73);
  if (
    y >= 65 &&
    (x + y) % 4 === 0 &&
    (k === "stone" || k === "hard" || k === "steel") &&
    hash(x, y, seed + 131) < Math.min(0.34, 0.12 + (y - 65) * 0.00055)
  )
    return (["saw", "grasp", "icicles"] as const)[area];
  if (y > 60 && y % 90 < 4 && Math.abs(x) < 4) {
    const variant = Math.floor(y / 90) % 3;
    return y % 90 === 3
      ? (["gold", "violet", "rare"] as const)[variant]
      : "air";
  }
  if (
    area === 0 &&
    y >= 40 &&
    (x + y) % 4 === 0 &&
    (k === "stone" || k === "hard") &&
    hash(x, y, seed + 87) < Math.min(0.18, 0.09 + (y - 40) * 0.0004)
  )
    return "vent";
  // Stagger traps so a wide cutter cannot hit two on the same row.
  if (
    (area === 1 || area === 2) &&
    y >= 25 &&
    (x + y) % 4 === 0 &&
    (k === "stone" ||
      k === "hard" ||
      k === "steel" ||
      k === "lava" ||
      k === "gas") &&
    hash(x, y, seed + 87) < Math.min(0.28, 0.09 + (y - 25) * 0.00065)
  )
    return area === 1 ? "hex" : "spikes";
  if (area === 1) {
    if (k === "lava" || (k === "stone" && roll < 0.14)) return "fossil";
    if (k === "gas") return "violet";
  }
  if (area === 2) {
    if (k === "lava" || k === "gas" || (k === "stone" && roll < 0.22))
      return "loose";
    if (k === "violet") return roll < 0.25 ? "cyan" : "violet";
  }
  if (k === "rift" || k === "relic" || k === "fossil" || k === "loose")
    return "stone";
  return k;
}
