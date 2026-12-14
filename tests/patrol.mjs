import { createServer } from "vite";
import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
const server = await createServer({
  server: { hmr: false, host: "127.0.0.1", port: 5176 },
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
    const { starter } = await import("/src/engine/catalog.ts");
    const scene = new Scene(document.querySelector("canvas"));
    window.ready = () =>
      !!scene.batches.warden && !!scene.batches.king && !!scene.batches.crab;
    window.render = (level) => {
      const r = new Run(177, undefined, "test", "", level, starter(level));
      r.phase = "playing";
      r.y = 100;
      r.nextHunt = 650;
      r.zone = 0;
      r.world.stream(r.y);
      for (let j = 1; j < 8; j++) r.world.get(0, r.y - j).kind = "air";
      r.step(0);
      for (const x of [-2, 2])
        r.world.get(x, 100).kind = ["saw", "grasp", "icicles"][level];
      r.threat.remaining = 60;
      scene.draw(r, 0.01, settings);
      return [
        scene.gl.info.render.calls,
        scene.gl.info.render.triangles,
        scene.gl.info.memory.geometries,
      ];
    };
  });
  await p.waitForFunction(() => window.ready());
  for (const portrait of [false, true]) {
    if (portrait) await p.setViewportSize({ width: 390, height: 844 });
    for (let i = 0; i < 3; i++) {
      console.log(
        "zone",
        i,
        "draws / triangles / geometries",
        await p.evaluate((i) => window.render(i), i),
      );
      await p.screenshot({
        path: "evidence/patrol-" + (portrait ? "phone-" : "") + i + ".png",
      });
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
