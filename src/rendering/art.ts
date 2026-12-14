import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import * as T from "three";
import { hash } from "../engine/world";
export function surface(
  size: number,
  paint: (g: CanvasRenderingContext2D) => void,
) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.scale(size / 256, size / 256);
  paint(g);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
export const glowMap = surface(128, (g) => {
  const gradient = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  [1, 0.63, 0.35, 0.19, 0.1, 0.05, 0.02, 0].forEach((v, i) =>
    gradient.addColorStop(i / 7, "rgba(255,255,255," + v + ")"),
  );
  g.fillStyle = gradient;
  g.fillRect(0, 0, 256, 256);
});
export function glow(color: string, w: number, h = w, alpha = 0.8) {
  const m = new T.SpriteMaterial({
    map: glowMap,
    color,
    transparent: true,
    opacity: alpha,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const s = new T.Sprite(m);
  s.scale.set(w, h, 1);
  return s;
}
function rockSkin(seed: number) {
  let j = 0;
  const rand = () => hash(j++, seed, 17);
  return surface(256, (g) => {
    const gradient = g.createLinearGradient(60, 0, 145, 250);
    gradient.addColorStop(0, "#fff");
    gradient.addColorStop(0.25, "#dedee9");
    gradient.addColorStop(1, "#a193a7");
    g.fillStyle = gradient;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const x = rand() * 256,
        y = rand() * 256,
        r = i < 30 ? rand() * 90 : i < 140 ? rand() * 17 : rand() * 3;
      g.fillStyle = rand() < 0.46 ? "#ffffff21" : "#190e2325";
      g.beginPath();
      g.moveTo(x - r, y);
      g.lineTo(x, y - r * 0.7);
      g.lineTo(x + r * 0.6, y + r * 0.55);
      g.lineTo(x - r * 0.27, y + r * 0.6);
      g.fill();
    }
    function crack(x: number, y: number, a: number, w: number, n: number) {
      for (let i = 0; i < n; i++) {
        const b = a + rand() * 1.3 - 0.65,
          d = 9 + rand() * 35,
          u = x + d * Math.cos(b),
          v = y + d * Math.sin(b);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(u, v);
        g.lineWidth = w + 1;
        g.save();
        g.translate(0, 2);
        g.strokeStyle = "#ffffff66";
        g.stroke();
        g.restore();
        g.strokeStyle = "#211823bd";
        g.lineWidth = w;
        g.stroke();
        if (w > 2 && rand() < 0.28) crack(u, v, b + 1.15, 1.5, 4);
        w *= 0.86;
        x = u;
        y = v;
      }
    }
    crack(0, rand() * 220, rand() - 0.5, 5, 5);
    crack(rand() * 200, 0, 1.45, 4, 4);
    crack(246, 120 + rand() * 120, 3.6, 5, 6);
  });
}
// Individually fractured chamfers with darker side faces and chipped edges.
export function rock(seed: number, atlas?: T.Texture) {
  const outline = [
    [-0.39, 0.5],
    [-0.1, 0.51],
    [0.34, 0.5],
    [0.5, 0.38],
    [0.49, -0.04],
    [0.5, -0.39],
    [0.37, -0.5],
    [0, -0.5],
    [-0.4, -0.5],
    [-0.5, -0.34],
    [-0.5, 0.1],
    [-0.5, 0.38],
  ];
  const p: number[] = [],
    uv: number[] = [],
    colors: number[] = [];
  const ring = (i: number, r: number) => {
    const [a, b] = outline[i % 12],
      u = hash(i % 12, r, seed);
    const f = r === 0 ? 0.96 : r === 1 ? 0.998 : 0.92 - u * 0.18;
    return [
      a * f + (hash(i % 12, 4, seed) - 0.5) * 0.056,
      b * f + (hash(i % 12, 7, seed) - 0.5) * 0.056,
      r === 0 ? -0.5 : r === 1 ? 0.14 + 0.13 * u : 0.34 + 0.1 * u,
    ];
  };
  function pt(v: number[], c: number) {
    p.push(...v);
    uv.push(v[0] * 0.94 + 0.5, v[1] * 0.94 + 0.5);
    colors.push(c, c, c);
  }
  for (let i = 0; i < 12; i++) {
    for (let r = 0; r < 2; r++) {
      const a = ring(i, r),
        b = ring(i + 1, r),
        c = ring(i + 1, r + 1),
        d = ring(i, r + 1),
        shade = r
          ? (0.6 + a[1] * 0.9 - a[0] * 0.5) * (0.75 + hash(i, 0, seed))
          : 0.13;
      pt(a, 0.13);
      pt(b, 0.18);
      pt(c, shade);
      pt(a, shade * 0.62);
      pt(c, shade);
      pt(d, shade * 1.4);
    }
    const s = 0.78 + hash(i, 1, seed) * 0.43;
    pt(ring(i, 2), s);
    pt(ring(i + 1, 2), s);
    pt([0, 0, 0.46], 1);
  }
  return new T.Mesh(
    geometry(p, colors, uv),
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      map: atlas ?? rockSkin(seed),
    }),
  );
}
function geometry(p: number[], c: number[], uv: number[]) {
  const geo = new T.BufferGeometry();
  for (const [key, a, n] of [
    ["position", p, 3],
    ["color", c, 3],
    ["uv", uv, 2],
  ] as const)
    geo.setAttribute(key, new T.Float32BufferAttribute(a, n));
  return geo;
}
const rim = surface(128, (g) => {
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 256, 256);
  g.beginPath();
  g.moveTo(0, 256);
  g.lineTo(256, 256);
  g.lineTo(128, 0);
  g.closePath();
  g.fillStyle = "#aaa";
  g.fill();
  g.strokeStyle = "#fff";
  g.lineWidth = 11;
  g.stroke();
});
// Triangular prism facets use separate highlights and a luminous ridge.
export function mineral(type: string) {
  const palette: Record<string, string[]> = {
    violet: ["#ff97ff", "#a114ff", "#6500eb", "#ffc0ff", "#e654ff"],
    cyan: ["#beffff", "#00eaff", "#007eff", "#ffffff", "#36ffff"],
    rare: ["#fffcd2", "#00ffac", "#00806e", "#f5ffad", "#adff57"],
    gold: ["#fff85b", "#ffac00", "#e66003", "#fffbd1", "#ffcf01"],
  };
  const p: number[] = [],
    c: number[] = [],
    uv: number[] = [],
    gold = type === "gold";
  function tri(a: number[], b: number[], d: number[], idx: number) {
    p.push(...a, ...b, ...d);
    uv.push(0, 0, 1, 0, 0.5, 1);
    const color = new T.Color(palette[type][idx]).multiplyScalar(2.2);
    for (const k of [1, 0.74, 1.3])
      c.push(color.r * k, color.g * k, color.b * k);
  }
  function pt(i: number, top: boolean) {
    const a = (i * Math.PI) / 3 + 0.31 + (gold && top ? 0.47 : 0);
    return [
      Math.cos(a) * (top ? 0.44 : 0.37),
      top ? (gold ? 0.23 : 0.32) : gold ? -0.26 : -0.43,
      Math.sin(a) * 0.43,
    ];
  }
  for (let i = 0; i < 6; i++) {
    const a = pt(i, false),
      b = pt(i + 1, false),
      u = pt(i, true),
      v = pt(i + 1, true);
    tri(a, b, u, [2, 1, 4, 2, 0, 1][i]);
    tri(b, u, v, [1, 2, 0, 4, 2, 4][i]);
    tri(u, v, [0.04, gold ? 0.51 : 0.89, 0], [4, 0, 3, 0, 1, 0][i]);
    tri(a, b, [-0.08, -0.54, 0], 2);
  }
  return new T.Mesh(
    geometry(p, c, uv),
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      map: rim,
    }),
  );
}
export function badge(char: string, color: string) {
  return new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      transparent: true,
      map: surface(128, (g) => {
        g.fillStyle = "#100f1e";
        g.strokeStyle = color;
        g.shadowColor = color;
        g.shadowBlur = 10;
        g.lineWidth = 12;
        g.beginPath();
        if (char === "!") {
          g.moveTo(128, 29);
          g.lineTo(234, 216);
          g.lineTo(22, 216);
          g.closePath();
        } else g.roundRect(30, 30, 196, 196, 26);
        g.fill();
        g.stroke();
        g.fillStyle = "#fff";
        g.font = "bold 146px sans-serif";
        g.textAlign = "center";
        g.fillText(char, 128, char === "!" ? 198 : 180);
      }),
    }),
  );
}

// A fossilized spiral with raised ribs following the widening outer whorl.
export function ammonite() {
  const pts: T.Vector3[] = [],
    ribs: T.BufferGeometry[] = [];
  for (let i = 0; i < 84; i++) {
    const a = i * 0.153,
      r = 0.035 + 0.39 * (i / 84) ** 2;
    const x = r * Math.cos(a),
      y = r * Math.sin(a);
    pts.push(new T.Vector3(x, y, 0.02));
    if (i > 35 && i % 3 === 0)
      ribs.push(
        new T.CylinderGeometry(0.012, 0.019, 0.05 + r * 0.44, 6)
          .rotateZ(a - 1.5)
          .translate(x, y, 0.077),
      );
  }
  const spiral = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 90, 0.055, 6);
  const geometry = mergeGeometries([spiral, ...ribs]);
  return new T.Mesh(
    geometry,
    new T.MeshLambertMaterial({ color: "#edcda6", flatShading: true }),
  );
}
export function crate() {
  const bars: T.BufferGeometry[] = [];
  for (const i of [-1, 1]) {
    bars.push(
      new T.BoxGeometry(0.78, 0.12, 0.28).translate(0, i * 0.33, 0),
      new T.BoxGeometry(0.12, 0.72, 0.25).translate(i * 0.34, 0, 0),
    );
    for (const j of [-1, 1])
      bars.push(
        new T.CylinderGeometry(0.064, 0.057, 0.05, 6)
          .rotateX(1.57)
          .translate(0.33 * i, 0.33 * j, 0.16),
      );
  }
  return new T.Mesh(
    mergeGeometries(bars),
    new T.MeshPhongMaterial({ color: "#87869c", flatShading: true }),
  );
}
