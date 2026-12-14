export const worlds = [
  "Surface Mines",
  "Shadow Crypt",
  "Frozen Abyss",
  "Endless Expedition",
];
export const worldPrices = [0, 15000, 35000, 0];
export const briefs = [
  "Break gold veins and ignite explosive pockets.",
  "Avoid cursed bones that weaken your magnet.",
  "Ice slows your turns. Steer early to stay on course.",
  "Explore the original five regions in one continuous run.",
];
export const machines = ["Pioneer", "Phantom Reaper", "Frostbreaker"];
export const prices = [0, 12000, 30000];
export const specialties = [
  ["Quick Cut", "Faster digging · Steam resistance"],
  ["Soul Harvest", "Curse immunity · Ghost shield on Super Drill"],
  ["Blizzard Burst", "Ice armour · Grip · Shatter nearby ice"],
] as const;
export const roles = [
  "Surface Mines · Quick Cut · 6% faster recharge",
  "Shadow Crypt · Soul Harvest · +20% Gold",
  "Frozen Abyss · Blizzard Burst · twin cutters",
];
export const paints = [
  "#ff8904",
  "#ffd127",
  "#e23350",
  "#1bcfa6",
  "#874bff",
  "#428fff",
  "#cedaed",
  "#24203e",
  "#24defc",
  "#ffe99c",
  "#ff3eff",
  "#84ffbf",
  "#ff491a",
];
export const modules = [
  ["Twin side drills", 1, 800, "Cut a wider path"],
  ["Turbo booster", 0, 900, "Accelerate 20% faster"],
  ["Magnetic coil", 1, 650, "Add one block of reach"],
  ["Reinforced armour", 1, 950, "Add 25 health"],
  ["Cooling tank", 1, 800, "Reduce heating by 20%"],
  ["Crystal resonator", 1, 1300, "Extend explosions by one block"],
  ["Plasma cutter", 3, 1500, "Double damage to hard stone"],
  ["Repair drone", 1, 1800, "Repair 5 health every 15 seconds, six times"],
  ["Seismic generator", 3, 2100, "Shatter nearby rock every 12 seconds"],
  ["Gold processor", 0, 1600, "Earn 20% more Gold"],
] as const;
export const slots = ["Engine", "Left", "Right", "Cutter"];
export const descriptions = [
  "Break tough rock faster",
  "Stay underground longer",
  "Build up less heat",
  "Descend faster through open tunnels",
  "Change direction faster",
  "Pull in distant resources",
  "Earn more Gold per deposit",
  "Shatter a wider area",
  "Stay protected longer",
  "Hit harder during Turbo",
  "Recharge abilities sooner",
  "Get more health from repair kits",
];
export const units = [
  " power",
  " HP",
  "% heat",
  " blocks/s",
  " response",
  " blocks",
  "% yield",
  " blocks",
  " sec",
  "× damage",
  "% recharge time",
  " HP",
];
export type Rig = {
  machine: number;
  gear: number[];
  paint: number;
  light: number;
  shield: number;
  trail: number;
};
export const starter = (machine = 0): Rig => ({
  machine,
  gear: [-1, -1, -1, -1],
  paint: [0, 7, 6][machine],
  shield: [5, 4, 8][machine],
  trail: [5, 4, 8][machine],
  light: [1, 4, 8][machine],
});
export function stats(l: number[], rig: Rig) {
  const m = rig.machine,
    has = (id: number) => Number(rig.gear.includes(id));
  return [
    (3 + l[0] * 1.45) * [1, 1.25, 95 / 60][m],
    [100, 125, 165][m] + 18 * l[1] + 25 * has(3),
    (100 * (1 - 0.2 * has(4)) * [1, 0.92, 1.33][m]) / (1 + 0.2 * l[2]),
    (2.65 + 0.44 * l[3]) * [1, 0.77, 0.54][m],
    (10 + l[4]) * [1, 0.8, 0.6][m] * (1 + 0.2 * has(1)),
    2.6 + 0.28 * l[5] + has(2) + (m === 1 ? 0.8 : 0),
    100 + [0, 20, 5][m] + 14 * l[6] + 20 * has(9),
    1 + l[7] * 0.16 + has(5),
    4 + 0.55 * l[8],
    3 + 0.45 * l[9],
    (100 - 4 * l[10]) * (m === 0 ? 0.94 : 1),
    12 + l[11] * 1.2,
  ];
}
export const goals = [
  ["Depth", 250],
  ["Depth", 500],
  ["Depth", 1000],
  ["Gold", 500],
  ["Gold", 1500],
  ["Gems", 25],
  ["Gems", 75],
  ["Combo", 10],
  ["Combo", 25],
  ["Blocks", 300],
] as const;
export const finds =
  "Sunstone Copper Bismuth Honeycomb Geode Lodestone Meteorite Goldstone Tourmaline Feldspar Bloodstone Boneglass Spectrite Moonstone Ectoplasm Blackheart Nightstone Phantomite Soulfire Tombstone Frostfire Snowquartz Glacierite Blueice Iceheart Aurora Rimeglass Cryolite Sapphire Aquamarine".split(
    " ",
  );

// Array positions are permanent save identifiers. Append new entries, never reorder.
export const worldDefinitions = worlds.map((name, id) => ({
  name,
  id,
  hint: briefs[id],
  price: worldPrices[id],
  color: ["#ffc13b", "#ce7bff", "#54eeff", "#39ffbf"][id],
}));
export type WorldDefinition = (typeof worldDefinitions)[number];
export const equipment = modules.map(([name, slot, price, effect], id) => ({
  name,
  id,
  slot,
  price,
  effect,
  icon: 12 + id,
}));
export type EquipmentDefinition = (typeof equipment)[number];
export const upgradeDefinitions = descriptions.map((description, id) => ({
  id,
  description,
  unit: units[id],
  icon: id,
}));
export type UpgradeDefinition = (typeof upgradeDefinitions)[number];
export type MissionProgress = number[]; // per-world, per-goal personal best
export function mount(rig: Rig, slot: number, id: number) {
  const type = slot === 2 ? 1 : slot;
  if (
    !Number.isInteger(slot) ||
    slot < 0 ||
    slot > 3 ||
    !equipment[id] ||
    equipment[id].slot !== type
  )
    return false;
  const other = rig.gear.indexOf(id);
  if (other !== -1) rig.gear[other] = -1;
  if (other !== slot) rig.gear[slot] = id;
  return true;
}
