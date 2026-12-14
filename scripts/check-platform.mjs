import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const [target] = process.argv.slice(2);
assert.ok(["standalone", "crazygames"].includes(target), "Unknown target");
const root = "dist/" + target;
const html = readFileSync(root + "/index.html", "utf8");
const files = readdirSync(root + "/assets").filter((n) => n.endsWith(".js"));
assert.ok(
  files.length && html.includes("./assets/"),
  "Build must use relative paths",
);
const source = [
  html,
  ...files.map((name) => readFileSync(root + "/assets/" + name, "utf8")),
].join("\n");
assert.equal(
  source.includes("sdk.crazygames.com/crazygames-sdk-v3.js"),
  target === "crazygames",
  "CrazyGames SDK v3 target mismatch",
);
assert.doesNotMatch(
  source,
  /gamedistribution\.com|gamepix\.com|crazygames-sdk-v[12]\./i,
  "Unexpected portal SDK",
);
console.log("Platform check passed", target);
