import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
const browser = await launch();
try {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    let q = [];
    window.requestAnimationFrame = (f) => q.push(f);
    window.step = () => q.splice(0).forEach((f) => f(performance.now() + 90));
  });
  await page.goto(process.env.GAME_URL || "http://localhost:3000");
  await page.waitForSelector(".launch");
  await page.evaluate(() => document.fonts.ready);
  const saved = () =>
    page.evaluate(() => localStorage.getItem("drillverse.v4"));
  const initial = await saved();
  for (const [width, height] of [
    [640, 360],
    [390, 844],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => window.step());
    await page.waitForTimeout(300);
    const box = await page.locator(".launch .start").boundingBox();
    assert.ok(
      box.y + box.height <= height && box.x >= 0 && box.x + box.width <= width,
    );
    assert.equal(await saved(), initial);
    await page.screenshot({ path: "evidence/home-" + width + ".png" });
  }
  console.log("PASS home breakpoints and no save changes");
} finally {
  await browser.close();
}
