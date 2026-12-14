import * as T from "three";

// Sculpt the front relief in local coordinates. Each part occupies one
// region of the shared atlas. Half-open margins isolate neighbouring art.
export function encounterMesh(map: T.Texture, index: number) {
  const head =
    index >= 12 || index < 2 || index === 4 || (index >= 6 && index < 9);
  const cell = index - 6;
  const [left, top, width, height] =
    index >= 12
      ? [
          (index % 2) * 627 + 3,
          index < 14 ? 1 : 596,
          621,
          index < 14 ? 582 : 651,
        ]
      : cell >= 0
        ? [(cell % 3) * 418 + 3, Math.floor(cell / 3) * 627 + 3, 412, 621]
        : [
            [2, 1, 634, 615],
            [644, 1, 592, 622],
            [2, 628, 620, 620],
            [630, 629, 599, 612],
            [1, 1, 625, 1252],
            [628, 1, 625, 1252],
          ][index];
  const n = head ? 22 : 10;
  const g = new T.PlaneGeometry(1, 1, n, n);
  const { position, uv } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) * 2,
      y = position.getY(i) * 2;
    const dome = Math.max(0, 1 - x * x - y * y);
    const brow = Math.max(0, 1 - Math.abs(y - 0.2 - 0.22 * Math.abs(x)) * 5);
    const ridge = Math.max(0, 1 - Math.abs(x) * 4);
    position.setZ(
      i,
      head ? 0.33 * dome + 0.09 * brow + 0.12 * ridge * dome : 0.18 * dome,
    );
    uv.setXY(
      i,
      (left + width * uv.getX(i)) / 1254,
      1 - (top + height * (1 - uv.getY(i))) / 1254,
    );
  }
  g.computeVertexNormals();
  return new T.Mesh(g, new T.MeshBasicMaterial({ map, alphaTest: 0.5 }));
}
