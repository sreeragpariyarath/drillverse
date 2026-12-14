import { createServer } from "vite";
import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
const server = await createServer({
  server: { hmr: false, host: "127.0.0.1", port: 5177 },
});
await server.listen();
const browser = await launch();
try {
  const p = await browser.newPage({ viewport: { width: 320, height: 180 } });
  await p.route("**/fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<canvas style="width:300px;height:160px"></canvas>',
    }),
  );
  await p.route("**/*.webp*", (route) => route.abort());
  await p.goto(server.resolvedUrls.local[0] + "fixture");
  const result = await p.evaluate(async () => {
    const { Scene } = await import("/src/rendering/scene.ts");
    const { Run } = await import("/src/engine/run.ts");
    const { starter } = await import("/src/engine/catalog.ts");
    const { settings } = await import("/src/engine/save.ts");
    const scene = new Scene(document.querySelector("canvas"));
    const counts = [];
    let fallback = true;
    let seconds = 0,
      peakFX = 0;
    const { gl } = scene;
    const ctx = gl.getContext(),
      send = ctx.bufferSubData.bind(ctx);
    let bytes = 0;
    ctx.bufferSubData = (...args) => {
      bytes += (args[4] || args[2].length) * args[2].BYTES_PER_ELEMENT;
      return send(...args);
    };
    await new Promise((resolve) => setTimeout(resolve, 250));
    for (let i = 0; i < 60; i++) {
      const r = new Run(177, undefined, "probe" + i, "", i % 3, starter(i % 3));
      r.phase = "playing";
      r.pickup = { row: 2, columns: [-2, 0, 2] };
      r.offers = [0, 1, 2];
      scene.draw(r, 0.016, settings);
      bytes = 0;
      scene.draw(r, 0.016, settings);
      counts.push({ ...gl.info.memory, calls: gl.info.render.calls, bytes });
      fallback &&= scene.batches.perk0.visible && !scene.batches.tile0;
      r.emit = (k, x, y) =>
        scene.burst(k, x, y, k === "bonus" ? r.acquired?.id : undefined);
      for (let tick = 0; r.live && tick < 36000; tick++) {
        r.step(0);
        peakFX = Math.max(peakFX, scene.fx.length);
        if (tick === 2400) scene.draw(r, 0.1, settings);
      }
      seconds += r.time;
      if (peakFX > 480) throw Error("Particle cap exceeded");
      if (r.live || r.world.rows.size !== 41 || !Number.isFinite(r.depth))
        throw Error("Unbounded run " + i);
    }
    const capacity = Object.values(scene.batches).reduce(
      (sum, b) => sum + b.instanceMatrix.array.byteLength,
      0,
    );
    const { snapshot } = await import("/src/engine/checkpoint.ts");
    const run = new Run(177),
      control = new Run(177);
    run.emit = (kind, x, y) => scene.burst(kind, x, y);
    for (const dive of [run, control]) {
      dive.phase = "playing";
      const cell = dive.world.get(0, 0);
      cell.kind = "gas";
      dive.break(cell);
      if (!dive.queue.length) throw Error("Missing chain");
    }
    for (const quality of ["High", "Low", "Auto", "High"]) {
      scene.draw(run, 1 / 60, { ...settings, quality });
      for (let frame = 0; frame < 15; frame++) {
        run.step(0);
        control.step(0);
      }
      if (JSON.stringify(snapshot(run)) !== JSON.stringify(snapshot(control)))
        throw Error("Render changed gameplay");
    }
    scene.destroy();
    scene.destroy();
    return { counts, capacity, fallback, seconds, peakFX };
  });
  console.log(result);
  assert.ok(result.fallback);
  for (let i = 6; i < 60; i++) {
    const row = result.counts[i];
    assert.equal(row.textures, result.counts[i - 3].textures);
    assert.equal(row.geometries, result.counts[i - 3].geometries);
    assert.ok(row.bytes > 0 && row.bytes < result.capacity);
  }
} finally {
  await browser.close();
  await server.close();
}
