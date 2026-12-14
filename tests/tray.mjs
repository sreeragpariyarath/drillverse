import { launch } from "./launch.mjs";
const b = await launch();
try {
  const p = await b.newPage();
  await p.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
  });
  await p.goto(process.env.GAME_URL || "http://localhost:3000");
  await p.waitForSelector(".shortcuts");
  await p.evaluate(() => document.fonts.ready);
  await p
    .locator(".shortcuts button")
    .first()
    .evaluate((e) => e.click());
  await p.evaluate(() => document.fonts.ready);
  let failed = false;
  for (const [width, height] of [
    [1260, 1040],
    [1280, 720],
    [390, 844],
    [360, 640],
    [844, 390],
    [1000, 620],
  ]) {
    await p.setViewportSize({ width, height });
    const ys = [];
    for (let i of [0, 1, 2]) {
      await p
        .locator(".tray > .tabs button")
        .nth(i)
        .evaluate((e) => e.click());
      const dims = await p
        .locator(".tray")
        .evaluate((e) => [
          e.querySelector(".tabs").getBoundingClientRect().y,
          e.getBoundingClientRect().height,
          e.querySelector(".rack").getBoundingClientRect().bottom,
        ]);
      ys.push(dims.map(Math.round));
    }
    console.log(width, height, ys);
    failed ||= ys.some(([y, , bottom]) => y !== ys[0][0] || bottom > height);
  }
  if (failed) throw Error("Tray moved or clipped");
} finally {
  await b.close();
}
