import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
import { preview } from "vite";
const server = await preview({
  mode: "crazygames",
  preview: { host: "127.0.0.1", port: 4188 },
});
const browser = await launch();
try {
  for (const blocked of [false, true]) {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(15000);
    await p.route("**/crazygames-sdk-v3.js", (route) =>
      blocked
        ? route.abort()
        : route.fulfill({
            contentType: "application/javascript",
            body: 'window.events=[];window.CrazyGames={SDK:{data:sessionStorage,init:async()=>events.push("init"),game:{gameplayStart:()=>events.push("start"),gameplayStop:()=>events.push("stop")}}}',
          }),
    );
    await p.addInitScript(() => {
      const frames = [];
      window.requestAnimationFrame = (f) => frames.push(f);
      window.step = () =>
        frames.splice(0).forEach((f) => f(performance.now() + 100));
    });
    await p.goto(server.resolvedUrls.local[0]);
    const act = (id) =>
      p
        .locator('[data-do="' + id + '"]')
        .first()
        .evaluate((el) => el.click());
    const wait = (selector) =>
      p.locator(selector).first().waitFor({ state: "attached" });
    const snap = async (name) => {
      await p.evaluate(() => window.step());
      await p.waitForTimeout(350);
      await p.screenshot({ path: "evidence/" + name + ".png" });
    };
    await wait(".launch");
    if (!blocked) {
      await act("page5");
      await act("page7");
      await wait(".contract-grid");
      assert.equal(await p.locator(".contract-grid .goal").count(), 6);
      await snap("contracts");
      await act("page0");
      await act("garage");
      await act("page3");
      assert.ok(await p.locator('[data-do="paint09"]').isDisabled());
      await act("page0");
    }
    await act("start");
    await wait(".powers");
    await p.keyboard.press("Escape");
    await wait("section.pause");
    await p
      .getByRole("button", { name: "Finish & collect" })
      .evaluate((e) => e.click());
    await wait(".debrief");
    if (!blocked) {
      assert.equal(
        await p.evaluate(() => localStorage.getItem("drillverse.v4")),
        null,
      );
      assert.equal(
        await p.evaluate(
          () => JSON.parse(sessionStorage.getItem("drillverse.v4")).runs,
        ),
        1,
      );
      assert.deepEqual(await p.evaluate(() => window.events), [
        "init",
        "start",
        "stop",
      ]);
      await snap("report");
      await p.setViewportSize({ width: 568, height: 320 });
      await snap("report-wide");
      assert.ok(
        await p
          .locator("section.summary")
          .evaluate((el) => el.scrollHeight <= el.clientHeight + 2),
        "Landscape result overflows",
      );
      await p.evaluate(() => {
        const key = "drillverse.v4";
        const s = JSON.parse(sessionStorage.getItem(key));
        s.mastery[0] = 8000;
        sessionStorage.setItem(key, JSON.stringify(s));
      });
      await p.reload();
      await wait(".launch");
      await act("garage");
      await act("page3");
      for (let i = 0; i < 4; i++) {
        await act("color" + i);
        await act("paint" + i + "9");
      }
      const r = await p.evaluate(
        () => JSON.parse(sessionStorage.getItem("drillverse.v4")).rigs[0],
      );
      assert.deepEqual([r.paint, r.light, r.shield, r.trail], [9, 10, 11, 12]);
      await p.setViewportSize({ width: 390, height: 844 });
      await snap("mastery");
    }
    assert.deepEqual(errors, []);
    await p.close();
    console.log("PASS SDK blocked=", blocked);
  }
} finally {
  await browser.close();
  await server.close();
}
