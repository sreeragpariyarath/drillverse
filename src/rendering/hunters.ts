import type { Scene } from "./scene";
import type { Run } from "../engine/run";

export function trap(
  s: Scene,
  x: number,
  y: number,
  kind: "saw" | "grasp" | "icicles" | "spikes" | "hex" | "vent",
  t: number,
) {
  const ice = kind === "spikes";
  const red = kind === "vent" ? "#ff5300" : ice ? "#ff451c" : "#ff004b";
  s.put("glow", x, y, 0.94, 1.85, 1.65, red);
  if (kind === "saw" || kind === "grasp" || kind === "icicles") {
    if (s.batches[kind])
      s.put(
        kind,
        x,
        y + (kind === "icicles" ? 0.045 * Math.sin(5 * t) : 0),
        1,
        1,
        1,
        "#ffffff",
        kind === "saw" ? -3 * t : 0,
      );
    else s.put("gas", x, y, 1, 0.9, 0.9);
    return;
  }
  const id = kind === "vent" ? "vent" : ice ? "thorns" : "amulet";
  if (s.batches[id]) {
    s.put(id, x, y, 1, 1, 1);
    s.put("glow", x, y, 1.3, 0.58 + 0.08 * Math.sin(4 * t), 0.46, red);
    return;
  }
  if (ice) {
    for (let i = -1; i <= 1; i++) {
      s.put(
        "horn",
        x + i * 0.24,
        y,
        1,
        0.32,
        i ? 0.67 : 0.95,
        "#901339",
        -0.27 * i,
        0.32,
      );
      s.put(
        "spark",
        x + i * 0.24,
        y + 0.06,
        1.2,
        0.105,
        i ? 0.28 : 0.41,
        "#ff5620",
        -0.27 * i,
        0.07,
      );
      s.put(
        "spark",
        x + i * 0.24,
        y + 0.16,
        1.3,
        0.04,
        0.17,
        "#ffefaa",
        -0.27 * i,
        0.03,
      );
    }
  } else {
    s.put("ring", x, y, 1, 0.84, 0.84, "#ff304a");
    s.put("spark", x, y, 1, 0.49, 0.26, "#240527", 0, 0.1);
    s.put("spark", x, y, 1.15, 0.37, 0.18, red, 0, 0.06);
    s.put("spark", x, y, 1.23, 0.07, 0.14, "#fff596", 0, 0.02);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + t;
      s.put(
        "spark",
        x + 0.38 * Math.cos(a),
        y + 0.38 * Math.sin(a),
        1.2,
        0.14,
        0.05,
        "#ffc45e",
        a,
        0.04,
      );
    }
  }
}

// Keep procedural silhouettes available during loading and network failures.
export function hunter(s: Scene, r: Run, t: number) {
  const h = r.threat;
  if (!h) return;
  const { x, radius, remaining } = h,
    ice = r.area === 2,
    y = -1.56 + 0.07 * Math.sin(5 * t);
  const hot =
      h.region !== undefined
        ? ["#ff761a", "#81ef36", "#ee4bff", "#ff3810", "#44ff81"][h.region]
        : r.area === 0
          ? "#ff6500"
          : ice
            ? "#ff542b"
            : "#ff175d",
    armor = ice ? "#2676bb" : "#452259",
    rim = ice ? "#b6ffff" : "#ffbb81";
  for (const side of [-1, 1]) {
    const edge = x + radius * side;
    s.put("plusBar", edge, 0.58, 1.5, 0.042, 4.45, hot);
    for (let j = 0; j < 7; j++)
      s.put(
        "plusBar",
        edge - side * 0.073,
        -1.34 + j * 0.64,
        1.51,
        0.15,
        0.075,
        "#fff197",
        side * 0.58,
      );
  }
  if (remaining <= 0) {
    s.put("glow", x, 0.4, 3.8, radius * 3, 7, hot);
    for (let j = -3; j <= 3; j++)
      s.put(
        "spark",
        x + j * radius * 0.29,
        0.45,
        3.7,
        0.13 * (1 + remaining / 16),
        2.45,
        rim,
        0,
        0.06,
      );
    return;
  }
  if (h.patrol) {
    const id = ["crab", "bat", "wolf"][r.area];
    const f = remaining / h.total;
    const side = x > 0 ? -1 : 1;
    const px = x + side * Math.max(0, f - 0.55) * 3;
    const py = y + 0.49 * (1 - f) + 0.11 * Math.sin(t * 9);
    s.put("glow", px, py, 1.6, 2.5, 2.5, hot);
    s.put("ring", x, y, 1.7, 1.42 + f, 1.42 + f, "#ff9742");
    if (s.batches[id])
      s.put(id, px, py, 2, 1.55, 1.55, "#ffffff", 0.07 * Math.sin(7 * t));
    else s.put("gas", px, py, 2, 1.3, 1.3);
    return;
  }
  const size = 1.86 + remaining / h.total;
  s.put("glow", x, y, 1.6, 3.4, 3.4, hot);
  s.put("ring", x, y, 1.7, size, size, "#ffac50");
  const id =
    h.region !== undefined
      ? ["king", "tyrant", "guardian", "demon", "overlord"][h.region]
      : r.area === 0
        ? "king"
        : ice
          ? "titan"
          : "warden";
  if (s.batches[id]) {
    const width = ice ? 2.26 : 2.04;
    const height = ice ? 2.13 : 1.94;
    const charge = 1 - remaining / h.total;
    s.put(id, x, y, 2, width, height, "#ffffff", 0, 1, 0.09 * Math.sin(3 * t));
    for (const side of [-1, 1]) {
      const eye =
        x + side * width * (r.area === 0 ? 0.14 : ice ? 0.122 : 0.095);
      s.put(
        "glow",
        eye,
        y + (h.region === 1 ? 0.52 : h.region === 4 ? 0.22 : ice ? 0.08 : 0),
        2.58,
        0.38 + 0.35 * charge,
        0.25 + 0.13 * charge,
        hot,
      );
      for (let j = 0; j < 6; j++) {
        const f = (t * 0.53 + j / 6) % 1;
        const px = x + side * (width * 0.44 + 0.12 * Math.sin(j * 7 + t * 3));
        const py = y - 0.8 + 1.67 * f;
        const d = 0.04 * Math.sin(Math.PI * f);
        s.put(
          "spark",
          px,
          py,
          2.62,
          d,
          d * 2,
          ice ? "#beffff" : "#ffae48",
          side * 0.32,
          0.02,
        );
      }
    }
    return;
  }
  s.put("bone", x, y, 2, 1.56, 1.22, armor, 0, 0.68);
  if (ice)
    for (let j = -2; j <= 2; j++) {
      s.put(
        "horn",
        x + j * 0.28,
        y + 0.54,
        2,
        0.44,
        1.28 - Math.abs(j) * 0.21,
        rim,
        -j * 0.33,
        0.46,
      );
    }
  for (const side of [-1, 1]) {
    if (!ice) {
      s.put(
        "horn",
        x + side * 0.78,
        y + 0.39,
        2.1,
        0.46,
        1.22,
        rim,
        -side * 0.68,
        0.45,
      );
      s.put(
        "horn",
        x + side * 1.07,
        y + 0.88,
        2.1,
        0.22,
        0.62,
        "#ff4863",
        side * 0.19,
        0.23,
      );
    }
    s.put("bone", x + side * 0.49, y - 0.14, 2.22, 0.57, 0.58, armor, 0, 0.5);
    s.put(
      "horn",
      x + side * 0.44,
      y - 0.44,
      2.28,
      0.25,
      0.65,
      rim,
      Math.PI + side * 0.16,
      0.28,
    );
    s.put(
      "spark",
      x + side * 0.32,
      y + 0.03,
      2.55,
      0.39,
      0.24,
      "#100923",
      side * 0.34,
      0.05,
    );
    s.put(
      "spark",
      x + side * 0.32,
      y + 0.03,
      2.63,
      0.29,
      0.122,
      hot,
      side * 0.34,
      0.04,
    );
    s.put(
      "spark",
      x + side * 0.32,
      y + 0.03,
      2.7,
      0.14,
      0.055,
      "#ffffbf",
      side * 0.34,
      0.03,
    );
    s.put("glow", x + side * 0.32, y + 0.03, 2.76, 0.86, 0.6, hot);
    s.put(
      "horn",
      x + side * 0.14,
      y - 0.38,
      2.35,
      0.16,
      0.34,
      rim,
      Math.PI,
      0.18,
    );
  }
  s.put("spark", x, y + 0.37, 2.5, 0.13, 0.22, rim, 0, 0.06);
}
