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
          ore: 90000,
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
  const click = async (name) => {
    await p
      .getByRole("button", { name, exact: true })
      .first()
      .evaluate((el) => el.click());
    await p.waitForTimeout(55);
  };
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
  await hit("garage");
  await hit("prev");
  await hit("machine");
  await hit("machine");
  await snap("titan");
  await hit("page2");
  await hit("slot1");
  await hit("part2");
  await snap("equipment");
  await hit("equip");
  await hit("equip");
  await hit("page3");
  await hit("paint04");
  await p.setViewportSize({ width: 390, height: 844 });
  await snap("mobile-shop");
  await hit("page0");
  await hit("page5");
  await snap("missions");
  await hit("page6");
  await snap("discoveries");
  await hit("page0");
  await hit("page4");
  await hit("world1");
  await hit("select");
  await hit("select");
  await snap("crypt");
  await p.setViewportSize({ width: 1080, height: 620 });
  await hit("page4");
  await hit("world2");
  await snap("ice-map");
  await hit("select");
  await hit("select");
  await hit("start");
  await snap("frozen");
  await p.keyboard.press("p");
  await p.reload();
  await click("Resume digging");
  await snap("resume");
  await p.keyboard.press("p");
  await click("Finish & collect");
  const s = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("drillverse.v4")),
  );
  assert.equal(s.rigs[2].gear[1], 2);
  assert.equal(s.rigs[2].paint, 4);
  assert.equal(s.records[3], 1090);
  assert.equal(s.runs, 4);
  assert.equal(s.active, null);
  assert.deepEqual(errors, []);
  console.log("PASS showroom, unlocks, reload, resume, settlement");
} finally {
  await b.close();
}
