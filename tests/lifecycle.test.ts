import { expect, it, vi } from "vitest";
vi.mock("../src/rendering/scene", () => ({ Scene: class {} }));
import { Game } from "../src/engine/game";
it("runs the controller from first dive through fatal damage, upgrade and replay", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  const game = new Game();
  try {
    game.start();
    game.advance(60);
    expect(game.r.time).toBeLessThanOrEqual(5 / 60);
    for (let i = 0; i < 4000 && game.page !== "summary"; i++) {
      game.advance(0.08);
    }
    expect(game.page).toBe("summary");
    expect(game.s.runs).toBe(1);
    const earned = game.s.ore;
    game.end();
    expect(game.s.runs).toBe(1);
    game.show("garage");
    game.purchase(0, 0);
    game.purchase(0, 0);
    expect(game.s.ore).toBe(earned - 50);
    game.start();
    expect(game.r.queue).toEqual([]);
    expect(game.r.levels[0]).toBe(1);
    expect(game.r.ore).toBe(0);
    expect(game.r.time).toBe(0);
    game.pause("blur");
    game.advance(55);
    expect(game.r.time).toBe(0);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("ignores events from the previous dive after restarting", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  try {
    const game = new Game();
    game.start();
    const emit = game.r.emit;
    game.end();
    game.start();
    const sound = vi.spyOn(game.sound, "play");
    emit("blast", 0, 0);
    expect(sound).not.toHaveBeenCalled();
    game.r.emit("gold", 0, 0);
    expect(sound).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("keeps the last valid checkpoint through a non-finite frame and a corrupt position", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  try {
    const game = new Game();
    game.start();
    game.advance(NaN);
    expect(game.r.time).toBe(0);
    game.advance(0.08);
    game.checkpoint();
    const depth = game.r.depth,
      previous = JSON.stringify(game.s.checkpoint);
    game.r.y = NaN;
    expect(() => game.advance(0.08)).toThrow("Invalid dive state");
    game.fail("Invalid dive");
    expect(JSON.stringify(game.s.checkpoint)).toBe(previous);
    expect(game.s.active?.depth).toBe(depth);
    expect(game.page).toBe("error");
  } finally {
    vi.unstubAllGlobals();
  }
});

it("keeps tap, hold and multi-touch steering bounded across pause and cancellation", () => {
  vi.stubGlobal("document", { hidden: false });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  const game = new Game();
  try {
    game.start();
    const move = (frames: number) => {
      for (let i = 0; i < frames; i++) game.advance(1 / 60);
    };
    game.steerDown(1, -1);
    game.steerUp(1);
    move(30);
    expect(game.r.x).toBeLessThan(-0.25);
    game.steerDown(2, 1);
    move(30);
    expect(game.r.x).toBeGreaterThan(0.5);
    game.steerDown(3, -1);
    move(30);
    expect(Math.abs(game.r.vx)).toBeLessThan(0.05);
    game.steerUp(2);
    move(15);
    expect(game.r.vx).toBeLessThan(-1);
    game.steerUp(3, true);
    move(40);
    expect(Math.abs(game.r.vx)).toBeLessThan(0.05);
    game.steerDown(4, 1);
    game.pause();
    game.resume();
    move(10);
    expect(Math.abs(game.r.vx)).toBeLessThan(0.05);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("increases touch traverse at default sensitivity while keeping taps below one block", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  try {
    const travel = (mode: string, sensitivity = 100) => {
      const game = new Game();
      game.s.settings.sensitivity = sensitivity;
      game.start();
      if (mode === "keyboard") game.keys.add("ArrowRight");
      else game.steerDown(1, 1);
      if (mode === "tap") game.steerUp(1);
      for (let i = 0; i < 60; i++) game.advance(1 / 60);
      return game.r;
    };
    const normal = travel("hold");
    expect(normal.vx / travel("keyboard").vx).toBeCloseTo(1.2, 2);
    expect(travel("hold", 150).x).toBeGreaterThan(normal.x);
    expect(travel("hold", 50).x).toBeLessThan(normal.x);
    expect(travel("tap", 200).x).toBeLessThan(1);
  } finally {
    vi.unstubAllGlobals();
  }
});
