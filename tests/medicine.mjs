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
  p.setDefaultTimeout(30000);
  await p.goto(url);
  await p.locator(".launch .start").evaluate((e) => e.click());
  await p.evaluate(() => {
    const key = "drillverse.v4",
      s = JSON.parse(localStorage.getItem(key)),
      c = s.checkpoint;
    c.numbers[1] = 0.29;
    s.active.depth = 1;
    c.numbers[4] = 50;
    c.numbers[5] = 60;
    for (const block of c.cells) {
      if (block.x === 0 && block.y >= 1 && block.y <= 4)
        Object.assign(block, {
          hp: block.y === 1 || block.y === 4 ? 0.08 : 0,
          kind: ["", "repair", "air", "air", "ice"][block.y],
        });
    }
    localStorage.setItem(key, JSON.stringify(s));
  });
  await p.reload();
  await p.locator(".recovery .primary").evaluate((e) => e.click());
  await tick(7);
  await p.screenshot({ path: "evidence/repair.png" });
  assert.match(await p.innerText("body"), /health restored/i);
  await tick(14);
  await p.screenshot({ path: "evidence/ice.png" });
  assert.match(await p.innerText("body"), /cooling/i);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
