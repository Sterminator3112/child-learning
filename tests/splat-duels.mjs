/* Rivals check: on every map both teams must be able to reach each other, and robots play whole matches
   (one of them in your place) at every team size. Every piece of gear is used and drawn once as well, and Targets mode is played on every map. Fails if a
   match never ends or a page error turns up. The four levels are played side by side, to be quicker.
     node tests/splat-duels.mjs               everything
     node tests/splat-duels.mjs maps level2:5   only some parts: maps, gear, targets, level1 to level4, or one team size of a level */
import { start } from "./serve.mjs";

const { BASE, browser, close } = await start();
const failures = [], parts = process.argv.slice(2), wanted = p => !parts.length || parts.includes(p);
async function open(){
  const page = await (await browser.newContext({ viewport: { width: 640, height: 480 } })).newPage();   // a context each, so they really run at the same time
  page.on("pageerror", e => failures.push("page error: " + e.message));
  // Low graphics: CI has no graphics chip, and the smoke test already opens the game on High
  await page.addInitScript(() => { if (!localStorage.getItem("numberline:v1")) localStorage.setItem("numberline:v1", JSON.stringify({ quality: "low" })); });
  await page.goto(BASE + "#/games/splat-duels", { waitUntil: "load" });
  await page.waitForTimeout(400);
  return page;
}

async function checkMaps(){
  const page = await open(), maps = await page.evaluate(() => SplatMaps.list.map(m => m.id));
  for (const map of maps) for (const size of [1, 5]) {
    const lost = await page.evaluate(([map, size]) => {
      __sd.start({ map, size, level: 0 }, 1);
      const S = __sd.S, N = 2 * S, grid = __sd.grid, seen = new Uint8Array(N * N), queue = [S * N + N - 2];
      seen[queue[0]] = 1;
      for (const c of queue) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const i = Math.floor(c / N) + di, j = c % N + dj, k = i * N + j;
        if (i >= 0 && j >= 0 && i < N && j < N && !grid[k] && !seen[k]) { seen[k] = 1; queue.push(k); }
      }
      let bad = grid.reduce((n, g, k) => n + (!g && !seen[k] ? 1 : 0), 0);
      // and the robots' own way-finder has to know a next step (a sample of the squares is enough)
      for (let k = 0; k < N * N; k += 13) if (!grid[k] && k !== queue[0] && !__sd.wayTo({ x: Math.floor(k / N) - S + 0.5, z: k % N - S + 0.5 }, 0.5, S - 1.5)) bad++;
      bad += __sd.bodies.filter(b => grid[Math.floor(b.x + S) * N + Math.floor(b.z + S)]).length;
      // high ground: you have to be able to jump all the way up both towers
      const climbed = __sd.towers.filter(t => { const [x, z] = t.steps[0], [x2, z2] = t.steps[1], l = Math.hypot(x - x2, z - z2), y = __sd.you; Object.assign(y, { x: x + (x - x2) / l * 1.6, z: z + (z - z2) / l * 1.6, y: 0, vx: 0, vy: 0, vz: 0, speed: 4.3 }); for (let i = 0; i < 240 && !(y.ground && y.y > 3.2); i++) __sd.climb(y, t, 1 / 30); return y.ground && y.y > 3.2; }).length;
      if (climbed !== 2) return `only ${climbed} towers can be climbed; `;
      return bad;
    }, [map, size]);
    if (lost) failures.push(`${map} ${size}v${size}: ${lost} squares are cut off or players start inside a box`);
  }
  console.log(`checked the ways through ${maps.length} maps`);
}

async function checkGear(){
  const page = await open();
  const n = await page.evaluate(async () => {
    const G = __sd.gear, rounds = Math.max(G.MAINS.length, G.SIDES.length, G.TOSSES.length), frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    for (let i = 0; i < rounds; i++) {
      const pick = l => l[i % l.length].id;
      __sd.start({ map: "toybox", size: 2, level: 0, main: pick(G.MAINS), side: pick(G.SIDES), toss: pick(G.TOSSES) });
      while (__sd.state === "count") __sd.step(1 / 30);
      __sd.you.hp = 50; __sd.you.speed = 0;
      for (const [key, using] of [["fire", "main"], ["toss", "main"], ["fire", "side"]]) {
        __sd.you.using = using; __sd.you.cd = 0; __sd.keys[key] = true;
        __sd.step(1 / 30);
        if (key === "fire" && using === "main" && __sd.you.ammo === __sd.you.main.mag) throw new Error(__sd.you.main.name + " didn't fire");
        for (let t = 0; t < 12; t++) { __sd.step(1 / 30); if (t % 4 === 0) await frame(); }
        __sd.keys[key] = false;
      }
      if (__sd.you.tossCd <= 0) throw new Error(pick(G.TOSSES) + " wasn't thrown");
    }
    return G.MAINS.length + G.SIDES.length + G.TOSSES.length;
  });
  console.log(`used all ${n} pieces of gear`);
}

// a robot shoots at the targets for you, on every map: there must always be some, hits must score, and time must run out
async function checkTargets(){
  const page = await open();
  const all = await page.evaluate(() => SplatMaps.list.map((m, i) => {
    __sd.start({ map: m.id, level: i % 3, main: "assault", mode: "targets" }, 2);
    let t = 0, empty = 0;
    if (__sd.you.ammo !== __sd.you.main.mag) empty = 999;   // you start with a full blaster
    while (__sd.state !== "over" && t < 90) { __sd.step(1 / 30); t += 1 / 30; if (__sd.state === "play" && !__sd.bodies.some(b => b.dummy)) empty++; }
    return { map: m.id, points: __sd.points, over: __sd.state === "over", empty };
  }));
  all.forEach(r => { if (!r.over || !r.points || r.empty > 90) failures.push(`targets on ${r.map}: ${JSON.stringify(r)}`); });
  console.log("shot at targets on every map: " + all.map(r => r.points).join(", ") + " points");
}

// level, your stand-in's brain, and how the matches went
async function checkLevel(level, brain){
  const page = await open();
  for (const size of [1, 2, 3, 4, 5].filter(n => wanted(`level${level + 1}`) || wanted(`level${level + 1}:${n}`))) {
    const r = await page.evaluate(([level, brain, size]) => {
      let wins = 0, stuck = 0, time = 0, rounds = 0;
      const maps = SplatMaps.list.map(m => m.id);
      for (const map of maps) {
        __sd.start({ map, size, level }, brain);
        let t = 0;
        while (__sd.state !== "over" && t < 2500) { __sd.step(1 / 30); t += 1 / 30; }
        if (__sd.state !== "over") stuck++; else if (__sd.score[0] >= 5) wins++;
        time += t; rounds += __sd.score[0] + __sd.score[1];
      }
      return { wins, stuck, n: maps.length, secs: Math.round(time / rounds) };
    }, [level, brain, size]);
    console.log(`${r.stuck ? "FAIL" : "ok  "} level ${level + 1}, ${size}v${size}: won ${r.wins} of ${r.n}, about ${r.secs} s a round`);
    if (r.stuck) failures.push(`level ${level + 1} ${size}v${size}: ${r.stuck} matches never ended`);
  }
}

const levels = [[0, 1], [1, 1], [2, 2], [3, 1]].filter(([l]) => !parts.length || parts.some(p => p.startsWith(`level${l + 1}`)));
await Promise.all([wanted("maps") && checkMaps(), wanted("gear") && checkGear(), wanted("targets") && checkTargets(), ...levels.map(l => checkLevel(...l))]);
await close();
if (failures.length) { console.log("\n" + failures.join("\n")); process.exit(1); }
console.log("\nRivals: everything that was checked works.");
