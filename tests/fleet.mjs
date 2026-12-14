import { createServer } from "vite";
import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
const server = await createServer({
  server: { hmr: false, host: "127.0.0.1", port: 5183 },
});
await server.listen();
const browser = await launch();
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<style>body{margin:0;background:#0a1221}#bay{position:absolute;left:-1500px;width:400px;height:400px}</style><div id="bay"></div><canvas id="sheet" width="1200" height="760"></canvas>',
    }),
  );
  await p.goto(server.resolvedUrls.local[0] + "fixture");
  await p.evaluate(async () => {
    const { showRig } = await import("/src/ui/viewer.js");
    const { machines, starter } = await import("/src/engine/catalog.ts");
    const ctx = document.querySelector("#sheet").getContext("2d");
    const bay = document.querySelector("#bay");
    ctx.textAlign = "center";
    for (let i = 0; i < 3; i++) {
      const x = i * 400,
        r = starter(i);
      const gradient = ctx.createRadialGradient(
        x + 200,
        265,
        20,
        x + 200,
        265,
        260,
      );
      gradient.addColorStop(0, ["#694025", "#492875", "#145578"][i]);
      gradient.addColorStop(1, "#0e1829");
      ctx.fillStyle = gradient;
      ctx.fillRect(x + 4, 0, 392, 760);
      ctx.font = "bold 28px sans-serif";
      ctx.fillStyle = "#fff";
      ctx.fillText(machines[i].toUpperCase(), x + 200, 58);
      showRig(bay, i, r.gear, r.paint, r.light, false, r.trail);
      ctx.drawImage(bay.firstChild, x, 79, 400, 400);
      ctx.fillStyle = "#9fb9d2";
      ctx.font = "bold 14px sans-serif";
      ctx.fillText("SHARED FINISH   /   SILHOUETTE", x + 200, 536);
      showRig(bay, i, r.gear, 6, 5, false, 5);
      ctx.drawImage(bay.firstChild, x + 20, 551, 180, 180);
      ctx.filter = "brightness(0) invert(1)";
      ctx.drawImage(bay.firstChild, x + 200, 551, 180, 180);
      ctx.filter = "none";
    }
  });
  await p.screenshot({ path: "evidence/fleet.png" });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
