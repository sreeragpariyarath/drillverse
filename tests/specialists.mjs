import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
const b = await launch();
try {
  const p = await b.newPage({ viewport: { width: 1000, height: 620 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await p.addInitScript(() => {
    let queue = [];
    window.requestAnimationFrame = (f) => queue.push(f);
    window.step = () =>
      queue.splice(0).forEach((f) => f(performance.now() + 100));
    if (!localStorage.getItem("drillverse.v4"))
      localStorage.setItem(
        "deepcore.rush.2",
        JSON.stringify({
          schemaVersion: 2,
          revision: 4,
          ore: 120000,
          gems: 278,
          cores: 50,
          runs: 3,
          best: 1090,
          levels: Array(12).fill(0),
          found: [0],
          daily: "",
          score: 0,
          last: "old",
          active: null,
          settings: {
            volume: 65,
            music: 32,
            effects: 80,
            sensitivity: 100,
            mute: false,
            shake: true,
            motion: true,
            flash: true,
            quality: "Auto",
          },
        }),
      );
  });
  await p.goto(process.env.GAME_URL || "http://localhost:3000");
  const snap = async (name) => {
    await p.evaluate(() => window.step());
    await p.waitForTimeout(250);
    await p.screenshot({ path: "evidence/" + name + ".png" });
  };
  const hit = async (id) => {
    await p
      .locator('[data-do="' + id + '"]')
      .first()
      .evaluate((el) => el.click());
    await p.waitForTimeout(100);
  };
  const save = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("drillverse.v4")));
  await hit("page4");
  for (const i of [1, 2]) {
    await hit("world" + i);
    await snap("sector-specialist-" + i);
    await hit("specialist");
    await hit("specialist");
    assert.equal((await save()).machine, i);
    assert.equal((await save()).area, i - 1);
    await hit("select");
    await hit("select");
    await hit("garage");
    await snap("specialist-" + i);
    await hit("page3");
    await snap("specialist-paint-" + i);
    await hit("page0");
    await hit("page4");
  }
  for (const [width, height] of [
    [390, 844],
    [568, 320],
    [667, 375],
  ]) {
    await p.setViewportSize({ width, height });
    await hit("world1");
    await snap("recommend-" + width);
    const box = await p.locator('[data-do="select"]').boundingBox();
    assert.ok(box.y + box.height <= height + 1, JSON.stringify(box));
  }
  await hit("world0");
  await hit("specialist");
  assert.equal((await save()).machine, 0);
  assert.equal((await save()).area, 2);
  assert.equal((await save()).ore, 28000);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
