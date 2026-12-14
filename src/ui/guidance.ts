import { perks, type Run } from "../engine/run";

// Never suspend the dive. A capsule's actual world position drives the hint.
export function guidance(r: Run, first: boolean, touch: boolean) {
  const hint = (text: string, ability = -1) => ({ text, ability });
  if (r.threat && r.threat.remaining > 0)
    return hint(
      r.enemy +
        " · " +
        (!r.targeted
          ? "Clear"
          : r.active[2] * 60 > r.threat.remaining
            ? "Shielded"
            : "Dodge or shield") +
        " · " +
        (r.threat.remaining / 60).toFixed(1) +
        "s",
    );
  if (r.hull / r.max < 0.2) return hint("Low health · Find a green +");
  if (r.heat >= 85) return hint("Too hot · Find a snowflake");
  if (r.pickup) {
    const i = r.nearest,
      dx = r.lanes[i] - r.x;
    const direction =
      Math.abs(dx) <= r.reach ? "On course" : dx < 0 ? "← Left" : "Right →";
    return hint(direction + " · " + perks[r.offers[i]]);
  }
  if (r.frenzy) return hint("Super Drill · " + Math.ceil(r.frenzy) + "s");
  if (r.noteTime > 0) return hint(r.note);
  if (r.daily) return hint("Daily challenge");
  if (!first) return hint("");
  if (r.time < 5)
    return hint(
      Math.abs(r.x) > 0.55
        ? "Aim for Gold and crystals"
        : touch
          ? "Tap or hold either side to steer"
          : "Drag or use A / D to steer",
    );
  if (r.time >= 24) return hint("");
  const i = r.time < 11 ? 0 : r.time < 17 ? 1 : 2;
  if (r.active[i])
    return hint(
      ["Magnet pulling loot", "Turbo drilling", "Shield blocking damage"][i],
    );
  if (r.cd[i] || (i === 2 && r.shieldGap)) return hint("");
  return hint(
    (touch ? "Tap " : "QER"[i] + " · ") +
      ["Magnet to pull loot", "Turbo for hard rock", "Shield to block damage"][
        i
      ],
    i,
  );
}
