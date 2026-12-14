import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
const b = await launch();
try {
  const p = await b.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    const q = [];
    window.requestAnimationFrame = (f) => q.push(f);
    let clock = 0;
    window.frame = () => {
      clock = Math.max(clock + 84, performance.now() + 100);
      q.splice(0).forEach((f) => f(clock));
    };
  });
  await p.goto(process.env.GAME_URL || "http://localhost:3000");
  const wait = (s) => p.locator(s).first().waitFor({ state: "attached" });
  const pos = async (s) => {
    await wait(s);
    const a = await p.locator(s).first().boundingBox();
    return {
      x: Math.round(a.x + a.width / 2),
      y: Math.round(a.y + a.height / 2),
    };
  };
  const tap = async (s) => {
    const { x, y } = await pos(s);
    await p.touchscreen.tap(x, y);
    await p.waitForTimeout(150);
  };
  const resize = async (width, height) => {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(250);
  };
  const resume = async () => {
    await wait("section.pause");
    await p.waitForTimeout(240);
    await tap("section.pause .primary");
    await wait(".powers");
  };
  await wait(".launch");
  await p.evaluate(() => document.fonts.ready);
  await tap(".launch .start");
  await wait(".powers");
  const xPosition = () =>
    p.evaluate(
      () =>
        JSON.parse(localStorage.getItem("drillverse.v4")).checkpoint.numbers[0],
    );
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, ...touchPoints) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const checkSides = async () => {
    const { width, height } = p.viewportSize();
    assert.equal(await p.locator(".steer").count(), 0);
    for (const side of ["left", "right"]) {
      const before = await xPosition();
      await p.touchscreen.tap(
        Math.round(width * (side === "left" ? 0.23 : 0.77)),
        Math.round(height * 0.55),
      );
      await p.evaluate(() => {
        window.frame();
        window.frame();
        window.frame();
      });
      await tap(".control");
      await wait("section.pause");
      const after = await xPosition();
      console.log("tap", side, before, after);
      assert.ok((after - before) * (side === "left" ? -1 : 1) > 0.1);
      await resume();
    }
    const before = await xPosition();
    await touch("touchStart", { id: 1, x: width * 0.25, y: height * 0.52 });
    await p.evaluate(() => {
      for (let i = 0; i < 5; i++) window.frame();
    });
    await touch("touchEnd");
    await tap(".control");
    await wait("section.pause");
    assert.ok(before - (await xPosition()) > 0.7, "continuous left hold");
    await resume();
  };
  await checkSides();
  let bad = [];
  for (const [w, h] of [
    [390, 844],
    [844, 390],
    [667, 375],
    [568, 320],
    [812, 375],
    [932, 430],
    [740, 320],
    [320, 568],
  ]) {
    await resize(w, h);
    if (await p.locator("section.pause").count()) await resume();
    if ([390, 844, 568].includes(w)) {
      await p.evaluate(() => window.frame());
      await p.screenshot({ path: "evidence/touch-" + w + ".png" });
    }
    const boxes = await p.evaluate(() =>
      [
        ...document.querySelectorAll(
          ".control,.frenzy,.powers button,.depth,.status,.notice",
        ),
      ].map((e) => {
        const { x, y, width: w, height: h } = e.getBoundingClientRect();
        return { id: e.className, x, y, w, h, tap: e.tagName === "BUTTON" };
      }),
    );
    for (const a of boxes) {
      if (
        a.tap &&
        (a.w < 44 ||
          a.h < 44 ||
          a.x < 0 ||
          a.y < 0 ||
          a.x + a.w > w + 1 ||
          a.y + a.h > h + 1)
      )
        bad.push([w, a.id, Math.round(a.w), Math.round(a.h)]);
      for (const o of boxes.slice(boxes.indexOf(a) + 1))
        if (
          !(a.id === "status" && o.id.includes("control")) &&
          a.x < o.x + o.w &&
          a.x + a.w > o.x &&
          a.y < o.y + o.h &&
          a.y + a.h > o.y
        )
          bad.push([w, a.id, o.id]);
    }
  }
  console.log("tap size or overlaps", bad);
  await resize(844, 390);
  await resume();
  await checkSides();

  await p.evaluate(() => {
    window.events = [];
    for (const type of ["pointerdown", "pointercancel", "pointerup"])
      document.addEventListener(
        type,
        (e) =>
          window.events.push([
            type,
            e.pointerId,
            e.target.closest("button")?.ariaLabel,
          ]),
        true,
      );
  });

  for (const direction of [-1, 1]) {
    const x = await xPosition();
    await touch("touchStart", { id: 1, x: 300, y: 170 });
    await touch("touchMove", { id: 1, x: 300 + direction * 80, y: 170 });
    await touch("touchEnd");
    await p.evaluate(() => {
      for (let i = 0; i < 5; i++) window.frame();
    });
    await tap(".control");
    await wait("section.pause");
    const delta = (await xPosition()) - x;
    console.log("swipe", direction, delta);
    assert.ok(delta * direction > 0);
    await resume();
  }
  await p.evaluate(() => {
    for (let i = 0; i < 5; i++) window.frame();
  });
  await tap(".control");
  await wait("section.pause");
  const dragStart = await xPosition();
  await resume();
  let steer = { id: 1, x: 180, y: 170 };
  await touch("touchStart", steer);
  steer = { ...steer, x: 245 };
  await touch("touchMove", steer);
  for (const ability of [".Magnet", ".Overdrive", ".Shield"]) {
    const point = await pos(".powers " + ability);
    await touch("touchStart", steer, { id: 2, ...point });
    await touch("touchEnd", { id: 2, ...point });
  }
  await p.evaluate(() => window.frame());
  await p.waitForTimeout(200);
  console.log(await p.evaluate(() => window.events));
  assert.equal(await p.locator(".powers button:disabled").count(), 3);
  const pause = await pos(".control");
  await touch("touchStart", steer, { id: 3, ...pause });
  await touch("touchEnd", { id: 3, ...pause });
  await touch("touchCancel");
  await p.waitForTimeout(250);
  console.log("two finger pause", await p.locator("section.pause").count());
  assert.equal(await p.locator("section.pause").count(), 1);
  await wait(".pause");
  const save = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("drillverse.v4")).active);
  const before = await save();
  await resize(390, 844);
  assert.deepEqual(await save(), before);
  await resume();
  await tap(".control");
  await wait(".pause");
  assert.equal((await save()).id, before.id);
  // Seed a charged v2 checkpoint only in this isolated browser profile.
  await p.evaluate((dragStart) => {
    const data = JSON.parse(localStorage.getItem("drillverse.v4"));
    if (data.checkpoint.version !== 2)
      throw Error("Update test checkpoint fields");
    if (data.checkpoint.numbers[0] <= dragStart)
      throw Error("Steering did not move the rig");
    data.checkpoint.numbers[17] = 100;
    localStorage.setItem("drillverse.v4", JSON.stringify(data));
  }, dragStart);
  await resize(667, 375);
  await p.reload();
  await wait("section.recovery");
  await p.waitForTimeout(300);
  await tap("section.recovery .primary");
  await wait(".frenzy:enabled");
  await touch("touchStart", steer);
  const charged = await pos(".frenzy");
  await touch("touchStart", steer, { id: 2, ...charged });
  await touch("touchEnd", { id: 2, ...charged });
  await touch("touchCancel");
  await wait(".frenzy:disabled");
  assert.match(await p.locator(".frenzy").innerText(), /boost active/i);
  assert.deepEqual(errors, []);
  assert.deepEqual(bad, []);
  console.log("PASS rotation, multi-touch abilities and pause/resume");
} finally {
  await b.close();
}
