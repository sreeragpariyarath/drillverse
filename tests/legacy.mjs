import { launch } from "./launch.mjs";
const b = await launch(),
  p = await b.newPage();
p.on("pageerror", console.error);
await p.goto("http://localhost:4174");
await p.waitForTimeout(500);
console.log(
  await p.evaluate(() => [
    game.width,
    game.height,
    innerWidth,
    innerHeight,
    document.body.innerText,
  ]),
);
await p.locator(".action").first().click();
await p.waitForTimeout(1700);
await p.screenshot({ path: "evidence/legacy.png" });
await p.keyboard.press("p");
console.log(await p.locator("body").innerText());
await b.close();
