import { starter, stats, finds } from "./catalog";
import {
  World,
  biome,
  clamp,
  zones,
  hash,
  type Cell,
  type Kind,
} from "./world";
export const upgrades = [
  "Drill strength",
  "Machine health",
  "Cooling system",
  "Engine speed",
  "Handling",
  "Magnet range",
  "Gold bonus",
  "Crystal explosion",
  "Shield duration",
  "Turbo power",
  "Ability recharge",
  "Repair strength",
];
export const drills = ["Pioneer", "Excavator", "Plasma Fang", "Core Devourer"];
export const tier = (levels: number[]) =>
  [5, 16, 34].filter((i) => levels.reduce((a, b) => a + b, 0) >= i).length;
export const abilities = ["Magnet", "Overdrive", "Shield"],
  cooldowns = [12, 18, 25];
export const perks = [
  "Power +35%",
  "Heat gain −25%",
  "Speed +20%",
  "Magnet range +2",
  "Gold +30%",
  "Double Gems",
  "Health +35",
  "Repair 50 health",
  "Blast radius +1",
  "Chain reach +1",
  "Combo time +2s",
  "Double combo bonus",
  "Shield +2s",
  "Shield cooldown −25%",
  "Turbo +2s",
  "Boost power ×2",
  "Magnet +2s",
  "Magnet cooldown −30%",
  "Double coolant",
  "Relic shield +5s",
  "Last stand shield",
  "Emergency repair",
  "Easier rock breaking",
  "Double rare yield",
];
export const minerals =
  "Pyrite Topaz Citrine Amber Zircon Garnet Calcite Jet Jasper Agate Onyx Opal Iolite Fluorite Quartz Spinel Azurite Beryl Obsidian Basalt Sulfur Ruby Olivine Hematite Xenotime Peridot Jade Malachite Emerald Alexandrite".split(
    " ",
  );
export type Signal =
  | Kind
  | "blast"
  | "damage"
  | "zone"
  | "end"
  | "bonus"
  | "buy"
  | "click"
  | "Magnet"
  | "Shield"
  | "Overdrive";
export const dt = 1 / 60;
export type PickupGroup = { row: number; columns: number[] };
export const perkIcons = [
  0, 2, 3, 5, 6, 23, 1, 11, 7, 7, 10, 22, 8, 8, 9, 9, 5, 5, 2, 8, 8, 11, 0, 23,
];
export const expeditionNames = [
  "Basalt King",
  "Fossil Tyrant",
  "Crystal Guardian",
  "Lava Demon",
  "Alien Overlord",
];
export class Run {
  exposure = perks.map(() => 0);
  losses = [0, 0, 0];
  dodges = 0;
  get enemy() {
    if (this.area === 3)
      return expeditionNames[this.threat?.region ?? this.zone];
    return (
      this.threat?.patrol
        ? ["Rock crab", "Vampire bat", "Frost wolf"]
        : ["Basalt King", "Crypt Warden", "Frost Titan"]
    )[this.area];
  }

  pickup: PickupGroup | null = null;
  lastPickup = -100;

  world: World;
  power: number[];
  ticks = 0;
  blocks = 0;
  bestCombo = 0;
  charge = 0;
  frenzy = 0;
  shieldGap = 0;
  curse = 0;
  slide = 0;
  offerTime = 0;
  center = 0;
  pending = 0;
  depthGold = 0;
  impact = 0;
  auto = false;
  get reach() {
    return (
      0.83 +
      (this.rig.machine === 2 ? 0.42 : 0) +
      (this.rig.gear.includes(0) ? 0.35 : 0)
    );
  }
  get lanes() {
    return (
      this.pickup?.columns ?? [this.center - 2, this.center, this.center + 2]
    );
  }
  get nearest() {
    const lanes = this.lanes;
    return this.offers.reduce(
      (best, _, i) =>
        Math.abs(this.x - lanes[i]) < Math.abs(this.x - lanes[best]) ? i : best,
      0,
    );
  }
  unleash() {
    if (this.live && this.charge >= 100 && !this.frenzy) {
      this.charge = 0;
      this.frenzy = 8;
      if (this.area === 1 && !this.away && !this.shieldGap && !this.active[2]) {
        this.active[2] = 1.5;
        this.notify("Ghost shield · 1.5s");
      } else this.notify("Super Drill • 8 seconds");
      this.emit("blast", this.x, this.y);
    }
  }

  x = 0;
  y = 0;
  vx = 0;
  time = 0;
  hull: number;
  max: number;
  heat = 0;
  ore = 0;
  gems = 0;
  cores = 0;
  combo = 0;
  comboTime = 0;
  zone = 0;
  found: number[] = [];
  powers = new Set<number>();
  offers: number[] = [];
  active = [0, 0, 0];
  cd = [0, 0, 0];
  queue: Cell[] = [];
  reasons = new Set<string>();
  phase: "ready" | "playing" | "perk" | "ended" = "ready";
  note = "";
  noteTime = 0;
  acquired: { id: number; until: number } | null = null;
  gemGain = 0;
  gemUntil = 0;
  gain = 0;
  gainTime = 0;
  contact = false;
  nextPerk = 180;
  emergency = false;
  repaired = false;
  emit: (s: Signal, x: number, y: number) => void = () => {};
  constructor(
    readonly seed: number,
    readonly levels = upgrades.map(() => 0),
    readonly id = String(seed),
    readonly daily = "",
    readonly area = 3,
    readonly rig = starter(),
  ) {
    this.world = new World(seed, area);
    this.power = stats(levels, rig);
    // Preserve garage stats. Apply terrain modifiers only to this run.
    if (this.away) {
      this.power[0] *= 0.77;
      this.power[3] *= 0.78;
      this.power[2] *= 1.22;
    } else if (area === 2) {
      this.power[3] *= 1.78;
      this.power[4] *= 1.85;
      this.power[2] *= 0.52;
    }
    this.hull = this.max = this.power[1];
  }
  get depth() {
    return Math.floor(this.y * 4);
  }
  get live() {
    return this.phase === "playing" && !this.reasons.size;
  }
  has(i: number) {
    return +this.powers.has(i);
  }
  notify(s: string) {
    this.note = s;
    this.noteTime = 1.45;
  }
  use(i: number) {
    if (
      !this.live ||
      this.cd[i] !== 0 ||
      this.active[i] > 0 ||
      (i === 2 && this.shieldGap > 0)
    )
      return;
    this.cd[i] =
      cooldowns[i] *
      (this.power[10] / 100) *
      (1 - [0.3 * this.has(17), 0, 0.25 * this.has(13)][i]);
    this.active[i] = [
      4 + 2 * this.has(16),
      3.5 + 2 * this.has(14),
      this.power[8] + 2 * this.has(12),
    ][i];
    this.emit(abilities[i] as Signal, this.x, this.y);
  }
  choose(i: number) {
    if (!this.live || !this.offers.includes(i)) return;
    this.powers.add(i);
    if (i === 6) {
      this.max += 35;
      this.hull += 35;
    }
    if (i === 7) this.hull = Math.min(this.hull + 50, this.max);
    this.acquired = { id: i, until: this.time + 2.2 };
    const group = this.pickup;
    this.emit(
      "bonus",
      group?.columns[this.offers.indexOf(i)] ?? this.x,
      group ? group.row - 0.19 : this.y,
    );
    this.pickup = null;
    this.offerTime = 0;
    this.offers = [];
  }
  hurt(n: number, enemy = false) {
    if (this.active[2] > 0) {
      if (n > 1) this.impact = 0.6;
      return;
    }
    this.losses[enemy ? 1 : 0] += Math.min(this.hull, n);
    this.hull = Math.max(0, this.hull - n);
    if (n > 1) this.emit("damage", this.x, this.y);
  }
  get hostile() {
    return this.area === 1 || this.area === 2;
  }
  get away() {
    return this.area !== 3 && this.rig.machine !== this.area;
  }
  get armoured() {
    return this.area === 2 && !this.away;
  }
  nextPatrol = 160;
  nextHunt = 0;
  threat: {
    x: number;
    remaining: number;
    total: number;
    radius: number;
    patrol?: boolean;
    region?: number;
  } | null = null;
  get targeted() {
    return (
      !!this.threat && Math.abs(this.x - this.threat.x) <= this.threat.radius
    );
  }
  get attackRadius() {
    return this.area === 0 ? 1 : this.area === 1 ? 1.15 : 1.45;
  }
  private hunt() {
    if (this.pickup) return;
    const h = this.threat;
    if (!h) {
      if (this.area === 3) {
        const region = biome(this.depth);
        if (this.depth < (this.nextHunt || 130)) return;
        const total = 144 - region * 10;
        this.threat = {
          x: this.x,
          total,
          remaining: total,
          radius: this.attackRadius,
          region,
        };
        this.emit("rift", this.x, this.y);
        return;
      }
      const bossAt = this.nextHunt || [320, 250, 300][this.area];
      const patrol = this.depth < bossAt;
      if (patrol && (this.depth < this.nextPatrol || bossAt - this.depth < 45))
        return;
      const total =
        this.area === 0
          ? Math.max(110, 156 - Math.floor(this.depth / 60))
          : Math.max(90, 132 - Math.floor(this.depth / 55));
      this.threat = {
        patrol,
        x: this.x,
        remaining: total,
        total,
        radius: patrol ? 0.88 : this.attackRadius,
      };
      this.emit("rift", this.x, this.y);
      return;
    }
    h.remaining--;
    if (h.remaining === 0) {
      this.emit("blast", h.x, this.y);
      if (!this.targeted) this.dodges++;
      if (h.region !== undefined) {
        if (!this.targeted) this.notify("Dodged!");
        else if (this.active[2]) this.notify("Attack blocked");
        else {
          this.hurt(10 + h.region * 3, true);
          if (h.region === 1) this.slide = 1.5;
          if (h.region === 2) this.comboTime = 0;
          if (h.region === 4) this.curse = 3;
          if (h.region === 0 || h.region === 3)
            this.heat = clamp(this.heat + (h.region ? 22 : 10));
          this.notify(
            [
              "Steam blast",
              "Bone grip",
              "Combo shattered",
              "Magma surge",
              "Magnet disrupted",
            ][h.region],
          );
        }
        return;
      }
      if (h.patrol) {
        if (!this.targeted) this.notify("Dodged!");
        else if (this.active[2]) {
          this.active[2] = Math.max(1 / 60, this.active[2] - 1.5);
          this.notify("Blocked · Shield −1.5s");
        } else {
          this.hurt(
            (this.armoured ? 0.65 : 1) *
              Math.min(34, 12 + Math.floor(this.depth / 90)),
            true,
          );
          if (this.area === 0) this.heat = clamp(this.heat + 12);
          if (this.area === 1) this.charge = Math.max(0, this.charge - 15);
          if (this.area === 2 && !this.armoured) this.slide = 1.8;
          this.notify(
            [
              "Rock crab · +12 heat",
              "Vampire bat · Charge lost",
              this.armoured
                ? "Ice armour absorbed part of the hit"
                : "Frost wolf · Slipping",
            ][this.area],
          );
        }
        return;
      }
      if (this.targeted) {
        this.hurt(
          this.area === 0
            ? Math.min(36, 14 + Math.floor(this.depth / 100))
            : Math.min(65, 25 + Math.floor(this.depth / 65)) *
                (this.armoured ? 0.85 : 1),
          true,
        );
        if (!this.active[2]) {
          if (this.area === 0) this.heat = clamp(this.heat + 15);
          else if (this.area === 1) this.charge = Math.max(0, this.charge - 25);
          else if (!this.armoured) this.slide = 2;
          this.notify(
            this.area === 0
              ? "Heat blast · +15 heat"
              : this.area === 1
                ? "Soul drain · Charge lost"
                : this.armoured
                  ? "Ice armour · Grip held"
                  : "Frost shock · Slipping",
          );
        } else {
          this.active[2] = Math.max(1 / 60, this.active[2] - 3);
          this.notify("Blocked · Shield −3s");
        }
      } else this.notify("Dodged!");
    }
    if (h.remaining <= -16) {
      this.threat = null;
      if (h.region !== undefined) {
        this.nextHunt =
          h.region === 4 ? this.depth + 440 : [400, 1180, 2680, 5100][h.region];
        return;
      }
      this.nextPatrol =
        this.depth + Math.max(52, 90 - Math.floor(this.depth / 40));
      if (h.patrol) return;
      this.nextHunt =
        this.depth +
        (this.area === 0 ? 80 : 0) +
        Math.max(106, 165 - Math.floor(this.depth / 22));
    }
  }
  break(c: Cell, secondary = false, magnetic = false) {
    const { kind: k, x, y } = c;
    if (k === "air") return;
    c.kind = "air";
    this.blocks++;
    if (k === "saw" || k === "grasp" || k === "icicles") {
      c.hp = 0;
      if (!secondary) {
        this.hurt(
          Math.min(32, 15 + Math.floor(this.depth / 140)) *
            (this.armoured ? 0.55 : 1),
        );
        if (!this.active[2]) {
          if (k === "grasp") this.slide = 1.5;
          if (k === "saw") this.comboTime = 0;
          if (k === "icicles" && !this.armoured) this.slide = 2;
          this.notify(
            k === "saw"
              ? "Saw · Combo lost"
              : k === "grasp"
                ? "Bone grip · Slow steering"
                : this.armoured
                  ? "Ice armour · Grip held"
                  : "Icicles · Slipping",
          );
        }
      }
      this.emit(k, x, y);
      return;
    }
    if (k === "vent") {
      c.hp = 0;
      if (!secondary && !this.active[2]) {
        this.hurt(this.away ? 12 : 7);
        this.heat = clamp(this.heat + (this.away ? 18 : 10));
        this.notify(
          this.away ? "Steam vent · +18 heat" : "Steam vent · +10 heat",
        );
      }
      this.emit(k, x, y);
      return;
    }
    if (k === "hex" || k === "spikes") {
      c.hp = 0;
      if (!secondary) {
        this.hurt(
          Math.min(32, 16 + Math.floor(this.depth / 120)) *
            (this.armoured ? 0.65 : 1),
        );
        if (!this.active[2])
          this.notify(k === "hex" ? "Hex mine!" : "Ice spikes!");
      }
      this.emit(k, x, y);
      return;
    }
    if (!this.frenzy)
      this.charge = Math.min(100, this.charge + (k === "gold" ? 3 : 1));
    if (!secondary && this.area === 1 && k === "fossil") {
      if (this.rig.machine === 1) {
        this.curse = 0;
        const gain = this.frenzy ? 0 : Math.min(5, 100 - this.charge);
        this.charge += gain;
        this.notify(
          gain
            ? "Soul Harvest · +" + gain + " charge"
            : "Soul Harvest · Curse blocked",
        );
        this.emit("violet", x, y);
      } else {
        this.curse = 4;
        this.notify("Cursed · Magnet weakened");
      }
    }
    if (!secondary && this.area === 2 && k === "loose") {
      if (this.rig.machine === 2) {
        this.slide = 0;
        for (const dx of [-1, 1]) {
          const neighbor = this.world.get(x + dx, y);
          if (neighbor?.kind === "loose") this.queue.push(neighbor);
        }
        this.emit("ice", x, y);
        this.notify("Blizzard Burst · Grip maintained");
      } else {
        this.slide = 2;
        this.notify("Ice · Steer early");
      }
    }

    c.hp = 0;
    const gem = k === "cyan" || k === "violet" || k === "rare";
    let amount = k === "gold" ? 9 : gem ? 4 : 1;
    if (gem) {
      const amount = 1 + this.has(5);
      this.gems += amount;
      if (amount === 2) {
        this.gemGain = (this.time < this.gemUntil ? this.gemGain : 0) + amount;
        this.gemUntil = this.time + 0.85;
      }
    }
    if (k === "rare" || k === "fossil") {
      const index =
        this.area !== 3
          ? this.area * 10 + Math.floor(hash(x, y, this.seed + 70) * 10)
          : 6 * biome(y * 4) + Math.floor(hash(x, y, this.seed + 70) * 6);
      if (!this.found.includes(index)) {
        this.found.push(index);
        this.cores++;
        this.notify(
          (this.area === 3 ? minerals : finds)[index] + " discovered",
        );
      }
      amount +=
        (this.area === 1 && k === "fossil" ? 4 : 16) * (1 + this.has(23));
    }
    if (k === "gold" || gem) {
      const previous = this.combo;
      this.combo = Math.min(99, this.combo + 1);
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.comboTime = 2.6 + 2 * this.has(10);
      if (previous < this.combo && this.combo % 5 === 0)
        amount +=
          (this.daily
            ? this.combo
            : Math.min(this.hostile ? 12 : 30, this.combo)) *
          (1 + this.has(11));
    }
    if (k === "gas" || k === "violet") {
      const r =
        k === "gas"
          ? 2 + this.has(8)
          : this.power[7] + this.has(9) + Number(this.frenzy > 0);
      if (k === "gas") {
        this.emit("blast", x, y);
        this.notify("Chain reaction");
      }
      if (!secondary || k === "gas")
        for (let a = -Math.floor(r); a <= r; a++)
          for (let b = -Math.floor(r); b <= r; b++) {
            const n = this.world.get(x + a, y + b);
            if (
              n &&
              n.kind !== "air" &&
              Math.hypot(a, b) <=
                Math.min(r + 0.12, secondary ? 1.45 : magnetic ? 1.6 : 4)
            )
              this.queue.push(n);
          }
    }
    const above = this.world.get(x, y - 1);
    if (this.area !== 2 && above?.kind === "loose") this.queue.push(above);
    if (k === "lava" && Math.hypot(x - this.x, y - this.y) < 1.25) {
      this.hurt(12);
      if (!this.active[2]) this.heat = Math.min(100, this.heat + 18);
    }
    if (k === "repair" && this.hull > 0 && !secondary) {
      this.hull = Math.min(
        this.max,
        this.hull +
          this.power[11] /
            (1 +
              (this.hostile
                ? Math.max(0, this.depth - 400) / 600
                : Math.max(0, this.depth - 700) / 1100)),
      );
      this.notify("Health restored");
    }
    if (k === "ice") {
      this.heat = Math.max(0, this.heat - 35 * (1 + this.has(18)));
      this.notify("Cooling");
    }
    if (k === "relic" && !secondary && !this.active[2] && !this.shieldGap)
      this.active[2] = Math.max(this.active[2], 2 + 5 * this.has(19));
    if (k === "rift" && !secondary)
      this.active[0] = Math.max(this.active[0], 2);
    if (k === "chest" && !secondary) this.pending++;
    // Pay for steering. A remote break cannot multiply a combo or a frenzy payout.
    if (secondary || magnetic) {
      const base = k === "gold" ? 3 : k === "rare" ? 4 : gem ? 1 : 0;
      amount = Math.round(
        base * (secondary ? 0.5 : 1) * (1 + (this.power[6] - 100) / 300),
      );
    } else {
      const bonus =
        (this.power[6] - 100) / 100 +
        0.3 * this.has(4) +
        (this.frenzy ? 0.35 : 0);
      amount = Math.round(
        amount * (1 + Math.min(0.6, bonus) + Math.max(0, bonus - 0.6) * 0.35),
      );
    }
    this.ore += amount;
    if (amount > 1) {
      this.gain += amount;
      this.gainTime = 0.85;
    }
    this.emit(k, x, y);
  }
  get validMotion() {
    return (
      Number.isFinite(this.x) &&
      Number.isFinite(this.y) &&
      this.y >= 0 &&
      this.y <= 250000000 &&
      Number.isFinite(this.vx) &&
      Number.isFinite(this.hull) &&
      Number.isFinite(this.heat) &&
      Number.isFinite(this.time)
    );
  }
  step(dir: number, steeringScale = 1) {
    if (!this.live) return;
    if (!this.validMotion) throw new Error("Invalid dive state");
    const l = this.levels,
      od = +(this.active[1] > 0),
      old = this.depth;
    this.time += dt;
    this.ticks++;
    const has = (i: number) => this.rig.gear.includes(i);
    if (has(7) && this.ticks <= 5400 && this.ticks % 900 === 0)
      this.hull = Math.min(this.max, this.hull + 5);
    if (has(8) && this.ticks % 720 === 0) {
      this.emit("blast", this.x, this.y);
      for (let i = -2; i <= 2; i++)
        for (let j = 0; j <= 2; j++) {
          const c = this.world.get(
            Math.round(this.x) + i,
            Math.ceil(this.y) + j,
          );
          if (c) this.queue.push(c);
        }
    }
    for (const k of [
      "frenzy",
      "curse",
      "slide",
      "shieldGap",
      "impact",
    ] as const)
      this[k] = Math.max(0, this[k] - dt);
    if (this.active[2] > 0 && this.active[2] <= dt) this.shieldGap = 3;

    this.noteTime -= dt;
    this.gainTime -= dt;
    this.comboTime -= dt;
    if (this.gainTime <= 0) this.gain = 0;
    if (this.comboTime <= 0) this.combo = 0;
    for (let i = 0; i < 3; i++) {
      this.cd[i] = Math.max(0, this.cd[i] - dt);
      this.active[i] = Math.max(0, this.active[i] - dt);
    }
    const scale = Number.isFinite(steeringScale)
      ? clamp(steeringScale, 0.9, 1.5)
      : 1;
    this.vx +=
      ((Number.isFinite(dir) ? clamp(dir, -1, 1) : 0) *
        (4 + 0.15 * l[3]) *
        scale -
        this.vx) *
      dt *
      this.power[4] *
      Math.sqrt(scale) *
      (this.slide ? 0.48 : 1);
    // The cutter tip is the collider. Both axes travel < 0.2 cell per tick.
    this.x = clamp(this.x + this.vx * dt, -7.8, 7.8);
    const speed = Math.min(
      11,
      this.power[3] *
        (1 + 0.2 * this.has(2) + od * 0.85 + Number(this.frenzy > 0) * 0.45),
    );
    const row = Math.ceil(this.y);
    if (!this.world.rows.has(row)) this.world.stream(row);
    let stop = false;
    for (
      let x = Math.ceil(this.x - this.reach);
      x <= this.x + this.reach;
      x++
    ) {
      const c = this.world.get(x, row);
      if (!c || c.kind === "air" || this.y + dt * speed < row) continue;
      c.hp -=
        dt *
        this.power[0] *
        (this.area === 0 &&
        this.rig.machine === 0 &&
        (c.kind === "dirt" || c.kind === "stone")
          ? 1.2
          : this.area === 2 &&
              this.rig.machine === 2 &&
              (c.kind === "loose" || c.kind === "hard" || c.kind === "steel")
            ? 1.3
            : 1) *
        (this.frenzy ? 2 : 1) *
        (1 + 0.35 * this.has(0)) *
        (1 + od * (this.power[9] - 1) * (1 + this.has(15))) *
        (c.kind === "hard" ? 1 + this.has(22) + Number(has(6)) : 1);
      if (c.hp <= 0) this.break(c);
      else stop = true;
    }
    this.contact = stop;
    this.y = stop ? row : this.y + dt * speed;
    if (Math.floor(old / 4) !== Math.floor(this.y))
      this.world.stream(Math.floor(this.y));
    if (this.active[0] > 0) {
      const r = (this.power[5] + 2 * this.has(3)) * (this.curse ? 0.55 : 1);
      for (let y = Math.ceil(this.y - r); y <= this.y + r; y++)
        for (let x = Math.ceil(this.x - r); x <= this.x + r; x++) {
          const c = this.world.get(x, y);
          if (
            c &&
            ["gold", "cyan", "rare", "violet"].includes(c.kind) &&
            Math.hypot(this.x - x, this.y - y) <= r
          )
            this.break(c, false, true);
        }
    }
    for (let i = 0; i < 20 && this.queue.length; i++)
      this.break(this.queue.shift()!, true);
    this.heat = clamp(
      this.heat +
        (dt *
          ((stop ? 3.1 : 0.42) + od + Number(this.zone === 3) * 1.5) *
          (1 - 0.25 * this.has(1)) *
          this.power[2]) /
          100,
    );
    // A shield blocks hits, but machinery still wears under pressure.
    const load = Math.max(0, this.depth - 350) / (this.area === 3 ? 4500 : 550);
    const wear =
      dt *
      ((this.away ? 2.05 : 1.03) +
        load +
        this.depth / 1500 +
        (this.heat >= 85 ? 2 : 0));
    const beforeWear = this.hull;
    this.hull = Math.max(
      0,
      this.hull -
        wear *
          (this.active[2] ? Math.min(this.area === 3 ? 0.16 : 0.38, load) : 1),
    );
    this.losses[2] += beforeWear - this.hull;
    this.hunt();
    if (this.hull < 20 && this.hull > 0) {
      if (
        !this.emergency &&
        this.has(20) &&
        !this.active[2] &&
        !this.shieldGap
      ) {
        this.active[2] += 6;
        this.emergency = true;
      }
      if (!this.repaired && this.has(21)) {
        this.hull += 28;
        this.repaired = true;
      }
    }
    const milestone = Math.floor(this.depth / 250);
    const bonus =
      !this.daily && milestone <= 4 && Math.floor(old / 250) < milestone;
    if (Math.floor(old / 250) < milestone) this.cores++;
    if (bonus) {
      this.ore += 100;
      this.depthGold += 100;
    }
    if (this.zone !== biome(this.depth)) {
      this.zone = biome(this.depth);
      this.notify(this.area === 3 ? zones[this.zone] : "Depth milestone");
      this.emit("zone", this.x, this.y);
    }
    if (bonus) this.notify(milestone * 250 + " m · +100 Gold");
    if (this.hull <= 0) {
      this.phase = "ended";
      this.emit("end", this.x, this.y);
      return;
    }
    if (this.pickup) {
      // The artwork's circle is centred 0.19 cells above the row with a
      // radius of 0.52. Widen contact gradually as the cutter enters it.
      const gap = this.pickup.row - this.y;
      const i = this.nearest;
      const dx = (this.x - this.lanes[i]) / this.reach;
      if (dx * dx + (Math.max(0, gap - 0.19) / 0.52) ** 2 <= 1) {
        this.choose(this.offers[i]);
        this.lastPickup = this.depth;
      } else if (gap <= 0) {
        this.offers = [];
        this.pickup = null;
        this.lastPickup = this.depth;
      }
    } else if (
      !this.threat &&
      (this.pending || this.depth >= this.nextPerk) &&
      this.depth - this.lastPickup >= 36
    ) {
      const row =
        Math.ceil(this.y) + Math.min(14, Math.max(3, Math.ceil(speed * 1.1)));
      const safe = (x: number) =>
        ["air", "stone", "hard", "dirt"].includes(
          this.world.get(x, row)?.kind ?? "",
        );
      const candidates = Array.from({ length: 17 }, (_, i) => i - 8).filter(
        (x) => safe(x) && Math.abs(x - this.x) <= 3.25,
      );
      const order = (a: number, b: number) =>
        Math.abs(this.x - a) - Math.abs(this.x - b) || a - b;
      candidates.sort(order);
      if (!candidates.length || Math.abs(candidates[0] - this.x) > 1.5) return;
      const columns: number[] = [];
      for (const col of candidates)
        if (columns.every((c) => Math.abs(c - col) >= 2) && columns.length < 3)
          columns.push(col);
      columns.sort((a, b) => a - b);
      if (this.pending) this.pending--;
      else this.nextPerk += 300;
      this.offers = perks
        .map((_, i) => i)
        .filter(
          (i) =>
            !this.has(i) &&
            (i !== 7 || this.hull < this.max) &&
            (i !== 19 || (this.area === 3 && this.zone === 4)),
        )
        .sort(
          (a, b) =>
            this.exposure[a] - this.exposure[b] ||
            hash(a, this.depth, this.seed) - hash(b, this.depth, this.seed),
        )
        .slice(0, columns.length);
      for (const id of this.offers) this.exposure[id]++;
      if (!this.offers.length) {
        this.ore += 25;
        this.lastPickup = this.depth;
      } else if (this.auto) {
        this.choose(this.offers[0]);
        this.lastPickup = this.depth;
      } else {
        const selected = columns
          .sort(order)
          .slice(0, this.offers.length)
          .sort((a, b) => a - b);
        this.pickup = { row, columns: selected };
        for (const x of selected) {
          const cell = this.world.get(x, row)!;
          cell.kind = "air";
          cell.hp = 0;
        }
      }
    }
  }
}
