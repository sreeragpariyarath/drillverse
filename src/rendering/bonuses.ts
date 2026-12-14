import type { Scene } from "./scene";

// Indexed by the saved perk ID. Variants share a visual language.
export const bonuses = [
  ["power", "#ffb829", "Stronger drill hits"],
  ["ice", "#73ecff", "Slower temperature rise"],
  ["speed", "#44eaff", "Faster descent"],
  ["magnet", "#39edff", "Pull from farther away"],
  ["gold", "#ffcb30", "More Gold per block"],
  ["violet", "#ef83ff", "2 gems per crystal this dive"],
  ["repair", "#47ff90", "Maximum health increased"],
  ["repair", "#47ff90", "Instant repair"],
  ["blast", "#ff7524", "Wider gas explosions"],
  ["chain", "#dd76ff", "Wider crystal reactions"],
  ["combo", "#ffdf47", "More time between hits"],
  ["combo", "#ffae22", "Extra Gold every 5 hits"],
  ["shield", "#57bdff", "Longer protection"],
  ["shield", "#67efff", "Shield recharges faster"],
  ["speed", "#ff9724", "Longer Turbo bursts"],
  ["power", "#ff661f", "Stronger Turbo drilling"],
  ["magnet", "#58ffc4", "Longer magnetic pull"],
  ["magnet", "#87baff", "Magnet recharges faster"],
  ["ice", "#73ecff", "Ice removes 70 heat"],
  ["shield", "#cd92ff", "Longer relic protection"],
  ["shield", "#62ddff", "6s shield below 20 HP · once"],
  ["repair", "#47ff90", "Heal 28 below 20 HP · once"],
  ["rock", "#ffc964", "Extra damage to hard rock"],
  ["rare", "#58ffbe", "More rare & fossil Gold"],
] as const;

const tau = Math.PI * 2;
// Use simulation time and existing mesh batches. No timers or extra scene nodes.
export function drawBonus(
  scene: Scene,
  id: number,
  x: number,
  t: number,
  flash: boolean,
) {
  if (t < 0 || t >= 1) return;
  const [kind, color] = bonuses[id];
  if (kind === "repair" || kind === "ice") return;
  const fade = Math.min(1, (1 - t) * 2),
    spread = 1 - (1 - t) ** 3;
  function line(
    ax: number,
    ay: number,
    bx: number,
    by: number,
    width = 0.055,
    c = color as string,
  ) {
    scene.put(
      "plusBar",
      x + (ax + bx) / 2,
      (ay + by) / 2,
      3.25,
      Math.hypot(bx - ax, by - ay),
      width * fade,
      c,
      Math.atan2(by - ay, bx - ax),
    );
  }
  function light(dx: number, y: number, size: number) {
    if (flash)
      scene.put("glow", x + dx, y, 3.3, size * fade, size * fade, color);
  }
  if (kind === "shield" || kind === "magnet" || kind === "combo") {
    const shield = kind === "shield",
      pull = kind === "magnet";
    const n = shield ? 6 : 24;
    const rad = shield
      ? 1.65 * spread
      : pull
        ? 2.7 - 1.9 * t
        : 1.15 + 0.45 * spread;
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n + (shield ? 0 : t * (pull ? -4 : 3)),
        b = a + (tau / n) * (shield ? 1 : 0.67);
      const dx = Math.sin(a) * rad,
        y = 1 + Math.cos(a) * rad;
      line(
        dx,
        y,
        Math.sin(b) * rad,
        1 + Math.cos(b) * rad,
        shield ? 0.085 : 0.055,
        color,
      );
      if (shield || i % 4 === 0) {
        light(dx, y, 0.68);
        if (pull) {
          const end = a + 0.35;
          line(
            dx,
            y,
            Math.sin(end) * (rad + 0.35),
            1 + Math.cos(end) * (rad + 0.35),
            0.045,
          );
        }
        scene.put(
          "spark",
          x + dx,
          y,
          3.4,
          0.075 * fade,
          0.19 * fade,
          "#ffffff",
          -a,
          0.04,
        );
      }
    }
    if (shield && flash && t < 0.55)
      scene.put("ring", x, 1, 3, rad * 2, rad * 2, color);
    if (kind === "combo") {
      if (id === 10) {
        line(0, 1, 0, 1.62, 0.08);
        line(0, 1, 0.6 * Math.sin(t * tau), 1 + 0.6 * Math.cos(t * tau), 0.08);
      } else
        for (const side of [-1, 1])
          line(-0.38, 1 + side * 0.38, 0.38, 1 - side * 0.38, 0.13);
    }
    return;
  }
  if (kind === "speed" || kind === "power") {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const y =
          kind === "speed" ? 0.25 + 3 * t + i * 0.42 : 2.15 - 2 * t - i * 0.36;
        const dx = side * (1.1 + 0.15 * Math.sin(t * 5));
        line(dx - 0.24, y + 0.17, dx, y, 0.105);
        line(dx + 0.24, y + 0.17, dx, y, 0.105);
        light(dx, y, 0.66);
      }
    }
    return;
  }
  const n = kind === "chain" ? 12 : 16;
  let lastX = 0,
    lastY = 0;
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n + t * 2;
    const radius =
      kind === "chain"
        ? (i % 2 ? 1.25 : 1.82) * spread
        : kind === "blast" || kind === "rock"
          ? spread * (2 + (i % 3) * 0.42)
          : 0.45 + Math.sin(Math.PI * t) * (1 + (i % 3) * 0.37);
    const dx = Math.cos(a) * radius,
      y = Math.sin(a) * radius + spread;
    const s = fade * (0.15 + 0.05 * (i % 3));
    if (kind === "blast") {
      line(dx * 0.68, y * 0.68, dx, y, 0.09, i % 2 ? color : "#ffe29a");
      light(dx, y, 0.8);
    } else if (kind === "chain") {
      if (i) line(lastX, lastY, dx, y, 0.06, "#ffeaff");
      lastX = dx;
      lastY = y;
      light(dx, y, 0.8);
    } else {
      const rock = kind === "rock";
      scene.put(
        rock ? "shard" : kind,
        x + dx,
        y,
        3,
        s,
        kind === "gold" ? s : s * 1.7,
        rock ? "#ad7755" : "#ffffff",
        a,
        s,
        t * 5,
      );
      light(dx, y, 0.6);
    }
    scene.put(
      "spark",
      x + dx,
      y,
      3.45,
      s * 0.16,
      s * 0.68,
      "#fffdda",
      a,
      s * 0.15,
    );
  }
}
