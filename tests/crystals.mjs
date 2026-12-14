import { launch } from "./launch.mjs";
import { createServer } from "vite";
import assert from "node:assert/strict";
const browser = await launch();
const server = await createServer({
  server: { host: "127.0.0.1", port: 5178 },
});
try {
  await server.listen();
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await p.route("**/main-*.js", (r) => r.abort(), { times: 1 });
  await p.route(
    "**/main-*.js",
    async (r) => {
      await new Promise((done) => setTimeout(done, 3000));
      await r.abort();
    },
    { times: 1 },
  );
  await p.goto(process.env.GAME_URL || "http://localhost:3000", {
    waitUntil: "domcontentloaded",
  });
  await p.waitForSelector("#boot h1");
  assert.ok(
    await p.evaluate(async () => {
      await document.fonts.ready;
      return (
        [...document.fonts].filter((f) => f.status === "loaded").length >= 2
      );
    }),
  );
  await p.screenshot({ path: "evidence/loading-mobile.png" });
  await p.route("**/fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<canvas style="width:320px;height:300px"></canvas>',
    }),
  );
  await p.goto(server.resolvedUrls.local[0] + "fixture");
  const stats = await p.evaluate(async () => {
    const { Scene } = await import("/src/rendering/scene.ts");
    const { Run } = await import("/src/engine/run.ts");
    const { settings } = await import("/src/engine/save.ts");
    const scene = new Scene(document.querySelector("canvas"));
    const r = new Run(177);
    r.phase = "playing";
    r.emit = (k, x, y) => scene.burst(k, x, y);
    const results = [];
    for (const k of ["cyan", "rare", "violet"]) {
      const above = r.world.get(0, 0),
        cell = r.world.get(0, 1);
      above.kind = "stone";
      cell.kind = k;
      cell.hp = 1;
      const draw = () => {
        scene.draw(r, 0.016, settings);
        const b = scene.batches[k];
        return Array.from(b.instanceMatrix.array.slice(0, b.count * 16));
      };
      const before = draw();
      above.kind = "air";
      const after = draw();
      cell.hp = 0.2;
      const hit = draw();
      r.break(cell);
      const broken = draw();
      results.push({
        k,
        same: JSON.stringify(before) === JSON.stringify(after),
        damaged: JSON.stringify(hit) !== JSON.stringify(after),
        extra: (broken.length - after.length) / 16,
      });
    }
    scene.destroy();
    return results;
  });
  console.log(stats);
  for (const item of stats)
    assert.ok(item.same && item.damaged && item.extra > 0);
} finally {
  await browser.close();
  await server.close();
}
