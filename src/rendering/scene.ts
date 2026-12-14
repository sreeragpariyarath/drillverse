import { encounterMesh } from "./relics";
import { hunter, trap } from "./hunters";
import { bonuses, drawBonus } from "./bonuses";
import { PreviewClock } from "./preview";
import { paints } from "../engine/catalog";
import { dock, barrier } from "./dock";
import * as T from "three";
import { ammonite, crate, badge, glowMap, mineral, rock, surface } from "./art";
import { buildDrill } from "./drill";
import { hash, clamp, strength } from "../engine/world";
import { perks, perkIcons, type Run, type Signal } from "../engine/run";
import type { Settings } from "../engine/save";
const colors: Record<string, string> = {
  bonus: "#65faff",
  gold: "#ff9c00",
  cyan: "#03dfff",
  violet: "#af29ff",
  rare: "#12ff97",
  gas: "#ff560a",
  ice: "#26cfff",
  repair: "#4cff83",
  chest: "#ffab00",
  fossil: "#f4dbb5",
  relic: "#ffff48",
  rift: "#76ffca",
  lava: "#ff3606",
  hex: "#ff175d",
  saw: "#ffb32a",
  grasp: "#c84dff",
  icicles: "#36ecff",
  vent: "#ff650d",
  spikes: "#ff542b",
};
const palettes = [
  ["#5b516f", "#564567", "#514559", "#725152", "#3d3b59"],
  ["#365470", "#525369", "#445c73", "#6a6058"],
  ["#523875", "#34326a", "#533394", "#705594"],
  ["#462e40", "#522436", "#5b3c44", "#803427"],
  ["#145351", "#423364", "#2b515a", "#32675b"],
];
const white = "#ffffff";
function dispose(root: T.Object3D) {
  root.traverse((m) => {
    if (m instanceof T.Mesh || m instanceof T.Sprite) {
      if (m instanceof T.Mesh) m.geometry.dispose();
      if (m.material.map && m.material.map !== glowMap)
        m.material.map.dispose();
      m.material.dispose();
      if (m instanceof T.InstancedMesh) m.dispose();
    }
  });
}
export class Scene {
  gl: T.WebGLRenderer;
  stage = new T.Scene();
  camera = new T.OrthographicCamera(-9, 9, 5, -5, 0.1, 60);
  batches: Record<string, T.InstancedMesh> = {};
  dummy = new T.Object3D();
  color = new T.Color();
  rig!: ReturnType<typeof buildDrill>;
  private destroyed = false;
  private ensurePerk!: (id: number) => void;
  private loadExpedition?: () => void;
  private ensureTiles!: () => void;
  key = "";
  width = 18;
  height = 10;
  cx = 0;
  density = 0;
  light = new T.PointLight("#ff7411", 5, 3);
  lastRig?: Run;
  bay?: T.Group;
  angle = 0;
  shield = new T.Mesh(new T.SphereGeometry(1.27, 32, 22), barrier());
  fx: {
    x: number;
    y: number;
    v: number;
    u: number;
    life: number;
    t: number;
    color: string;
    s: number;
    kind: string;
  }[] = [];
  private preview = new PreviewClock();
  staticFrame = "";
  last: Run | null = null;
  shake = 0;
  spin = 0;
  clock = 0;
  auto = 1;
  slow = 0;
  fast = 0;
  constructor(readonly canvas: HTMLCanvasElement) {
    this.gl = new T.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
    });
    this.gl.setClearColor("#100d1b");
    this.camera.position.z = 20;
    const sun = new T.DirectionalLight("#fff2da", 2.2);
    sun.position.set(-5, 7, 4);
    const rim = new T.DirectionalLight("#8acaff", 1.6);
    rim.position.set(4, 3, -1);
    this.stage.add(
      new T.HemisphereLight("#fff1ff", "#ff7843", 1.28),
      sun,
      rim,
      this.light,
      this.shield,
    );
    const batch = (id: string, m: T.Mesh, n = 256) => {
      const b = new T.InstancedMesh(m.geometry, m.material, n);
      b.frustumCulled = false;
      b.count = 0;
      b.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.stage.add(b);
      this.batches[id] = b;
    };
    for (let i = 0; i < 9; i++) batch("r" + i, rock(i));
    for (const k of ["violet", "cyan", "rare", "gold"])
      batch(k, mineral(k), 512);
    batch(
      "snow",
      new T.Mesh(
        new T.IcosahedronGeometry(0.5, 1),
        new T.MeshLambertMaterial({ emissive: "#578ab5", flatShading: true }),
      ),
      512,
    );
    batch(
      "icicle",
      new T.Mesh(
        new T.ConeGeometry(0.5, 1, 5),
        new T.MeshLambertMaterial({ emissive: "#247cbe", flatShading: true }),
      ),
      512,
    );
    let loadedAtlas: T.Texture | undefined;
    this.ensureTiles = () => {
      if (!loadedAtlas || this.batches.tile0) return;
      const tex = loadedAtlas;

      for (let i = 0; i < 16; i++) {
        const tile =
          i < 12
            ? rock(i, tex)
            : new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial());

        const uv = tile.geometry.getAttribute("uv");
        for (let j = 0; j < uv.count; j++)
          uv.setXY(
            j,
            ((i % 4) + 0.02 + uv.getX(j) * 0.96) / 4,
            (3 - Math.floor(i / 4) + 0.02 + uv.getY(j) * 0.96) / 4,
          );
        tile.material.map = tex;
        batch("tile" + i, tile);
      }
    };
    new T.TextureLoader().load(
      new URL("../ui/art/facets.webp", import.meta.url).href,
      (tex) => {
        if (this.destroyed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = T.SRGBColorSpace;
        loadedAtlas = tex;
        this.staticFrame = "";
        this.preview.reset();
      },
    );
    const loadHunters = (url: string, ids: string[], offset: number) =>
      new T.TextureLoader().load(url, (map) => {
        if (this.destroyed) {
          map.dispose();
          return;
        }
        map.colorSpace = T.SRGBColorSpace;
        ids.forEach((id, i) =>
          batch(
            id,
            encounterMesh(map, i + offset),
            id === "king" || i + offset < 2 ? 1 : 128,
          ),
        );
        this.staticFrame = "";
        this.preview.reset();
      });
    loadHunters(
      new URL("../ui/art/hunters.webp", import.meta.url).href,
      ["warden", "titan", "amulet", "thorns"],
      0,
    );
    loadHunters(
      new URL("../ui/art/basalt.webp", import.meta.url).href,
      ["king", "vent"],
      4,
    );
    loadHunters(
      new URL("../ui/art/patrol.webp", import.meta.url).href,
      ["crab", "bat", "wolf", "saw", "grasp", "icicles"],
      6,
    );
    this.loadExpedition = () => {
      this.loadExpedition = undefined;
      loadHunters(
        new URL("../ui/art/overlords.webp", import.meta.url).href,
        ["tyrant", "guardian", "demon", "overlord"],
        12,
      );
      new T.TextureLoader().load(
        new URL("../ui/art/strata.webp", import.meta.url).href,
        (tex) => {
          if (this.destroyed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = T.SRGBColorSpace;
          for (let i = 0; i < 16; i++) {
            const tile = rock(i, tex);
            const uv = tile.geometry.getAttribute("uv");
            for (let j = 0; j < uv.count; j++)
              uv.setXY(
                j,
                ((i % 4) + 0.025 + 0.95 * uv.getX(j)) / 4,
                (3 - Math.floor(i / 4) + 0.025 + 0.95 * uv.getY(j)) / 4,
              );
            tile.material.map = tex;
            batch("strata" + i, tile, 128);
          }
          this.staticFrame = "";
          this.preview.reset();
        },
      );
    };
    const icons = new Image();
    const perkMap = (id: number) => {
      const text = perks[id];

      const n = perkIcons[id],
        sz = icons.width / 5;
      return surface(256, (g) => {
        g.fillStyle = "#09112a";
        g.beginPath();
        g.arc(128, 96, 88, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = "#58efff";
        g.lineWidth = 8;
        g.stroke();
        if (icons.naturalWidth)
          g.drawImage(
            icons,
            (n % 5) * sz,
            Math.floor(n / 5) * sz,
            sz,
            sz,
            65,
            33,
            126,
            126,
          );
        else {
          g.fillStyle = "#58efff";
          g.textAlign = "center";
          g.font = "bold 120px sans-serif";
          g.fillText(text.split(" ")[0], 128, 120, 147);
        }
        g.fillStyle = "#09112a";
        g.fillRect(0, 182, 256, 58);
        g.fillStyle = "white";
        g.font = "bold 36px sans-serif";
        g.textAlign = "center";
        g.fillText(text, 128, 222, 246);
      });
    };
    // Refresh any labels built before the sprite sheet finished downloading.
    icons.onload = () => {
      if (this.destroyed) return;
      perks.forEach((_, id) => {
        const b = this.batches["perk" + id];
        if (!b) return;
        const material = b.material as T.MeshBasicMaterial;
        material.map?.dispose();
        material.map = perkMap(id);
      });
    };
    this.ensurePerk = (id) => {
      if (this.batches["perk" + id]) return;
      const map = perkMap(id);
      batch(
        "perk" + id,
        new T.Mesh(
          new T.PlaneGeometry(),
          new T.MeshBasicMaterial({
            map,
            transparent: true,
            depthWrite: false,
          }),
        ),
        1,
      );
    };
    icons.src = new URL("../ui/art/icons.webp", import.meta.url).href;
    const basic = new T.MeshBasicMaterial();
    batch(
      "shard",
      new T.Mesh(
        new T.DodecahedronGeometry(),
        new T.MeshLambertMaterial({ flatShading: true }),
      ),
    );
    batch(
      "bone",
      new T.Mesh(
        new T.IcosahedronGeometry(0.5, 1),
        new T.MeshLambertMaterial({ flatShading: true }),
      ),
    );
    batch(
      "horn",
      new T.Mesh(
        new T.ConeGeometry(0.5, 1, 6),
        new T.MeshLambertMaterial({ flatShading: true }),
      ),
    );
    batch("plusBar", new T.Mesh(new T.PlaneGeometry(), basic), 128);
    batch("spark", new T.Mesh(new T.OctahedronGeometry(), basic), 640);
    batch(
      "glow",
      new T.Mesh(
        new T.PlaneGeometry(),
        new T.MeshBasicMaterial({
          map: glowMap,
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        }),
      ),
      600,
    );
    batch(
      "ring",
      new T.Mesh(
        new T.RingGeometry(0.47, 0.5, 48),
        new T.MeshBasicMaterial({
          blending: T.AdditiveBlending,
          transparent: true,
          opacity: 0.54,
          depthWrite: false,
        }),
      ),
    );
    for (const [k, ch] of Object.entries({
      gas: "!",
      repair: "+",
      ice: "❄",
      chest: "?",
      relic: "✦",
      rift: "◎",
    }))
      batch(k, badge(ch, colors[k]));
    batch("fossil", ammonite());
    batch("crate", crate());
    batch(
      "crack",
      new T.Mesh(
        new T.PlaneGeometry(),
        new T.MeshBasicMaterial({
          transparent: true,
          map: surface(128, (g) => {
            g.strokeStyle = "#100c1c";
            g.lineWidth = 9;
            for (let i = 0; i < 7; i++) {
              g.translate(128, 128);
              g.rotate(0.89);
              g.translate(-128, -128);
              g.beginPath();
              g.moveTo(128, 128);
              g.lineTo(154, 98);
              g.lineTo(138, 56);
              g.lineTo(168, 5);
              g.stroke();
            }
          }),
        }),
      ),
    );
    batch(
      "lava",
      new T.Mesh(
        new T.PlaneGeometry(),
        new T.ShaderMaterial({
          uniforms: { time: { value: 0 } },
          vertexShader:
            "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
          fragmentShader: `varying vec2 v;uniform float time;
 void main(){float x=v.x;
 float fault=.22+.55*x+.085*sin(9.*x)+.036*sin(32.*x)+.012*cos(70.*x+time);
 float a=abs(v.y-fault);
 float branch=abs(v.y+.93*x-.8+.035*sin(30.*x));
 a=min(a,branch*3.+.025);
 if(a>.3)discard;
 vec3 lava=mix(vec3(1.,.97,.37),vec3(1.,.28,.015),smoothstep(.006,.068+.019*sin(time*3.+8.*x),a));
 gl_FragColor=vec4(lava*(1.-smoothstep(.075,.29,a)*.83),1.);}`,
        }),
      ),
    );
  }
  put(
    name: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    col = white,
    rot = 0,
    d = 1,
    tilt = 0,
  ) {
    const b = this.batches[name],
      o = this.dummy;
    if (b.count >= b.instanceMatrix.count) return;
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(tilt, tilt * 0.6, rot);
    o.updateMatrix();
    b.setMatrixAt(b.count, o.matrix);
    b.setColorAt(b.count++, this.color.set(col));
  }
  burst(k: Signal, x: number, y: number, id?: number) {
    if (k === "bonus" && id !== undefined) {
      const [family] = bonuses[id];
      if (family === "repair" || family === "ice") k = family;
    }
    const crystal = k === "cyan" || k === "rare" || k === "violet",
      big = k === "blast",
      gem = ["cyan", "violet", "rare", "gold"].includes(k);
    this.shake = Math.max(this.shake, big ? 0.15 : 0.035);
    if (
      (big || crystal || k === "bonus" || k === "repair" || k === "ice") &&
      this.fx.length < 480
    )
      this.fx.push({
        x,
        y,
        v: 0,
        u: 0,
        t: 0,
        life: big ? 0.48 : 0.31,
        s: big ? 1 : 0.58,
        color: big ? "#ffb741" : id !== undefined ? bonuses[id][1] : colors[k],
        kind: "wave",
      });
    if (k === "bonus" && id !== undefined) return;
    if (k === "repair" || k === "ice") {
      const heal = k === "repair";
      const count = heal ? 5 : 16;
      for (let i = 0; i < count && this.fx.length < 480; i++) {
        const angle = ((i + Math.random() * 0.35) * Math.PI * 2) / count;
        const speed = 3.5 + Math.random() * 3;
        this.fx.push({
          x,
          y,
          t: 0,
          kind: k,
          v: heal ? (i - 2) * 1.8 : Math.cos(angle) * speed,
          u: heal ? -1.4 - (i % 2) * 2 : Math.sin(angle) * speed - 2,
          life: heal ? 0.82 : 0.55 + Math.random() * 0.22,
          s: heal ? (i === 2 ? 0.63 : 0.39) : 0.14 + Math.random() * 0.13,
          color: heal ? "#37ff89" : i % 3 ? "#75efff" : "#eaffff",
        });
      }
      return;
    }
    for (
      let i = 0;
      i < (big ? 54 : crystal ? 26 : gem ? 20 : 12) && this.fx.length < 480;
      i++
    ) {
      const a = Math.random() * 6.28,
        f = (big ? 10 : 5) * Math.random() + 1;
      const kind =
        gem && i < 5
          ? "loot"
          : crystal && i < 15
            ? k
            : i % 3
              ? "spark"
              : "shard";
      this.fx.push({
        x,
        y: y + 0.2,
        v: Math.cos(a) * f,
        u: Math.sin(a) * f - 3,
        t: 0,
        life: 0.38 + Math.random() * 0.47,
        s: 0.04 + Math.random() * 0.095,
        color:
          kind === "shard" && !gem
            ? k === "hard" || k === "steel"
              ? "#889bb8"
              : "#99747b"
            : colors[k] || "#ffba43",
        kind,
      });
    }
  }
  draw(r: Run, dt: number, o: Settings, workshop = false) {
    if (this.destroyed) return;
    if (r.area === 3) this.loadExpedition?.();
    if (r.area === 1 || r.area === 2) this.ensureTiles();
    if (this.last !== r) {
      this.fx.length = 0;
      this.preview.reset();
      this.staticFrame = "";
      this.last = r;
      this.clock = 0;
      this.shake = 0;
      this.spin = 0;
    }
    if (this.lastRig !== r) {
      this.lastRig = r;
      const code = JSON.stringify([r.levels, r.rig]);
      if (this.key !== code) {
        this.key = code;
        if (this.rig) {
          this.stage.remove(this.rig.root);
          dispose(this.rig.root);
        }
        this.rig = buildDrill(r.levels, r.rig);
        this.stage.add(this.rig.root);
      }
    }
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (!w || !h) return;
    let elapsed = dt;
    if (!r.live) {
      const signature = [
        w,
        h,
        devicePixelRatio,
        o.quality,
        o.motion,
        r.phase,
        r.time,
        !!this.batches.tile0,
      ].join("/");
      if (r.phase === "ready") {
        const frame = this.preview.tick(signature, dt, o.motion);
        if (frame === null) return;
        elapsed = frame;
      } else {
        if (signature === this.staticFrame) return;
        this.staticFrame = signature;
      }
    } else this.staticFrame = "";
    // Use actual callback time, never the accumulated title animation delta.
    if (o.quality === "Auto" && (r.live || r.phase === "ready")) {
      this.slow = dt > 0.034 ? this.slow + 1 : Math.max(0, this.slow - 1);
      this.fast = dt < 0.021 ? this.fast + 1 : 0;
      if (this.slow > 26) {
        this.auto = dt > 0.075 ? 0.55 : 0.72;
        this.slow = 0;
      }
      if (this.fast > 450) {
        this.auto = 1;
        this.fast = 0;
      }
    }
    const density =
      o.quality === "Low"
        ? 0.8
        : o.quality === "High"
          ? Math.min(2, devicePixelRatio)
          : this.auto * Math.min(1.4, devicePixelRatio);
    if (
      w * density !== this.density ||
      Math.floor(h * density) !== this.canvas.height
    ) {
      this.density = w * density;
      this.gl.setPixelRatio(density);
      this.gl.setSize(w, h, false);
    }
    this.height = clamp(17 / (w / h), 9.5, 14);
    this.width = (this.height * w) / h;
    const cam = this.camera,
      portrait = w < h;
    this.cx = clamp(
      r.x,
      -Math.max(0, 8.5 - this.width / 2),
      Math.max(0, 8.5 - this.width / 2),
    );
    // Short landscape screens reserve the right column for launch controls.
    if (r.phase === "ready" && h <= 550 && w > h) this.cx = this.width * 0.27;
    const offset =
      this.height * (r.phase === "ready" ? 0.11 : portrait ? 0.02 : 0.058);
    const advancing = r.live || r.phase === "ready";
    dt = advancing ? Math.min(0.083, elapsed) : 0;
    this.clock += dt;
    const t = o.motion ? this.clock : 0,
      boost = r.active[1] > 0 || r.frenzy > 0;
    const intro =
      r.phase === "ready" && o.motion ? Math.max(0, 1 - t / 1.35) : 0;
    cam.zoom = 1 + 0.11 * intro ** 2;
    cam.left = -this.width / 2;
    cam.right = -cam.left;
    cam.top = this.height / 2;
    cam.bottom = -cam.top;
    cam.position.x =
      this.cx + (o.shake && o.motion ? Math.sin(t * 112) * this.shake : 0);
    cam.position.y = offset;
    cam.updateProjectionMatrix();
    this.shake *= Math.exp(-dt * 10);
    for (const b of Object.values(this.batches)) b.count = 0;
    (this.batches.lava.material as T.ShaderMaterial).uniforms.time.value = t;
    if (workshop && !this.bay) {
      this.bay = dock();
      this.stage.add(this.bay);
    }
    if (this.bay) this.bay.visible = workshop;
    const rig = this.rig;
    rig.root.rotation.y = 0;
    rig.root.rotation.x = 0;
    rig.root.scale.setScalar(1);
    if (workshop) {
      const compact = w < 760 && h > 500;
      const scale = compact
        ? Math.min(h * 0.087, w * 0.21)
        : Math.min(h * 0.165, w * 0.134);
      cam.zoom = (scale * this.height) / h;
      cam.position.x = compact ? 0 : (w * (w < 760 ? 0.3 : 0.226)) / scale;
      cam.position.y = 1.36 - (compact ? (h * 0.236) / scale : 0);
      cam.updateProjectionMatrix();
      rig.root.position.set(0, 0, 2);
      rig.root.rotation.set(0.09, this.angle + 0.18 * Math.sin(t), 0);
      rig.flame.scale.y = 0.24;
      rig.head.rotation.y = t * 4;
      if (rig.second) rig.second.rotation.y = -t * 4;
      this.shield.visible = false;
      this.light.position.set(-0.8, 0.7, 4);
      this.gl.render(this.stage, cam);
      return;
    }
    const pal =
      r.area === 1
        ? ["#321846", "#5b3056", "#44243c", "#281942"]
        : r.area === 2
          ? ["#3399ea", "#2264bd", "#73ceff", "#307cd5"]
          : palettes[r.area === 0 ? 0 : r.zone];
    for (let j = -5; j <= 6; j++)
      for (let i = -8; i <= 8; i++) {
        const y = j + Math.floor(r.y * 0.27),
          u = hash(i, y, 9);
        if (
          Math.abs(i * 1.8 - this.cx) > this.width / 2 + 1.5 ||
          Math.abs(-j * 1.7 + ((r.y * 0.27) % 1) * 1.7 - offset) >
            this.height / 2 + 1.5
        )
          continue;
        this.put(
          "r" + Math.floor(8 * u),
          i * 1.8,
          -j * 1.7 + ((r.y * 0.27) % 1) * 1.7,
          -2 - u,
          2,
          1.94,
          r.area === 2
            ? u < 0.5
              ? "#1157ac"
              : "#1578c7"
            : r.area === 1
              ? "#180e29"
              : u < 0.5
                ? "#271b31"
                : "#191729",
          u - 0.5,
        );
      }
    const themed = (r.area === 1 || r.area === 2) && !!this.batches.tile0;
    for (let j = -8; j <= 9; j++) {
      const row = j + Math.floor(r.y),
        y = r.y - row - 0.5;
      for (let x = -16; x <= 16; x++) {
        if (
          Math.abs(x - this.cx) > this.width / 2 + 1 ||
          Math.abs(y - offset) > this.height / 2 + 1.4
        )
          continue;
        const cell = r.world.get(x, row),
          k = cell?.kind ?? "hard";
        if (k === "air") continue;
        if (r.area === 2 && k === "loose") {
          this.put("cyan", x, y, 0.58, 0.93, 0.72, "#d0ffff", 0.27, 0.51);
          this.put("glow", x, y, 0.81, 1.6, 1.5, "#37beff");
        }
        const u = hash(x, row, 22),
          v = hash(x, row, 8),
          z = v * 0.19;
        const col =
          Math.abs(x) > 8
            ? "#30283e"
            : r.area === 2 && k !== "lava"
              ? pal[Math.floor(u * 4)]
              : r.area === 1 && k !== "lava"
                ? k === "gold"
                  ? "#703119"
                  : pal[Math.floor(u * 4)]
                : k === "gold"
                  ? "#a56033"
                  : k === "hard"
                    ? "#38374b"
                    : k === "steel"
                      ? "#25384b"
                      : k === "dirt"
                        ? "#966551"
                        : k === "lava"
                          ? "#781e25"
                          : pal[Math.floor(u * pal.length)];
        const tile =
          r.area === 2
            ? k === "gold"
              ? 8
              : k === "loose"
                ? 3
                : k === "hard"
                  ? 0
                  : Math.floor(u * 3)
            : k === "gold"
              ? 9
              : k === "fossil"
                ? 10
                : Math.floor(u * 4) + 4;
        const strata =
          r.area === 3 &&
          r.zone > 0 &&
          this.batches.strata0 &&
          k !== "gold" &&
          k !== "lava";
        this.put(
          strata
            ? "strata" + ((r.zone - 1) * 4 + Math.floor(u * 4))
            : themed
              ? "tile" + tile
              : "r" + Math.floor(v * 9),
          x,
          y,
          z,
          0.999,
          0.997,
          strata
            ? k === "hard" || k === "steel"
              ? "#b5b8ca"
              : "#f4f3ff"
            : themed
              ? white
              : col,
          (u - 0.5) * 0.055,
        );
        if (
          r.area === 2 &&
          (u < 0.32 || r.world.get(x, row - 1)?.kind === "air")
        ) {
          this.put("snow", x, y + 0.41, 0.59, 1.04, 0.23, "#ffffff", 0, 0.36);
          for (let t = 0; t < 3; t++)
            this.put(
              "icicle",
              x - 0.36 + t * 0.35,
              y + 0.32,
              0.61,
              0.17,
              0.14 + hash(x, row, t) * 0.29,
              "#bcfaff",
              Math.PI,
              0.16,
            );
        }
        if (r.area === 2 && v > 0.7)
          this.put("crack", x, y, 0.56, 0.98, 1, "#aafaff", u * 6);
        if (r.area === 1 && v > 0.82)
          this.put("glow", x, y + 0.16, 0.65, 1.5, 1.4, "#7d20bc");
        if (cell && cell.hp < strength[k])
          this.put(
            "crack",
            x,
            y,
            0.7,
            1 - (cell.hp / strength[k]) * 0.55,
            1,
            white,
            u * 6,
          );
        if (
          k === "saw" ||
          k === "grasp" ||
          k === "icicles" ||
          k === "hex" ||
          k === "spikes" ||
          k === "vent"
        ) {
          trap(this, x, y, k, t);
          continue;
        }
        if (themed && k === "fossil") {
          this.put("glow", x, y + 0.1, 0.75, 0.87, 0.33, "#ff1328");
          continue;
        }
        if (themed && k === "gold") {
          this.put(
            "glow",
            x,
            y,
            0.71,
            1.22,
            1.12,
            r.area === 2 ? "#56deff" : "#ff9520",
          );
          continue;
        }
        const c = colors[k];
        if (k === "steel") this.put("crate", x, y, 0.53, 1, 1, "#898bac");
        if (k === "fossil") {
          if (r.area === 1) {
            this.put("bone", x, y + 0.07, 0.74, 0.69, 0.64, "#d8b29d", 0, 0.39);
            for (const side of [-1, 1]) {
              this.put(
                "horn",
                x + side * 0.33,
                y + 0.31,
                0.73,
                0.22,
                0.53,
                "#e6b292",
                -side * 0.58,
                0.21,
              );
              this.put(
                "bone",
                x + side * 0.14,
                y + 0.04,
                0.949,
                0.22,
                0.18,
                "#260f24",
                side * 0.32,
                0.055,
              );
              this.put(
                "spark",
                x + side * 0.14,
                y + 0.04,
                1,
                0.034,
                0.088,
                "#ff1236",
                0,
                0.05,
              );
              this.put(
                "glow",
                x + side * 0.14,
                y + 0.04,
                1,
                0.41,
                0.41,
                "#ff0630",
              );
              for (let j = 0; j < 2; j++)
                this.put(
                  "horn",
                  x + side * (0.059 + j * 0.115),
                  y - 0.243,
                  0.85,
                  0.11,
                  j ? 0.28 : 0.22,
                  "#f0d8b3",
                  Math.PI,
                  0.1,
                );
            }
          } else this.put(k, x, y, 0.68, 1, 1, white, u * 6);
          continue;
        }
        if (k === "repair" || k === "chest" || k === "ice") {
          this.put("crate", x, y, 0.63, 1, 1);
          this.put(k, x, y, 0.82, 0.74, 0.74);
          this.put("glow", x, y, 0.85, 1.3, 1.3, c);
          continue;
        }
        if (!c) continue;
        this.put("glow", x, y, 0.7, k === "gold" ? 1.58 : 2.85, 2.5, c);
        if (k === "lava") this.put("glow", x, y, 1.05, 3.4, 3.4, "#ff3903");
        if (k === "gold") {
          for (let i = 0; i < 7; i++) {
            const a = i * 1.047 + v * 4 + 0.32 * hash(x, i, row),
              s = i === 0 ? 0.46 : 0.105 + hash(i, x, row) * 0.19;
            this.put(
              k,
              x + (i ? Math.cos(a) * (0.29 + 0.13 * u) : 0),
              y + (i ? Math.sin(a) * 0.345 : 0),
              0.64,
              s,
              s * (r.area === 2 ? 1.8 : r.area === 1 ? 0.73 : 1.1),
              r.area === 1 ? "#ff8952" : white,
              a,
              s,
              u,
            );
          }
        } else if (["cyan", "rare", "violet"].includes(k)) {
          // A mined neighbour must never change the silhouette of this deposit.
          const damage = cell ? clamp(1 - cell.hp / strength[k], 0, 1) : 0;
          if (damage > 0)
            this.put("crack", x, y, 1.08, 0.86, 0.94, "#ffffff", u * 6);
          for (let i = -1; i <= 1; i++) {
            const a = i === 0 ? 1 : 0.38 + 0.36 * hash(x + i, row, 33);
            this.put(
              k,
              x + i * (0.25 + damage * 0.09),
              y + (i ? -0.16 : 0),
              0.73,
              (r.area === 2 ? 0.36 : 0.55) * a,
              0.88 * a * (1 - 0.23 * damage),
              white,
              -i * (0.35 + 0.44 * u) + (v - 0.5) * 0.56,
              0.47,
            );
          }
          this.put("glow", x, y - 0.22, 1.04, 1.23, 0.95, c);
        } else this.put(k, x, y, 0.8, 1, 1);
      }
    }
    if (themed) {
      for (const side of [-1, 1])
        for (let j = -2; j < 3; j++) {
          const y = j * 3 + ((r.y * 0.23) % 3);
          this.put(
            "tile" +
              (r.area === 2
                ? 15
                : 12 + (Math.abs(j - Math.floor((r.y * 0.23) / 3)) % 3)),
            side * 9.8,
            y,
            1.08,
            2.62,
            3,
          );
        }
    }
    if (r.pickup)
      r.offers.forEach((id, i) => {
        const x = r.lanes[i],
          y = r.y - r.pickup!.row;
        this.put("glow", x, y, 1.25, 2, 2, "#13cfff");
        this.ensurePerk(id);
        this.put("perk" + id, x, y, 1.43, 1.52, 1.52);
      });
    const { root, head, flame, core, pods, tip } = this.rig;
    if (r.hull / r.max < 0.45)
      this.put("glow", r.x, 1.85, 3.25, 1, 1, "#ff2211");
    for (let i = 0; i < 48; i++) {
      const k = hash(i, 9, 13),
        x = (k - 0.5) * this.width + this.cx;
      const y = ((hash(i, 2, 33) * 16 + t * 0.16 + r.y * 0.42) % 16) - 8;
      this.put(
        "spark",
        x,
        y,
        1.32,
        0.018,
        0.037,
        r.area === 2 ? "#ffffff" : k > 0.5 ? "#ffd582" : "#a194b4",
        k,
        0.015,
      );
    }
    this.spin += dt * (boost ? 23 : 10);
    head.rotation.y = o.motion ? this.spin : 0;
    if (rig.second) rig.second.rotation.y = -head.rotation.y;
    if (r.frenzy) {
      root.scale.x = 1.18;
      this.put("glow", r.x, 1, 1.5, 5, 6, "#ff2468");
    }
    const uni = this.shield.material.uniforms;
    uni.clock.value = t;
    uni.impact.value = o.flash ? r.impact : 0;
    uni.tint.value.set(paints[r.rig.shield]);
    if (r.active[2] > 0)
      for (let i = 0; i < 18; i++) {
        const a = i * 0.349 + t * 1.7;
        this.put(
          "spark",
          r.x + 1.29 * Math.cos(a),
          1.28 + 1.7 * Math.sin(a),
          3.8,
          0.024,
          0.12,
          paints[r.rig.shield],
          a,
          0.04,
        );
      }

    root.position.set(r.x, 0, 2.1);
    root.rotation.z = o.motion ? r.vx * 0.042 : 0;
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1,
        wing = r.rig.machine === 1;
      const stroke = o.motion ? Math.sin(t * (wing ? 4 : 24)) : 0;
      pods[i].position.y = wing ? 0.06 * stroke : side * 0.035 * stroke;
      pods[i].position.x = wing
        ? side * (0.055 * stroke + (boost ? 0.1 : 0))
        : 0;
    }
    flame.scale.y = (boost ? 1.5 : 0.91) + 0.1 * Math.sin(t * 42);
    core.material.opacity = 0.6 + 0.25 * Math.sin(t * 5);
    tip.material.opacity = 0.7 + 0.15 * Math.sin(t * 12);

    this.shield.visible = r.active[2] > 0;
    this.shield.position.set(r.x, 1.28, 2.2);
    this.shield.scale.y = 1.32;
    const cutterGlow =
      r.rig.machine === 1 ? "#ae38ff" : r.rig.machine === 2 ? "#10caff" : null;
    this.light.color.set(cutterGlow ?? "#ff7411");
    this.light.position.set(r.x, 0, 2.8);
    this.put("glow", r.x, 0, 1.2, 5, 4, cutterGlow ?? "#ff7324");
    if (boost)
      for (let i = 0; i < 20; i++)
        this.put(
          "spark",
          r.x + (i % 2 ? 1 : -1) * (0.93 + hash(i, 14, 0) * 0.55),
          ((i * 0.734 + t * 8) % 6) - 1,
          1.4,
          0.026,
          0.54,
          "#ffa532",
        );
    this.put("glow", r.x, 0.12, 1.6, 3.7, 3.8, cutterGlow ?? "#ff670d");
    this.put(
      "glow",
      r.x,
      0,
      2.7,
      1.35,
      1.36,
      cutterGlow ? "#efffff" : "#ffd136",
    );
    if (r.active[0] > 0)
      for (let i = 0; i < 60; i++) {
        const u = (i % 20) / 20,
          a = u * 2.8 + t * 3.8 + (Math.floor(i / 20) * Math.PI * 2) / 3,
          d = 2.7 - u * 1.9;
        const x = r.x + Math.cos(a) * d,
          y = 1.1 + Math.sin(a) * d;
        this.put("spark", x, y, 3, 0.026, 0.16, "#75faff", a + 0.3, 0.05);
        if (i % 5 === 0) this.put("glow", x, y, 3, 0.62, 0.62, "#177dff");
      }
    for (let i = 0; i < 74; i++) {
      const side = i % 2 ? 1 : -1,
        f = hash(i, 1, 44),
        a = (t * (1 + f) + hash(i, 2, 45)) % 1;
      const x = r.x + side * (0.13 + a * (1 + f * 1.9)),
        y = a * (1 + hash(i, 0, 7) * 4) - a * a * 1.1;
      const s = 0.045 + f * 0.16;
      if (i % 4 === 0 || i % 7 === 0)
        this.put(
          "shard",
          x,
          y,
          1.7,
          s,
          s * 1.4,
          i % 8 ? "#ae7961" : "#766279",
          a * 6,
          s,
          a * 4,
        );
      else
        this.put(
          "spark",
          x,
          y,
          1.8,
          0.022,
          (1 - a) * 0.16,
          i % 3 ? "#ffb635" : "#ffed98",
          -side * 0.58,
          0.03,
        );
    }
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const p = this.fx[i];
      p.t += dt;
      if (!o.motion || (density < 1 && i >= 100)) {
        this.fx[i] = this.fx[this.fx.length - 1];
        this.fx.pop();
        continue;
      }
      const f = p.t / p.life;
      if (f >= 1) {
        this.fx[i] = this.fx[this.fx.length - 1];
        this.fx.pop();
        continue;
      }
      const a = p.t,
        s = p.s * (1 - f),
        x = p.x + p.v * a,
        y = r.y - p.y - p.u * a - 6 * a * a;
      if (p.kind === "wave") {
        this.put("ring", x, y, 2, 6 * f * p.s, 6 * f * p.s, p.color);
        if (o.flash) {
          this.put("glow", x, y, 2.7, 7 * s, 7 * s, p.color);
          this.put("glow", x, y, 2.62, 4 * s, 4 * s, p.color);
        }
      } else if (p.kind === "repair") {
        const lift = r.y - p.y - p.u * a;
        const size = p.s * (1 - f * f);
        if (o.flash)
          this.put("glow", x, lift, 3, size * 2, size * 2, "#00cf55");
        for (const angle of [0, Math.PI / 2]) {
          this.put(
            "plusBar",
            x,
            lift,
            3.1,
            size,
            size * 0.38,
            "#006839",
            angle,
          );
          this.put(
            "plusBar",
            x,
            lift,
            3.12,
            size * 0.89,
            size * 0.26,
            p.color,
            angle,
          );
        }
      } else if (p.kind === "ice") {
        const angle = Math.atan2(p.v, p.u) + a * p.v;
        this.put("cyan", x, y, 2.8, s, s * 2.8, p.color, angle, s, a * 5);
        this.put("spark", x, y, 3, s * 0.22, s * 1.25, white, angle, s * 0.2);
      } else if (
        p.kind === "cyan" ||
        p.kind === "rare" ||
        p.kind === "violet"
      ) {
        this.put(
          p.kind,
          x,
          y,
          1.72,
          s * 1.18,
          s * 2.6,
          white,
          Math.atan2(p.u, p.v) + a * p.v * 3,
          s,
          a * 8,
        );
      } else if (p.kind === "loot") {
        this.put(
          "spark",
          x + (r.x - x) * f,
          y + (1 - y) * f,
          3,
          s,
          s * 2,
          p.color,
          a * 7,
          s,
        );
      } else
        this.put(
          p.kind,
          x,
          y,
          1.5,
          s * (p.kind === "spark" ? 0.24 : 1),
          s * 1.6,
          p.color,
          a * 8,
          s,
          a * 5,
        );
    }
    if (r.acquired && o.motion)
      drawBonus(
        this,
        r.acquired.id,
        r.x,
        2.2 + r.time - r.acquired.until,
        o.flash,
      );
    hunter(this, r, t);
    for (const b of Object.values(this.batches)) {
      b.visible = b.count > 0;
      if (!b.visible) continue;
      for (const attr of [b.instanceMatrix, b.instanceColor]) {
        if (!attr) continue;
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, b.count * attr.itemSize);
        attr.needsUpdate = true;
      }
    }
    this.gl.render(this.stage, cam);
  }
  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    dispose(this.stage);
    this.gl.dispose();
  }
}
