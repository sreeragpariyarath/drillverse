import { synth, type Family } from "./foley";
import type { Signal, Run } from "../engine/run";
import type { Settings } from "../engine/save";
export class Sound {
  ctx?: AudioContext;
  master?: GainNode;
  motor?: OscillatorNode;
  engine?: GainNode;
  voices = 0;
  limit = 24;
  noise?: AudioBuffer;
  shaft?: OscillatorNode;
  friction?: GainNode;
  ambience?: GainNode;
  private samples = new Map<string, AudioBuffer>();
  private recent = new Map<Signal, number>();
  private chain = 0;
  private grindFilter?: BiquadFilterNode;
  beat = -1;
  music = 0.3;
  effects = 0.6;
  unlock() {
    try {
      if (!this.ctx) {
        const c = (this.ctx = new AudioContext()),
          bus = (this.master = c.createGain());
        const comp = c.createDynamicsCompressor();
        bus.connect(comp).connect(c.destination);
        bus.gain.value = 0;
        const motor = (this.motor = c.createOscillator()),
          g = (this.engine = c.createGain());
        motor.type = "triangle";
        motor.frequency.value = 59;
        g.gain.value = 0;
        motor.connect(g).connect(bus);
        motor.start();
        const buffer = (this.noise = c.createBuffer(
          1,
          c.sampleRate,
          c.sampleRate,
        ));
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
        const air = c.createBufferSource(),
          low = c.createBiquadFilter();
        air.buffer = buffer;
        air.loop = true;
        low.frequency.value = 370;
        const ambient = (this.ambience = c.createGain());
        ambient.gain.value = 0;
        air.connect(low).connect(ambient).connect(bus);
        air.start();
        const shaft = (this.shaft = c.createOscillator()),
          grind = (this.friction = c.createGain());
        shaft.type = "sawtooth";
        grind.gain.value = 0;
        const filter = (this.grindFilter = c.createBiquadFilter());
        filter.type = "lowpass";
        filter.Q.value = 2;
        shaft.connect(filter).connect(grind).connect(bus);
        shaft.start();
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    } catch {
      /* Visual play remains available */
    }
  }
  tone(
    f: number,
    end: number,
    d: number,
    level: number,
    type: OscillatorType = "sine",
    delay = 0,
    music = false,
  ) {
    const c = this.ctx;
    if (!c || !this.master || this.voices >= this.limit) return;
    const node = c.createOscillator(),
      gain = c.createGain(),
      t = c.currentTime + delay;
    node.type = type;
    node.frequency.setValueAtTime(f, t);
    node.frequency.exponentialRampToValueAtTime(end, t + d);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(
      level * (music ? this.music : this.effects),
      t + 0.006,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
    node.connect(gain).connect(this.master);
    this.voices++;
    node.onended = () => this.voices--;
    node.start(t);
    node.stop(t + d + 0.01);
  }
  play(k: Signal, offset = 0, family?: Family) {
    const c = this.ctx;
    if (
      !c ||
      !this.master ||
      !this.effects ||
      this.voices >= this.limit - (k === "bonus" ? 0 : 1)
    )
      return;
    const t = c.currentTime,
      elapsed = t - (this.recent.get(k) ?? -10);
    if (elapsed < (k === "blast" ? 0.11 : 0.042)) return;
    this.recent.set(k, t);
    const key = family ? "bonus/" + family : k;
    let sample = this.samples.get(key);
    if (!sample) {
      const data = synth(k, family);
      sample = c.createBuffer(1, data.length, 24000);
      sample.getChannelData(0).set(data);
      this.samples.set(key, sample);
    }
    const node = c.createBufferSource(),
      gain = c.createGain(),
      pan = c.createStereoPanner();
    node.buffer = sample;
    const rock = ["stone", "dirt", "hard", "loose", "steel"].includes(k);
    if (k === "gold") this.chain = elapsed < 0.8 ? (this.chain + 1) % 5 : 0;
    node.playbackRate.value =
      k === "gold"
        ? 2 ** ([0, 2, 4, 7, 9][this.chain] / 12)
        : rock
          ? 0.83 + Math.random() * 0.36
          : 0.975 + Math.random() * 0.05;
    gain.gain.value =
      this.effects * (rock ? 0.46 : k === "click" ? 0.38 : 0.77);
    pan.pan.value = Math.max(
      -0.8,
      Math.min(0.8, offset * 0.15 + (rock ? Math.random() * 0.24 - 0.12 : 0)),
    );
    node.connect(gain).connect(pan).connect(this.master);
    this.voices++;
    node.onended = () => this.voices--;
    node.start();
  }
  update(r: Run, o: Settings) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime;
    this.limit = o.quality === "Low" ? 16 : o.quality === "High" ? 32 : 24;
    this.music = o.music / 100;
    const m = r.rig.machine;
    this.grindFilter?.frequency.setTargetAtTime(
      420 +
        Math.abs(r.vx) * 95 +
        (r.active[1] || r.frenzy ? 1050 : 0) +
        170 * Math.sin(r.time * 34),
      t,
      0.018,
    );
    this.shaft?.frequency.setTargetAtTime(
      [85, 66, 45][m] + (r.contact ? 23 : 0) + Math.sin(r.time * 21) * 5,
      t,
      0.034,
    );
    this.friction?.gain.setTargetAtTime(
      r.live && r.contact ? 0.064 * this.effects : 0,
      t,
      0.035,
    );
    this.ambience?.gain.setTargetAtTime(
      r.live ? (0.07 + Math.abs(r.vx) * 0.023) * this.effects : 0,
      t,
      0.07,
    );

    this.effects = o.effects / 100;
    this.master!.gain.setTargetAtTime(
      o.mute || document.hidden || r.reasons.size ? 0 : o.volume / 100,
      t,
      0.025,
    );
    this.motor!.frequency.setTargetAtTime(
      [54, 45, 34][m] +
        Math.abs(r.vx) * 4 +
        (r.active[1] || r.frenzy ? 42 : 0) +
        (r.contact ? 8 : 0),
      t,
      0.06,
    );
    this.engine!.gain.setTargetAtTime(
      r.live ? 0.125 * this.effects : 0,
      t,
      0.04,
    );
    const beat = Math.floor(r.time / [0.28, 0.36, 0.31, 0.28][r.area]);
    if (r.live && beat !== this.beat) {
      this.beat = beat;
      const f =
        (r.area === 3
          ? [55, 65.4, 73.42, 49, 82.4][r.zone]
          : [55, 41.2, 73.42][r.area]) *
        [1, 2, 3, 2, 1, 1.5, 2.25, 3][beat % 8];
      if (r.area === 1 && beat % 8 === 0)
        this.tone(98, 91, 2.4, 0.12, "triangle", 0, true);
      if (r.area === 2 && beat % 4 === 1)
        this.tone(f * 6, f * 6, 1.5, 0.09, "sine", 0.13, true);
      if (r.active[1] || r.frenzy)
        this.tone(155, 35, 0.18, 0.22, "triangle", 0.12, true);
      this.tone(f, f, 0.48, 0.23, "triangle", 0, true);
      if (!(beat % 4)) this.tone(110, 37, 0.3, 0.24, "sine", 0, true);
      if (beat % 8 === 3) this.tone(f * 4, f * 4, 1.3, 0.073, "sine", 0, true);
    }
  }
}
