import { createServer } from "vite";
import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5176 },
});
await server.listen();
const browser = await launch();
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<style>body{margin:0}canvas{width:100%;height:100%}</style><canvas></canvas>",
    }),
  );
  await p.goto(server.resolvedUrls.local[0] + "fixture");
  await p.evaluate(async () => {
    const { Scene } = await import("/src/rendering/scene.ts");
    const { Run } = await import("/src/engine/run.ts");
    const { settings } = await import("/src/engine/save.ts");
    const scene = new Scene(document.querySelector("canvas"));
    window.ready = () =>
      scene.batches.strata0 && scene.batches.tyrant && scene.batches.king
        ? true
        : false;
    window.render = (level) => {
      const r = new Run(177, Array(12).fill([0, 1, 2, 3, 5][level]));
      r.phase = "playing";
      r.y = [40, 110, 310, 750, 1300][level];
      r.zone = level;
      r.world.stream(r.y);
      for (let j = 1; j < 8; j++) r.world.get(0, r.y - j).kind = "air";
      r.step(0);
      scene.draw(r, 0.01, settings);
      return [
        scene.gl.info.render.calls,
        scene.gl.info.render.triangles,
        scene.gl.info.memory.geometries,
      ];
    };
  });
  await p.evaluate(() => window.render(0));
  await p.waitForFunction(() => window.ready());
  for (let i = 0; i < 5; i++) {
    console.log(
      "zone",
      i,
      "draws / triangles / geometries",
      await p.evaluate((i) => window.render(i), i),
    );
    await p.screenshot({ path: "evidence/expedition-" + i + ".png" });
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
