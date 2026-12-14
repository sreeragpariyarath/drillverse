import * as T from "three";
import { glow } from "./art";
const iron = 0x28344c,
  steel = 0xb9d6ef,
  brass = 0xff9f18,
  ice = 0x26faff;
export function attachment(index) {
  const group = new T.Group();
  function put(geometry, color, x, y, z, lit = false) {
    const m = new T.Mesh(
      geometry,
      lit
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshPhongMaterial({
            color,
            shininess: 65,
            specular: 0x999999,
            flatShading: true,
          }),
    );
    m.position.set(x, y, z);
    group.add(m);
    return m;
  }
  const box = (w, h, d, ...args) => put(new T.BoxGeometry(w, h, d), ...args);
  const tube = (radius, h, color, x, y, z, r2 = radius, lit = false) =>
    put(new T.CylinderGeometry(radius, r2, h, 14), color, x, y, z, lit);
  const hoop = (r, color, y, z, lit = false) => {
    const a = put(new T.TorusGeometry(r, 0.038, 6, 24), color, 0, y, z, lit);
    a.rotation.x = Math.PI / 2;
    return a;
  };
  if (index === 0) {
    for (const x of [-0.14, 0.14]) {
      tube(0.13, 0.42, iron, x, 0.16, 0);
      tube(0.14, 0.55, brass, x, -0.34, 0, 0.005);
      for (let i = 0; i < 4; i++)
        tube(0.15 - i * 0.026, 0.045, steel, x, -0.1 - i * 0.11, 0).rotation.z =
          0.21;
    }
  } else if (index === 1) {
    for (const x of [-0.38, 0.38]) {
      tube(0.23, 0.44, steel, x, 0, 0, 0.17);
      tube(0.205, 0.17, iron, x, 0.22, 0);
      tube(0.01, 0.56, ice, x, 0.58, 0, 0.16, true);
      tube(0.235, 0.08, brass, x, 0.12, 0);
    }
  } else if (index === 2 || index === 4 || index === 5) {
    if (index === 5) {
      put(new T.OctahedronGeometry(0.26), 0xd736ff, 0, 0, 0).scale.y = 1.58;
      group.add(glow("#e532ff", 1, 1));
    } else
      tube(0.18, 0.84, index === 2 ? iron : ice, 0, 0, 0, 0.18, index === 4);
    for (const y of [-0.44, 0.44]) {
      tube(0.23, 0.15, steel, 0, y, 0);
      hoop(0.21, brass, y, 0);
    }
    if (index === 2)
      for (let i = -3; i <= 3; i++)
        hoop(0.205, i % 2 ? 0xff7316 : ice, 0.095 * i, 0, i % 2 === 0);
    if (index === 4)
      for (const x of [-0.145, 0.145]) tube(0.026, 0.78, iron, x, 0, 0.12);
    if (index === 5)
      for (const x of [-0.21, 0.21]) tube(0.035, 0.79, brass, x, 0, -0.1);
  } else if (index === 3) {
    for (let i = 0; i < 3; i++) {
      box(0.52, 0.39, 0.5, steel, 0, 0.32 - i * 0.33, 0).rotation.z = -0.12;
      box(0.45, 0.09, 0.06, brass, 0, 0.3 - i * 0.33, 0.26).rotation.z = -0.12;
    }
  } else if (index === 6) {
    hoop(0.56, ice, 0, 0, true);
    hoop(0.5, iron, 0, 0);
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7;
      box(
        0.13,
        0.12,
        0.18,
        ice,
        Math.sin(a) * 0.57,
        0,
        Math.cos(a) * 0.57,
        true,
      ).rotation.y = a + 0.35;
    }
  } else if (index === 7) {
    put(new T.IcosahedronGeometry(0.285, 1), steel, 0, 0, 0);
    box(0.35, 0.24, 0.12, iron, 0, 0, 0.2);
    for (const s of [-1, 1]) {
      box(0.15, 0.18, 0.2, brass, s * 0.295, 0, 0);
      box(0.18, 0.06, 0.02, 0x60ff91, 0, 0, 0.28, true);
    }
    box(0.06, 0.18, 0.02, 0x60ff91, 0, 0, 0.28, true);
    hoop(0.14, 0x52ff88, -0.32, 0, true);
  } else if (index === 8) {
    for (const x of [-0.49, 0.49]) {
      tube(0.12, 0.42, steel, x, 0, 0);
      tube(0.17, 0.23, brass, x, 0.12, 0);
      tube(0.18, 0.14, iron, x, -0.22, 0);
    }
  } else {
    box(0.8, 0.52, 0.44, iron, 0, 0, 0);
    for (let i = -1; i <= 1; i++)
      box(0.55, 0.075, 0.09, 0xffbc2c, 0, i * 0.135, 0.25, true);
    for (const x of [-0.4, 0.4]) tube(0.09, 0.6, brass, x, 0, 0);
  }
  return group;
}
