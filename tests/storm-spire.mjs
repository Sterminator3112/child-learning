/* Storm Spire check: a robot climbs every piece of tower on its own, and every pair of pieces one after the other, at every
   speed. So whatever order the pieces come in, there's always a way to the lamp. (The crystals are switched off for the robot.)
     node tests/storm-spire.mjs */
import { start } from "./serve.mjs";

const { BASE, browser, close } = await start();
const page = await (await browser.newContext({ viewport: { width: 640, height: 480 } })).newPage(), failures = [];
page.on("pageerror", e => failures.push("page error: " + e.message));
await page.addInitScript(() => { if (!localStorage.getItem("numberline:v1")) localStorage.setItem("numberline:v1", JSON.stringify({ quality: "low" })); });
await page.goto(BASE + "#/games/storm-spire", { waitUntil: "load" });
await page.waitForTimeout(400);
const names = await page.evaluate(() => __sp.pieces);
let climbed = 0;
for (const a of names) {
  const bad = await page.evaluate(a => {
    const out = [];
    for (const fast of [0.8, 1, 1.35]) for (const list of [[a], ...__sp.pieces.filter(b => b !== a).map(b => [a, b])]) { const at = __sp.climb(list, fast); if (at >= 0) out.push(`${list.join(" + ")} at speed ${fast}: stuck on platform ${at} of ${__sp.blocks.length}`); }
    return out;
  }, a);
  climbed += 3 * names.length - bad.length; failures.push(...bad);
}
await close();
console.log(`climbed ${climbed} towers`);
if (failures.length) { console.log("\n" + failures.join("\n")); process.exit(1); }
console.log("\nStorm Spire: every piece of tower can be climbed.");
