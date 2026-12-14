import { attachment } from "./parts";
import { paints, starter } from "../engine/catalog";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { glow } from "./art";
import { tier } from "../engine/run";
export function buildDrill(levels: number[], rig = starter()) {
  const mk = tier(levels),
    root = new T.Group(),
    shell = new T.Group(),
    head = new T.Group(),
    pods = [new T.Group(), new T.Group()];
  root.add(shell, head, ...pods);
  const phantom = rig.machine === 1,
    frost = rig.machine === 2,
    accent =
      rig.paint === 9
        ? "#ffe678"
        : phantom
          ? "#bb51ff"
          : frost
            ? "#37efff"
            : "#ff7000",
    dark = rig.paint === 9 ? "#143742" : frost ? "#163b63" : "#1c182a",
    black = "#08081b",
    steel = rig.paint === 9 ? "#cc872d" : "#777895",
    chrome = "#e2dfee",
    orange = paints[rig.paint],
    red =
      rig.paint === 9
        ? "#107d83"
        : phantom
          ? "#50207d"
          : frost
            ? "#2176aa"
            : "#ab3008",
    light = paints[rig.light];
  const mats = new Map<string, T.Material>();
  function part(
    parent: T.Group,
    g: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
  ) {
    if (!mats.has(c))
      mats.set(
        c,
        c.startsWith("!")
          ? new T.MeshBasicMaterial({ color: c.slice(1), side: T.DoubleSide })
          : new T.MeshPhongMaterial({
              color: c,
              specular: c === dark ? 0x252139 : 0x777088,
              shininess: 32,
              flatShading: true,
            }),
      );
    const m = new T.Mesh(g, mats.get(c));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function panel(
    p: T.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    b = 0.04,
    taper = 0,
  ) {
    const s = new T.Shape(),
      u = w / 2,
      v = h / 2,
      a = Math.min(b, u * 0.55, v * 0.55);
    s.moveTo(-u + a + taper, -v);
    s.lineTo(u - a - taper, -v);
    s.lineTo(u - taper, -v + a);
    s.lineTo(u, v - a);
    s.lineTo(u - a, v);
    s.lineTo(-u + a, v);
    s.lineTo(-u, v - a);
    s.lineTo(-u + taper, -v + a);
    s.closePath();
    return part(
      p,
      new T.ExtrudeGeometry(s, {
        depth: d,
        bevelSize: a * 0.36,
        bevelThickness: a * 0.46,
        bevelSegments: 1,
      }),
      c,
      x,
      y,
      z,
    );
  }
  function band(
    p: T.Group,
    x: number,
    y: number,
    r: number,
    h: number,
    c: string,
    r2 = r,
  ) {
    return part(p, new T.CylinderGeometry(r, r2, h, 32), c, x, y, 0);
  }
  // Plates are authored in chassis coordinates. Mirror the contour, not
  // the mesh scale, so normals and bevels stay correct on both sides.
  function plate(
    group: T.Group,
    side: number,
    outline: number[][],
    z: number,
    depth: number,
    color: string,
    bevel = 0.018,
  ) {
    const shape = new T.Shape(
      outline.map(([x, y]) => new T.Vector2(x * side, y)),
    );
    return part(
      group,
      new T.ExtrudeGeometry(shape, {
        depth,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 1,
      }),
      color,
      0,
      0,
      z,
    );
  }
  function reaper() {
    const trim = "#ac92d5",
      aura = "!" + light,
      bone = "#ebdbff";
    // A hollow reliquary on a tapered keel, behind the free-standing lens.
    const keel = [
      [0, 2.86],
      [0.43, 2.19],
      [0.48, 1.74],
      [0.23, 1.06],
      [0, 0.86],
      [-0.23, 1.06],
      [-0.48, 1.74],
      [-0.43, 2.19],
    ];
    plate(shell, 1, keel, -0.36, 0.57, orange, 0.055);
    for (const front of [-1, 1]) {
      const z = front > 0 ? 0.32 : -0.48;
      part(shell, new T.TorusGeometry(0.443, 0.073, 5, 12), trim, 0, 1.86, z);
      part(
        shell,
        new T.TorusGeometry(0.368, 0.027, 5, 24),
        aura,
        0,
        1.86,
        z + 0.03 * front,
      );
      const orb = part(
        shell,
        new T.IcosahedronGeometry(0.34, 1),
        red,
        0,
        1.86,
        z,
      );
      orb.scale.z = 0.78;
      const lens = part(
        shell,
        new T.OctahedronGeometry(1),
        aura,
        0,
        1.86,
        z + 0.24 * front,
      );
      lens.scale.set(0.34, 0.175, 0.09);
      part(
        shell,
        new T.OctahedronGeometry(1),
        black,
        0,
        1.86,
        z + 0.32 * front,
      ).scale.set(0.087, 0.19, 0.035);
      part(
        shell,
        new T.OctahedronGeometry(1),
        "!#fffaff",
        0,
        1.86,
        z + 0.36 * front,
      ).scale.set(0.028, 0.115, 0.014);
    }
    for (const side of [-1, 1]) {
      const wing = pods[side < 0 ? 0 : 1];
      // Scythe-shaped outer vanes, scalloped inner edge and inset energy vein.
      plate(
        wing,
        side,
        [
          [0.31, 2.14],
          [0.75, 2.41],
          [1.03, 2.72],
          [1.29, 3.13],
          [1.22, 2.35],
          [1.02, 1.89],
          [0.72, 1.54],
          [0.91, 1.62],
          [0.49, 1.08],
          [0.58, 1.79],
        ],
        -0.19,
        0.34,
        orange,
        0.028,
      );
      plate(
        wing,
        side,
        [
          [0.42, 2.12],
          [0.85, 2.42],
          [1.24, 3.01],
          [1.08, 2.32],
          [0.8, 1.97],
          [0.58, 1.86],
        ],
        0.18,
        0.052,
        red,
      );
      plate(
        wing,
        side,
        [
          [0.55, 2.07],
          [0.98, 2.45],
          [1.2, 2.87],
          [1.01, 2.37],
          [0.62, 1.97],
        ],
        0.25,
        0.014,
        aura,
        0.006,
      );
      plate(
        wing,
        side,
        [
          [1.28, 3.08],
          [1.2, 2.34],
          [0.99, 1.93],
          [0.68, 1.59],
          [0.94, 2.03],
          [1.12, 2.39],
        ],
        0.2,
        0.045,
        trim,
        0.008,
      );
      plate(
        wing,
        side,
        [
          [0.84, 1.88],
          [1.26, 2.03],
          [1.12, 1.52],
          [0.74, 0.79],
          [0.91, 1.52],
          [0.62, 1.44],
        ],
        -0.14,
        0.19,
        dark,
      );
      plate(
        wing,
        side,
        [
          [1.21, 1.98],
          [1.06, 1.5],
          [0.79, 0.94],
          [0.99, 1.56],
        ],
        0.08,
        0.03,
        aura,
        0.005,
      );
      for (let i = 0; i < 3 + mk; i++) {
        const a = 0.48 + i * 0.32;
        part(
          shell,
          new T.OctahedronGeometry(0.054),
          aura,
          side * 0.452 * Math.sin(a),
          1.86 + 0.452 * Math.cos(a),
          0.401,
        );
      }
      plate(
        shell,
        side,
        [
          [0.02, 2.34],
          [0.32, 2.77],
          [0.3, 2.37],
          [0.57, 2.16],
          [0.16, 2.23],
        ],
        0.22,
        0.18,
        orange,
      );
      plate(
        shell,
        side,
        [
          [0.36, 1.68],
          [0.13, 1.37],
          [0.14, 0.92],
          [0.35, 1.24],
        ],
        0.26,
        0.13,
        bone,
      );
      plate(
        shell,
        side,
        [
          [0.43, 1.56],
          [0.27, 1.22],
          [0.35, 0.66],
          [0.51, 1.16],
        ],
        -0.13,
        0.3,
        red,
      );
    }
    band(shell, 0, 2.56, 0.145, 0.12, black, 0.22);
    band(shell, 0, 2.63, 0.15, 0.04, aura);
    band(head, 0, 0.97, 0.215, 0.19, steel, 0.14);
    // Three sweeping flutes leave daylight around the rotating lance.
    band(head, 0, 0.49, 0.105, 0.98, aura, 0.003);
    for (let j = 0; j < 3; j++) {
      const verts: number[] = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24,
          a = (j * 2 * Math.PI) / 3 + t * 1.5;
        for (const r of [
          0.085 * t,
          0.085 * t + 0.32 * Math.sin(Math.PI * t),
          0.085 * t + 0.36 * Math.sin(Math.PI * t),
        ])
          verts.push(Math.sin(a) * r, t * 0.97, Math.cos(a) * r);
      }
      for (let k = 0; k < 2; k++) {
        const g = new T.BufferGeometry(),
          indices: number[] = [];
        for (let i = k; i < 72; i += 3)
          indices.push(i, i + 1, i + 3, i + 1, i + 4, i + 3);
        g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
        g.setIndex(indices);
        g.computeVertexNormals();
        part(head, g, k ? "!#fcdeff" : trim, 0, 0, 0).material.side =
          T.DoubleSide;
      }
    }
  }
  function breaker() {
    const navy = "#0a2239",
      frostSteel = "#739bb4",
      lamp = "!" + light;
    // A low polar crawler with a sloped panoramic cab and roll cage.
    panel(shell, 0, 1.61, -0.45, 1.84, 1.1, 0.79, navy, 0.14);
    panel(shell, 0, 1.26, 0.28, 1.56, 0.47, 0.18, orange, 0.09);
    plate(
      shell,
      1,
      [
        [-0.77, 1.53],
        [-0.54, 2.45],
        [0.54, 2.45],
        [0.77, 1.53],
      ],
      -0.38,
      0.88,
      orange,
      0.04,
    );
    plate(
      shell,
      1,
      [
        [-0.68, 1.66],
        [-0.46, 2.32],
        [0.46, 2.32],
        [0.68, 1.66],
      ],
      0.53,
      0.055,
      navy,
    );
    for (const side of [-1, 1]) {
      plate(
        shell,
        side,
        [
          [0.045, 2.25],
          [0.42, 2.25],
          [0.59, 1.74],
          [0.045, 1.74],
        ],
        0.6,
        0.014,
        "#125785",
      );
      plate(
        shell,
        side,
        [
          [0.05, 2.24],
          [0.41, 2.24],
          [0.48, 2.03],
          [0.05, 1.9],
        ],
        0.63,
        0.01,
        lamp,
        0.005,
      );
      plate(
        shell,
        side,
        [
          [0.12, 2.23],
          [0.23, 2.23],
          [0.43, 1.8],
          [0.36, 1.82],
        ],
        0.651,
        0.01,
        "!#a4faff",
        0.003,
      );
      panel(shell, side * 0.56, 1.4, 0.51, 0.34, 0.17, 0.05, navy);
      panel(shell, side * 0.56, 1.4, 0.57, 0.255, 0.086, 0.02, "!#fff5c3");
      panel(shell, side * 0.44, 2.49, 0, 0.22, 0.14, 0.24, black);
      panel(shell, side * 0.44, 2.5, 0.26, 0.15, 0.09, 0.03, "!#ffae22");
      const pod = pods[side < 0 ? 0 : 1],
        x = side * 0.965;
      // Articulated tread packs with a line of inset grousers.
      panel(pod, x, 1.54, -0.39, 0.49, 1.52, 0.8, black, 0.155);
      panel(pod, x, 1.85, -0.43, 0.53, 0.86, 0.88, orange, 0.09);
      panel(pod, x, 1.91, 0.47, 0.4, 0.52, 0.045, navy, 0.07);
      for (let i = 0; i < 3; i++)
        panel(pod, x, 1.78 + i * 0.131, 0.54, 0.29, 0.052, 0.02, lamp, 0.01);
      for (let i = 0; i < 5; i++) {
        panel(
          pod,
          x,
          0.91 + i * 0.116,
          0.42,
          0.416,
          0.073,
          0.069,
          frostSteel,
          0.015,
        ).rotation.z = side * 0.09;
        panel(
          pod,
          x,
          0.91 + i * 0.116,
          -0.49,
          0.416,
          0.073,
          0.069,
          steel,
          0.015,
        );
      }
      for (let i = 0; i < 2 + mk; i++)
        part(
          pod,
          new T.CylinderGeometry(0.048, 0.048, 0.05, 6),
          chrome,
          x + side * 0.27,
          1.55 + i * 0.16,
          0,
        ).rotation.z = Math.PI / 2;
      band(shell, side * 0.75, 2.29, 0.124, 0.4, navy);
      band(shell, side * 0.75, 2.45, 0.144, 0.078, frostSteel);
      band(shell, side * 0.75, 2.5, 0.116, 0.048, lamp);
      panel(shell, side * 0.4, 1.04, 0, 0.74, 0.24, 0.22, frostSteel);
      panel(shell, side * 0.4, 1.04, 0.24, 0.6, 0.09, 0.03, lamp);
    }
    panel(shell, 0, 1.33, 0.5, 0.56, 0.31, 0.06, navy);
    for (let i = -2; i <= 2; i++)
      panel(shell, i * 0.098, 1.33, 0.58, 0.042, 0.21, 0.03, steel, 0.01);
    panel(shell, 0, 2.405, 0, 1.23, 0.11, 0.54, frostSteel);
    // Counter-rotating stepped milling drums with staggered tungsten teeth.
    band(head, 0, 0.49, 0.286, 0.86, navy, 0.085);
    for (let row = 0; row < 4; row++) {
      const y = 0.185 + 0.21 * row,
        r = 0.122 + 0.052 * row;
      band(head, 0, y, r, 0.145, frostSteel, r - 0.038);
      band(head, 0, y + 0.071, r + 0.006, 0.045, lamp);
      for (let i = 0; i < 7; i++) {
        const a = (i * Math.PI * 2) / 7 + row * 0.41;
        const tooth = part(
          head,
          new T.BoxGeometry(0.112, 0.147, 0.09),
          chrome,
          Math.sin(a) * r,
          y - 0.016,
          Math.cos(a) * r,
        );
        tooth.rotation.set(0.26, a, 0.25, "YXZ");
      }
    }
    band(head, 0, 0.081, 0.105, 0.16, lamp, 0.006);
  }
  if (phantom) reaper();
  else if (frost) breaker();
  else {
    // Turbine stack, reinforced collar, ball sockets and receding armour.
    band(shell, 0, 2.29, 0.35, 0.32, dark, 0.49);
    band(shell, 0, 2.44, 0.33, 0.06, steel);
    band(shell, 0, 2.49, 0.29, 0.04, "!#bdffff");
    band(shell, 0, 1.16, 0.55, 0.28, dark, 0.46);
    band(shell, 0, 1.08, 0.48, 0.09, chrome, 0.47);
    band(shell, 0, 1.01, 0.45, 0.05, black);
    panel(shell, 0, 1.75, -0.31, 1, 1.12, 0.56, dark, 0.17, 0.045);
    panel(shell, 0, 1.76, 0.25, 0.91, 1.02, 0.09, red, 0.13);
    panel(shell, 0, 1.8, 0.35, 0.78, 0.94, 0.12, orange, 0.12, 0.025);
    panel(shell, 0, 1.79, 0.47, 0.55, 0.76, 0.04, dark, 0.1);
    panel(shell, 0, 1.8, 0.52, 0.41, 0.59, 0.04, "!" + accent, 0.08);
    panel(shell, 0, 1.8, 0.57, 0.31, 0.49, 0.015, "!" + light, 0.06);
    for (const side of [-1, 1]) {
      for (let v = 0; v < 2; v++)
        panel(
          shell,
          side * 0.057,
          1.72 + v * 0.16,
          0.596,
          0.16,
          0.07,
          0.01,
          "!#ffffeb",
        ).rotation.z = -side * 0.7;
      const x = side * 0.46,
        p = pods[side === 1 ? 0 : 1];
      panel(shell, x, 1.75, 0.1, 0.14, 0.91, 0.25, black);
      panel(shell, x, 1.88, 0.36, 0.093, 0.51, 0.04, orange);
      panel(shell, x, 1.39, 0.35, 0.107, 0.24, 0.07, steel);
      for (let i = 0; i < 3; i++)
        panel(
          shell,
          x,
          2.03 - i * 0.086,
          0.413,
          0.095,
          0.035,
          0.015,
          red,
        ).rotation.z = side * 0.24;
      for (const y of [1.28, 2.18]) {
        part(
          shell,
          new T.CylinderGeometry(0.044, 0.044, 0.05, 6),
          black,
          side * 0.318,
          y,
          0.49,
        ).rotation.x = 1.57;
        part(
          shell,
          new T.CylinderGeometry(0.029, 0.029, 0.052, 6),
          chrome,
          side * 0.318,
          y,
          0.497,
        ).rotation.x = 1.57;
      }
      const X = side * (0.64 + 0.035 * mk);
      band(p, X, 1.85, 0.105, 1.08, black);
      band(p, X, 1.46, 0.069, 0.38, chrome);
      band(p, X, 1.92, 0.14, 0.56, red, 0.16);
      band(p, X, 2.19, 0.139, 0.15, orange);
      band(p, X, 2.29, 0.113, 0.065, steel);
      band(p, X, 1.65, 0.16, 0.09, dark);
      band(p, X, 1.57, 0.12, 0.04, "!" + light);
      panel(p, X, 1.94, 0.15, 0.22, 0.41, 0.04, orange, 0.04);
      panel(p, X + side * 0.067, 1.96, 0.199, 0.026, 0.29, 0.01, "!#ffe683");
      if (mk || levels[1])
        panel(
          p,
          X + side * 0.15,
          1.82,
          0,
          0.12,
          0.71,
          0.13,
          mk >= 2 ? steel : orange,
          0.06,
        ).rotation.z = -side * 0.14;
      if (mk >= 2)
        panel(p, X + side * 0.16, 1.86, 0.15, 0.043, 0.56, 0.02, "!" + light);
    }
    panel(shell, 0, 1.33, 0.48, 0.47, 0.135, 0.041, steel);
    for (let i = -2; i <= 2; i++)
      panel(shell, i * 0.069, 1.33, 0.535, 0.034, 0.083, 0.012, black);
    band(head, 0, 0.52, 0.39, 0.98, red, 0.015);
    // Triangular cutting flight with steel lip and hot leading edge.
    for (let j = 0; j < 3; j++) {
      const verts: number[] = [];
      function pt(i: number, k: number) {
        const t = i / 180,
          a = t * Math.PI * 7.5,
          r = 0.02 + t * [0.31, 0.415, 0.47, 0.33][k],
          y = 0.025 + t * 0.93 + [-0.06, -0.018, 0, 0.095][k] * t;
        return [Math.cos(a) * r, y, Math.sin(a) * r];
      }
      for (let i = 0; i < 180; i++)
        verts.push(
          ...pt(i, j),
          ...pt(i + 1, j),
          ...pt(i, j + 1),
          ...pt(i + 1, j),
          ...pt(i + 1, j + 1),
          ...pt(i, j + 1),
        );
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
      g.computeVertexNormals();
      part(
        head,
        g,
        [
          red,
          rig.machine ? "!#ecffff" : "!#fff5ad",
          rig.machine ? accent : mk >= 2 ? "#0ddfff" : "#ff9a03",
        ][j],
        0,
        0,
        0,
      ).material.side = T.DoubleSide;
    }
  }
  rig.gear.forEach((id, k) => {
    if (id < 0) return;
    const item = attachment(id);
    item.position.set(
      k === 1 || k === 2 ? (k === 1 ? -1 : 1) * (rig.machine ? 1.35 : 1.01) : 0,
      k === 0 ? 2.57 : k === 3 ? 0.94 : 1.6,
      k === 3 ? 0 : 0.21,
    );
    root.add(item);
  });
  head.scale.x = head.scale.z = 1 + 0.025 * levels[0];
  // Batch rigid parts sharing paint, preserving independently animated assemblies.
  for (const group of [shell, head, ...pods])
    for (const mat of mats.values()) {
      const pieces = group.children.filter(
        (m) => m instanceof T.Mesh && m.material === mat,
      ) as T.Mesh[];
      if (pieces.length < 2) continue;
      const geo = mergeGeometries(
        pieces.map((m) => {
          m.updateMatrix();
          const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
          g.deleteAttribute("uv");
          return g.applyMatrix4(m.matrix);
        }),
      );
      group.remove(...pieces);
      group.add(new T.Mesh(geo, mat));
    }
  const core = glow(light, 1.35),
    tip = glow(rig.machine ? accent : mk >= 2 ? light : "#ff7404", 1.5, 1.9),
    flame = new T.Group();
  core.position.set(0, 1.81, 0.64);
  tip.position.set(0, 0.47, 0.55);
  flame.position.y = phantom ? 2.61 : frost ? 2.51 : 2.46;
  root.add(core, tip, flame);
  for (let i = 0; i < 4; i++) {
    const h = [1.69, 1.26, 1, 0.62][i];
    const m = part(
      flame,
      new T.ConeGeometry([0.32, 0.25, 0.19, 0.14][i], h, 7),
      "!" + ["#1248df", "#008cff", "#29eaff", "#e0ffff"][i],
      0,
      h * 0.5,
      i * 0.115,
    );
    m.rotation.z = (i - 1.5) * 0.042;
  }
  if (rig.trail !== 5)
    flame.children.slice(0, 3).forEach((mesh, i) => {
      const tint = new T.Color(paints[rig.trail]).multiplyScalar(
        0.55 + i * 0.22,
      );
      (
        mesh as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>
      ).material.color.copy(tint);
    });
  const plume = glow(paints[rig.trail], 2, 3);
  plume.position.set(0, 0.6, 0.5);
  flame.add(plume);
  if (frost) {
    const jets = flame.children.slice();
    for (const jet of jets) {
      jet.scale.x *= 0.48;
      jet.scale.y *= 0.64;
      jet.position.y *= 0.64;
      jet.position.x = -0.75;
      const twin = jet.clone();
      twin.position.x = 0.75;
      flame.add(twin);
    }
  }
  if (phantom) flame.scale.x = 0.52;
  const second = rig.machine === 2 ? head.clone() : null;
  if (second) {
    head.position.x = -0.395;
    second.position.x = 0.395;
    head.scale.x =
      head.scale.z =
      second.scale.x =
      second.scale.z =
        1 + levels[0] * 0.012;
    root.add(second);
  }
  return { root, head, second, flame, core, tip, pods };
}
