export const periods = ["day", "week"] as const;
type Period = (typeof periods)[number];
export const emptyPeriod = () => ({ key: -1, values: [0, 0, 0] });
type Entry = ReturnType<typeof emptyPeriod>;
type Score = {
  depth: number;
  blocks: number;
  combo: number;
  gems: number;
  ore: number;
};
const pool = ["depth", "blocks", "combo", "gems", "ore"] as const;
const labels = [
  "Dive metres",
  "Break blocks",
  "Best combo",
  "Collect Gems",
  "Mine Gold",
];
const targets = [900, 450, 14, 40, 1200];
export function contracts(period: Period, saved: Entry, now = Date.now()) {
  const day = Math.floor(now / 86400000);
  const weekly = period === "week";
  const key = Math.max(saved.key, weekly ? Math.floor((day + 3) / 7) : day);
  return [0, 1, 2].map((slot) => {
    const i = (key + slot * 2 + (weekly ? 1 : 0)) % 5;
    const target = targets[i] * (weekly ? (i === 2 ? 2 : 6) : 1);
    return {
      key,
      slot,
      metric: pool[i],
      title: labels[i],
      target,
      value: saved.key === key ? saved.values[slot] : 0,
      gems: weekly ? 15 : 3,
    };
  });
}
export function credit(entry: Entry, period: Period, r: Score, now: number) {
  let gems = 0;
  for (const c of contracts(period, entry, now)) {
    const value = Math.min(
      c.target,
      c.metric === "combo" ? Math.max(c.value, r.combo) : c.value + r[c.metric],
    );
    if (c.value < c.target && value === c.target) gems += c.gems;
    entry.values[c.slot] = value;
    entry.key = c.key;
  }
  return gems;
}
export const masteryTargets = [1500, 3000, 5000, 8000];
export const finishNames = [
  "Solar alloy",
  "Nova reactor",
  "Aurora shield",
  "Comet trail",
];
