/* Splat Duels check: on every map both teams must be able to reach each other, and robots play whole matches
   (one of them in your place) at every team size. Fails if a match never ends or a page error turns up.
     node tests/splat-duels.mjs */
import { start } from "./serve.mjs";

const { BASE, browser, close } = await start();
const page = await browser.newPage({ viewport: { width: 1100, height: 760 } });
const failures = [];
page.on("pageerror", e => failures.push("page error: " + e.message));
await page.goto(BASE + "#/games/splat-duels", { waitUntil: "load" });
await page.waitForTimeout(400);
const maps = await page.evaluate(() => SplatMaps.list.map(m => m.id));

for (const map of maps) for (const size of [1, 5]) {
  const lost = await page.evaluate(([map, size]) => {
    __sd.start({ map, size, level: 0 }, 1);
    const S = __sd.S, N = 2 * S;
    let bad = 0;
    // from every free square there has to be a next step towards the rivals' end
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!__sd.grid[i * N + j] && !(i === S && j === N - 2) && !__sd.wayTo({ x: i - S + 0.5, z: j - S + 0.5 }, 0.5, S - 1.5)) bad++;
    return bad + __sd.bodies.filter(b => __sd.grid[Math.floor(b.x + S) * N + Math.floor(b.z + S)]).length;
  }, [map, size]);
  if (lost) failures.push(`${map} ${size}v${size}: ${lost} squares are cut off or players start inside a box`);
}

// level, your stand-in's brain, and how the matches went
for (const [level, brain] of [[0, 1], [1, 1], [2, 2], [3, 1]]) for (const size of [1, 2, 3, 4, 5]) {
  const r = await page.evaluate(([level, brain, size, maps]) => {
    let wins = 0, stuck = 0, time = 0, rounds = 0;
    for (const map of maps) {
      __sd.start({ map, size, level }, brain);
      let t = 0;
      while (__sd.state !== "over" && t < 1500) { __sd.step(1 / 30); t += 1 / 30; }
      if (__sd.state !== "over") stuck++; else if (__sd.score[0] >= 5) wins++;
      time += t; rounds += __sd.score[0] + __sd.score[1];
    }
    return { wins, stuck, secs: Math.round(time / rounds) };
  }, [level, brain, size, maps]);
  console.log(`${r.stuck ? "FAIL" : "ok  "} level ${level + 1}, ${size}v${size}: won ${r.wins} of ${maps.length}, about ${r.secs} s a round`);
  if (r.stuck) failures.push(`level ${level + 1} ${size}v${size}: ${r.stuck} matches never ended`);
}
await close();
if (failures.length) { console.log("\n" + failures.join("\n")); process.exit(1); }
console.log("\nSplat Duels: every map and team size plays to the end.");
