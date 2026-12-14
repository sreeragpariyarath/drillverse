import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
const browser = await launch();
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 370, height: 650 },
  });
  const errors = [],
    requests = new Set();
  page.on("pageerror", (e) => errors.push(e.message));
  let release;
  const stalled = new Promise((r) => (release = r));
  await page.route("**/*.webp", async (route) => {
    const file = route.request().url().split("/").pop();
    requests.add(file.split("-")[0]);
    await stalled;
    await route.abort();
  });
  await page.goto(process.env.GAME_URL || "http://localhost:3000", {
    waitUntil: "domcontentloaded",
  });
  async function check(selector, count, pseudo = null) {
    const loc = page.locator(selector);
    await loc.first().waitFor();
    assert.equal(await loc.count(), count);
    assert.ok(
      await loc.evaluateAll(async (nodes, pseudo) => {
        for (const node of nodes) {
          const style = getComputedStyle(node, pseudo);
          const data = style.backgroundImage.match(
            /data:image\/webp;base64,[a-z0-9+/=]+/i,
          );
          if (!data || !node.clientWidth || !node.clientHeight) return false;
          const img = new Image();
          img.src = data[0];
          await img.decode();
        }
        return true;
      }, pseudo),
      selector,
    );
  }
  await check(".shortcuts .art", 3);
  await check(".wallet .art", 3);
  await page.screenshot({ path: "evidence/menu-stalled.png" });
  await page.locator(".shortcuts [data-do=page4]").tap();
  await check(".gallery .photo", 4, "::before");
  release();
  await page.waitForLoadState("load");
  await check(".gallery .photo", 4, "::before");
  await page.screenshot({ path: "evidence/worlds-blocked.png" });
  await page.locator(".back").tap();
  await check(".shortcuts .art", 3);
  await page.locator("[data-do=garage]").tap();
  await check(".floor", 1);
  assert.ok(
    ["icons", "sectors", "bayB"].every((name) => requests.has(name)),
    [...requests].join(),
  );
  assert.deepEqual(errors, []);
  console.log("PASS bundled art with stalled and blocked requests");
} finally {
  await browser.close();
}
