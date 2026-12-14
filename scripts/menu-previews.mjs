// Regenerate the embedded, low-bandwidth menu atlases after changing the originals.
import { launch } from "../tests/launch.mjs";
import { readFile, writeFile } from "node:fs/promises";
const browser = await launch();
try {
  const page = await browser.newPage();
  for (const [name, width, quality] of [
    ["icons", 500, 0.83],
    ["sectors", 768, 0.69],
    ["bayB", 480, 0.65],
  ]) {
    const source = new URL("../src/ui/art/" + name + ".webp", import.meta.url);
    const data = await page.evaluate(
      async ({ src, width, quality }) => {
        const image = new Image();
        image.src = "data:image/webp;base64," + src;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = Math.round((width * image.height) / image.width);
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/webp", quality).split(",")[1];
      },
      { src: (await readFile(source)).toString("base64"), width, quality },
    );
    await writeFile(
      new URL(name + "-preview.webp", source),
      Buffer.from(data, "base64"),
    );
  }
} finally {
  await browser.close();
}
