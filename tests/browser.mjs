import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
const url = process.env.GAME_URL || "http://localhost:4173/";
const b = await launch();
const errors = [];
try {
  const p = await b.newPage({ hasTouch: true });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  // Control only animation delivery and cosmetic RNG. The actual production update,
  // input handlers, WebGL draws and DOM all run in Chromium.
  await p.addInitScript(() => {
    let n = 43,
      frames = [],
      now = 0;
    Math.random = () => (n = Math.imul(n, 16807) >>> 0) / 4294967296;
    window.requestAnimationFrame = (f) => frames.push(f);
    window.tick = (count) => {
      now = Math.max(performance.now() + 100, now);
      while (count--) {
        now += 84;
        frames.splice(0).forEach((f) => f(now));
      }
    };
  });
  const tick = (n) => p.evaluate((n) => window.tick(n), n);
  const snap = async (name) => {
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(240);
    await p.screenshot({ path: "evidence/" + name + ".png" });
  };
  const click = async (selector) => {
    await p
      .locator(selector)
      .first()
      .evaluate((el) => el.click());
  };
  const save = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("drillverse.v4")));
  await p.goto(url);
  await p.waitForSelector(".launch");
  await tick(17);
  await snap("entry");
  await p.keyboard.press("Space");
  await tick(12);
  await snap("dive");
  await p.keyboard.down("d");
  await tick(5);
  await p.keyboard.up("d");
  for (const key of ["q", "e", "r"]) await p.keyboard.press(key);
  await tick(3);
  assert.equal(await p.locator(".powers button:disabled").count(), 3);
  await snap("shield");
  await p.keyboard.press("p");
  const before = await save();
  await tick(3);
  assert.deepEqual(await save(), before);
  await p.keyboard.press("Escape");
  await p.mouse.move(430, 320);
  await p.mouse.down();
  await p.mouse.move(610, 320);
  await tick(4);
  await p.mouse.up();
  await p.evaluate(() => window.dispatchEvent(new Event("blur")));
  await p.waitForSelector(".pause");
  await click("section button:last-child");
  let s = await save();
  assert.equal(s.runs, 1);
  assert.ok(s.ore >= 50, "ore earned " + s.ore);
  await click("section button");
  await tick(2);
  await snap("garage");
  await click(".upgrade");
  assert.equal((await save()).ore, s.ore - 50);
  await p.reload();
  await p.waitForSelector(".launch");
  assert.equal((await save()).levels[0], 1);
  await p.setViewportSize({ width: 390, height: 844 });
  await tick(2);
  const tap = async (selector) => {
    const box = await p.locator(selector).first().boundingBox();
    await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  };
  await tap(".launch .start");
  await tick(11);
  await snap("portrait");
  await p.touchscreen.tap(180, 490);
  await tap(".powers button");
  await tick(1);
  await p.waitForSelector(".powers button:disabled", { timeout: 3500 });
  assert.equal(await p.locator(".powers button:disabled").count(), 1);
  await p.setViewportSize({ width: 640, height: 360 });
  await tick(1);
  await snap("landscape");
  await p.keyboard.press("p");
  s = await save();
  await p.reload();
  await p.waitForSelector(".recovery");
  await click(".recovery button:last-child");
  assert.equal((await save()).runs, 2);
  assert.equal((await save()).ore, s.ore + s.active.ore);
  await p.evaluate(() =>
    document
      .querySelector("canvas")
      .getContext("webgl2")
      .getExtension("WEBGL_lose_context")
      .loseContext(),
  );
  await p.waitForSelector("section.error");
  assert.deepEqual(errors, []);
  const failed = await b.newPage();
  await failed.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind.startsWith("webgl") ? null : get.call(this, kind, ...args);
    };
  });
  await failed.goto(url);
  await failed.waitForSelector("section.error");
  const privatePage = await b.newPage();
  await privatePage.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw Error("disabled");
    };
  });
  await privatePage.goto(url);
  await privatePage.waitForSelector(".warning");
  console.log("PASS browser checks", await b.version());
} finally {
  await b.close();
}
