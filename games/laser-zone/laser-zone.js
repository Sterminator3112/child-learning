/* Laser Zone: a laser shooter seen through your own eyes. First you choose:
     🤖 Bots      everyone for themselves! Zap the others; whoever gets 10 zaps first wins. Get zapped and you're back in 3 seconds
     🎯 Targets   60 seconds of pop-up targets and flying drones. The middle is worth 50, the next ring 25, the edge 10, a drone 40 and
                  gold counts double. Don't shoot the green ones: they're friends, and cost you 30 points.
                  Some are silly: homework monsters, alarm clocks, stinky socks and flying pencils
   Lasers never run out, but they get HOT: fire too long and you have to wait until yours has cooled down. There are three:
   the rifle (fast), the long shot (strong, zooms in) and the scatter (great up close).
   The 3D drawing, the materials and the people come from Rivals (games/splat-duels). Progress is in store.laserZone. */
(function(){
  "use strict";
  const store = Hub.store;
  const me = store.laserZone = Object.assign({ mode: "bots", level: 0, bots: 3, map: "yard", best: [0, 0, 0], wins: 0, zaps: 0 }, store.laserZone || {});

  // dmg: how much of the 100 health one hit takes. every: seconds between shots. heat: how much hotter each shot makes it (1 is too hot)
  const GUNS = [
    { id: "assault", icon: "⚡", name: "Rifle", dmg: 13, every: 0.13, heat: 0.045, spread: 0.012, rays: 1 },
    { id: "sniper", icon: "🔭", name: "Long shot", dmg: 70, every: 1, heat: 0.3, spread: 0.0005, rays: 1, zoom: 24 },
    { id: "scatter", icon: "💥", name: "Scatter", dmg: 11, every: 0.7, heat: 0.2, spread: 0.075, rays: 8 }
  ];
  // react: seconds before a bot fires, miss: how badly it aims, busy: how often it fires. The rest is for the targets
  const LEVELS = [
    { name: "Easy", icon: "🟢", react: 0.9, miss: 0.13, busy: 0.4, dmg: 0.5, speed: 3.8, up: 7, r: 0.62, stay: 9, movers: 0.15 },
    { name: "Medium", icon: "🟡", react: 0.55, miss: 0.075, busy: 0.6, dmg: 0.75, speed: 4.8, up: 7, r: 0.5, stay: 6.5, movers: 0.35 },
    { name: "Hard", icon: "🔴", react: 0.3, miss: 0.04, busy: 0.8, dmg: 1, speed: 5.8, up: 6, r: 0.4, stay: 4.5, movers: 0.6 }
  ];
  const COLOURS = ["#22b8e8", "#e8392e", "#f0b51e", "#38b04a", "#a04ae0", "#f07a1e", "#e84a9c", "#8d99a8"];
  const NAMES = ["Volt", "Rusty", "Comet", "Pogo", "Biscuit", "Orbit", "Tango", "Domino", "Widget", "Jellybean"];
  const LOOKS = [
    { skin: "#e8b88a", pants: "#2f3a4d", hat: "hair", hatCol: "#4a2f1c" }, { skin: "#8d5a3a", pants: "#3a3d42", hat: "cap", hatCol: "#26364f" },
    { skin: "#33364a", pants: "#22242f", hat: "band", hatCol: "#e8484d", id: "ninja" }, { skin: "#f0c8a0", pants: "#4a4436", hat: "hair", hatCol: "#c89a48" },
    { skin: "#b07a50", pants: "#31404a", hat: "hair", hatCol: "#191512" }
  ];
  const TO_WIN = 10, MATCH = 240, RANGE = 60, HEALTH = 100, S = 24, GRAVITY = 22, JUMP = 7.9, STEP = 0.35, R = 0.42, W = 960, H = 540, MIDDLE = window.SplatPeople.MIDDLE;

  /* ---------------- the places ----------------
     One line is [x, z, width, depth, height, colour]. Only a quarter is written down: the rest is the same, turned round.
     You can jump 1.4 high, so 1.2 is a crate you can climb and 2.4 needs a crate next to it. */
  const DAY = { skyTop: "#3b8fe8", skyLow: "#c4e6ff", cloud: "#ffffff" };
  const PLACES = [
    { id: "yard", icon: "📦", name: "Container Yard",
      theme: { ...DAY, mat: { floor: "concrete", wall: "brick", box: "container", by: { "#c98f55": "crate" } }, floor: ["#a39c90"], wall: "#a8664e", trim: "#d8d2c4", crates: ["#c98f55"] },
      middle: [[0, 0, 6, 2.5, 2.6, "#c0453a"], [0, 2.3, 2.4, 1.7, 1.2, "#c98f55"], [0, -2.3, 2.4, 1.7, 1.2, "#c98f55"]],
      quarter: [[8, 4, 2.5, 7, 2.6, "#2f6fae"], [15, 9, 7, 2.5, 2.6, "#d08a2a"], [15, 9, 6, 2.4, 5.2, "#3a8a5c"], [6, 13, 1.7, 1.7, 1.2, "#c98f55"], [7.7, 13, 1.7, 1.7, 2.4, "#c98f55"], [16, 2, 1.7, 1.7, 1.2, "#c98f55"], [11, 18, 1.7, 1.7, 1.2, "#c98f55"]] },
    { id: "town", icon: "🏘️", name: "Old Town",
      theme: { ...DAY, skyTop: "#5a86c8", skyLow: "#ffdcb0", sun: [0.75, 0.42, -0.5], mat: { floor: "paving", wall: "stone", box: "house", by: { "#8a8478": "stone", "#c98f55": "crate", "#3f7a4a": "leaves" } }, floor: ["#a89c8a"], wall: "#9a9082", trim: "#cfc6b4", crates: ["#c98f55"] },
      middle: [[0, 0, 5, 5, 0.9, "#8a8478"], [0, 0, 1.6, 1.6, 3.4, "#8a8478"]],
      quarter: [[10, 5, 6, 5.8, 5.8, "#c96f5a"], [5, 14, 5.8, 5, 2.9, "#d8b878"], [15, 16, 3, 3, 5.8, "#b8a890"], [17.5, 5, 1.7, 1.7, 1.2, "#c98f55"], [10, 11, 3.4, 0.9, 1.2, "#3f7a4a"], [1.2, 9, 1.7, 1.7, 1.2, "#c98f55"]] },
    { id: "forest", icon: "🌲", name: "Forest Camp",
      theme: { ...DAY, mat: { floor: "grass", wall: "wood", box: "crate", by: { "#6a4a33": "wood", "#3f7a4a": "leaves", "#8a8478": "stone" } }, floor: ["#6a9a4a"], wall: "#7a5a3c", trim: "#a08058", crates: ["#c98f55"] },
      middle: [[0, 0, 3, 3, 2.4, "#8a8478"], [2.6, 0, 2, 2, 1.2, "#8a8478"], [-2.6, 0, 2, 2, 1.2, "#8a8478"]],
      quarter: [[6, 5, 0.9, 0.9, 6, "#6a4a33"], [13, 3, 0.9, 0.9, 6, "#6a4a33"], [17, 12, 0.9, 0.9, 6, "#6a4a33"], [9, 17, 0.9, 0.9, 6, "#6a4a33"], [11, 9, 6, 1.2, 2.2, "#3f7a4a"], [4, 11, 1.2, 5, 2.2, "#3f7a4a"], [16, 7, 1.7, 1.7, 1.2, "#c98f55"], [14, 16, 3.4, 1.7, 1.2, "#c98f55"]] },
    { id: "station", icon: "🌌", name: "Space Base",
      theme: { night: 1, wet: 1, hills: 0, mat: { floor: "metal", wall: "metal", box: "metal" }, floor: ["#3a4258"], wall: "#46507a", trim: "#3df5e0", crates: ["#5a6484"], skyTop: "#05040f", skyLow: "#1d1a44" },
      middle: [[0, 0, 4, 4, 1.2, "#5a6484"], [0, 0, 2, 2, 3.6, "#7a4ab0"]],
      quarter: [[8, 3, 1.2, 6, 3.2, "#4a5a8a"], [13, 8, 6, 1.2, 3.2, "#4a5a8a"], [5, 11, 3, 3, 1.2, "#5a6484"], [8, 11, 3, 3, 2.4, "#7a4ab0"], [17, 14, 2, 2, 3.6, "#5a6484"], [12, 17, 3, 1.4, 1.2, "#7a4ab0"], [17, 2, 2, 3, 1.2, "#5a6484"]] }
  ];
  // the places in Baar are shared with Rivals, so they're only drawn up once (in games/splat-duels/maps.js)
  window.SplatMaps.list.filter(m => m.whole).forEach(m => PLACES.push({ id: m.id, icon: m.icon, name: m.name, theme: { ...m.theme, home: null, away: null }, shared: true }));
  const buildPlace = m => m.shared ? window.SplatMaps.build(m.id, S).map(b => ({ ...b, x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2 })) : [...m.middle, ...m.quarter.flatMap(([x, z, w, d, h, c]) => [[x, z, w, d, h, c], [-x, -z, w, d, h, c], [z, -x, d, w, h, c], [-z, x, d, w, h, c]])]
    .map(([x, z, w, d, h, colour]) => ({ x, z, w, d, h, colour, x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }));

  const any = l => l[Math.floor(Math.random() * l.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const turnTo = (a, b) => ((a - b) % 6.28319 + 9.42478) % 6.28319 - 3.14159;   // how far to turn from b to a

  Hub.register({
    id: "laser-zone", section: "games", title: "Laser Zone", icon: "⚡",
    blurb: "A laser shooter through your own eyes. Battle bots, or shoot at targets and flying drones!",
    stat: () => me.wins ? "Wins: " + me.wins : Math.max(...me.best) ? "Best: " + Math.max(...me.best) : "",
    badges: [
      { id: "laserwin", icon: "⚡", name: "Laser Legend", desc: "Win a match against the bots in Laser Zone", test: () => me.wins >= 1 },
      { id: "laseraim", icon: "🎯", name: "Eagle Eye", desc: "Score 1000 points at the targets in Laser Zone", test: () => Math.max(...me.best) >= 1000 }
    ],
    mount
  });

  function mount(host){
    host.innerHTML = `
    <section class="game-screen" id="lzOverlay" hidden aria-label="Laser Zone">
      <div class="game-box">
        <div class="game-hud">
          <h2>⚡ Laser Zone</h2>
          <span class="mono game-stat" id="lzScore">⚡ 0</span>
          <span class="mono game-stat" id="lzTime">⏱ 60</span>
          <button class="btn ghost small" id="lzExit" type="button">✕ Exit</button>
        </div>
        <div class="game-stage" id="lzStage">
          <canvas id="lzCanvas" width="960" height="540"></canvas>
          <canvas id="lzHud" width="960" height="540" aria-hidden="true"></canvas>
          <div class="game-panel lz-panel" id="lzPanel"></div>
        </div>
        <div class="game-help">Click the game to aim with the mouse · W A S D move · Space jump · click or F fire · 1 2 3 or Q change laser · right-click or Z zoom · ← → turn · P pause</div>
        <div class="game-touch">
          <button class="btn" data-lzkey="fire" type="button" aria-label="Fire. Drag on it to aim">⚡</button>
          <button class="btn ghost" data-lzkey="jump" type="button" aria-label="Jump">⤴️</button>
          <button class="btn ghost" data-lzkey="zoom" type="button" aria-label="Zoom in">🔭</button>
          <button class="btn ghost" data-lzkey="swap" type="button" aria-label="Change laser">🔁</button>
        </div>
      </div>
    </section>`;
    const $ = id => document.getElementById(id);
    const overlay = $("lzOverlay"), canvas = $("lzCanvas"), hudCanvas = $("lzHud"), ctx = hudCanvas.getContext("2d"), panel = $("lzPanel"), stage = $("lzStage");
    const G = window.SplatGL(canvas), P = window.SplatPeople(G);
    const sound = Fun.soundButton($("lzExit")), hint = Fun.hint(stage), stick = Fun.joystick(stage), fx = Fun.pops();
    const keys = { left: false, right: false, up: false, down: false, turnL: false, turnR: false, fire: false, jump: false, zoom: false, swap: false };
    let open = false, state = "menu", paused = false, clock = 0, timer = 0, left = 0, swapHeld = false, scale = 0, hudScale = 0;
    let place = PLACES[0], boxes = [], towers = [], grid = new Uint8Array(4 * S * S), bodies = [], you = null, targets = [], falling = [], beams = [], sparks = [], burns = [], feed = [];
    let points = 0, streak = 0, bestStreak = 0, shots = 0, hits = 0, record = false, won = false, hurt = 0, hurtFrom = 0, hitMark = 0, sunlit = 1;
    const cam = { x: 0, y: 2, z: 0, a: 0, p: 0, fov: 72 };
    const locked = () => document.pointerLockElement === canvas, level = () => LEVELS[clamp(me.level, 0, 2)], aiming = () => me.mode === "targets";
    const eye = b => [b.x, b.y + 1.62, b.z], N = 2 * S;

    /* ---------------- the place you play in ---------------- */
    function loadPlace(){
      place = PLACES.find(p => p.id === me.map) || PLACES[0]; boxes = buildPlace(place);
      // two towers to climb, for high ground
      towers = window.SplatMaps.lookouts(boxes, S, place.theme); towers.forEach(t => t.boxes.forEach(b => boxes.push(Object.assign(b, { x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2 }))));
      // the bots' map: squares of 1 × 1 that are free (0) or blocked (1)
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = i - S + 0.5, z = j - S + 0.5; grid[i * N + j] = boxes.some(b => x > b.x0 - 0.5 && x < b.x1 + 0.5 && z > b.z0 - 0.5 && z < b.z1 + 0.5) ? 1 : 0; }
      targets = []; falling = []; beams = []; sparks = []; burns = []; feed = [];
      if (G) { G.world(boxes, S, place.theme, place.shared ? window.SplatMaps.marks(place.id, S) : []); G.stains([]); }
    }
    const cell = (x, z) => clamp(Math.floor(x + S), 0, N - 1) * N + clamp(Math.floor(z + S), 0, N - 1);
    const free = (x, z) => Math.abs(x) < S - 1 && Math.abs(z) < S - 1 && !grid[cell(x, z)];
    // how far along a line (0 to 1) it goes into a box, or 2 for a miss; n gets the side it hits
    function hitBox(p, d, b, n){
      let t0 = 0, t1 = 1, axis = -1;
      const lo = [b.x0, b.y0 || 0, b.z0], hi = [b.x1, b.h, b.z1];
      for (let i = 0; i < 3; i++) {
        if (Math.abs(d[i]) < 1e-9) { if (p[i] < lo[i] || p[i] > hi[i]) return 2; continue; }
        let a = (lo[i] - p[i]) / d[i], c = (hi[i] - p[i]) / d[i];
        if (a > c) [a, c] = [c, a];
        if (a > t0) { t0 = a; axis = i; }
        t1 = Math.min(t1, c);
        if (t0 > t1) return 2;
      }
      if (n) { n[0] = n[1] = n[2] = 0; n[axis < 0 ? 1 : axis] = axis >= 0 && d[axis] > 0 ? -1 : 1; }
      return t0;
    }
    const canSee = (p, x, y, z) => { const d = [x - p[0], y - p[1], z - p[2]]; return !boxes.some(b => hitBox(p, d, b) <= 1); };
    // the next square on the shortest way to somewhere, found by spreading out from there like water
    function nearest(c){   // the free square nearest to this one
      if (!grid[c]) return c;
      let best = 1e9, to = c;
      for (let k = 0; k < N * N; k++) if (!grid[k]) { const d = (Math.floor(k / N) - Math.floor(c / N)) ** 2 + (k % N - c % N) ** 2; if (d < best) { best = d; to = k; } }
      return to;
    }
    function wayTo(b, gx, gz){
      const goal = nearest(cell(gx, gz)), from = cell(b.x, b.z), next = new Int32Array(N * N).fill(-1), queue = [goal];
      next[goal] = goal;
      for (let q = 0; q < queue.length && next[from] < 0; q++) {
        const c = queue[q], i = Math.floor(c / N), j = c % N;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([di, dj]) => { const a = i + di, e = j + dj, k = a * N + e; if (a >= 0 && e >= 0 && a < N && e < N && next[k] < 0 && (!grid[k] || k === from)) { next[k] = c; queue.push(k); } });
      }
      const k = next[from] < 0 && grid[from] ? nearest(from) : next[from];   // up on something big: hop off on the nearest side
      return k < 0 ? null : [Math.floor(k / N) - S + 0.5, k % N - S + 0.5];
    }

    /* ---------------- players ---------------- */
    function makeBody(i){
      return { i, name: i ? "" : "You", col: COLOURS[i % COLOURS.length], look: i ? LOOKS[i % LOOKS.length] : LOOKS[0], size: 1, gun: GUNS[0], score: 0, walk: 0, slide: 0, frozen: 0, swing: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, p: 0, hp: HEALTH, heat: 0, hot: false, cd: 0, kick: 0, ground: true };
    }
    // back into the game, as far away from everybody else as possible
    function spawn(b){
      let best = -1, at = [0, 0];
      for (let i = 0; i < 40; i++) {
        const x = (Math.random() - 0.5) * (N - 4), z = (Math.random() - 0.5) * (N - 4);
        if (!free(x, z)) continue;
        const d = Math.min(30, ...bodies.filter(q => q !== b && !q.out).map(q => Math.hypot(q.x - x, q.z - z)));
        if (d > best) { best = d; at = [x, z]; }
      }
      Object.assign(b, { x: at[0], y: 0, z: at[1], vx: 0, vy: 0, vz: 0, a: Math.atan2(-at[0], -at[1]), p: 0, hp: HEALTH, heat: 0, hot: false, cd: 0.4, kick: 0, out: 0, rest: 0, safe: 1.5, ground: true, think: Math.random() * 0.3, seen: 0, target: null, sees: false, way: null, side: 1, sideT: 0, burst: 0, firing: false, ex: 0, ey: 0, errT: 0 });
    }
    function floorUnder(b, from){
      let y = 0;
      for (const q of boxes) if (q.h > y && q.h <= from + STEP && b.x > q.x0 - 0.3 && b.x < q.x1 + 0.3 && b.z > q.z0 - 0.3 && b.z < q.z1 + 0.3) y = q.h;
      return y;
    }
    function move(b, wx, wz, speed, dt){
      const len = Math.hypot(wx, wz), k = len > 0.01 ? speed / Math.max(1, len) : 0, grip = 1 - Math.exp(-dt * (b.ground ? 12 : 3)), before = b.y;
      b.vx += (wx * k - b.vx) * grip; b.vz += (wz * k - b.vz) * grip; b.vy -= GRAVITY * dt;
      b.x += b.vx * dt; b.z += b.vz * dt;
      for (const q of boxes) {
        if (q.h <= b.y + STEP) continue;
        const nx = clamp(b.x, q.x0, q.x1), nz = clamp(b.z, q.z0, q.z1), dx = b.x - nx, dz = b.z - nz, d = Math.hypot(dx, dz);
        if (d >= R) continue;
        if (d > 1e-6) { b.x = nx + dx / d * R; b.z = nz + dz / d * R; }
        else { const o = [[b.x - q.x0, -1, 0], [q.x1 - b.x, 1, 0], [b.z - q.z0, 0, -1], [q.z1 - b.z, 0, 1]].sort((m, n) => m[0] - n[0])[0]; b.x += o[1] * (o[0] + R); b.z += o[2] * (o[0] + R); }
      }
      b.x = clamp(b.x, -S + R, S - R); b.z = clamp(b.z, -S + R, S - R); b.y += b.vy * dt;
      const f = floorUnder(b, before);
      b.ground = b.y <= f && b.vy <= 0; if (b.ground) { b.y = f; b.vy = 0; }
      b.walk += Math.hypot(b.vx, b.vz) * dt * 1.7; b.cd -= dt; b.kick = Math.max(0, b.kick - dt * 7); b.safe = Math.max(0, b.safe - dt);
      b.heat = Math.max(0, b.heat - dt * (b.hot ? 0.5 : b.cd > 0 ? 0.08 : 0.4)); if (b.hot && b.heat <= 0) { b.hot = false; if (b === you) Fun.sfx.ding(); }
      b.rest += dt; if (b.rest > 4) b.hp = Math.min(HEALTH, b.hp + dt * 20);   // left alone for a bit? You get better
    }

    function jump(b){ if (b.ground) { b.vy = JUMP; b.ground = false; if (b === you) Fun.sfx.boing(); } }

    /* ---------------- lasers ---------------- */
    function hitDisc(p, d, b){   // a round target
      const nx = Math.sin(b.a), nz = Math.cos(b.a), go = d[0] * nx + d[2] * nz, t = Math.abs(go) < 1e-6 ? 2 : ((b.x - p[0]) * nx + (b.z - p[2]) * nz) / go;
      return t >= 0 && t <= 1 && Math.hypot(p[0] + d[0] * t - b.x, p[1] + d[1] * t - b.y - MIDDLE, p[2] + d[2] * t - b.z) <= b.r + 0.04 ? t : 2;
    }
    function hitBall(p, d, x, y, z, r){
      const o = [p[0] - x, p[1] - y, p[2] - z], a = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], b = o[0] * d[0] + o[1] * d[1] + o[2] * d[2], q = b * b - a * (o[0] * o[0] + o[1] * o[1] + o[2] * o[2] - r * r), t = q < 0 ? 2 : (-b - Math.sqrt(q)) / a;
      return t >= 0 && t <= 1 ? t : 2;
    }
    const WALLS = [[-S - 1, -S, -S, S], [S, S + 1, -S, S], [-S, S, -S - 1, -S], [-S, S, S, S + 1]].map(([x0, x1, z0, z1]) => ({ x0, x1, z0, z1, h: 4 }));
    // one ray of light: finds the first thing it hits
    function ray(b, a, p){
      const e = eye(b), c = Math.cos(p), f = [Math.sin(a) * c, Math.sin(p), Math.cos(a) * c], d = f.map(v => v * 90), n = [0, 1, 0], keep = [0, 1, 0];
      let best = 1, who = null, solid = false;
      for (const q of [...boxes, ...WALLS]) { const t = hitBox(e, d, q, n); if (t < best) { best = t; solid = true; keep.splice(0, 3, ...n); } }
      if (d[1] < 0 && -e[1] / d[1] < best) { best = -e[1] / d[1]; solid = true; keep.splice(0, 3, 0, 1, 0); }
      for (const q of bodies) { if (q === b || q.out) continue; const t = hitBox(e, d, { x0: q.x - R, x1: q.x + R, y0: q.y, h: q.y + 1.85, z0: q.z - R, z1: q.z + R }); if (t < best) { best = t; who = q; } }
      if (b === you) for (const q of targets) { const t = q.drone ? hitBall(e, d, q.x, q.y, q.z, q.r) : hitDisc(e, d, q); if (t < best) { best = t; who = q; } }
      const at = e.map((v, i) => v + d[i] * best), g = Math.cos(b.a), s = Math.sin(b.a), long = Math.min(1, 1 / (best * 90 || 1));
      // it's drawn from the front of the laser you hold
      const from = [e[0] + g * 0.28 + f[0] * long, e[1] - 0.2 + f[1] * long, e[2] - s * 0.28 + f[2] * long];
      beams.push({ from, at, col: b.col, t: 0.11 });
      if (who || solid) for (let i = 0; i < 4 && sparks.length < 120; i++) sparks.push({ x: at[0], y: at[1], z: at[2], vx: (Math.random() - 0.5) * 4 + keep[0] * 2, vy: Math.random() * 3, vz: (Math.random() - 0.5) * 4 + keep[2] * 2, t: 0.25 + Math.random() * 0.3, col: b.col });
      if (solid && !who) { burns.push({ x: at[0] + keep[0] * 0.02, y: at[1] + keep[1] * 0.03, z: at[2] + keep[2] * 0.02, n: keep.slice(), t: 5, col: b.col }); if (burns.length > 60) burns.shift(); }
      return who ? { who, at } : null;
    }
    function helped(b){   // a little help for keyboards and thumbs: nearly in the middle is good enough
      if (b !== you || locked()) return [b.a, b.p];
      const e = eye(b); let best = 0.16, dir = [b.a, b.p];
      [...bodies.filter(q => q !== b && !q.out).map(q => [q.x, q.y + 1.15, q.z]), ...targets.filter(q => !q.friend).map(q => [q.x, q.drone ? q.y : q.y + MIDDLE, q.z])].forEach(([x, y, z]) => {
        const a = Math.atan2(x - e[0], z - e[2]), p = Math.atan2(y - e[1], Math.hypot(x - e[0], z - e[2])), off = Math.hypot(turnTo(a, b.a), (p - b.p) * 0.5);
        if (off < best && canSee(e, x, y, z)) { best = off; dir = [a, p]; }
      });
      return dir;
    }
    function fire(b){
      if (b.cd > 0 || b.hot || b.out) return;
      const g = b.gun, [a, p] = helped(b), got = new Map();
      b.cd = g.every; b.kick = 1; b.heat += g.heat; b.safe = 0;
      if (b.heat >= 1) { b.heat = 1; b.hot = true; if (b === you) { fx.pop("TOO HOT!", W / 2, H * 0.68, "#ff9a5c", 28); Fun.sfx.nope(); } }
      for (let i = 0; i < g.rays; i++) {
        const s = g.spread * (b === you && keys.zoom ? 0.4 : 1) * Math.sqrt(Math.random()), w = Math.random() * 6.283, h = ray(b, a + Math.cos(w) * s, p + Math.sin(w) * s);
        if (h) { const was = got.get(h.who) || { n: 0, at: h.at, head: false }; was.n++; was.head = was.head || h.at[1] > h.who.y + 1.42; got.set(h.who, was); }
      }
      if (b === you || Math.hypot(b.x - you.x, b.z - you.z) < 12) (g.zoom ? Fun.sfx.zap : Fun.sfx.pop)();
      if (b === you) { shots++; if (got.size) hits++; else streak = 0; }
      got.forEach((h, who) => { if (targets.includes(who)) knock(who, h.at); else zap(who, b, g.dmg * h.n * (h.head ? 1.5 : 1), h.head); });
    }
    const word = (x, y, z, text, col, size) => { const q = G && G.at(x, y, z, W, H); if (q) fx.pop(text, q[0], q[1], col, size); };
    function zap(t, from, dmg, head){
      if (t.out || t.safe > 0 || state !== "play") return;
      dmg *= from === you ? 1 : level().dmg;
      t.hp -= dmg; t.rest = 0;
      if (from === you) { hitMark = 0.15; word(t.x, t.y + 2.1, t.z, (head ? "HEAD! " : "") + Math.round(dmg), head ? "#ffe14d" : "#ffffff", head ? 27 : 20); Fun.sfx.ding(); }
      if (t === you) { hurt = 0.6; hurtFrom = Math.atan2(from.x - t.x, from.z - t.z); Fun.sfx.bonk(); }
      if (t.hp > 0) return;
      t.hp = 0; t.out = 3; from.score++;
      for (let i = 0; i < 26; i++) sparks.push({ x: t.x, y: t.y + 0.3 + Math.random() * 1.5, z: t.z, vx: (Math.random() - 0.5) * 6, vy: Math.random() * 5, vz: (Math.random() - 0.5) * 6, t: 0.4 + Math.random() * 0.5, col: t.col });
      feed.unshift({ text: `${from.name} ⚡ ${t.name}`, col: from === you ? "#7df3ff" : t === you ? "#ff9d9d" : "#ffffff", t: 4 }); feed.length = Math.min(4, feed.length);
      if (from === you) { me.zaps++; fx.pop(any(["ZAPPED!", "GOT ONE!", "BZZZT!"]), W / 2, H * 0.3, "#7df3ff", 38); Fun.sfx.coin(); }
      if (t === you) { fx.pop("Zapped! Back in 3…", W / 2, H * 0.4, "#ff9d9d", 34); Fun.sfx.wah(); }
      if (from.score >= TO_WIN) finish();
    }

    /* ---------------- how a bot plays ---------------- */
    function robot(b, dt){
      const K = level(), e = eye(b);
      b.think -= dt;
      if (b.think <= 0) {
        b.think = 0.3 + Math.random() * 0.25;
        let best = 1e9; b.target = null; b.sees = false;
        bodies.forEach(t => {
          if (t === b || t.out) return;
          const see = canSee(e, t.x, t.y + 1.2, t.z), q = Math.hypot(t.x - b.x, t.z - b.z) * (see ? 1 : 2) + (t.i * 3 + b.i * 5) % 7;
          if (q < best) { best = q; b.target = t; b.sees = see; }
        });
        b.tower = b.target && !b.sees ? window.SplatMaps.towerOf(towers, b.target) : null;   // somebody's up on a tower? Go up after them
        b.way = b.target && !b.sees ? b.tower ? wayTo(b, b.tower.steps[0][0], b.tower.steps[0][1]) : wayTo(b, b.target.x, b.target.z) : null;
      }
      const t = b.target;
      if (!t || t.out) { b.seen = 0; b.think = Math.min(b.think, 0.1); move(b, 0, 0, K.speed, dt); return; }
      b.seen = b.sees ? b.seen + dt : 0;
      const away = Math.hypot(t.x - b.x, t.z - b.z), aim = Math.atan2(t.x - b.x, t.z - b.z), pitch = Math.atan2(t.y + 1.15 - e[1], away);
      b.errT -= dt; if (b.errT <= 0) { b.errT = 0.3; b.ex = (Math.random() - 0.5) * 2 * K.miss; b.ey = (Math.random() - 0.5) * K.miss; }
      b.sideT -= dt; if (b.sideT <= 0) { b.sideT = 0.6 + Math.random(); b.side = Math.random() < 0.25 ? 0 : -b.side || 1; }
      let wx = 0, wz = 0, face = aim + b.ex;
      const up = b.tower && !b.sees && window.SplatMaps.climb(b, b.tower);
      if (b.sees) { const like = b.gun.id === "scatter" ? 5 : b.gun.id === "sniper" ? 17 : 10, go = away > like * 1.2 ? 1 : away < like * 0.6 ? -0.8 : 0, s = Math.sin(aim), c = Math.cos(aim); wx = s * go + c * b.side * 0.8; wz = c * go - s * b.side * 0.8; }
      else if (up) { [wx, wz] = up; face = Math.atan2(wx, wz); if (up[2]) jump(b); }
      else if (b.way) { wx = b.way[0] - b.x; wz = b.way[1] - b.z; face = Math.atan2(wx, wz); const l = Math.hypot(wx, wz); if (l < 0.25) b.think = 0; else { wx /= l; wz /= l; } }
      const off = turnTo(face, b.a), turn = 3 + me.level * 2;
      b.a += clamp(off, -turn * dt, turn * dt); b.p += ((b.sees ? pitch + b.ey : 0) - b.p) * Math.min(1, dt * turn);
      move(b, wx, wz, K.speed, dt);
      b.burst -= dt; if (b.burst <= 0) { b.firing = Math.random() < K.busy; b.burst = 0.35 + Math.random() * 0.6; }
      if (b.sees && b.seen > K.react && Math.abs(off) < 0.25 && b.firing && b.heat < 0.85) fire(b);
    }

    /* ---------------- targets and drones ---------------- */
    function popUp(){
      const K = level(), e = eye(you), friend = Math.random() < 0.16;
      for (let tries = 0; tries < 50; tries++) {
        const a = you.a + (Math.random() - 0.5) * (tries < 30 ? 2 : 6.28), d = 7 + Math.random() * 16, tower = tries < 3 && Math.random() < 0.1 && any(towers);   // now and then one's up on a tower
        const x = tower ? tower.boxes[2].x : you.x + Math.sin(a) * d, z = tower ? tower.boxes[2].z : you.z + Math.cos(a) * d;
        if (Math.abs(x) > S - 2 || Math.abs(z) > S - 2 || targets.some(q => Math.hypot(q.hx - x, q.hz - z) < 2.8)) continue;
        const q = { t: 0, stay: K.stay * (0.8 + Math.random() * 0.5), gold: !friend && Math.random() < 0.13, friend, hx: x, hz: z, x, z, y: 0, r: K.r, a: Math.atan2(you.x - x, you.z - z), reach: 0, phase: Math.random() * 6.28, speed: 1 + me.level * 0.8 };
        if (tower) { q.y = tower.boxes[2].h; if (Math.hypot(x - you.x, z - you.z) < 5 || !canSee(e, x, q.y + MIDDLE, z)) continue; }
        else if (!friend && Math.random() < 0.28) {   // a drone flies above everything
          const y = 3 + Math.random() * 3.5;
          if (boxes.some(b => b.h > y - 1 && x > b.x0 - 3 && x < b.x1 + 3 && z > b.z0 - 3 && z < b.z1 + 3) || !canSee(e, x, y, z)) continue;
          Object.assign(q, { drone: true, y, hy: y, r: 0.45, reach: 2 });
        } else {
          if (!free(x, z) || !canSee(e, x, MIDDLE, z)) continue;
          const sx = Math.cos(q.a), sz = -Math.sin(q.a);
          if (Math.random() < K.movers && [-1.8, -0.9, 0.9, 1.8].every(k => free(x + sx * k, z + sz * k))) q.reach = 1.8;
        }
        if (!q.gold && !friend && Math.random() < 0.6) q.silly = q.drone ? "pencil" : window.SplatPeople.silly();
        targets.push(q);
        return;
      }
    }
    function moveTargets(dt){
      targets = targets.filter(q => {
        q.t += dt;
        const off = q.reach ? Math.sin(q.phase + q.t * q.speed) * q.reach : 0;
        q.x = q.hx + Math.cos(q.a) * off; q.z = q.hz - Math.sin(q.a) * off;
        if (q.drone) q.y = q.hy + Math.sin(q.t * 2.3 + q.phase) * 0.35;
        if (q.t < q.stay) return true;
        q.gone = 0.3; falling.push(q); return false;
      });
      if (targets.length < level().up) popUp();
    }
    function knock(q, at){
      if (!targets.includes(q)) return;
      targets = targets.filter(t => t !== q); q.gone = 0.45; q.fell = q.y; falling.push(q); hitMark = 0.15;
      const off = Math.hypot(at[0] - q.x, at[1] - q.y - MIDDLE, at[2] - q.z) / q.r, y = q.drone ? q.y + 0.8 : q.y + 2.3;
      if (q.friend) { points = Math.max(0, points - 30); streak = 0; word(q.x, y, q.z, "Friend! -30", "#ff9d9d", 26); Fun.sfx.nope(); return; }
      let got = (q.drone ? 40 : off < 0.3 ? 50 : off < 0.65 ? 25 : 10) * (q.gold ? 2 : 1);
      word(q.x, y, q.z, (q.silly ? window.SplatPeople.SILLY[q.silly] + " +" : q.drone ? "DRONE! +" : off < 0.3 ? "BULLSEYE! +" : "+") + got, q.gold || off < 0.3 ? "#ffe14d" : "#ffffff", 26);
      streak++; bestStreak = Math.max(bestStreak, streak);
      if (streak % 5 === 0) { got += 25; fx.pop(`${streak} in a row! +25`, W / 2, H * 0.26, "#9dff7a", 32); }
      points += got; (q.gold ? Fun.sfx.coin : Fun.sfx.ding)();
    }

    /* ---------------- starting, playing and finishing ---------------- */
    function start(){
      loadPlace(); you = makeBody(0); bodies = [you];
      if (!aiming()) { const names = NAMES.slice().sort(() => Math.random() - 0.5); for (let i = 1; i <= me.bots; i++) { const b = makeBody(i); b.name = names.pop(); b.gun = GUNS[i % 3]; bodies.push(b); } }
      bodies.forEach(b => { b.out = 1; }); bodies.forEach(spawn);
      if (aiming()) Object.assign(you, { x: 0, z: -S + 3, a: 0 });
      points = streak = bestStreak = shots = hits = 0; record = won = false; hurt = 0; fx.clear();
      state = "count"; timer = 3; left = aiming() ? RANGE : MATCH; paused = false; Fun.release(keys); panel.hidden = true;
      if (aiming()) for (let i = 0; i < 5; i++) popUp();
      showTop();
    }
    function finish(){
      if (state === "over") return;
      state = "over"; timer = 1.4;
      if (aiming()) { const i = clamp(me.level, 0, 2); record = points > me.best[i]; if (record) me.best[i] = points; }
      else { won = bodies.every(b => b === you || b.score < you.score); if (won) me.wins++; }
      Hub.saveStore(); Hub.checkBadges();
      if (locked()) document.exitPointerLock();
      if (won || record) { Fun.sfx.tada(); if (!Hub.lessMotion()) Hub.confettiBurst(stage); } else Fun.sfx.wah();
    }
    function play(dt){
      const b = you;
      Fun.stickKeys(stick, keys, { left: "left", right: "right", up: "up", down: "down" });
      b.a += ((keys.turnR ? 1 : 0) - (keys.turnL ? 1 : 0)) * 2.7 * dt;
      const f = (keys.up ? 1 : 0) - (keys.down ? 1 : 0), r = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), s = Math.sin(b.a), c = Math.cos(b.a);
      if (keys.jump) jump(b);
      if (keys.swap && !swapHeld) take((GUNS.indexOf(b.gun) + 1) % GUNS.length);
      swapHeld = keys.swap;
      move(b, s * f + c * r, c * f - s * r, 6.2, dt);
      if (keys.fire) fire(b);
    }
    function take(i){ if (you && you.gun !== GUNS[i]) { you.gun = GUNS[i]; you.cd = Math.max(you.cd, 0.25); you.kick = 1; Fun.sfx.beep(); } }
    function step(dt){
      clock += dt; hurt = Math.max(0, hurt - dt); hitMark = Math.max(0, hitMark - dt);
      beams = beams.filter(b => (b.t -= dt) > 0); burns = burns.filter(b => (b.t -= dt) > 0); feed = feed.filter(f => (f.t -= dt) > 0);
      sparks = sparks.filter(b => { b.t -= dt; b.vy -= 9 * dt; b.x += b.vx * dt; b.y = Math.max(0.03, b.y + b.vy * dt); b.z += b.vz * dt; return b.t > 0; });
      falling = falling.filter(q => { q.gone -= dt; if (q.drone) q.y -= dt * 6; return q.gone > 0; });
      if (state === "count") { const n = Math.ceil(timer); timer -= dt; if (timer <= 0) { state = "play"; fx.pop("GO!", W / 2, H * 0.35, "#7df3ff", 60); Fun.sfx.honk(); } else if (Math.ceil(timer) !== n) Fun.sfx.beep(); }
      else if (state === "play") {
        left -= dt;
        bodies.forEach(b => {
          if (state !== "play") return;
          if (b.out) { b.out -= dt; if (b.out <= 0) spawn(b); return; }
          if (b === you && !b.auto) play(dt); else robot(b, dt);
        });
        if (aiming() && state === "play") moveTargets(dt);
        if (left <= 0) finish();
      } else if (state === "over" && timer > 0) { timer -= dt; if (timer <= 0) showPanel("over"); }
    }

    /* ---------------- drawing ---------------- */
    function drawPencil(q){   // a big pencil with wings
      const M = G.basis(q.x, q.y, q.z, q.a + 1.2 + Math.sin(q.t) * 0.3, q.gone ? q.gone * 6 : 0.15 + Math.sin(q.t * 3) * 0.12), B = (x, y, z, w, h, d, col, round, shine) => G.box(M, x, y, z, w, h, d, col, "", 0, round, shine);
      B(0, 0, 0, 0.26, 0.26, 0.9, "#f0b51e", 2, 0.5); B(0, 0, -0.5, 0.27, 0.27, 0.12, "#b8bec8", 2, 0.9); B(0, 0, -0.62, 0.25, 0.25, 0.16, "#f08fae", 0.8, 0.2);
      [[0.24, 0.48], [0.18, 0.56], [0.12, 0.64]].forEach(([w, z]) => B(0, 0, z, w, w, 0.09, "#e8c79a", 2, 0.2)); B(0, 0, 0.71, 0.07, 0.07, 0.1, "#22262c", 3, 0.6);
      [-1, 1].forEach(s => { const f = Math.sin(clock * 22) * 0.12; for (let i = 0; i < 3; i++) B(s * (0.24 + i * 0.13), 0.12 + f * (i + 1), -0.02 - i * 0.03, 0.17, 0.035, 0.34 - i * 0.07, "#f4f6fa", 0.8, 0.3); B(s * 0.125, 0.06, 0.3, 0.08, 0.13, 0.13, "#ffffff", 3, 0.9); B(s * 0.155, 0.06, 0.33, 0.04, 0.06, 0.07, "#14161c", 3, 1); });
    }
    function drawDrone(q){
      if (q.silly) { drawPencil(q); return; }
      const M = G.basis(q.x, q.y, q.z, q.a, q.gone ? q.gone * 6 : Math.sin(q.t * 2) * 0.1), c = q.gold ? "#e0a21a" : "#d9dde3", B = (x, y, z, w, h, d, col, glow, round, shine) => G.box(M, x, y, z, w, h, d, col, "", glow, round, shine);
      B(0, 0, 0, 0.5, 0.36, 0.5, c, 0, 3, 0.9); B(0, 0, 0.2, 0.2, 0.2, 0.14, "#15181f", 0, 3, 1); B(0, 0, 0.265, 0.09, 0.09, 0.03, "#ff3b30", 1, 3);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => { B(x * 0.22, 0.06, z * 0.22, 0.3, 0.035, 0.035, "#2b3038", 0, 0.8, 0.6); B(x * 0.38, 0.08, z * 0.24, 0.06, 0.12, 0.06, "#2b3038", 0, 0.8, 0.6); const T = G.basis(q.x + M.r[0] * x * 0.38 + M.f[0] * z * 0.24, q.y + 0.15, q.z + M.r[2] * x * 0.38 + M.f[2] * z * 0.24, clock * 38 * x); G.box(T, 0, 0, 0, 0.4, 0.012, 0.045, "#39404d", "", 0, 0.5, 0.5); });
    }
    function draw(dt){
      const low = Fun.quality() === "low", eyes = state !== "menu" && !you.out;
      let want = 72;
      if (state === "menu") { const t = clock * 0.06; Object.assign(cam, { x: Math.sin(t) * (S - 4), z: Math.cos(t) * (S - 4), y: 6.5, a: t + Math.PI, p: -0.2 }); }
      else if (you.out) { cam.y += (you.y + 5 - cam.y) * Math.min(1, dt * 2); cam.p += (-0.7 - cam.p) * Math.min(1, dt * 2); }
      else { const e = eye(you), bob = Hub.lessMotion() || !you.ground ? 0 : Math.sin(you.walk * 1.1) * 0.035 * Math.min(1, Math.hypot(you.vx, you.vz) / 5); Object.assign(cam, { x: e[0], y: e[1] + bob, z: e[2], a: you.a, p: you.p }); if (keys.zoom) want = you.gun.zoom || 50; }
      cam.fov += (want - cam.fov) * (dt ? Math.min(1, dt * 14) : 1);
      scale = Fun.fit(canvas, W, H, scale, 2); hudScale = Fun.fit(hudCanvas, W, H, hudScale, 2);
      P.clock = clock;
      const M = G.begin(cam, W / H, low);
      bodies.forEach(b => {
        if (b.out || state === "menu") return;
        G.blob(b.x, floorUnder(b, b.y) + 0.04, b.z, [0, 1, 0], 0.36, "#000000", low ? 0.4 : 0.22);
        if (b !== you) { P.body(b, { col: b.col, gear: b.gun.id, two: true }); if (b.safe > 0) G.puff(b.x, b.y + 1, b.z, 1.2, b.col, 0.25, true); }
      });
      targets.forEach(q => { if (q.drone) drawDrone(q); else P.target(q); });
      falling.forEach(q => { if (q.drone) { drawDrone(q); G.puff(q.x, q.y, q.z, 0.8 - q.gone, "#ff9a3a", 0.9, true); } else P.target(q, Math.max(0, q.gone / 0.45)); });
      burns.forEach(b => { G.blob(b.x, b.y, b.z, b.n, 0.07, "#0c0c10", Math.min(0.8, b.t)); if (b.t > 4) G.blob(b.x + b.n[0] * 0.01, b.y + b.n[1] * 0.01, b.z + b.n[2] * 0.01, b.n, 0.05, b.col, b.t - 4, null, 1); });
      beams.forEach(b => {
        const d = b.at.map((v, i) => v - b.from[i]), l = Math.hypot(...d) || 0.01, k = b.t / 0.11, F = G.basis((b.at[0] + b.from[0]) / 2, (b.at[1] + b.from[1]) / 2, (b.at[2] + b.from[2]) / 2, Math.atan2(d[0], d[2]), Math.asin(clamp(d[1] / l, -1, 1)));
        G.box(F, 0, 0, 0, 0.035 * k, 0.035 * k, l, b.col, "", 1, 2); G.box(F, 0, 0, 0, 0.014 * k, 0.014 * k, l + 0.01, "#ffffff", "", 1, 2);
        G.puff(...b.at, 0.4 * k, b.col, 0.9, true);
      });
      sparks.forEach(b => G.box(G.basis(b.x, b.y, b.z, Math.atan2(b.vx, b.vz), Math.atan2(b.vy, Math.hypot(b.vx, b.vz))), 0, 0, 0, 0.022, 0.022, 0.09, b.col, "", 1, 1));
      const scope = eyes && keys.zoom && you.gun.zoom;
      if (eyes) {
        const bob = Hub.lessMotion() ? 0 : Math.sin(you.walk) * 0.012 * Math.min(1, Math.hypot(you.vx, you.vz) / 5), dip = you.hot ? 0.35 : 0;
        if (!scope) { const h = G.tilt(M, keys.zoom ? 0.02 : 0.27, -0.27 + bob - dip * 0.1, 0.62 - you.kick * 0.05, 0.02 + you.kick * 0.035 - dip); P.gear(h, you.gun.id, you.hot ? "#ff5a2a" : you.col, "hand"); P.hands(h, you.gun, true, you.look, you.col); }
        const d = G.sunDir, e = eye(you), sun = canSee(e, e[0] + d[0] * 30, e[1] + d[1] * 30, e[2] + d[2] * 30) ? 1 : 0;
        sunlit += (sun - sunlit) * Math.min(1, dt * 8); if (!low) P.shade(you);
      }
      G.end(clock, low ? 1 : sunlit);
      drawHud(dt, eyes, scope);
    }
    function text(s, x, y, size, col, align){
      ctx.font = `800 ${size}px "Bricolage Grotesque", system-ui, sans-serif`; ctx.textAlign = align || "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
      ctx.lineWidth = size * 0.22; ctx.strokeStyle = "rgba(8,12,28,0.8)"; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y);
    }
    function bar(x, y, w, h, part, col){ ctx.fillStyle = "rgba(8,12,28,0.65)"; ctx.fillRect(x - 2, y - 2, w + 4, h + 4); ctx.fillStyle = col; ctx.fillRect(x, y, w * clamp(part, 0, 1), h); }
    function drawHud(dt, eyes, scope){
      ctx.setTransform(hudScale, 0, 0, hudScale, 0, 0); ctx.clearRect(0, 0, W, H);
      if (state === "menu") return;
      const e = [cam.x, cam.y, cam.z];
      bodies.forEach(b => {
        if (b === you || b.out) return;
        const q = G.at(b.x, b.y + 2.2, b.z, W, H);
        if (!q || !canSee(e, b.x, b.y + 1.5, b.z)) return;
        const k = clamp(9 / q[2], 0.55, 1.1); text(b.name, q[0], q[1] - 12 * k, 17 * k, "#ffffff"); bar(q[0] - 24 * k, q[1], 48 * k, 5 * k, b.hp / HEALTH, b.col);
      });
      if (scope) {
        ctx.fillStyle = "rgba(5,8,20,0.9)"; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(W / 2, H / 2, H * 0.44, 0, 7, true); ctx.fill();
        ctx.strokeStyle = "rgba(10,12,30,0.8)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(W / 2 - H * 0.44, H / 2); ctx.lineTo(W / 2 + H * 0.44, H / 2); ctx.moveTo(W / 2, H * 0.06); ctx.lineTo(W / 2, H * 0.94); ctx.stroke();
      }
      text(String(Math.max(0, Math.ceil(left))), W / 2, 25, 22, left < 10 ? "#ff8a8a" : "#ffffff");
      if (aiming()) { text(`🎯 ${points}`, W / 2, 56, 30, "#ffe14d"); if (streak > 1) text(`${streak} in a row`, W / 2, 84, 16, "#9dff7a"); }
      else bodies.slice().sort((a, b) => b.score - a.score).slice(0, 5).forEach((b, i) => { ctx.fillStyle = b.col; ctx.fillRect(14, 17 + i * 23, 12, 12); text(`${b.score}  ${b.name}`, 34, 24 + i * 23, 16, b === you ? "#7df3ff" : "#ffffff", "left"); });
      feed.forEach((f, i) => text(f.text, W - 14, 24 + i * 24, 16, f.col, "right"));
      if (eyes) {
        const g = 5 + you.kick * 6;
        [["rgba(8,12,28,0.7)", 5], [hitMark > 0 ? "#ffe14d" : "#ffffff", 2.4]].forEach(([c, w]) => {
          ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, y]) => { ctx.moveTo(W / 2 + x * g, H / 2 + y * g); ctx.lineTo(W / 2 + x * (g + 9), H / 2 + y * (g + 9)); });
          if (hitMark > 0) [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([x, y]) => { ctx.moveTo(W / 2 + x * 12, H / 2 + y * 12); ctx.lineTo(W / 2 + x * 20, H / 2 + y * 20); });
          ctx.stroke();
        });
        if (hurt > 0) { const d = turnTo(hurtFrom, you.a) - Math.PI / 2; ctx.strokeStyle = `rgba(255,90,60,${hurt})`; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(W / 2, H / 2, 95, d - 0.45, d + 0.45); ctx.stroke(); }
        // on touch screens the joystick sits at the bottom left, so health goes in the middle
        const mid = matchMedia("(pointer: coarse)").matches ? W / 2 - 110 : 24;
        if (!aiming()) { text("❤️ " + Math.ceil(you.hp), mid, H - 46, 22, "#ffffff", "left"); bar(mid, H - 28, 220, 12, you.hp / HEALTH, you.hp > 50 ? "#5fe07a" : you.hp > 25 ? "#ffd84d" : "#ff6b6b"); }
        text(you.hot ? "Too hot! Cooling…" : you.gun.name, W - 24, H - 84, 20, you.hot ? "#ff9a5c" : "#ffffff", "right");
        bar(W - 154, H - 66, 130, 8, you.heat, you.heat > 0.7 || you.hot ? "#ff6b3a" : "#7df3ff");
        GUNS.forEach((g2, i) => { const x = W - 154 + i * 46, y = H - 48; ctx.fillStyle = g2 === you.gun ? "rgba(34,184,232,0.85)" : "rgba(8,12,28,0.6)"; ctx.fillRect(x, y, 38, 36); ctx.font = "20px system-ui"; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.fillText(g2.icon, x + 21, y + 20); text(String(i + 1), x + 6, y + 7, 11, "#ffffff"); });
      }
      if (state === "count") { text(aiming() ? "Hit the targets! Not the green ones" : `First to ${TO_WIN} zaps wins!`, W / 2, H * 0.24, 32, "#ffffff"); text(String(Math.ceil(timer)), W / 2, H * 0.38, 72, "#7df3ff"); }
      fx.draw(ctx, dt);
    }
    let shown = "";
    function showTop(){
      const t = [aiming() ? `🎯 ${points}` : `⚡ ${you ? you.score : 0}`, `⏱ ${Math.max(0, Math.ceil(left))}`];
      if (t.join() !== shown) { shown = t.join(); $("lzScore").textContent = t[0]; $("lzTime").textContent = t[1]; }
    }

    /* ---------------- the menu, pause and end panels ---------------- */
    const chip = (group, v, label, on) => `<button class="lz-chip${on ? " on" : ""}" type="button" data-group="${group}" data-value="${v}" aria-pressed="${on}">${label}</button>`;
    const row = (name, chips) => `<div class="lz-row" role="group" aria-label="${name}"><span class="lz-name">${name}</span>${chips}</div>`;
    function showPanel(kind){
      panel.hidden = false; panel.classList.toggle("lz-menu", kind === "menu");
      if (kind === "menu") panel.innerHTML = `<div class="game-panel-title">Laser Zone</div>
        <div class="game-panel-text">What do you want to do?</div>
        <div class="lz-big"><button class="btn" data-do="bots" type="button">🤖 Play against bots</button><button class="btn" data-do="targets" type="button">🎯 Shoot at targets</button></div>
        ${row("How hard", LEVELS.map((l, i) => chip("level", i, `${l.icon} ${l.name}`, me.level === i)).join(""))}
        ${row("Bots", [1, 3, 5, 7].map(n => chip("bots", n, n, me.bots === n)).join(""))}
        ${row("Place", PLACES.map(p => chip("map", p.id, `${p.icon} ${p.name}`, me.map === p.id)).join(""))}
        <div class="game-panel-text">Best at targets: ${me.best[clamp(me.level, 0, 2)]} · Wins against bots: ${me.wins}</div>
        <button class="btn ghost small lz-leave" data-do="leave" type="button">✕ Exit</button>`;
      else if (kind === "paused") panel.innerHTML = `<div class="game-panel-title">Paused</div><button class="btn" data-do="resume" type="button">▶ Carry on</button><button class="btn ghost" data-do="menu" type="button">Back to the menu</button>`;
      else {
        const best = bodies.slice().sort((a, b) => b.score - a.score)[0];
        panel.innerHTML = `<div class="game-panel-title">${aiming() ? `${record ? "🏆 New record!" : "Time's up!"} ${points} points` : won ? "🏆 You win!" : best === you ? "It's a draw!" : best.name + " wins!"}</div>
          <div class="game-panel-text">${aiming() ? `You hit something with ${hits} of your ${shots} shots. Best streak: ${bestStreak} in a row. Your record: ${me.best[clamp(me.level, 0, 2)]}.` : bodies.slice().sort((a, b) => b.score - a.score).map(b => `${b.name} ${b.score}`).join(" · ")}</div>
          <button class="btn" data-do="again" type="button">▶ Play again</button><button class="btn ghost" data-do="menu" type="button">Back to the menu</button>`;
      }
    }
    function toMenu(){ state = "menu"; paused = false; loadPlace(); you = makeBody(0); bodies = [you]; points = 0; left = RANGE; showPanel("menu"); showTop(); }
    panel.addEventListener("click", ev => {
      const go = ev.target.closest("[data-do]"), c = ev.target.closest("[data-group]");
      if (go) {
        const what = go.dataset.do;
        if (what === "menu") { toMenu(); return; }
        if (what === "leave") { Hub.leave(); return; }
        if (what === "resume") { paused = false; Fun.release(keys); panel.hidden = true; }
        else { if (what !== "again") me.mode = what; Hub.saveStore(); start(); }
        grabMouse(); canvas.focus(); return;
      }
      if (!c) return;
      const { group, value } = c.dataset;
      me[group] = group === "map" ? value : +value; Hub.saveStore(); Fun.sfx.pop();
      if (group === "map") loadPlace();
      showPanel("menu"); const b = panel.querySelector(`[data-group="${group}"][data-value="${value}"]`); if (b) b.focus({ preventScroll: true });
    });
    const playing = () => open && !paused && (state === "count" || state === "play");
    function pause(){ if (!playing()) return; paused = true; Fun.release(keys); stick.reset(); showPanel("paused"); if (locked()) document.exitPointerLock(); }

    /* ---------------- mouse, keys and thumbs ---------------- */
    let noLock = false, drag = null, wasLocked = false, lockedAt = 0;
    function grabMouse(){
      if (!matchMedia("(pointer: fine)").matches || locked()) return;
      if (!canvas.requestPointerLock) { noLock = true; return; }
      try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) { noLock = true; }
    }
    function look(dx, dy, speed){ if (!you || you.out || !playing()) return; const k = speed * cam.fov / 72; you.a += dx * k; you.p = clamp(you.p - dy * k, -1.35, 1.35); }
    canvas.tabIndex = -1;
    document.addEventListener("pointerlockchange", () => {
      if (locked()) { wasLocked = true; noLock = false; lockedAt = performance.now(); hint.show("Esc gives you your mouse back", 2500); if (!playing()) document.exitPointerLock(); }
      else if (wasLocked) { wasLocked = false; pause(); }
    });
    document.addEventListener("pointerlockerror", () => { if (playing()) hint.show("Click the game to aim with the mouse", 3000); });
    // browsers sometimes report one giant jump just as the mouse is grabbed; skip those so your view doesn't spin
    document.addEventListener("mousemove", e => { if (locked() && performance.now() - lockedAt > 150 && Math.hypot(e.movementX, e.movementY) < 300) look(e.movementX, e.movementY, 0.0024); });
    canvas.addEventListener("pointerdown", e => {
      e.preventDefault(); canvas.focus();
      if (!playing()) return;
      if (e.pointerType !== "mouse") { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); return; }
      if (locked()) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };   // until the mouse is grabbed, dragging turns you
      if (noLock) keys.fire = true; else grabMouse();
    });
    canvas.addEventListener("pointermove", e => { if (!drag || drag.id !== e.pointerId || locked()) return; look(e.clientX - drag.x, e.clientY - drag.y, 0.006); drag.x = e.clientX; drag.y = e.clientY; });
    ["pointerup", "pointercancel"].forEach(n => window.addEventListener(n, e => { if (drag && drag.id === e.pointerId) drag = null; }));
    window.addEventListener("mousedown", e => { if (open && locked()) { if (e.button === 2) keys.zoom = true; else if (e.button === 0) keys.fire = true; } });
    window.addEventListener("mouseup", e => { if (!open) return; if (e.button === 2) keys.zoom = false; else if (e.button === 0) keys.fire = false; });
    canvas.addEventListener("contextmenu", e => e.preventDefault());
    canvas.addEventListener("wheel", e => { if (playing()) { e.preventDefault(); take((GUNS.indexOf(you.gun) + (e.deltaY > 0 ? 1 : 2)) % 3); } }, { passive: false });
    Fun.holdButtons(overlay.querySelectorAll("[data-lzkey]"), keys, "lzkey");
    // the fire button is also a look-around pad, so one thumb can aim and fire
    const fireBtn = overlay.querySelector('[data-lzkey="fire"]');
    let thumb = null;
    fireBtn.addEventListener("pointerdown", e => { thumb = [e.clientX, e.clientY]; });
    fireBtn.addEventListener("pointermove", e => { if (!thumb || !keys.fire) return; look(e.clientX - thumb[0], e.clientY - thumb[1], 0.006); thumb = [e.clientX, e.clientY]; });
    const KEYS = { KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", KeyD: "right", ArrowLeft: "turnL", ArrowRight: "turnR", Space: "jump", KeyF: "fire", KeyZ: "zoom", KeyQ: "swap" };
    window.addEventListener("keydown", e => {
      if (!playing() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "KeyP") { pause(); return; }
      if (/^Digit[123]$/.test(e.code)) take(+e.code[5] - 1);
      const k = KEYS[e.code]; if (k) { e.preventDefault(); keys[k] = true; }
    });
    window.addEventListener("keyup", e => { const k = KEYS[e.code]; if (k) keys[k] = false; });
    window.addEventListener("blur", () => { Fun.release(keys); pause(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
    $("lzExit").addEventListener("click", () => Hub.leave());

    const loop = Fun.animate(dt => { if (!paused) { step(dt); showTop(); } draw(paused ? 0 : dt); });
    // for tests/laser-zone.mjs: lets a robot play your part, as fast as the computer can go
    window.__lz = {
      get towers(){ return towers; }, climb(b, t, dt){ const u = window.SplatMaps.climb(b, t) || [0, 0, false]; if (u[2]) jump(b); move(b, u[0], u[1], 4.3, dt); }, me, step, keys, places: PLACES, get state(){ return state; }, get you(){ return you; }, get bodies(){ return bodies; }, get targets(){ return targets; }, get points(){ return points; }, get grid(){ return grid; }, S, wayTo,
      start(opts, auto){ Object.assign(me, opts); start(); you.auto = !!auto; }, fireAt(x, y, z){ const e = eye(you); you.a = Math.atan2(x - e[0], z - e[2]); you.p = Math.atan2(y - e[1], Math.hypot(x - e[0], z - e[2])); fire(you); } };

    return {
      open(){
        open = true; Fun.screen(overlay, true); sound.refresh();
        if (!G) { panel.innerHTML = `<div class="game-panel-title">Laser Zone</div><div class="game-panel-text">This game needs 3D graphics (WebGL), and this browser doesn't have them switched on. Try another browser or a newer device.</div>`; return; }
        toMenu(); loop.open();
      },
      close(){ open = false; loop.close(); Fun.release(keys); stick.reset(); hint.hide(); if (locked()) document.exitPointerLock(); Fun.screen(overlay, false); }
    };
  }
})();
