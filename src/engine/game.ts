import { bonuses } from "../rendering/bonuses";
import { Lifecycle } from "./platform";
import { levels, key } from "./save";
import { restore, snapshot } from "./checkpoint";
import { Run, dt, upgrades } from "./run";
import { Vault, fresh, reward, settle, buy } from "./save";
import { Scene } from "../rendering/scene";
import { Sound } from "../audio/sound";
import { clamp } from "./world";
export type Page =
  | "ready"
  | "playing"
  | "pause"
  | "garage"
  | "summary"
  | "settings"
  | "reset"
  | "collection"
  | "worlds"
  | "recovery"
  | "error";
export type RunSummary = {
  missions: number[];
  totals: number[];
  finds: number[];
};
export class Game {
  summary: RunSummary = { missions: [], totals: [], finds: [] };
  returnPage: Page = "ready";
  finish = -1;
  tab = 0;

  portal: Lifecycle;
  vault: Vault;
  get s() {
    return this.vault.data;
  }
  page: Page = "ready";
  prior: Page = "ready";
  preview(m = this.s.machine, area = this.s.area) {
    return new Run(
      177,
      levels(this.s, m).slice(),
      "preview",
      "",
      area,
      structuredClone(this.s.rigs[m]),
    );
  }
  r: Run;
  recover(resume: boolean) {
    if (this.page !== "recovery") return;
    this.r = restore(this.s.checkpoint!);
    this.bind(this.r);
    this.show("pause");
    if (resume) this.resume();
    else this.end();
  }
  scene?: Scene;
  sound = new Sound();
  message = "";
  previousBest = 0;
  record = false;
  error = "";
  redraw = () => {};
  keys = new Set<string>();
  pointer = -1;
  target = 0;
  private steering = new Map<number, { dir: number; anchor: number }>();
  private nudge = 0;
  private nudgeUntil = 0;
  steerDown(id: number, dir: number, anchor = 0) {
    if (!this.r.live) return;
    this.steering.set(id, { dir, anchor });
    this.nudge = this.steering.size === 1 ? dir : 0;
    this.nudgeUntil = this.r.time + 0.14;
  }
  steerMove(id: number, x: number) {
    const finger = this.steering.get(id);
    if (!finger) return;
    // Only reverse after deliberate travel away from the last extreme.
    const dx = x - finger.anchor;
    if (dx * finger.dir >= 0) finger.anchor = x;
    else if (Math.abs(dx) >= 1200 / Math.max(25, this.s.settings.sensitivity)) {
      finger.anchor = x;
      finger.dir = -finger.dir;
      if (this.steering.size === 1) this.nudge = finger.dir;
    }
  }
  steerUp(id: number, cancel = false) {
    if (this.steering.delete(id) && cancel) this.nudge = 0;
  }
  private steerInput() {
    if (this.steering.size) {
      let dir = 0;
      for (const d of this.steering.values()) dir += d.dir;
      return Math.sign(dir);
    }
    if (this.pointer >= 0) return clamp((this.target - this.r.x) * 2, -1, 1);
    const left = this.keys.has("KeyA") || this.keys.has("ArrowLeft");
    const right = this.keys.has("KeyD") || this.keys.has("ArrowRight");
    if (left || right) return Number(right) - Number(left);
    return this.r.time < this.nudgeUntil ? this.nudge : 0;
  }
  acc = 0;
  last = 0;
  hud = 0;
  check = 0;
  raf = 0;
  listeners = new AbortController();
  constructor(portal = new Lifecycle()) {
    this.portal = portal;
    this.vault = new Vault(
      import.meta.env.MODE === "crazygames" ? (portal.data ?? null) : undefined,
    );
    this.r = this.preview();
    if (this.s.active) this.page = "recovery";
    if (this.vault.recovered) {
      this.page = "garage";
      this.message = "Checkpoint incompatible · rewards collected";
    }
    if (
      !this.vault.raw &&
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      Object.assign(this.s.settings, {
        shake: false,
        motion: false,
        flash: false,
      });
  }
  fail(msg: string) {
    this.error = msg;
    this.r.reasons.add("error");
    this.checkpoint();
    this.show("error");
  }
  show(p: Page) {
    this.clear();
    if (p === "collection" && this.page !== "collection")
      this.returnPage = this.page;
    this.page = p;
    if (["ready", "garage", "worlds"].includes(p)) this.r = this.preview();
    this.portal.sync(p === "playing" && this.r.live);
    this.acc = 0;
    this.last = performance.now();
    this.sound.update(this.r, this.s.settings);
    this.redraw();
  }
  clear() {
    this.keys.clear();
    this.steering.clear();
    this.nudge = 0;
    this.pointer = -1;
  }
  start(daily = false) {
    if (!["ready", "summary", "garage", "collection"].includes(this.page))
      return;
    const day = daily ? new Date().toISOString().slice(0, 10) : "";
    const seed = daily
      ? Number(day.replaceAll("-", ""))
      : this.s.runs === 0
        ? 177
        : Math.floor(Math.random() * 2 ** 31);
    const r = (this.r = new Run(
      seed,
      daily ? upgrades.map(() => 0) : levels(this.s).slice(),
      Date.now() + "-" + Math.random(),
      day,
      daily ? 3 : this.s.area,
      daily ? undefined : structuredClone(this.s.rigs[this.s.machine]),
    ));
    this.message = "";
    this.check = 0;
    this.last = performance.now();
    r.auto = this.s.settings.autoPick && !daily;
    this.bind(r);
    r.phase = "playing";
    this.checkpoint();
    this.show("playing");
  }
  bind(r: Run) {
    this.check = r.time;
    r.emit = (k, x, y) => {
      if (r !== this.r) return;
      this.sound.play(
        k,
        x - r.x,
        k === "bonus" && r.acquired ? bonuses[r.acquired.id][0] : undefined,
      );
      this.scene?.burst(k, x, y, k === "bonus" ? r.acquired?.id : undefined);
    };
  }
  checkpoint() {
    if (this.r.validMotion && ["playing", "perk"].includes(this.r.phase)) {
      this.s.active = reward(this.r);
      this.s.checkpoint = snapshot(this.r);
      this.vault.write();
    }
  }
  end() {
    if (this.page !== "pause" && this.page !== "playing") return;
    const r = this.r;
    r.phase = "ended";
    this.previousBest = r.daily
      ? this.s.daily === r.daily
        ? this.s.score
        : 0
      : this.s.records[r.area];
    this.record = r.depth > this.previousBest;
    const s = this.s,
      prev = [s.ore, s.gems, s.cores],
      before = s.missions.length;
    const finds = r.found.filter(
      (i) => !(r.area === 3 ? s.found : s.discoveries).includes(i),
    );
    if (settle(s, reward(r))) {
      this.summary = {
        missions: s.missions.slice(before),
        totals: [s.ore, s.gems, s.cores].map((v, i) => v - prev[i]),
        finds,
      };
      this.vault.write();
    }
    this.show("summary");
  }
  purchase(i: number, l: number) {
    if (this.page === "garage" && buy(this.s, i, l)) {
      this.vault.write();
      this.sound.play("buy");
      this.r = this.preview();
      this.message = upgrades[i] + " upgraded";
      this.redraw();
    }
  }
  pause(reason = "manual") {
    this.clear();
    if (
      !["playing", "pause", "perk", "settings"].includes(this.page) ||
      !["playing", "perk"].includes(this.r.phase)
    )
      return;
    this.r.reasons.add(reason);
    if (this.page === "playing") {
      this.checkpoint();
      this.show("pause");
    }
  }
  resume() {
    if (this.page !== "pause" || document.hidden) return;
    for (const reason of ["manual", "rotate", "blur", "hidden"])
      this.r.reasons.delete(reason);
    if (!this.r.reasons.size) this.show("playing");
  }
  back() {
    if (this.page === "playing") this.pause();
    else if (this.page === "pause") this.resume();
    else if (this.page === "settings") {
      this.vault.write();
      this.show(this.prior);
    } else if (this.page === "reset") this.show("settings");
    else if (
      this.page === "garage" ||
      this.page === "worlds" ||
      this.page === "summary"
    )
      this.show("ready");
    else if (this.page === "collection") this.show(this.returnPage);
  }
  reset() {
    if (this.page !== "reset") return;
    const rev = this.s.revision;
    this.vault.data = fresh();
    this.s.revision = rev;
    this.vault.write();
    if (!this.vault.blocked)
      try {
        this.vault.storage.removeItem(key + ".backup");
      } catch {
        this.vault.stop("Backup retained");
      }
    this.message = "";
    this.show("ready");
  }
  advance(delta: number) {
    const r = this.r;
    if (!r.live) return;
    this.acc = Math.min(
      5 * dt,
      this.acc + (Number.isFinite(delta) ? Math.max(0, delta) : 0),
    );
    while (this.acc >= dt && r.live) {
      const touch =
        this.steering.size > 0 ||
        (this.nudge !== 0 &&
          r.time < this.nudgeUntil &&
          this.pointer < 0 &&
          !this.keys.size);
      // The default 100% setting gives touch a 20% faster traverse.
      r.step(
        this.steerInput(),
        touch ? 1.2 + (this.s.settings.sensitivity - 100) * 0.003 : 1,
      );
      if (!r.validMotion) throw new Error("Invalid dive state");
      this.acc -= dt;
    }
    if (r.phase === "ended") this.end();
    else if (r.time - this.check >= 5) {
      this.check = r.time;
      this.checkpoint();
    }
  }
  frame = (now: number) => {
    if (this.error) return;
    const delta = Math.max(0, (now - this.last) / 1000);
    this.last = now;
    try {
      this.advance(delta);
      if (!["garage", "worlds", "collection"].includes(this.page))
        this.scene?.draw(this.r, delta, this.s.settings);
      if (now - this.hud > 80) {
        this.hud = now;
        this.sound.update(this.r, this.s.settings);
        if (this.page === "playing") this.redraw();
      }
      this.raf = requestAnimationFrame(this.frame);
    } catch (e) {
      console.error(e);
      this.fail(
        "Rendering interrupted. Reload to recover the last checkpoint.",
      );
    }
  };
  mount(canvas: HTMLCanvasElement) {
    const opts = { signal: this.listeners.signal };
    try {
      this.scene = new Scene(canvas);
    } catch (e) {
      console.warn(String(e));
      this.fail(
        "WebGL 2 is unavailable. Enable hardware acceleration or try another browser.",
      );
      return;
    }
    canvas.addEventListener(
      "webglcontextlost",
      (e) => {
        e.preventDefault();
        this.fail(
          "Graphics context lost. Reload to recover the last checkpoint.",
        );
      },
      opts,
    );
    window.addEventListener("blur", () => this.pause("blur"), opts);
    window.addEventListener("pagehide", () => this.checkpoint(), opts);
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) this.pause("hidden");
      },
      opts,
    );
    if (!screen.orientation?.addEventListener) {
      const layout = window.matchMedia("(orientation: portrait)");
      layout.addEventListener?.("change", () => this.pause("rotate"), opts);
    }
    screen.orientation?.addEventListener(
      "change",
      () => this.pause("rotate"),
      opts,
    );
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
        this.sound.unlock();
        if (e.code === "Escape" || e.code === "KeyP") {
          this.back();
          return;
        }
        if (
          this.page === "ready" &&
          e.code === "Space" &&
          !e.composedPath().some((node) => node instanceof HTMLButtonElement)
        ) {
          e.preventDefault();
          this.start();
          return;
        }
        if (!this.r.live) return;
        if (e.code === "Space") {
          e.preventDefault();
          this.r.unleash();
          return;
        }
        if (["ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
        this.keys.add(e.code);
        const i = ["KeyQ", "KeyE", "KeyR"].indexOf(e.code);
        if (i >= 0) this.r.use(i);
      },
      opts,
    );
    window.addEventListener("keyup", (e) => this.keys.delete(e.code), opts);
    window.addEventListener("pointerdown", () => this.sound.unlock(), opts);

    let anchor = 0,
      start = 0;
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        if (!this.r.live) return;
        if (e.pointerType === "touch") {
          e.preventDefault();
          canvas.setPointerCapture(e.pointerId);
          const bounds = canvas.getBoundingClientRect();
          this.steerDown(
            e.pointerId,
            e.clientX < bounds.left + bounds.width / 2 ? -1 : 1,
            e.clientX,
          );
          return;
        }
        if (this.pointer !== -1) return;
        this.nudge = 0;
        this.pointer = e.pointerId;
        canvas.setPointerCapture(e.pointerId);
        anchor = e.clientX;
        start = this.target = this.r.x;
      },
      opts,
    );
    canvas.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "touch")
          return this.steerMove(e.pointerId, e.clientX);
        if (e.pointerId !== this.pointer) return;
        this.target =
          start +
          (((e.clientX - anchor) / canvas.getBoundingClientRect().width) *
            this.scene!.width *
            this.s.settings.sensitivity) /
            100;
      },
      opts,
    );
    for (const name of [
      "pointerup",
      "pointercancel",
      "lostpointercapture",
    ] as const)
      canvas.addEventListener(
        name,
        (e) => {
          this.steerUp(e.pointerId, e.type !== "pointerup");
          if (e.pointerId !== this.pointer) return;
          this.pointer = -1;
        },
        opts,
      );
    this.last = performance.now();
    this.frame(this.last);
  }
  destroy() {
    this.portal.dispose();
    this.listeners.abort();
    cancelAnimationFrame(this.raf);
    this.scene?.destroy();
    this.sound.ctx?.close();
  }
}
