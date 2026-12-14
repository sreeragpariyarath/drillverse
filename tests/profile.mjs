import { launch } from "./launch.mjs";
const browser = await launch();
try {
  const p = await browser.newPage({ viewport: { width: 640, height: 360 } });
  await p.goto(process.env.GAME_URL || "http://localhost:4173");
  await p.waitForSelector(".launch");
  console.log(
    "cold navigation to ready, local ms",
    Math.round(await p.evaluate(() => performance.now())),
  );
  await p.keyboard.press("Space");
  const result = await p.evaluate(async () => {
    const canvas = document.querySelector("canvas"),
      gl = canvas.getContext("webgl2");
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const times = [];
    let prev = performance.now();
    for (let i = 0; i < 35; i++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const t = performance.now();
      if (i >= 5) times.push(t - prev);
      prev = t;
    }
    times.sort((a, b) => a - b);
    return {
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown",
      frames: times.length,
      p50: Math.round(times[14]),
      p95: Math.round(times[28]),
    };
  });
  console.log(result);
} finally {
  await browser.close();
}
