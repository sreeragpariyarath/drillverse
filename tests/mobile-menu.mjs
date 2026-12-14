import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
const b = await launch();
try {
  const p = await b.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    const q = [];
    window.requestAnimationFrame = (f) => q.push(f);
    window.frame = () => q.splice(0).forEach((f) => f(performance.now() + 100));
  });
  await p.goto(process.env.GAME_URL || "http://localhost:3000");
  const wait = (s) => p.locator(s).first().waitFor({ state: "attached" });
  const pos = async (s) => {
    await wait(s);
    const a = await p.locator(s).first().boundingBox();
    return {
      x: Math.round(a.x + a.width / 2),
      y: Math.round(a.y + a.height / 2),
    };
  };
  const tap = async (s) => {
    const { x, y } = await pos(s);
    await p.touchscreen.tap(x, y);
    await p.waitForTimeout(150);
  };
  const resize = async (width, height) => {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(250);
  };
  const resume = async () => {
    await wait("section.pause");
    await p.waitForTimeout(240);
    await tap("section.pause .primary");
    await wait(".powers");
  };
  await wait(".launch");
  await p.evaluate(() => document.fonts.ready);
  const action = (id) => '[data-do="' + id + '"]';
  p.setDefaultTimeout(5500);
  for (const [width, height] of [
    [568, 320],
    [844, 390],
    [390, 844],
  ]) {
    await resize(width, height);
    for (const [id, next] of [
      ["garage", ".tray"],
      ["page2", ".parts"],
      ["page3", ".palette"],
      ["page1", ".matrix"],
      ["page0", ".launch"],
      ["page4", ".gallery"],
      ["world3", ".planet.p3.on"],
      ["page0", ".launch"],
      ["page5", ".missions"],
      ["page6", ".minerals"],
      ["page0", ".launch"],
    ]) {
      console.log(width, id);
      const point = await pos(action(id));
      assert.ok(point.y < height && point.x < width);
      await tap(action(id));
      await wait(next);
      if (id === "garage" || id === "world3" || id === "page6")
        await p.screenshot({ path: "/tmp/" + id + width + ".png" });
    }
  }
  assert.deepEqual(errors, []);
  console.log("PASS touch navigation");
} finally {
  await b.close();
}
