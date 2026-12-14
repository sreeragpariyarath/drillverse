import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
const b = await launch();
try {
  const p = await b.newPage({ viewport: { width: 800, height: 550 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(12000);
  await p.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
  });
  const save = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("drillverse.v4")));
  const btn = (id) => p.locator('[data-do="' + id + '"]').first();
  const hit = (id) => btn(id).evaluate((e) => e.click());
  const name = (n) =>
    p
      .getByRole("button", { name: n, exact: true })
      .first()
      .evaluate((e) => e.click());
  const check = (selector) =>
    p.locator(selector).first().waitFor({ state: "attached" });
  const esc = () => p.keyboard.press("Escape");
  await p.goto(process.env.GAME_URL || "http://localhost:3000");
  await check(".launch");
  await hit("settings");
  await name("Reset progress");
  await esc();
  await name("Back");
  await hit("page4");
  for (const id of [1, 2]) {
    await hit("world" + id);
    assert.ok(await btn("select").isDisabled());
  }
  await hit("world3");
  await hit("select");
  assert.equal((await save()).area, 3);
  await hit("page5");
  await check(".minerals");
  await hit("page5");
  await check(".missions");
  for (let i = 0; i < 4; i++) await hit("future");
  await hit("page6");
  await hit("past");
  await esc();
  console.log(
    "PASS reset cancellation, locked worlds, Endless, journal wrap and back",
  );
  await p.context().setOffline(true);
  await hit("daily");
  assert.ok((await save()).active.daily);
  await esc();
  await name("Settings");
  assert.equal(await p.getByText("Reset progress").count(), 0);
  await esc();
  await name("Resume");
  await esc();
  await p.context().setOffline(false);
  await p.reload();
  await check(".recovery");
  await name("Finish & collect");
  await check(".summary");
  assert.equal((await save()).runs, 1);
  await p.reload();
  await check(".launch");
  assert.equal((await save()).runs, 1);
  console.log(
    "PASS daily, pause settings, recovery cash-out, reload without duplicate",
  );
  await hit("daily");
  await esc();
  await name("Finish & collect");
  await name("Retry daily dive »");
  assert.ok((await save()).active.daily);
  await esc();
  await name("Finish & collect");
  await name("Home");
  await check(".launch");
  await btn("start").evaluate((e) => {
    e.click();
    e.click();
  });
  await esc();
  await name("Finish & collect");
  await name("Dig again »");
  assert.equal((await save()).active.daily, "");
  await esc();
  await name("Finish & collect");
  await name("Workshop");
  await hit("page0");
  await hit("settings");
  await name("Reset progress");
  await name("Erase everything");
  assert.equal((await save()).runs, 0);
  await p.reload();
  await check(".launch");
  assert.equal((await save()).runs, 0);
  console.log(
    "PASS retry, workshop exit and confirmed reset in isolated browser",
  );
  await btn("settings").focus();
  await p.keyboard.press("Space");
  await check("section.settings");
  assert.equal((await save()).active, null);
  assert.deepEqual(errors, []);
  console.log("PASS focused Space");
} finally {
  await b.close();
}
