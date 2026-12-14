import { Run, perks } from "./run";
import { strength } from "./world";
import { modules, paints, type Rig } from "./catalog";
export const int = (n: unknown, max = 1e9): n is number =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= 0 && n <= max;
export function validRig(r: Rig) {
  return (
    r &&
    int(r.machine, 2) &&
    int(r.paint, paints.length - 1) &&
    int(r.light, paints.length - 1) &&
    int(r.trail, paints.length - 1) &&
    int(r.shield, paints.length - 1) &&
    Array.isArray(r.gear) &&
    r.gear.length === 4 &&
    r.gear.every(
      (g, i) =>
        g === -1 ||
        (int(g, 9) &&
          modules[g][1] === (i === 2 ? 1 : i) &&
          r.gear.indexOf(g) === i),
    )
  );
}
const fields = [
  "x",
  "y",
  "vx",
  "time",
  "hull",
  "heat",
  "max",
  "ore",
  "gems",
  "cores",
  "combo",
  "comboTime",
  "zone",
  "nextPerk",
  "ticks",
  "blocks",
  "bestCombo",
  "charge",
  "frenzy",
  "shieldGap",
  "curse",
  "slide",
  "offerTime",
  "center",
  "pending",
  "impact",
] as const;
export function snapshot(r: Run) {
  return {
    version: 2,
    depthGold: r.depthGold,
    pickup: r.pickup && {
      row: r.pickup.row,
      columns: r.pickup.columns.slice(),
    },
    lastPickup: r.lastPickup,
    seed: r.seed,
    id: r.id,
    day: r.daily,
    area: r.area,
    rig: r.rig,
    levels: r.levels,
    losses: r.losses.slice(),
    dodges: r.dodges,
    exposure: r.exposure.slice(),
    nextPatrol: r.nextPatrol,
    nextHunt: r.nextHunt,
    threat: r.threat && { ...r.threat },
    numbers: fields.map((k) => r[k]),
    powers: [...r.powers],
    offers: r.offers.slice(),
    found: r.found.slice(),
    active: r.active.slice(),
    cd: r.cd.slice(),
    emergency: r.emergency,
    repaired: r.repaired,
    auto: r.auto,
    cells: [...r.world.rows.values()]
      .flat()
      .map(({ x, y, hp, kind }) => ({ x, y, hp, kind })),
    queue: r.queue.map((c) => [c.x, c.y]),
  };
}
export type Snapshot = ReturnType<typeof snapshot>;
export function restore(c: Snapshot) {
  const legacy = c?.version === 1;
  if (legacy && c.rig)
    c = { ...c, rig: { ...c.rig, shield: c.rig.light, trail: 5 } };
  if (
    !c ||
    (!legacy && c.version !== 2) ||
    !validRig(c.rig) ||
    !int(c.area, 3) ||
    !int(c.seed, 2 ** 31) ||
    !Array.isArray(c.levels) ||
    c.levels.length !== 12 ||
    !c.levels.every((n) => int(n, 10)) ||
    typeof c.id !== "string" ||
    typeof c.day !== "string"
  )
    throw Error("Unknown run");
  const r = new Run(c.seed, c.levels, c.id, c.day, c.area, c.rig);
  if (
    !Array.isArray(c.numbers) ||
    c.numbers.length !== fields.length ||
    !c.numbers.every((n) => Number.isFinite(n) && Math.abs(n) <= 1e9)
  )
    throw Error("Invalid state");
  if (
    Array.isArray(c.exposure) &&
    c.exposure.length === perks.length &&
    c.exposure.every((v) => int(v))
  )
    r.exposure = c.exposure.slice();
  if (
    Array.isArray(c.losses) &&
    c.losses.length === 3 &&
    c.losses.every((v) => Number.isFinite(v) && v >= 0 && v <= 1e9)
  )
    r.losses = c.losses.slice();
  if (int(c.dodges)) r.dodges = c.dodges;
  if (int(c.nextPatrol)) r.nextPatrol = c.nextPatrol;
  if (int(c.nextHunt)) r.nextHunt = c.nextHunt;
  const h = c.threat;
  if (
    h &&
    (r.area === 3 ? int(h.region, 4) && !h.patrol : h.region === undefined) &&
    Number.isFinite(h.x) &&
    Math.abs(h.x) <= 7.8 &&
    int(h.total, r.area === 0 || r.area === 3 ? 156 : 132) &&
    h.total >= 90 &&
    Number.isInteger(h.remaining) &&
    h.remaining >= -15 &&
    h.remaining <= h.total &&
    (h.patrol === undefined || typeof h.patrol === "boolean") &&
    h.radius === (h.patrol ? 0.88 : r.attackRadius)
  )
    r.threat = { ...h };
  fields.forEach((k, i) => (r[k] = c.numbers[i]));
  r.depthGold = c.depthGold === undefined ? 0 : c.depthGold;
  if (
    !int(r.depthGold, 400) ||
    r.depthGold % 100 !== 0 ||
    r.depthGold > Math.floor(r.depth / 250) * 100
  )
    throw Error("Invalid depth bonus");
  if (
    Math.abs(r.x) > 7.8 ||
    r.y < 0 ||
    r.hull <= 0 ||
    r.hull > r.max ||
    r.max > 400 ||
    r.heat < 0 ||
    r.heat > 100 ||
    !int(r.zone, 4) ||
    !int(r.pending) ||
    !int(r.ticks) ||
    ![c.auto, c.emergency, c.repaired].every((v) => typeof v === "boolean") ||
    ![c.cd, c.active].every(
      (a) =>
        Array.isArray(a) &&
        a.length === 3 &&
        a.every((n) => Number.isFinite(n) && n >= 0 && n <= 60),
    ) ||
    ![c.offers, c.powers].every(
      (a) => Array.isArray(a) && a.every((n) => int(n, perks.length - 1)),
    ) ||
    c.offers.length > 3 ||
    !Array.isArray(c.found) ||
    !c.found.every((n) => int(n, 29))
  )
    throw Error("Invalid counters");
  r.world.stream(Math.floor(r.y));
  const seen = new Set();
  if (c.cells.length !== 697 || c.queue.length > 4096)
    throw Error("Invalid bounds");
  for (const cell of c.cells) {
    const { x, y, hp, kind } = cell,
      target = r.world.get(x, y);
    if (
      !target ||
      seen.has(target) ||
      !Object.hasOwn(strength, kind) ||
      !Number.isFinite(hp) ||
      hp < 0 ||
      hp > strength[kind]
    )
      throw Error("Invalid cell");
    target.hp = hp;
    target.kind = kind;
    seen.add(target);
  }
  r.queue = c.queue.map(([x, y]) => {
    const cell = r.world.get(x, y);
    if (!cell) throw Error("Invalid chain");
    return cell;
  });
  if (r.area === 1 && r.rig.machine === 1) r.curse = 0;
  if (r.area === 2 && r.rig.machine === 2) r.slide = 0;
  r.powers = new Set(c.powers);
  r.offers = c.offers.slice();
  r.found = c.found.slice();
  r.cd = c.cd.slice();
  r.active = c.active.slice();
  r.auto = c.auto;
  r.emergency = c.emergency;
  r.repaired = c.repaired;
  r.phase = "playing";
  if (legacy) {
    if (r.offers.length) r.choose(r.offers[r.nearest]);
  } else {
    const group = c.pickup;
    if (
      !Number.isFinite(c.lastPickup) ||
      c.lastPickup > r.depth ||
      !int(r.charge, 100) ||
      r.frenzy < 0 ||
      r.frenzy > 8 ||
      !!group !== !!r.offers.length ||
      (group &&
        (!int(group.row) ||
          group.row <= r.y ||
          group.row > r.y + 16 ||
          !Array.isArray(group.columns) ||
          group.columns.length !== r.offers.length ||
          !group.columns.every(
            (x, i) =>
              Number.isInteger(x) &&
              Math.abs(x) <= 8 &&
              (!i || x > group.columns[i - 1]) &&
              r.world.get(x, group.row)?.kind === "air",
          )))
    )
      throw Error("Invalid pickup group");
    r.pickup = group;
    r.lastPickup = c.lastPickup;
  }
  r.reasons.add("manual");
  return r;
}
