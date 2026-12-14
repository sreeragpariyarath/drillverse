import type { ProgressStore } from "./platform";
import { emptyPeriod, credit, periods } from "./contracts";
import { starter, goals, prices, modules, worldPrices } from "./catalog";
import { validRig, restore, type Snapshot } from "./checkpoint";
import { Run, upgrades } from "./run";
export const settings = {
  autoPick: false,
  volume: 65,
  music: 32,
  effects: 80,
  sensitivity: 100,
  mute: false,
  shake: true,
  motion: true,
  flash: true,
  quality: "Auto",
};
export type Settings = typeof settings;
export function reward(r: Run) {
  return {
    id: r.id,
    area: r.area,
    blocks: r.blocks,
    combo: r.bestCombo,
    depth: r.depth,
    ore: r.ore,
    gems: r.gems,
    cores: r.cores,
    daily: r.daily,
    found: [...r.found],
  };
}
type Reward = ReturnType<typeof reward>;
export const fresh = () => ({
  schemaVersion: 4,
  mastery: [0, 0, 0],
  day: emptyPeriod(),
  week: emptyPeriod(),
  progress: Array<number>(30).fill(0),
  checkpoint: null as Snapshot | null,
  machine: 0,
  area: 0,
  owned: [0],
  worlds: [0, 3],
  parts: [] as number[],
  rigs: [starter(), starter(1), starter(2)],
  other: [upgrades.map(() => 0), upgrades.map(() => 0)],
  records: [0, 0, 0, 0],
  discoveries: [] as number[],
  missions: [] as number[],
  revision: 0,
  ore: 0,
  gems: 0,
  cores: 0,
  runs: 0,
  best: 0,
  levels: upgrades.map(() => 0),
  found: [] as number[],
  daily: "",
  score: 0,
  last: "",
  active: null as Reward | null,
  settings: { ...settings },
});
export type Save = ReturnType<typeof fresh>;
export const levels = (s: Save, id = s.machine) =>
  id ? s.other[id - 1] : s.levels;
export const cost = (i: number, l: number, m = 0) => [
  Math.round((50 + i * 8) * 1.45 ** l * (1 + 0.25 * m)),
  l >= 3 ? l * 2 : 0,
  l >= 6 ? l - 5 : 0,
];
export function buy(s: Save, i: number, expected: number) {
  const l = levels(s)[i],
    [o, g, c] = cost(i, l, s.machine);
  if (
    s.active ||
    !Number.isInteger(l) ||
    l !== expected ||
    l >= 10 ||
    s.ore < o ||
    s.gems < g ||
    s.cores < c
  )
    return false;
  s.ore -= o;
  s.gems -= g;
  s.cores -= c;
  levels(s)[i]++;
  return true;
}
export const shop = {
  machine: prices,
  area: worldPrices,
  parts: modules.map((m) => m[2]),
};
export function unlock(s: Save, k: keyof typeof shop, i: number) {
  const list = k === "parts" ? s.parts : k === "area" ? s.worlds : s.owned;
  const price = shop[k][i];
  if (s.active || !int(price) || price > s.ore || list.includes(i))
    return false;
  s.ore -= price;
  list.push(i);
  if (k !== "parts") s[k] = i;
  return true;
}
const cap = 1e9;
export function settle(s: Save, r: Reward, now = Date.now()) {
  if (r.id === s.last || s.active?.id !== r.id) return false;
  for (const k of ["ore", "gems", "cores"] as const)
    s[k] = Math.min(cap, s[k] + r[k]);
  const machine = r.daily ? 0 : s.machine;
  s.mastery[machine] = Math.min(cap, s.mastery[machine] + r.depth);
  for (const period of periods)
    s.gems = Math.min(cap, s.gems + credit(s[period], period, r, now));
  s.runs = Math.min(cap, s.runs + 1);
  s.last = r.id;
  s.active = null;
  s.checkpoint = null;
  if (!r.daily) {
    s.records[r.area] = Math.max(s.records[r.area], r.depth);
    if (r.area < 3)
      goals.forEach(([kind, n], i) => {
        const id = r.area * 10 + i,
          value = {
            Depth: r.depth,
            Gold: r.ore,
            Gems: r.gems,
            Combo: r.combo,
            Blocks: r.blocks,
          }[kind];
        s.progress[id] = Math.max(s.progress[id], value);
        if (value >= n && !s.missions.includes(id)) {
          s.missions.push(id);
          s.gems = Math.min(cap, s.gems + 5);
        }
      });
  }
  if (r.area !== 3)
    s.discoveries = [...new Set([...s.discoveries, ...r.found])];
  else s.found = [...new Set([...s.found, ...r.found])];
  if (r.daily) {
    s.score = Math.max(s.daily === r.daily ? s.score : 0, r.depth);
    s.daily = r.daily;
  } else s.best = Math.max(s.best, r.depth);
  return true;
}
function int(v: unknown, max = cap) {
  return typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= max;
}
function validStats(s: Save | Reward) {
  return (
    int(s.ore) &&
    int(s.gems) &&
    int(s.cores) &&
    Array.isArray(s.found) &&
    s.found.length <= 30 &&
    s.found.every((v) => int(v, 29)) &&
    typeof s.daily === "string" &&
    /^(\d{4}-\d\d-\d\d)?$/.test(s.daily)
  );
}
export function decode(raw: string): Save {
  const s = JSON.parse(raw) as Save,
    a = s.active,
    o = s.settings;
  if (
    s.schemaVersion !== 4 ||
    !Array.isArray(s.progress) ||
    s.progress.length !== 30 ||
    !s.progress.every((n) => int(n)) ||
    typeof o.autoPick !== "boolean" ||
    ![s.worlds, s.owned, s.parts, s.missions, s.discoveries].every(
      (a, i) =>
        Array.isArray(a) &&
        a.every((v) => int(v, [3, 2, 9, 29, 29][i])) &&
        a.length === new Set(a).size,
    ) ||
    !s.worlds.includes(0) ||
    !s.owned.includes(0) ||
    !s.owned.includes(s.machine) ||
    !s.worlds.includes(s.area) ||
    !Array.isArray(s.records) ||
    s.records.length !== 4 ||
    !s.records.every((n) => int(n)) ||
    !Array.isArray(s.rigs) ||
    s.rigs.length !== 3 ||
    !s.rigs.every(
      (r, i) =>
        validRig(r) &&
        r.machine === i &&
        r.gear.every((g) => g === -1 || s.parts.includes(g)),
    ) ||
    !Array.isArray(s.other) ||
    s.other.length !== 2 ||
    !s.other.every(
      (a) => Array.isArray(a) && a.length === 12 && a.every((n) => int(n, 10)),
    ) ||
    !validStats(s) ||
    ![s.best, s.score, s.revision, s.runs].every((n) => int(n)) ||
    typeof s.last !== "string" ||
    s.last.length > 80 ||
    !Array.isArray(s.levels) ||
    s.levels.length !== 12 ||
    !s.levels.every((l) => int(l, 10)) ||
    (a !== null &&
      (!validStats(a) ||
        !int(a.depth) ||
        !int(a.area, 3) ||
        !int(a.blocks) ||
        !int(a.combo, 99) ||
        typeof a.id !== "string" ||
        !a.id ||
        a.id.length > 80 ||
        a.id === s.last)) ||
    !["High", "Auto", "Low"].includes(o.quality) ||
    ![o.volume, o.music, o.effects].every((v) => int(v)) ||
    !int(o.sensitivity, 200) ||
    o.sensitivity < 25 ||
    ![o.motion, o.flash, o.shake, o.mute].every((v) => typeof v === "boolean")
  )
    throw Error("Invalid save");
  if (
    !Array.isArray(s.mastery) ||
    s.mastery.length !== 3 ||
    !s.mastery.every((v) => int(v))
  )
    s.mastery = [0, 0, 0];
  for (const period of periods) {
    const e = s[period];
    if (
      !e ||
      !(e.key === -1 || int(e.key)) ||
      !Array.isArray(e.values) ||
      e.values.length !== 3 ||
      !e.values.every((v) => int(v))
    )
      s[period] = emptyPeriod();
  }
  // Locked rigs have never been customizable. Preserve every owned finish.
  for (const id of [1, 2]) {
    const rig = s.rigs[id];
    if (
      !s.owned.includes(id) &&
      rig.paint === id &&
      rig.light === (id === 1 ? 3 : 4) &&
      rig.trail === 5 &&
      rig.shield === 5
    )
      s.rigs[id] = { ...starter(id), gear: rig.gear };
  }
  return s;
}
export const key = "drillverse.v4";
export function migrate(raw: string) {
  const old = JSON.parse(raw);
  if (old.schemaVersion === 3) {
    const progress = Array.from({ length: 30 }, (_, i) =>
      goals[i % 10][0] === "Depth"
        ? old.records[Math.floor(i / 10)]
        : old.missions.includes(i)
          ? goals[i % 10][1]
          : 0,
    );
    old.rigs = old.rigs.map((r: Save["rigs"][number]) => ({
      ...r,
      shield: r.light,
      trail: 5,
    }));
    return decode(JSON.stringify({ ...old, progress, schemaVersion: 4 }));
  }
  if (old.schemaVersion !== 2) throw Error("Unsupported legacy version");
  const s = fresh();
  for (const k of [
    "revision",
    "ore",
    "gems",
    "cores",
    "runs",
    "best",
    "levels",
    "found",
    "daily",
    "score",
    "last",
  ] as const)
    Object.assign(s, { [k]: old[k] });
  s.records[3] = old.best;
  s.settings = { ...old.settings, autoPick: false };
  if (old.active) s.active = { ...old.active, area: 3, blocks: 0, combo: 0 };
  const result = decode(JSON.stringify(s));
  if (result.active) settle(result, result.active);
  return result;
}
export class Vault {
  data = fresh();
  warning = "";
  raw: string | null = null;
  previous: string | null = null;
  recovered = false;
  blocked = false;
  get storage(): ProgressStore {
    if (this.backend === null) throw Error("Portal save unavailable");
    return this.backend ?? localStorage;
  }
  constructor(private backend?: ProgressStore | null) {
    if (backend === null) {
      this.stop("CrazyGames save unavailable");
      return;
    }
    try {
      this.raw = this.storage.getItem(key);
      if (this.raw && JSON.parse(this.raw)?.schemaVersion > 4) {
        this.stop("Newer save protected");
        return;
      }
      if (this.raw) this.data = decode(this.raw);
      this.previous = this.raw;
      if (!this.raw) {
        const backup = this.storage.getItem(key + ".backup");
        if (backup) {
          this.data = decode(backup);
          this.warning = "Restored backup";
        } else {
          const prev = "drillverse.v3";
          const name =
            this.storage.getItem(prev) || this.storage.getItem(prev + ".backup")
              ? prev
              : "deepcore.rush.2";
          const legacy =
            this.storage.getItem(name) ||
            this.storage.getItem(name + ".backup");
          if (legacy) {
            try {
              this.data = migrate(legacy);
            } catch {
              this.data = migrate(this.storage.getItem(name + ".backup")!);
            }
            this.write();
          }
        }
      }
    } catch {
      try {
        this.previous = this.storage.getItem(key + ".backup");
        this.data = decode(this.previous!);
        this.warning = "Restored backup";
      } catch {
        this.stop("Storage unavailable or unreadable");
        return;
      }
    }
    const active = this.data.active;
    if (active) {
      try {
        const r = restore(this.data.checkpoint!);
        if (JSON.stringify(reward(r)) !== JSON.stringify(active))
          throw Error("Inconsistent checkpoint");
        return;
      } catch {
        this.recovered = settle(this.data, active);
      }

      this.write();
    }
  }
  stop(s: string) {
    this.blocked = true;
    this.warning = s + " · Session only";
  }
  write() {
    if (this.blocked) return;
    try {
      if (this.storage.getItem(key) !== this.raw) {
        this.stop("Save changed in another tab");
        return;
      }
      this.data.revision++;
      const next = JSON.stringify(this.data);
      if (next.length > 256 * 1024) throw Error("Save too large");
      decode(next);
      if (this.previous) this.storage.setItem(key + ".backup", this.previous);
      this.storage.setItem(key, next);
      this.previous = this.raw = next;
    } catch {
      this.stop("Could not save");
    }
  }
}
