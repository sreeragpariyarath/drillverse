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
    c.numbers[1] = 0.29;
    s.active.depth = 1;
    c.pickup = { row: 1, columns: [-2, 0, 2] };
    c.offers = [0, 5, 3];
    for (const block of c.cells) {
      if (block.y === 1 && c.pickup.columns.includes(block.x))
        Object.assign(block, { hp: 0, kind: "air" });
      if (block.x === 0 && block.y === 2)
        Object.assign(block, { hp: 0.08, kind: "cyan" });
    }
    localStorage.setItem(key, JSON.stringify(s));
  });
  await p.reload();
  await p.locator(".recovery .primary").evaluate((e) => e.click());
  await tick(1);
  await p.waitForSelector(".pickup-confirm");
  await tick(9);
  await p.waitForSelector(".gem-rate span");
  assert.match(await p.innerText(".gem-rate span"), /\+2 Gems/i);
  await p.screenshot({ path: "evidence/double-gems.png" });
  await tick(20);
  await p.waitForSelector(".pickup-confirm", { state: "hidden" });
  assert.ok(await p.isVisible(".gem-rate"));
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
