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
  await p.route("**/fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<canvas style="width:390px;height:844px"></canvas>',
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
    const { perks } = await import("/src/engine/run.ts");
    const { bonuses } = await import("/src/rendering/bonuses.ts");
    const grid = document.createElement("canvas");
    grid.width = 960;
    grid.height = 1440;
    const ctx = grid.getContext("2d");
    r.emit = (k, x, y) => scene.burst(k, x, y, r.acquired.id);
    const draw = () => scene.draw(r, 0.016, settings);
    draw();
    for (let id = 0; id < perks.length; id++) {
      scene.fx.length = 0;
      r.offers = [id];
      r.choose(id);
      r.time += 0.32;
      scene.fx.forEach((f) => (f.t = 0.24));
      draw();
      const x = (id % 4) * 240,
        y = Math.floor(id / 4) * 240;
      const c = scene.canvas;
      ctx.drawImage(
        c,
        c.width / 2 - 120,
        c.height / 2 - 175,
        240,
        240,
        x,
        y,
        240,
        240,
      );
      ctx.fillStyle = "#080818";
      ctx.fillRect(x, y + 218, 240, 22);
      ctx.fillStyle = bonuses[id][1];
      ctx.font = "bold 15px sans-serif";
      ctx.fillText(perks[id], x + 8, y + 234);
      if (scene.gl.getContext().getError()) throw Error(perks[id]);
    }
    scene.destroy();
    return {
      count: bonuses.length,
      expected: perks.length,
      image: grid.toDataURL(),
    };
  });
  assert.equal(stats.count, stats.expected);
  const { writeFileSync } = await import("node:fs");
  writeFileSync(
    "evidence/bonus-effects.png",
    Buffer.from(stats.image.split(",")[1], "base64"),
  );
} finally {
  await browser.close();
  await server.close();
}
