import { createServer } from "vite";
import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
const server = await createServer({
  server: { hmr: false, host: "127.0.0.1", port: 5176 },
});
await server.listen();
const browser = await launch();
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<style>body{margin:0}canvas{width:100%;height:100%}</style><canvas></canvas>",
    }),
  );
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  await p.route("**/icons.webp", async (route) => {
    await gate;
    await route.continue();
  });
  await p.goto(server.resolvedUrls.local[0] + "fixture");
  await p.evaluate(async () => {
    const { Scene } = await import("/src/rendering/scene.ts");
    const { Run } = await import("/src/engine/run.ts");
    const { settings } = await import("/src/engine/save.ts");
    const { starter } = await import("/src/engine/catalog.ts");
    const scene = new Scene(document.querySelector("canvas"));
    const r = new Run(177, undefined, "test", "", 1, starter(1));
    r.phase = "playing";
    r.y = 50;
    r.world.stream(50);
    for (let j = 1; j < 8; j++) r.world.get(0, 50 - j).kind = "air";
    r.pickup = { row: 52, columns: [-2, 0, 2] };
    r.offers = [6, 10, 21];
    window.draw = () => scene.draw(r, 0.01, settings);
    window.draw();
    const map = scene.batches.perk10.material.map;
    window.updated = () => scene.batches.perk10.material.map !== map;
  });
  release();
  await p.waitForFunction(() => window.updated(), undefined, {
    timeout: 10000,
  });
  await p.evaluate(() => window.draw());
  await p.screenshot({ path: "evidence/late-icons.png" });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
