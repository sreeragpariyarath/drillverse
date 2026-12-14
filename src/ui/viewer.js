// Isolated model viewer for the review. Does not mount the game or load its save.
import * as T from "three";
import { buildDrill } from "../rendering/drill";
import { starter, paints } from "../engine/catalog";
import { glow } from "../rendering/art";
import { attachment } from "../rendering/parts";
let renderer,
  rig,
  scene,
  angle = -0.19,
  pan = null,
  previous = "";
const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 30);
camera.position.set(0, 1.47, 7);
export function showRig(
  host,
  m,
  parts,
  paint,
  light,
  play = false,
  trail = 5,
  finish = -1,
  shield = 5,
) {
  if (!host) return;
  if (!renderer) {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    const c = renderer.domElement;
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId);
      pan = e.clientX;
    };
    c.onpointermove = (e) => {
      if (pan !== null) {
        angle += (e.clientX - pan) * 0.015;
        pan = e.clientX;
        draw();
      }
    };
    c.onpointerup = c.onlostpointercapture = () => (pan = null);
  }
  host.append(renderer.domElement);
  const code = JSON.stringify([
    m,
    parts,
    paint,
    light,
    play,
    trail,
    finish,
    shield,
  ]);
  if (code !== previous) {
    previous = code;
    scene?.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    scene = new T.Scene();
    rig = buildDrill(Array(12).fill(0), { ...starter(m), paint, light, trail });
    rig.flame.visible = play || finish === 3;
    if (finish === 2) {
      const shell = new T.Mesh(
        new T.SphereGeometry(1.65, 48, 32),
        new T.MeshBasicMaterial({
          color: paints[shield],
          transparent: true,
          opacity: 0.18,
          side: T.BackSide,
        }),
      );
      shell.position.y = 1.42;
      rig.root.add(shell);
      const halo = new T.Mesh(
        new T.TorusGeometry(1.64, 0.023, 8, 90),
        new T.MeshBasicMaterial({ color: paints[shield] }),
      );
      halo.position.y = 1.42;
      rig.root.add(halo);
    }
    const sun = new T.DirectionalLight(0xfff3e3, 2.2);
    sun.position.set(4, 6, 3);
    const blue = new T.DirectionalLight(0x7acfff, 2.4);
    blue.position.set(-3, 3, -1);
    scene.add(
      new T.HemisphereLight(0xf6faff, 0xe5b1bd, 1.5),
      sun,
      blue,
      rig.root,
    );
    parts.forEach((id, k) => {
      if (id < 0) return;
      const item = attachment(id);
      item.position.set(
        k === 1 || k === 2 ? (k === 1 ? -1 : 1) * (m ? 1.35 : 1.01) : 0,
        k === 0 ? 2.57 : k === 3 ? 0.94 : 1.6,
        k === 3 ? 0 : 0.21,
      );
      rig.root.add(item);
    });
    camera.position.y = rig.flame.visible ? 1.93 : 1.47;
  }
  draw();
}
export function draw() {
  const c = renderer?.domElement;
  if (!c?.isConnected) return;
  const { clientWidth: w, clientHeight: h } = c.parentElement;
  if (!h || !w) return;
  const play = rig.flame.visible,
    half = Math.max(play ? 2.27 : 1.82, (h / w) * 1.85);
  camera.top = half;
  camera.bottom = -half;
  camera.right = (half * w) / h;
  camera.left = -camera.right;
  camera.updateProjectionMatrix();
  rig.root.rotation.set(play ? 0 : 0.14, play ? 0 : angle, 0);
  if (c.width !== w * 2 || c.height !== h * 2)
    renderer.setSize(2 * w, 2 * h, false);
  renderer.render(scene, camera);
}
window.addEventListener("resize", draw);
