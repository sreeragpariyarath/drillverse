import * as T from "three";
import { glow } from "./art";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export function dock() {
  const root = new T.Group(),
    parts = new Map<string, T.BufferGeometry[]>();
  function add(
    g: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    a = 0,
  ) {
    if (!parts.has(c)) parts.set(c, []);
    parts.get(c)!.push(g.rotateZ(a).translate(x, y, z));
  }
  const box = (
    x: number,
    y: number,
    w: number,
    h: number,
    c: string,
    z = -3,
    a = 0,
  ) => add(new T.BoxGeometry(w, h, 0.12), c, x, y, z, a);
  const plate = "#272f49",
    edge = "#55627c",
    voids = "#101728",
    cyan = "!#3be6ff",
    amber = "!#ffae24";
  box(0, 0, 40, 30, voids, -6);
  for (let i = -14; i <= 14; i++) {
    box(i, 0, 0.965, 13, plate, -5);
    box(i, 0, 0.09, 12, edge, -4.8);
    for (const y of [-2, 4]) box(i, y, 0.7, 0.036, cyan, -4.6);
  }
  for (let j = 0; j < 3; j++)
    add(
      new T.TorusGeometry(1.84 + 0.14 * j, 0.035, 6, 72),
      [edge, voids, cyan][j],
      0,
      1.4,
      -4,
    );
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++)
      box(side * 1.7, 1.5 + (i - 3) * 0.15, 0.16, 0.06, amber, -3.5);
    for (let i = 0; i < 5; i++) {
      box(side * (2.55 + i * 0.13), 1, 0.095, 12, i % 2 ? edge : voids);
    }
    for (let i = -4; i < 7; i++) box(side * 2.8, i, 0.82, 0.15, plate, -2.7);
    for (const y of [-0.8, 3.6]) {
      box(side * 2.2, y, 1.4, 0.24, edge, -2, side * 0.5);
      box(side * 2.2, y, 1.1, 0.07, amber, -1.8, side * 0.5);
      add(
        new T.CylinderGeometry(0.24, 0.24, 0.33, 12).rotateX(Math.PI / 2),
        plate,
        side * 1.6,
        y - 0.33,
        -1.6,
      );
    }
    const s = glow("#1dbfff", 4, 6, 0.45);
    s.position.set(side * 2, 2, -1);
    root.add(s);
  }
  for (let i = 0; i < 4; i++) {
    const g = new T.CylinderGeometry(1.46 + i * 0.05, 1.56, 0.13, 48);
    add(g.rotateX(0.23), [plate, cyan, voids, edge][i], 0, -0.98 + i * 0.13, 1);
  }
  for (const [c, geos] of parts)
    root.add(
      new T.Mesh(
        mergeGeometries(geos),
        c.startsWith("!")
          ? new T.MeshBasicMaterial({ color: c.slice(1) })
          : new T.MeshPhongMaterial({ color: c, flatShading: true }),
      ),
    );
  return root;
}
export const barrier = () =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      clock: { value: 0 },
      impact: { value: 0 },
      tint: { value: new T.Color() },
    },
    vertexShader: `varying vec3 n;varying vec3 p;void main(){n=normalize(normalMatrix*normal);p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 n;varying vec3 p;uniform float clock,impact;uniform vec3 tint;
 void main(){vec2 q=p.xy*4.5;vec2 s=vec2(1.,1.732);
 vec2 a=mod(q,s)-.5*s,b=mod(q+.5*s,s)-.5*s;
 vec2 v=abs(dot(a,a)<dot(b,b)?a:b);
 float d=max(dot(v,vec2(.5,.866)),v.x);
 float rim=pow(1.-abs(normalize(n).z),2.);
 float wave=pow(.5+.5*cos(7.*p.y-clock*4.),6.);
 float grid=smoothstep(.44,.49,d);
 float ripple=impact*(1.-smoothstep(0.,.2,abs(p.y+1.27-(.6-impact)*4.)));
 gl_FragColor=vec4(tint,.025+.78*rim+grid*(.12+wave*.32)+ripple);}`,
  });
