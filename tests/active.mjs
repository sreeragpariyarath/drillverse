import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
const url = process.env.GAME_URL || "http://localhost:4173/";
const b = await launch();
const errors = [];
try {
  const p = await b.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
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
  p.setDefaultTimeout(60000);
  await p.goto(url);
  await p.locator(".launch .start").evaluate((e) => e.click());
  await p.evaluate(() => {
    const key = "drillverse.v4",
      s = JSON.parse(localStorage.getItem(key)),
      c = s.checkpoint;
    c.powers = Array.from({ length: 24 }, (_, i) => i);
    c.repaired = true;
    localStorage.setItem(key, JSON.stringify(s));
  });
  await p.reload();
  await p.locator(".recovery .primary").evaluate((e) => e.click());
  await tick(1);
  await p.keyboard.press("Escape");
  await p.waitForSelector(".bonus-log");
  assert.equal(await p.locator(".bonus-log li").count(), 24);
  assert.equal(await p.innerText(".bonus-log header b"), "22");
  for (const [width, height] of [
    [390, 844],
    [667, 375],
    [568, 320],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(450);
    const box = await p.locator(".pause .primary").boundingBox();
    assert.ok(box.y >= 0 && box.y + box.height <= height);
    assert.ok(
      await p
        .locator(".bonus-log ul")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
    await p.screenshot({ path: "evidence/active-" + width + ".png" });
  }
  await p
    .locator(".bonus-log ul")
    .evaluate((el) => (el.scrollTop = el.scrollHeight));
  await p.locator(".pause .primary").evaluate((e) => e.click());
  await tick(2);
  await p.waitForSelector(".bonus-log", { state: "hidden" });
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
