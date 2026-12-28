/* Laser Zone check: in every place all the free squares are connected, bots-only matches finish, and shooting at the
   targets and drones scores points (and hitting a green friend costs some).
     node tests/laser-zone.mjs */
import { start } from "./serve.mjs";

const { BASE, browser, close } = await start();
const failures = [];
const ids = ["yard", "town", "forest", "station", "baar", "bahnhof"];
await Promise.all(ids.map(async map => {
  const page = await (await browser.newContext({ viewport: { width: 640, height: 480 } })).newPage();   // a context each, so they really run at the same time
  page.on("pageerror", e => failures.push(`${map}: page error: ${e.message}`));
  await page.addInitScript(() => { if (!localStorage.getItem("numberline:v1")) localStorage.setItem("numberline:v1", JSON.stringify({ quality: "low" })); });
  await page.goto(BASE + "#/games/laser-zone", { waitUntil: "load" });
  await page.waitForTimeout(400);
  const r = await page.evaluate(map => {
    const L = __lz, out = { matches: [], cut: 0, friend: true };
    L.start({ map, mode: "bots", bots: 1, level: 0 }, true);
    for (let i = 0; i < L.grid.length; i += 7) if (!L.grid[i] && !L.wayTo({ x: Math.floor(i / (2 * L.S)) - L.S + 0.5, z: i % (2 * L.S) - L.S + 0.5 }, L.you.x, L.you.z)) out.cut++;
    // high ground: you have to be able to jump all the way up both towers
    const climbed = L.towers.filter(t => { const [x, z] = t.steps[0], [x2, z2] = t.steps[1], l = Math.hypot(x - x2, z - z2), y = L.you; Object.assign(y, { x: x + (x - x2) / l * 1.6, z: z + (z - z2) / l * 1.6, y: 0, vx: 0, vy: 0, vz: 0, speed: 4.3 }); for (let i = 0; i < 240 && !(y.ground && y.y > 3.2); i++) L.climb(y, t, 1 / 30); return y.ground && y.y > 3.2; }).length;
    out.climbed = climbed;
    for (const level of [0, 1, 2]) for (const bots of [1, 7]) {
      L.start({ mode: "bots", bots, level }, true);
      let t = 0; while (L.state !== "over" && t < 300) { L.step(1 / 30); t += 1 / 30; }
      out.matches.push({ level, bots, secs: Math.round(t), over: L.state === "over", zaps: L.bodies.reduce((n, b) => n + b.score, 0) });
    }
    L.start({ mode: "targets", level: 1 });
    let t = 0;
    while (L.state !== "over" && t < 90) {
      L.step(1 / 30); t += 1 / 30;
      const friend = L.targets.find(q => q.friend), q = L.points > 200 && friend ? friend : L.targets.find(q => !q.friend), before = L.points, others = L.targets.filter(o => !o.friend).length;
      if (L.state === "play" && q && L.you.cd <= 0 && !L.you.hot) { L.fireAt(q.x, q.drone ? q.y : q.y + 1.35, q.z); if (q.friend && !L.targets.includes(q) && L.targets.filter(o => !o.friend).length === others && L.points >= before) out.friend = false; }
    }
    out.points = L.points; out.over = L.state === "over";
    return out;
  }, map);
  console.log(`${map}: ${r.points} points at the targets; matches ${r.matches.map(m => `${m.bots} bot${m.bots > 1 ? "s" : ""} ${m.secs}s/${m.zaps} zaps`).join(", ")}`);
  if (r.climbed !== 2) failures.push(`${map}: only ${r.climbed} towers can be climbed`);
  if (r.cut) failures.push(`${map}: ${r.cut} squares are cut off`);
  if (!r.over || r.points < 200 || !r.friend) failures.push(`${map}: targets went wrong: ${r.points} points`);
  r.matches.forEach(m => { if (!m.over || !m.zaps) failures.push(`${map}: a match went wrong: ${JSON.stringify(m)}`); });
}));
await close();
if (failures.length) { console.log("\n" + failures.join("\n")); process.exit(1); }
console.log("\nLaser Zone: every place, the bots and the targets work.");
