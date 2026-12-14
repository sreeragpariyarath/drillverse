import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
const browser = await launch();
try {
  const page = await browser.newPage();
  const url = process.env.GAME_URL || "http://localhost:3000";
  const pattern = "**/main-*.js";
  await page.route(pattern, (route) => route.abort());
  await page.goto(url);
  await page.waitForSelector("#boot button");
  assert.match(await page.locator("#boot").innerText(), /Unable to start/);
  await page.unroute(pattern);
  await page.route(pattern, () => {}, { times: 1 });
  await page.reload({ waitUntil: "commit" });
  await page.waitForSelector("#boot button");
  assert.match(await page.locator("#boot").innerText(), /Loading interrupted/);
  await page.locator("#boot button").evaluate((e) => e.click());
  await page.waitForSelector(".launch");
  console.log("PASS missing module, hung module, retry");
} finally {
  await browser.close();
}
