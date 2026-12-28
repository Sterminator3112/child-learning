/* Rivals: like the Roblox game, but with paint. First choose what you play against:
     🤖 Bots      1v1 up to 5v5, robots fill both teams
     🎯 Targets   nobody shoots back! Hit as many pop-up targets as you can in 60 seconds. The middle is worth
                  50, the next ring 25 and the edge 10, gold targets count double. Watch out for the silly ones: homework monsters, alarm clocks and stinky socks! Every 5 hits in a row pay extra
   Against bots, pick your gear and a map, and splat the other team. When everyone on a team is splatted, the other team wins the
   round. First to 5 rounds wins the match, and wins pay 🔑 keys that unlock more gear and outfits.
   You see it through your own eyes. When you're splatted you watch your teammates until the next round.
   The maps are in maps.js, the 3D drawing is in paint3d.js and what things are made of is in materials.js. Progress is in store.splatDuels. */
(function(){
  "use strict";
  const store = Hub.store;
  const saved = store.splatDuels || {};
  const START = { keys: 0, wins: 0, splats: 0, bigWins: 0, bossWins: 0, own: {}, main: "blaster", side: "sword", toss: "bomb", outfit: "classic", size: 1, level: 0, map: "random", mode: "bots", best: [0, 0, 0] };
  const me = store.splatDuels = Object.assign({}, START, saved);

  /* ---------------- the gear ----------------
     dmg: how much health one hit takes (everyone has 200). every: seconds between shots. spread: how wobbly.
     drop: how fast it falls. splash: how far the paint bursts. slow: heavy gear makes you walk slower. price: in keys, 0 is yours from the start */
  const MAINS = [
    { id: "blaster", icon: "🔫", name: "Paint Blaster", text: "Fast and steady. Hold to keep firing.", price: 0, dmg: 9, every: 0.11, mag: 28, reload: 1.3, speed: 52, spread: 0.018, range: 11 },
    { id: "bow", icon: "🏹", name: "Star Bow", text: "One strong arrow at a time. Aim for the head!", price: 0, dmg: 48, every: 0.75, mag: 6, reload: 1.4, speed: 46, drop: 7, spread: 0.004, range: 15 },
    { id: "scatter", icon: "💦", name: "Splash Scatter", text: "Eight drops at once. Super strong up close.", price: 4, dmg: 9, every: 0.8, mag: 5, reload: 1.5, speed: 44, spread: 0.08, pellets: 8, life: 0.38, range: 5 },
    { id: "bubble", icon: "🫧", name: "Bubble Launcher", text: "Bubbles that burst. Shoot the floor to bounce yourself up!", price: 6, dmg: 46, every: 0.8, mag: 4, reload: 1.6, speed: 24, drop: 7, spread: 0.01, splash: 2.7, hop: 10, range: 9 },
    { id: "zoomer", icon: "🔭", name: "Zoomer", text: "Slow but mighty from far away. Right-click or Z zooms in.", price: 8, dmg: 70, every: 1.2, mag: 4, reload: 1.8, speed: 130, spread: 0.002, zoom: 26, range: 19 },
    { id: "revolver", icon: "🤠", name: "Revolver", text: "Six big shots, cowboy style.", price: 4, dmg: 42, every: 0.38, mag: 6, reload: 1.4, speed: 85, spread: 0.008, range: 12 },
    { id: "assault", icon: "🎖️", name: "Assault Rifle", text: "Hits harder and further than the Paint Blaster.", price: 5, dmg: 14, every: 0.12, mag: 30, reload: 1.6, speed: 75, spread: 0.014, range: 14 },
    { id: "crossbow", icon: "📌", name: "Crossbow", text: "One heavy bolt, then you load the next.", price: 7, dmg: 90, every: 0.3, mag: 1, reload: 1.15, speed: 64, drop: 4, spread: 0.002, range: 16 },
    { id: "minigun", icon: "🌀", name: "Minigun", text: "90 drops of paint, super fast! It's heavy, so you walk slower.", price: 10, dmg: 8, every: 0.06, mag: 90, reload: 3, speed: 60, spread: 0.045, range: 10, slow: 0.72 },
    { id: "sniper", icon: "🎯", name: "Sniper Rifle", text: "The biggest zoom. One shot to the head splats anyone but the boss.", price: 12, dmg: 135, every: 1.6, mag: 3, reload: 2.2, speed: 180, spread: 0.001, zoom: 15, range: 26, slow: 0.9 },
    { id: "rocket", icon: "🚀", name: "Rocket Launcher", text: "One huge paint rocket. Fire it at your feet for a rocket jump!", price: 12, dmg: 95, every: 0.5, mag: 1, reload: 1.8, speed: 32, spread: 0.004, splash: 3.8, hop: 12, range: 13, slow: 0.85 }
  ];
  const SIDES = [
    { id: "sword", icon: "🗡️", name: "Foam Sword", text: "A quick swing for when they get too close.", price: 0, dmg: 40, every: 0.42, reach: 2.9, push: 4 },
    { id: "gloves", icon: "🥊", name: "Spring Gloves", text: "Very fast little punches.", price: 3, dmg: 19, every: 0.19, reach: 2.4, push: 3 },
    { id: "hammer", icon: "🔨", name: "Squeaky Hammer", text: "Slow, but sends rivals flying.", price: 5, dmg: 72, every: 0.95, reach: 3.1, push: 13 },
    { id: "katana", icon: "⚔️", name: "Katana", text: "Every swing zooms you forwards. Ninja time!", price: 6, dmg: 52, every: 0.5, reach: 3.2, push: 3, dash: 8 },
    { id: "scythe", icon: "🌙", name: "Scythe", text: "A giant sweep that hits everybody around you.", price: 7, dmg: 60, every: 0.8, reach: 3.7, push: 6, wide: 1.8 },
    { id: "chainsaw", icon: "🪚", name: "Chainsaw", text: "Hold it on a rival. BRRRRR, paint everywhere!", price: 9, dmg: 13, every: 0.09, reach: 2.6, push: 0.4, slow: 0.95, saw: true },
    { id: "shield", icon: "🛡️", name: "Riot Shield", text: "Stops nearly all paint coming from the front. Fire to bash.", price: 8, dmg: 30, every: 0.6, reach: 2.5, push: 11, slow: 0.8, block: 0.12 }
  ];
  const TOSSES = [
    { id: "bomb", icon: "💣", name: "Splat Bomb", text: "Throw it round corners. Big burst of paint.", price: 0, dmg: 65, splash: 4, wait: 9, speed: 17, drop: 16 },
    { id: "freeze", icon: "🧊", name: "Freeze Ball", text: "Rivals near it move in slow motion.", price: 3, dmg: 15, splash: 4.5, wait: 9, speed: 18, drop: 16, freeze: 2.6 },
    { id: "juice", icon: "🧃", name: "Power Juice", text: "Drink it to get 80 health back.", price: 4, heal: 80, wait: 14 },
    { id: "smoke", icon: "🌫️", name: "Smoke Ball", text: "A big cloud. Robots can't see through it!", price: 4, splash: 3.6, wait: 13, speed: 17, drop: 16, smoke: 7 },
    { id: "molotov", icon: "🔥", name: "Molotov", text: "Leaves a puddle of hot paint that burns rivals who stand in it.", price: 6, dmg: 20, splash: 3.2, wait: 11, speed: 17, drop: 16, burn: 5 },
    { id: "medkit", icon: "🩹", name: "Medkit", text: "Gives 120 health back to you and to teammates near you.", price: 8, heal: 120, team: 7, wait: 20 }
  ];
  const OUTFITS = [
    { id: "classic", icon: "🙂", name: "Classic", price: 0, skin: "#ffd9a8", pants: "#2c3e66", hat: "hair", hatCol: "#5a3a22" },
    { id: "cap", icon: "🧢", name: "Skater", price: 2, skin: "#d9a066", pants: "#4b4b55", hat: "cap", hatCol: "#e8484d" },
    { id: "bunny", icon: "🐰", name: "Bunny", price: 3, skin: "#fff3f6", pants: "#f5a3c0", hat: "ears", hatCol: "#fff3f6" },
    { id: "frog", icon: "🐸", name: "Frog", price: 4, skin: "#7ed957", pants: "#3f8f3a", hat: "eyes", hatCol: "#7ed957" },
    { id: "ninja", icon: "🥷", name: "Ninja", price: 6, skin: "#33364a", pants: "#22242f", hat: "band", hatCol: "#e8484d" },
    { id: "royal", icon: "👑", name: "Royal", price: 10, skin: "#ffd9a8", pants: "#6c3fc0", hat: "crown", hatCol: "#ffcf33" }
  ];
  // how clever the robots are. react: seconds before they fire, miss: how badly they aim, busy: how much of the time they fire
  const BRAINS = [
    { react: 0.95, miss: 0.14, busy: 0.4, dmg: 0.5, speed: 4.3, turn: 3, toss: 0.1 },
    { react: 0.55, miss: 0.075, busy: 0.6, dmg: 0.75, speed: 5.2, turn: 5, toss: 0.25 },
    { react: 0.3, miss: 0.04, busy: 0.8, dmg: 1, speed: 6, turn: 8, toss: 0.4 }
  ];
  const LEVELS = [
    { name: "Easy", icon: "🟢", foe: 0, mate: 1, keys: 2 }, { name: "Medium", icon: "🟡", foe: 1, mate: 1, keys: 3 },
    { name: "Hard", icon: "🔴", foe: 2, mate: 2, keys: 5 }, { name: "Big Boss", icon: "👹", foe: 1, mate: 1, keys: 7, boss: true }
  ];
  // Targets mode: how many are up at once, how big, how long they stay, how many of them slide about, how fast, and points for each 🔑
  const RANGES = [
    { up: 7, r: 0.62, stay: 9, movers: 0.15, speed: 1.2, key: 250 }, { up: 6, r: 0.5, stay: 6, movers: 0.4, speed: 2, key: 220 }, { up: 6, r: 0.38, stay: 4, movers: 0.6, speed: 3, key: 180 }
  ];
  const TARGET_TIME = 60, MIDDLE = window.SplatPeople.MIDDLE;   // MIDDLE: how high the bullseye is
  const NAMES = ["Bolt", "Pixel", "Gizmo", "Nacho", "Waffles", "Zappy", "Noodle", "Sprocket", "Beep", "Pickle", "Turbo", "Biscuit"];
  const TEAM = [{ name: "Blue", col: "#2f8bff" }, { name: "Orange", col: "#ff7a1a" }];
  const TO_WIN = 5, HEALTH = 200, ROUND_TIME = 120, GRAVITY = 22, JUMP = 7.9, STEP = 0.35, W = 960, H = 540;

  const pickFrom = (list, id) => list.find(q => q.id === id) || list[0];
  const owns = g => !g.price || !!me.own[g.id];
  const any = list => list[Math.floor(Math.random() * list.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const turnTo = (a, b) => ((a - b) % 6.28319 + 9.42478) % 6.28319 - 3.14159;   // how far to turn from b to a

  Hub.register({
    id: "splat-duels", section: "games", title: "Rivals", icon: "🎯",
    blurb: "A paint shooter seen through your own eyes. Battle bots from 1v1 to 5v5, or shoot at targets!",
    stat: () => me.wins ? "Wins: " + me.wins : "",
    badges: [
      { id: "splatwin", icon: "🎯", name: "Splat Star", desc: "Win a match in Rivals", test: () => me.wins >= 1 },
      { id: "splatteam", icon: "🤝", name: "Team Captain", desc: "Win a 5v5 match in Rivals", test: () => me.bigWins >= 1 },
      { id: "splataim", icon: "🎯", name: "Sharp Shooter", desc: "Score 1000 points at the targets in Rivals", test: () => Math.max(...me.best) >= 1000 },
      { id: "splatboss", icon: "👹", name: "Boss Splatter", desc: "Beat the Big Boss in Rivals", test: () => me.bossWins >= 1 }
    ],
    mount
  });

  function mount(host){
    host.innerHTML = `
    <section class="game-screen" id="sdOverlay" hidden aria-label="Rivals">
      <div class="game-box">
        <div class="game-hud">
          <h2>🎯 Rivals</h2>
          <span class="mono game-stat" id="sdScore">🔵 0 – 0 🟠</span>
          <span class="mono game-stat" id="sdTime">⏱ 120</span>
          <span class="mono game-stat" id="sdKeys">🔑 0</span>
          <button class="btn ghost small" id="sdExit" type="button">✕ Exit</button>
        </div>
        <div class="game-stage" id="sdStage">
          <canvas id="sdCanvas" width="960" height="540"></canvas>
          <canvas id="sdHud" width="960" height="540" aria-hidden="true"></canvas>
          <div class="game-panel sd-panel" id="sdPanel"></div>
        </div>
        <div class="game-help">Click the game to aim with the mouse · W A S D move · Space jump · Shift slide · click or F fire · 1 2 or Q swap gear · E or G throw · R reload · Z zoom · ← → turn · P pause</div>
        <div class="game-touch">
          <button class="btn" data-sdkey="fire" type="button" aria-label="Fire. Drag on it to aim">💥</button>
          <button class="btn ghost" data-sdkey="jump" type="button" aria-label="Jump">⤴️</button>
          <button class="btn ghost" data-sdkey="slide" type="button" aria-label="Slide">💨</button>
          <button class="btn ghost" data-sdkey="toss" type="button" aria-label="Throw">💣</button>
          <button class="btn ghost" data-sdkey="swap" type="button" aria-label="Swap gear">🔁</button>
        </div>
      </div>
    </section>`;
    const $ = id => document.getElementById(id);
    const overlay = $("sdOverlay"), canvas = $("sdCanvas"), hudCanvas = $("sdHud"), ctx = hudCanvas.getContext("2d"), panel = $("sdPanel"), stage = $("sdStage");
    const scoreEl = $("sdScore"), timeEl = $("sdTime"), keysEl = $("sdKeys");
    const G = window.SplatGL(canvas);
    const sound = Fun.soundButton($("sdExit")), hint = Fun.hint(stage), stick = Fun.joystick(stage), fx = Fun.pops();
    const keys = { left: false, right: false, up: false, down: false, turnL: false, turnR: false, fire: false, jump: false, slide: false, toss: false, swap: false, zoom: false, reload: false };

    let open = false, state = "menu", paused = false, clock = 0, timer = 0, roundT = 0, swapHeld = false, fireHeld = false;
    let S = 14, boxes = [], towers = [], mapNow = null, grid = new Uint8Array(0);
    let bodies = [], you = null, shots = [], paint = [], bits = [], fires = [], clouds = [], falling = [], feed = [], score = [0, 0], watching = 0, lastPrize = 0;
    let points = 0, streak = 0, bestStreak = 0, fired = 0, hits = 0, record = false, handLight = 1;
    const aiming = () => me.mode === "targets";
    let hurt = 0, hurtFrom = 0, hitMark = 0, scale = 0, hudScale = 0;
    const cam = { x: 0, y: 2, z: 0, a: 0, p: 0, fov: 72 };

    /* ---------------- the map ---------------- */
    function loadMap(id, size){
      const m = id === "random" ? any(SplatMaps.list) : pickFrom(SplatMaps.list, id);
      S = 25 + 3 * size; mapNow = m; boxes = SplatMaps.build(m.id, S);
      towers = SplatMaps.lookouts(boxes, S, m.theme); towers.forEach(t => boxes.push(...t.boxes));   // high ground for both teams
      boxes.forEach(b => { b.x0 = b.x - b.w / 2; b.x1 = b.x + b.w / 2; b.z0 = b.z - b.d / 2; b.z1 = b.z + b.d / 2; });
      // the robots' map: squares of 1 × 1 that are either free (0) or blocked (1)
      grid = new Uint8Array(4 * S * S);
      for (let i = 0; i < 2 * S; i++) for (let j = 0; j < 2 * S; j++) {
        const x = i - S + 0.5, z = j - S + 0.5;
        if (boxes.some(b => x > b.x0 - 0.5 && x < b.x1 + 0.5 && z > b.z0 - 0.5 && z < b.z1 + 0.5)) grid[i * 2 * S + j] = 1;
      }
      paint = []; shots = []; bits = []; fires = []; clouds = []; falling = [];
      if (G) G.world(boxes, S, m.theme, SplatMaps.marks(m.id, S));
    }
    // how far along a line (0 to 1) it hits a box, or 2 for a miss; n gets the side that was hit
    function hitBox(p, d, x0, x1, y0, y1, z0, z1, n){
      let t0 = 0, t1 = 1, axis = -1;
      const lo = [x0, y0, z0], hi = [x1, y1, z1];
      for (let i = 0; i < 3; i++) {
        if (Math.abs(d[i]) < 1e-9) { if (p[i] < lo[i] || p[i] > hi[i]) return 2; continue; }
        let a = (lo[i] - p[i]) / d[i], b = (hi[i] - p[i]) / d[i];
        if (a > b) [a, b] = [b, a];
        if (a > t0) { t0 = a; axis = i; }
        t1 = Math.min(t1, b);
        if (t0 > t1) return 2;
      }
      if (n) { n[0] = n[1] = n[2] = 0; if (axis >= 0) n[axis] = d[axis] > 0 ? -1 : 1; else n[1] = 1; }
      return t0;
    }
    function canSee(ax, ay, az, bx, by, bz){
      const p = [ax, ay, az], d = [bx - ax, by - ay, bz - az];
      return !boxes.some(b => hitBox(p, d, b.x0, b.x1, 0, b.h, b.z0, b.z1) <= 1);
    }
    // the same, but smoke is in the way too
    function clearView(ax, ay, az, bx, by, bz){
      const dx = bx - ax, dy = by - ay, dz = bz - az, len = dx * dx + dy * dy + dz * dz || 1;
      for (const c of clouds) {
        const t = clamp(((c.x - ax) * dx + (c.y - ay) * dy + (c.z - az) * dz) / len, 0, 1);
        if (Math.hypot(ax + dx * t - c.x, ay + dy * t - c.y, az + dz * t - c.z) < c.r * 0.85) return false;
      }
      return canSee(ax, ay, az, bx, by, bz);
    }
    const cellOf = v => clamp(Math.floor(v + S), 0, 2 * S - 1);
    // the way to walk: spread out from the goal over the free squares, then step to the neighbour that's nearest to it
    function wayTo(b, gx, gz){
      const N = 2 * S, far = new Int16Array(N * N).fill(-1), queue = [];
      let gi = cellOf(gx), gj = cellOf(gz);
      if (grid[gi * N + gj]) {
        let best = 1e9, bi = gi, bj = gj;
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!grid[i * N + j]) { const q = (i - gi) ** 2 + (j - gj) ** 2; if (q < best) { best = q; bi = i; bj = j; } }
        gi = bi; gj = bj;
      }
      far[gi * N + gj] = 0; queue.push(gi * N + gj);
      for (let q = 0; q < queue.length; q++) {
        const c = queue[q], i = Math.floor(c / N), j = c % N;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + di, e = j + dj;
          if (a < 0 || e < 0 || a >= N || e >= N || grid[a * N + e] || far[a * N + e] >= 0) continue;
          far[a * N + e] = far[c] + 1; queue.push(a * N + e);
        }
      }
      const i = cellOf(b.x), j = cellOf(b.z);
      let best = far[i * N + j] < 0 ? 1e9 : far[i * N + j], to = null;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        const a = i + di, e = j + dj;
        if (a < 0 || e < 0 || a >= N || e >= N || far[a * N + e] < 0) continue;
        if (di && dj && !grid[i * N + j] && (grid[a * N + j] || grid[i * N + e])) continue;   // don't cut corners
        const f = far[a * N + e] - (di && dj ? 0.5 : 0);
        if (f < best) { best = f; to = [a - S + 0.5, e - S + 0.5]; }
      }
      if (!to && grid[i * N + j]) {   // up on something big: hop off on the nearest side
        let near = 1e9;
        for (let a = 0; a < N; a++) for (let e = 0; e < N; e++) if (far[a * N + e] >= 0) { const f = (a - i) ** 2 + (e - j) ** 2; if (f < near) { near = f; to = [a - S + 0.5, e - S + 0.5]; } }
      }
      return to;
    }

    /* ---------------- the players ---------------- */
    function makeBody(team, slot, name){
      const L = LEVELS[me.level], brain = BRAINS[team ? L.foe : L.mate], boss = !!(team && L.boss && slot === 0);
      const b = { team, slot, name, brain, boss, size: boss ? 1.4 : 1, r: boss ? 0.6 : 0.42, max: boss ? 380 : HEALTH, speed: brain.speed,
        main: any(MAINS), side: any(SIDES), toss: any(TOSSES), look: any(OUTFITS), splats: 0, walk: 0 };
      if (boss) { b.look = OUTFITS[5]; b.main = MAINS[3]; b.brain = { ...BRAINS[2], react: 0.45, miss: 0.06 }; b.speed = 4.8; }
      return b;
    }
    function resetBody(b){
      const n = me.size, home = b.team ? 1 : -1;
      Object.assign(b, { x: (b.slot - (n - 1) / 2) * 2.4 * -home, y: 0, z: home * (S - 2), vx: 0, vy: 0, vz: 0, a: b.team ? Math.PI : 0, p: 0, hp: b.max, dead: false, ground: true,
        ammo: b.main.mag, cd: 0, reload: 0, tossCd: b === you ? 0 : 3 + Math.random() * 6, using: "main", slide: 0, slideCd: 0, frozen: 0, kick: 0, swing: 0, eye: 1.62,
        think: Math.random() * 0.3, seen: 0, sees: false, target: null, way: null, side1: Math.random() < 0.5 ? 1 : -1, sideT: 0, burst: 0, firing: false, ex: 0, ey: 0, errT: 0 });
    }
    const tall = b => b.dummy ? MIDDLE / 0.62 : (b.slide > 0 ? 1.15 : 1.85) * b.size;
    const rivals = b => bodies.filter(q => q.team !== b.team && !q.dead);
    const gearOf = b => b.using === "main" ? b.main : b.side;

    function floorUnder(b, from){
      let y = 0;
      for (const q of boxes) if (q.h > y && q.h <= from + STEP && b.x > q.x0 - b.r * 0.7 && b.x < q.x1 + b.r * 0.7 && b.z > q.z0 - b.r * 0.7 && b.z < q.z1 + b.r * 0.7) y = q.h;
      return y;
    }
    function move(b, wx, wz, dt){
      const len = Math.hypot(wx, wz) || 1, slow = (b.frozen > 0 ? 0.35 : 1) * (gearOf(b).slow || 1), top = b.speed * slow;
      b.slideCd -= dt; b.frozen = Math.max(0, b.frozen - dt);
      if (b.slide > 0) { b.slide -= dt; const k = Math.exp(-dt * 0.9); b.vx *= k; b.vz *= k; }
      else {
        const grip = 1 - Math.exp(-dt * (b.ground ? 12 : 2.6));   // you keep your speed in the air, so slide-jumps fly far
        b.vx += (wx / len * top * (wx || wz ? 1 : 0) - b.vx) * grip; b.vz += (wz / len * top * (wx || wz ? 1 : 0) - b.vz) * grip;
      }
      const before = b.y;
      b.vy -= GRAVITY * dt;
      b.x += b.vx * dt; b.z += b.vz * dt;
      for (const q of boxes) {
        if (q.h <= b.y + STEP) continue;
        const nx = clamp(b.x, q.x0, q.x1), nz = clamp(b.z, q.z0, q.z1), dx = b.x - nx, dz = b.z - nz, d = Math.hypot(dx, dz);
        if (d >= b.r) continue;
        if (d > 1e-6) { b.x = nx + dx / d * b.r; b.z = nz + dz / d * b.r; }
        else {   // right inside a box: out by the shortest way
          const out = [[b.x - q.x0, -1, 0], [q.x1 - b.x, 1, 0], [b.z - q.z0, 0, -1], [q.z1 - b.z, 0, 1]].sort((m, n) => m[0] - n[0])[0];
          b.x += out[1] * (out[0] + b.r); b.z += out[2] * (out[0] + b.r);
        }
      }
      b.x = clamp(b.x, -S + b.r, S - b.r); b.z = clamp(b.z, -S + b.r, S - b.r);
      b.y += b.vy * dt;
      const f = floorUnder(b, before);
      b.ground = false;
      if (b.y <= f && b.vy <= 0) { b.y = f; b.vy = 0; b.ground = true; }
      b.walk += Math.hypot(b.vx, b.vz) * dt * 1.7;
      b.eye += ((b.slide > 0 ? 0.85 : 1.62) - b.eye) * Math.min(1, dt * 14);
      b.cd -= dt; b.tossCd -= dt; b.kick = Math.max(0, b.kick - dt * 7); b.swing = Math.max(0, b.swing - dt * 3.5);
      if (b.reload > 0) { b.reload -= dt; if (b.reload <= 0) { b.ammo = b.main.mag; if (b === you) Fun.sfx.ding(); } }
    }
    function jump(b){ if (b.ground) { b.vy = JUMP * (b.frozen > 0 ? 0.6 : 1); b.ground = false; b.slide = 0; if (b === you) Fun.sfx.boing(); } }
    function slide(b, wx, wz){
      if (b.slideCd > 0 || b.frozen > 0) return;
      const len = Math.hypot(wx, wz), x = len ? wx / len : Math.sin(b.a), z = len ? wz / len : Math.cos(b.a);
      b.vx = x * 12; b.vz = z * 12; b.slide = 0.5; b.slideCd = 1.3;
      if (b === you) Fun.sfx.whoosh();
    }

    /* ---------------- blasting, swinging and throwing ---------------- */
    const eyeOf = b => [b.x, b.y + b.eye * b.size, b.z];
    // which way to point so a shot lands on t, allowing for its falling and for t walking
    function aimAt(b, t, gun, lead){
      const e = eyeOf(b), d0 = Math.hypot(t.x - b.x, t.z - b.z), time = gun.speed ? d0 / gun.speed : 0;
      const dx = t.x + t.vx * time * lead - e[0], dz = t.z + t.vz * time * lead - e[2], d = Math.hypot(dx, dz) || 0.01;
      const dy = t.y + tall(t) * 0.62 - e[1] + 0.5 * (gun.drop || 0) * time * time;
      return { a: Math.atan2(dx, dz), p: Math.atan2(dy, d), d };
    }
    // a little help for keyboards and thumbs: if a rival is nearly in the middle, the shot goes to them
    function helped(b, gun){
      if (b !== you || locked()) return { a: b.a, p: b.p };
      let best = 0.2, dir = { a: b.a, p: b.p };
      rivals(b).forEach(t => {
        const q = aimAt(b, t, gun, 0.8), off = Math.abs(turnTo(q.a, b.a)), e = eyeOf(b);
        if (off < best && clearView(...e, t.x, t.y + 1.1, t.z)) { best = off; dir = q; }
      });
      return dir;
    }
    function launch(b, gun, a, p, thrown){
      const e = eyeOf(b), cp = Math.cos(p), f = [Math.sin(a) * cp, Math.sin(p), Math.cos(a) * cp];
      // it really flies from your eye, but it's drawn coming out of the blaster and slides into line
      const side = 0.28 * b.size;
      shots.push({ p: e, v: f.map(q => q * gun.speed), gun, b, thrown, t: 0, life: gun.life || 2.5, off: [Math.cos(b.a) * side, -0.22, -Math.sin(b.a) * side], a, pitch: p });
    }
    const loud = b => b === you || (you && !you.dead && Math.hypot(b.x - you.x, b.z - you.z) < 9);
    function fire(b){
      if (b.cd > 0 || b.dead) return;
      const gun = gearOf(b);
      if (b.using === "side") {
        b.cd = gun.every; b.swing = 1;
        if (loud(b)) (gun.saw ? Fun.sfx.honk : Fun.sfx.whoosh)();
        if (gun.dash) { b.vx += Math.sin(b.a) * gun.dash; b.vz += Math.cos(b.a) * gun.dash; }
        const e = eyeOf(b);
        rivals(b).forEach(t => {
          const d = Math.hypot(t.x - b.x, t.z - b.z), off = Math.abs(turnTo(Math.atan2(t.x - b.x, t.z - b.z), b.a));
          if (d > gun.reach + t.r - 0.4 || off > (gun.wide || 0.9) && d > 0.8 || Math.abs(t.y - b.y) > 2.4 || !canSee(...e, t.x, t.y + 1, t.z)) return;
          const k = 1 / (d || 1);
          t.vx += (t.x - b.x) * k * gun.push; t.vz += (t.z - b.z) * k * gun.push; t.vy = Math.max(t.vy, gun.push * 0.35); t.slide = 0;
          harm(t, gun.dmg, b, [t.x, t.y + 1.2, t.z], false, gun.icon);
        });
        return;
      }
      if (b.reload > 0) return;
      if (b.ammo <= 0) { reload(b); return; }
      b.cd = gun.every; b.ammo--; b.kick = 1; if (b === you) fired++;
      const dir = helped(b, gun), zoomed = b === you && keys.zoom ? 0.4 : 1;
      for (let i = 0; i < (gun.pellets || 1); i++) {
        const s = gun.spread * zoomed * Math.sqrt(Math.random()), w = Math.random() * 6.283;
        launch(b, gun, dir.a + Math.cos(w) * s, dir.p + Math.sin(w) * s);
      }
      if (loud(b)) (gun.zoom ? Fun.sfx.zap : gun.id === "rocket" ? Fun.sfx.whoosh : gun.id === "bow" || gun.id === "crossbow" ? Fun.sfx.thunk : gun.id === "scatter" ? Fun.sfx.splash : Fun.sfx.pop)();
      if (b.ammo <= 0) reload(b);
    }
    function reload(b){ if (b.reload <= 0 && b.ammo < b.main.mag) { b.reload = b.main.reload; if (b === you) Fun.sfx.beep(); } }
    function toss(b, a, p){
      const g = b.toss;
      if (b.tossCd > 0 || b.dead || (g.heal && b.hp >= b.max)) return;
      b.tossCd = g.wait;
      if (g.heal) {
        bodies.forEach(t => {
          if (t !== b && !(g.team && t.team === b.team && !t.dead && Math.hypot(t.x - b.x, t.z - b.z) < g.team)) return;
          t.hp = Math.min(t.max, t.hp + g.heal); spray(t.x, t.y + 1.2, t.z, "#7dff9a", 10, 4);
          if (t === you) { Fun.sfx.tada(); word(t, `+${g.heal}!`, "#7dff9a"); }
        });
        return;
      }
      launch(b, g, a, p, true);
      if (loud(b)) Fun.sfx.whoosh();
    }
    const word = (b, text, colour, size) => { const q = G && G.at(b.x, b.y + tall(b) + 0.4, b.z, W, H); if (b === you) fx.pop(text, W / 2, H * 0.68, colour, size || 30); else if (q) fx.pop(text, q[0], q[1], colour, size || 24); };

    function splatAt(x, y, z, n, size, col){
      const most = Fun.quality() === "low" ? 50 : 130, k = 0.015 + Math.random() * 0.02;
      paint.push({ x: x + n[0] * k, y: y + n[1] * k, z: z + n[2] * k, n: n.slice(), size, col, edge: Array.from({ length: 11 }, () => 0.55 + Math.random() * 0.6) });
      if (paint.length > most) paint.shift();
    }
    function spray(x, y, z, col, n, speed){
      if (Fun.quality() === "low") n = Math.ceil(n / 3);
      for (let i = 0; i < n && bits.length < 160; i++) bits.push({ x, y, z, vx: (Math.random() - 0.5) * speed, vy: Math.random() * speed * 0.8, vz: (Math.random() - 0.5) * speed, t: 0.4 + Math.random() * 0.5, col });
    }
    function harm(t, dmg, from, at, head, icon){
      if (t.dead || state !== "play") return;
      if (t.dummy) { knock(t, at); return; }
      dmg *= from === you ? 1 : from.brain.dmg;
      // a riot shield held up stops nearly everything that comes from in front
      const guard = t.using === "side" && t.side.block, front = Math.abs(turnTo(Math.atan2(from.x - t.x, from.z - t.z), t.a)) < 1.1;
      if (guard && front && icon !== "🔥") { dmg *= guard; if (from === you || t === you) { word(t, "BLOCKED!", "#bfe3ff", 22); Fun.sfx.thunk(); } }
      t.hp -= dmg;
      const col = TEAM[from.team].col;
      spray(at[0], at[1], at[2], col, 5, 4);
      if (from === you) { hitMark = 0.15; word(t, (head ? "HEAD! " : "") + Math.round(dmg), head ? "#ffe14d" : "#ffffff", head ? 28 : 21); Fun.sfx.ding(); }
      if (t === you) { hurt = 0.7; hurtFrom = Math.atan2(from.x - t.x, from.z - t.z); Fun.sfx.bonk(); }
      if (t.hp > 0) { if (t !== you && !t.target) t.target = from; return; }
      t.hp = 0; t.dead = true; from.splats++;
      spray(t.x, t.y + 1, t.z, col, 26, 9);
      splatAt(t.x, floorUnder(t, t.y), t.z, [0, 1, 0], 1.7, col);
      feed.unshift({ text: `${from.name} ${icon} ${t.name}`, col, t: 4 }); feed.length = Math.min(feed.length, 4);
      if (from === you) { me.splats++; word(t, any(["SPLAT!", "SPLOOSH!", "GOTCHA!", "PAINTED!"]), "#9dff7a", 38); Fun.sfx.splat(); }
      else if (t === you) { word(t, "SPLATTED!", "#ff9d9d", 42); Fun.sfx.wah(); watching = 0; }
      else if (loud(t)) Fun.sfx.splat();
    }
    function burst(s, x, y, z){
      const g = s.gun, col = g.freeze ? "#9fe8ff" : TEAM[s.b.team].col;
      if (g.smoke) { clouds.push({ x, y: floorUnder({ x, z, r: 0.1 }, y) + 1.4, z, r: g.splash, t: g.smoke }); Fun.sfx.whoosh(); return; }
      if (g.burn) fires.push({ x, y: floorUnder({ x, z, r: 0.1 }, y), z, r: g.splash, t: g.burn, tick: 0.4, b: s.b, g });
      spray(x, y, z, col, 18, 8); Fun.sfx.splat();
      splatAt(x, floorUnder({ x, z, r: 0.1 }, y), z, [0, 1, 0], g.splash * 0.55, col);
      bodies.forEach(t => {
        if (t.dead) return;
        const cy = t.y + tall(t) * 0.5, d = Math.hypot(t.x - x, (cy - y) * 0.8, t.z - z);
        if (d > g.splash) return;
        const k = 1 - d / g.splash * 0.6;
        if (t === s.b) { if (g.hop) { t.vy = Math.max(t.vy, g.hop * k); t.ground = false; } return; }   // your own bubble bounces you up
        if (t.team === s.b.team || !canSee(x, y + 0.15, z, t.x, cy, t.z)) return;
        if (g.freeze) { t.frozen = g.freeze; word(t, "FROZEN!", "#9fe8ff"); }
        t.vx += (t.x - x) * 2; t.vz += (t.z - z) * 2;
        harm(t, g.dmg * k, s.b, [t.x, cy, t.z], false, g.icon);
      });
    }
    // hot paint puddles hurt rivals twice a second; smoke just fades away
    function puddles(dt){
      clouds = clouds.filter(c => (c.t -= dt) > 0);
      fires = fires.filter(f => {
        f.t -= dt; f.tick -= dt;
        if (f.tick <= 0) { f.tick = 0.5; bodies.forEach(t => { if (!t.dead && t.team !== f.b.team && Math.abs(t.y - f.y) < 1.5 && Math.hypot(t.x - f.x, t.z - f.z) < f.r) harm(t, f.g.dmg, f.b, [t.x, t.y + 0.6, t.z], false, f.g.icon); }); }
        return f.t > 0;
      });
    }
    function moveShots(dt){
      shots = shots.filter(s => {
        s.t += dt; if (s.t > s.life) { if (s.gun.splash) burst(s, ...s.p); return false; }
        s.v[1] -= (s.gun.drop || 0) * dt;
        const d = s.v.map(q => q * dt), n = [0, 1, 0], keep = [0, 1, 0];
        let best = 1.5, who = null;
        for (const b of boxes) { const t = hitBox(s.p, d, b.x0, b.x1, 0, b.h, b.z0, b.z1, n); if (t < best) { best = t; keep.splice(0, 3, ...n); } }
        { const t = hitBox(s.p, d, -S - 1, S + 1, -1, 0, -S - 1, S + 1, n); if (t < best) { best = t; keep.splice(0, 3, 0, 1, 0); } }
        [[0, S, 1], [0, -S, -1], [2, S, 1], [2, -S, -1]].forEach(([i, lim, sg]) => { const t = (lim - s.p[i]) / d[i]; if (sg * d[i] > 0 && t >= 0 && t < best && s.p[1] < 4) { best = t; keep[0] = keep[1] = keep[2] = 0; keep[i] = -sg; } });
        for (const b of bodies) {
          if (b.dead || b.team === s.b.team) continue;
          if (b.dummy) { const t = hitTarget(s.p, d, b); if (t < best) { best = t; who = b; } continue; }
          const t = hitBox(s.p, d, b.x - b.r, b.x + b.r, b.y, b.y + tall(b), b.z - b.r, b.z + b.r);
          if (t < best) { best = t; who = b; }
        }
        if (best > 1) { s.p = s.p.map((q, i) => q + d[i]); return true; }
        const at = s.p.map((q, i) => q + d[i] * best);
        if (s.gun.splash) burst(s, ...at);
        else if (who && who.dummy) harm(who, 0, s.b, at, false, s.gun.icon);
        else if (who) { const head = at[1] > who.y + tall(who) * 0.76; harm(who, s.gun.dmg * (head ? 1.5 : 1), s.b, at, head, s.gun.icon); }
        else { if (s.b === you && !s.gun.pellets) streak = 0; splatAt(at[0], at[1], at[2], keep, 0.2 + Math.random() * 0.14 + (s.gun.dmg > 30 ? 0.18 : 0), TEAM[s.b.team].col); spray(...at, TEAM[s.b.team].col, 3, 3); }
        return false;
      });
      bits = bits.filter(b => { b.t -= dt; b.vy -= 16 * dt; b.x += b.vx * dt; b.y = Math.max(0.05, b.y + b.vy * dt); b.z += b.vz * dt; return b.t > 0; });
    }

    /* ---------------- how a robot plays ---------------- */
    function robot(b, dt){
      const K = b.brain, foes = rivals(b);
      b.think -= dt;
      if (b.think <= 0) {
        b.think = 0.25 + Math.random() * 0.2;
        const e = eyeOf(b);
        let best = 1e9; b.target = null; b.sees = false;
        foes.forEach(t => {
          const see = clearView(...e, t.x, t.y + tall(t) * 0.7, t.z);
          // near and in sight is best; everyone also has a favourite, so they don't all chase the same player
          const q = Math.hypot(t.x - b.x, t.z - b.z) * (see ? 1 : 2) + ((t.slot * 3 + b.slot * 5) % 7);
          if (q < best) { best = q; b.target = t; b.sees = see; }
        });
        b.tower = b.target && !b.sees ? SplatMaps.towerOf(towers, b.target) : null;   // somebody's up on a tower? Go up after them
        b.way = b.target && !b.sees ? b.tower ? wayTo(b, b.tower.steps[0][0], b.tower.steps[0][1]) : wayTo(b, b.target.x, b.target.z) : null;
      }
      const t = b.target;
      if (!t || t.dead) { b.seen = 0; b.think = Math.min(b.think, 0.1); move(b, 0, 0, dt); return; }
      b.seen = b.sees ? b.seen + dt : 0;
      const gun = gearOf(b), q = aimAt(b, t, gun, 0.7), away = Math.hypot(t.x - b.x, t.z - b.z);
      const hide = b.side.block && b.sees && b.reload > 0;   // a robot with a shield hides behind it while it reloads
      if (b.using === "main" ? away < 2.4 || hide : away > 4.5 && !hide) { b.using = b.using === "main" ? "side" : "main"; b.cd = Math.max(b.cd, 0.25); }
      b.errT -= dt;
      if (b.errT <= 0) { b.errT = 0.25 + Math.random() * 0.25; const m = K.miss * (1 + Math.hypot(t.vx, t.vz) * 0.06); b.ex = (Math.random() - 0.5) * 2 * m; b.ey = (Math.random() - 0.5) * m; }
      b.sideT -= dt; if (b.sideT <= 0) { b.sideT = 0.5 + Math.random() * 0.9; b.side1 = Math.random() < 0.2 ? 0 : -b.side1 || 1; }
      let wx = 0, wz = 0, face = q.a + b.ex;
      const up = b.tower && !b.sees && SplatMaps.climb(b, b.tower);
      if (b.sees) {
        // dance from side to side, and keep the distance the gear likes
        const like = b.using === "side" ? 0.8 : gun.range, go = away > like * 1.2 ? 1 : away < like * 0.6 ? -0.8 : 0, s = Math.sin(q.a), c = Math.cos(q.a);
        wx = s * go + c * b.side1 * 0.8; wz = c * go - s * b.side1 * 0.8;
        if (K.miss < 0.1 && Math.random() < dt * 0.35) jump(b);
        if (K.miss < 0.1 && Math.random() < dt * 0.2) slide(b, wx, wz);
      } else if (up) { [wx, wz] = up; face = Math.atan2(wx, wz); if (up[2]) jump(b); }
      else if (b.way) { wx = b.way[0] - b.x; wz = b.way[1] - b.z; face = Math.atan2(wx, wz); if (Math.hypot(wx, wz) < 0.25) b.think = 0; }
      const off = turnTo(face, b.a);
      b.a += clamp(off, -K.turn * dt, K.turn * dt);
      b.p += ((b.sees ? q.p + b.ey : 0) - b.p) * Math.min(1, dt * K.turn);
      move(b, wx, wz, dt);
      b.burst -= dt;
      if (b.burst <= 0) { b.firing = Math.random() < K.busy; b.burst = 0.35 + Math.random() * 0.6; }
      if (b.sees && b.seen > K.react && Math.abs(off) < 0.25 && (b.firing || b.using === "side" && Math.random() < K.busy * 0.1)) fire(b);
      if (!b.sees && b.ammo < b.main.mag * 0.5) reload(b);
      if (b.tossCd <= 0 && Math.random() < dt * K.toss * 2) {
        if (b.toss.heal) { if (b.hp < b.max * 0.5) toss(b); }
        else if (b.sees && b.seen > K.react && away > 5 && away < 14) { const g = aimAt(b, t, b.toss, 0.5); toss(b, g.a + b.ex, g.p); }
      }
    }

    /* ---------------- you ---------------- */
    const locked = () => document.pointerLockElement === canvas;
    function play(b, dt){
      Fun.stickKeys(stick, keys, { left: "left", right: "right", up: "up", down: "down" });
      b.a += ((keys.turnR ? 1 : 0) - (keys.turnL ? 1 : 0)) * 2.7 * dt;
      const f = (keys.up ? 1 : 0) - (keys.down ? 1 : 0), r = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), s = Math.sin(b.a), c = Math.cos(b.a);
      const wx = s * f + c * r, wz = c * f - s * r;
      if (keys.jump) jump(b);
      if (keys.slide) slide(b, wx, wz);
      if (keys.swap && !swapHeld) swapTo(b.using === "main" ? "side" : "main");
      swapHeld = keys.swap;
      if (keys.reload) reload(b);
      if (keys.toss) { const d = helped(b, b.toss); toss(b, d.a, b.toss.heal ? 0 : d.p + (locked() ? 0.12 : 0)); }
      move(b, wx, wz, dt);
      if (keys.fire) fire(b);
    }
    function swapTo(what){ if (you && !you.dead && you.using !== what) { you.using = what; you.cd = Math.max(you.cd, 0.2); you.kick = 1; Fun.sfx.pop(); } }

    /* ---------------- the targets ----------------
       A target is a "body" on the other team that doesn't walk or shoot, so all the gear works on it. */
    const freeAt = (x, z) => { const i = Math.floor(x + S), j = Math.floor(z + S); return i > 0 && j > 0 && i < 2 * S - 1 && j < 2 * S - 1 && !grid[i * 2 * S + j]; };
    function popUp(){
      const K = RANGES[Math.min(2, me.level)], e = eyeOf(you);
      for (let tries = 0; tries < 60; tries++) {
        // mostly in front of you, and always somewhere you can see it from where you stand
        const a = you.a + (Math.random() - 0.5) * (tries < 40 ? 2 : 6.28), d = 7 + Math.random() * 17;
        let x = you.x + Math.sin(a) * d, z = you.z + Math.cos(a) * d, y = 0, slides = Math.random() < K.movers;
        const box = boxes.find(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
        if (box) { if (box.h > 3.4 || box.x1 - box.x0 < 0.8 || box.z1 - box.z0 < 0.8) continue; x = box.x; z = box.z; y = box.h; slides = false; }   // up on a crate
        else if (!freeAt(x, z)) continue;
        if (Math.abs(x) > S - 1 || Math.abs(z) > S - 1 || !canSee(...e, x, y + MIDDLE, z) || bodies.some(b => b.dummy && Math.hypot(b.homeX - x, b.homeZ - z) < 2.6)) continue;
        const face = Math.atan2(you.x - x, you.z - z), sx = Math.cos(face), sz = -Math.sin(face), reach = 1.8;
        if (slides && [-2, -1, 1, 2].some(q => !freeAt(x + sx * reach * q / 2, z + sz * reach * q / 2))) slides = false;
        bodies.push({ dummy: true, team: 1, slot: 9, name: "Target", size: 1, r: K.r, max: 1, hp: 1, dead: false, x, y, z, homeX: x, homeZ: z, sx, sz, reach: slides ? reach : 0, speed: K.speed, vx: 0, vy: 0, vz: 0, slide: 0,
          a: face, p: 0, t: 0, stay: K.stay * (0.8 + Math.random() * 0.5), gold: Math.random() < 0.13, phase: Math.random() * 6.28 });
        const t = bodies[bodies.length - 1]; if (!t.gold && Math.random() < 0.6) t.silly = window.SplatPeople.silly();
        return;
      }
    }
    function moveTargets(dt){
      bodies.forEach(b => {
        if (!b.dummy) return;
        b.t += dt;
        const off = Math.sin(b.phase + b.t * b.speed / b.reach) * b.reach || 0;
        b.vx = (b.homeX + b.sx * off - b.x) / dt; b.vz = (b.homeZ + b.sz * off - b.z) / dt;
        b.x = b.homeX + b.sx * off; b.z = b.homeZ + b.sz * off;
        if (b.t > b.stay) { b.dead = true; b.gone = 0.3; falling.push(b); }
      });
      falling = falling.filter(b => (b.gone -= dt) > 0);
      bodies = bodies.filter(b => !b.dummy || !b.dead);
      if (bodies.length - 1 < RANGES[Math.min(2, me.level)].up) popUp();
    }
    // how far along a shot (0 to 1) it goes through a round target, or 2 for a miss
    function hitTarget(p, d, b){
      const nx = Math.sin(b.a), nz = Math.cos(b.a), go = d[0] * nx + d[2] * nz, t = Math.abs(go) < 1e-6 ? 2 : ((b.x - p[0]) * nx + (b.z - p[2]) * nz) / go;
      if (t < 0 || t > 1) return 2;
      return Math.hypot(p[0] + d[0] * t - b.x, p[1] + d[1] * t - b.y - MIDDLE, p[2] + d[2] * t - b.z) <= b.r + 0.04 ? t : 2;
    }
    function knock(b, at){
      const off = Math.hypot(at[0] - b.x, at[1] - b.y - MIDDLE, at[2] - b.z) / b.r, ring = off < 0.3 ? 50 : off < 0.65 ? 25 : 10;
      b.dead = true; b.gone = 0.45; falling.push(b);
      hits++; streak++; bestStreak = Math.max(bestStreak, streak);
      let got = ring * (b.gold ? 2 : 1);
      if (streak % 5 === 0) { got += 25; fx.pop(`${streak} in a row! +25`, W / 2, H * 0.24, "#9dff7a", 32); }
      points += got; hitMark = 0.15;
      word(b, (b.silly ? window.SplatPeople.SILLY[b.silly] + " " : ring === 50 ? "BULLSEYE! " : "") + "+" + ring * (b.gold ? 2 : 1), b.gold ? "#ffd84d" : ring === 50 ? "#ffe14d" : "#ffffff", ring === 50 ? 32 : 24);
      spray(at[0], at[1], at[2], TEAM[0].col, 12, 6);
      if (b.gold) Fun.sfx.coin(); else Fun.sfx.ding();
      if (ring === 50) Fun.sfx.splat();
    }
    function startTargets(){
      loadMap(me.map, 2); showYou();
      Object.assign(you, { side: pickFrom(SIDES, me.side), toss: pickFrom(TOSSES, me.toss), speed: 6.4, ammo: you.main.mag });
      feed = []; score = [0, 0]; lastPrize = 0; points = streak = bestStreak = fired = hits = 0; record = false;
      hidePanel(); Fun.release(keys); fx.clear(); paused = false; hurt = 0;
      state = "count"; timer = 3; roundT = TARGET_TIME;
      for (let i = 0; i < 4; i++) popUp();
      showHud();
    }
    function endTargets(){
      const i = Math.min(2, me.level);
      state = "over"; timer = 1.2; clock = 0; fx.clear(); shots = []; falling = []; bodies = [you];
      Object.assign(you, { x: 0, y: 0, z: -S + 2, a: 0, p: 0, vx: 0, vy: 0, vz: 0, slide: 0 });
      record = points > me.best[i]; if (record) me.best[i] = points;
      lastPrize = Math.min(5, Math.floor(points / RANGES[i].key)); me.keys += lastPrize;
      Hub.saveStore(); Hub.checkBadges();
      if (locked()) document.exitPointerLock();
      Fun.sfx.tada(); if (record && !Hub.lessMotion()) Hub.confettiBurst(stage);
      showHud();
    }

    /* ---------------- rounds and matches ---------------- */
    function startMatch(){
      if (aiming()) { startTargets(); return; }
      const L = LEVELS[me.level];
      loadMap(me.map, me.size);
      const names = NAMES.slice().sort(() => Math.random() - 0.5);
      bodies = []; score = [0, 0]; feed = []; lastPrize = 0;
      for (let team = 0; team < 2; team++) for (let i = 0; i < me.size; i++) bodies.push(makeBody(team, i, team && L.boss && !i ? "BIG BOSS" : names.pop()));
      you = bodies[0];
      Object.assign(you, { name: "You", main: pickFrom(MAINS, me.main), side: pickFrom(SIDES, me.side), toss: pickFrom(TOSSES, me.toss), look: pickFrom(OUTFITS, me.outfit), speed: 6.4 });
      hidePanel(); Fun.release(keys); fx.clear(); paused = false;
      newRound();
    }
    function newRound(){
      points = 0; bodies.forEach(resetBody); shots = []; bits = []; fires = []; clouds = []; hurt = 0; watching = 0;
      state = "count"; timer = 3; roundT = ROUND_TIME; showHud();
    }
    function endRound(){
      const left = [0, 1].map(t => bodies.filter(b => b.team === t).reduce((n, b) => n + b.hp / b.max, 0));
      const winner = Math.abs(left[0] - left[1]) < 0.001 ? -1 : left[0] > left[1] ? 0 : 1;
      if (winner >= 0) score[winner]++;
      state = "after"; timer = 2.6; bodies.forEach(b => { b.winner = winner === b.team; });
      fx.pop(winner < 0 ? "Draw! Again!" : winner ? "Orange wins the round" : "Blue wins the round!", W / 2, H * 0.3, winner < 0 ? "#ffffff" : TEAM[winner].col, 46);
      if (winner === 0) Fun.sfx.tada(); else Fun.sfx.nope();
      showHud();
    }
    function endMatch(){
      const won = score[0] >= TO_WIN, L = LEVELS[me.level];
      state = "over"; timer = 1.4; clock = 0; fx.clear();
      lastPrize = won ? L.keys + (me.size >= 3 ? 1 : 0) : 1;
      me.keys += lastPrize;
      if (won) { me.wins++; if (me.size === 5) me.bigWins++; if (L.boss) me.bossWins++; }
      Hub.saveStore(); Hub.checkBadges();
      // the winners line up at their end and dance
      const team = won ? 0 : 1, line = bodies.filter(b => b.team === team);
      bodies.forEach(b => { b.dead = b.team !== team; b.vx = b.vz = b.vy = 0; b.y = 0; b.slide = 0; });
      line.forEach((b, i) => { b.x = (i - (line.length - 1) / 2) * 1.7; b.z = -S + 2; b.a = 0; b.p = 0; });
      shots = []; if (document.exitPointerLock && locked()) document.exitPointerLock();
      if (won) { Fun.sfx.tada(); if (!Hub.lessMotion()) Hub.confettiBurst(stage); } else Fun.sfx.wah();
      showHud();
    }
    function step(dt){
      clock += dt; hurt = Math.max(0, hurt - dt); hitMark = Math.max(0, hitMark - dt);
      feed = feed.filter(f => (f.t -= dt) > 0);
      if (state === "menu") return;
      if (state === "over") {
        bodies.forEach(b => { if (!b.dead) { b.y = Math.abs(Math.sin(clock * 5 + b.slot)) * (Hub.lessMotion() ? 0 : 0.35); b.walk = clock * 6; } });
        if (timer > 0) { timer -= dt; if (timer <= 0) showPanel("over"); }
        return;
      }
      if (state === "count") {
        const n = Math.ceil(timer); timer -= dt;
        if (timer <= 0) { state = "play"; fx.pop(aiming() ? "GO!" : "SPLAT!", W / 2, H * 0.35, "#ffe14d", 60); Fun.sfx.honk(); }
        else if (Math.ceil(timer) !== n) Fun.sfx.beep();
        return;
      }
      if (state === "play") {
        roundT -= dt;
        if (aiming()) {
          if (you.auto) robot(you, dt); else play(you, dt);
          moveTargets(dt); moveShots(dt); puddles(dt);
          if (roundT <= 0) endTargets();
          return;
        }
        bodies.forEach(b => { if (!b.dead && state === "play") { if (b === you && !b.auto) play(b, dt); else robot(b, dt); } });
        // nobody stands inside anybody else
        for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i], b = bodies[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = a.r + b.r;
          if (a.dead || b.dead || d >= min || d < 1e-6 || Math.abs(a.y - b.y) > 1.5) continue;
          const k = (min - d) / 2 / d; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k;
        }
        moveShots(dt); puddles(dt);
        if (you.dead) { if (keys.fire && !fireHeld) watching++; fireHeld = keys.fire; }
        if (roundT <= 0 || [0, 1].some(t => bodies.every(b => b.team !== t || b.dead))) endRound();
        return;
      }
      moveShots(dt); timer -= dt;   // "after": a breather between rounds
      if (timer <= 0) { if (Math.max(...score) >= TO_WIN) endMatch(); else newRound(); }
    }

    /* ---------------- drawing ---------------- */
    // people, gear and targets are drawn by people.js, which Laser Zone uses too
    const P = window.SplatPeople(G), drawGear = P.gear, drawTarget = P.target, drawShade = P.shade, sliding = b => b.slide > 0;
    const drawBody = b => P.body(b, { col: TEAM[b.team].col, gear: gearOf(b).id, two: b.using === "main" && b.main.id !== "revolver", party: state === "over" });
    function setCamera(dt){
      let want = 72;
      if (state === "menu" || state === "over") {
        const n = state === "menu" || aiming() ? 1 : me.size, t = state === "menu" ? Math.sin(clock * 0.4) * 0.5 : 0;
        const back = 3.4 + n * 0.8;
        cam.x = Math.sin(t) * back; cam.z = -S + 2 + Math.cos(t) * back; cam.y = 1.7; cam.a = t + Math.PI; cam.p = -0.12;
      } else if (you.dead) {
        const mates = bodies.filter(b => b.team === 0 && !b.dead), b = mates.length ? mates[watching % mates.length] : null;
        if (b) {   // over a teammate's shoulder, but never behind a wall
          const k = dt ? Math.min(1, dt * 6) : 1; cam.a += turnTo(b.a, cam.a) * k; cam.p += (-0.2 - cam.p) * k;
          let back = 3.4; while (back > 0.6 && !canSee(b.x, b.y + 2.2, b.z, b.x - Math.sin(cam.a) * back, b.y + 2.6, b.z - Math.cos(cam.a) * back)) back -= 0.4;
          cam.x = clamp(b.x - Math.sin(cam.a) * back, -S + 0.2, S - 0.2); cam.z = clamp(b.z - Math.cos(cam.a) * back, -S + 0.2, S - 0.2); cam.y = b.y + 2.6;
        } else { cam.y += (4.5 - cam.y) * Math.min(1, dt * 2); cam.p += (-0.6 - cam.p) * Math.min(1, dt * 2); }
      } else {
        const e = eyeOf(you), bob = Hub.lessMotion() || !you.ground ? 0 : Math.sin(you.walk * 1.1) * 0.035 * Math.min(1, Math.hypot(you.vx, you.vz) / 5);
        cam.x = e[0]; cam.y = e[1] + bob; cam.z = e[2]; cam.a = you.a; cam.p = you.p;
        if (keys.zoom && you.using === "main") want = you.main.zoom || 52;
      }
      cam.fov += (want - cam.fov) * (dt ? Math.min(1, dt * 14) : 1);
    }
    function draw(dt){
      setCamera(dt);
      scale = Fun.fit(canvas, W, H, scale, 2);
      hudScale = Fun.fit(hudCanvas, W, H, hudScale, 2);
      const eyes = state !== "menu" && state !== "over" && !you.dead, low = Fun.quality() === "low";
      P.clock = clock;
      const M = G.begin(cam, W / H, low);
      G.stains(paint);
      falling.forEach(b => drawTarget(b, Math.max(0, b.gone / 0.45)));
      bodies.forEach(b => {
        if (b.dead || (state === "menu" && b !== you)) return;
        G.blob(b.x, floorUnder(b, b.y) + 0.04, b.z, [0, 1, 0], 0.36 * b.size, "#000000", low ? 0.4 : 0.22);
        if (b.dummy) { drawTarget(b); return; }
        if (!(eyes && b === you)) drawBody(b);
      });
      shots.forEach(s => {
        const k = Math.max(0, 1 - s.t * 7), g = s.gun, B = G.basis(s.p[0] + s.off[0] * k, s.p[1] + s.off[1] * k, s.p[2] + s.off[2] * k, s.a, s.pitch), col = g.freeze ? "#bff2ff" : TEAM[s.b.team].col;
        if (g.id === "bow" || g.id === "crossbow") { G.box(B, 0, 0, 0, 0.022, 0.022, 0.8, "#c9a06a", "", 0, 2, 0.3); G.box(B, 0, 0, 0.42, 0.05, 0.05, 0.12, col, "", 0, 1, 0.9); [0, 1].forEach(i => G.box(B, 0, 0, -0.34, i ? 0.1 : 0.012, i ? 0.012 : 0.1, 0.14, col, "", 0, 0.2)); }
        else if (g.id === "rocket") { G.box(B, 0, 0, 0, 0.18, 0.18, 0.6, "#d5d9de", "", 0, 2, 0.8); G.box(B, 0, 0, 0.32, 0.18, 0.18, 0.3, col, "", 0, 3, 0.8); [0, 1].forEach(i => G.box(B, 0, 0, -0.26, i ? 0.4 : 0.02, i ? 0.02 : 0.4, 0.14, "#39404d", "", 0, 0.2)); for (let i = 1; i < 6; i++) { const q = s.p.map((v, j) => v - s.v[j] * i * 0.012); if (i < 3) G.puff(...q, 0.2, "#ffb52e", 0.9, true); else G.puff(...q, 0.1 + i * 0.06, "#c9cdd4", 0.4); } }
        else if (g.zoom) G.box(B, 0, 0, -0.6, 0.04, 0.04, 1.8, col, "", 1, 2);
        else if (s.thrown) { const T = G.tilt(B, 0, 0, 0, s.t * 7); G.box(T, 0, 0, 0, 0.22, 0.22, 0.26, col, "", 0, 3, 0.95); G.box(T, 0, 0, 0.14, 0.08, 0.08, 0.07, "#39404d", "", 0, 2, 0.8); if (g.burn) G.puff(...s.p, 0.22, "#ff9a2e", 0.8, true); }
        else { const z = g.id === "bubble" ? 0.34 : 0.09; G.box(B, 0, 0, 0, z, z, z * (z < 0.2 ? 3 : 1), col, "", 0, 3, 1); }
      });
      fires.forEach(f => {
        const on = Math.min(1, f.t * 2);
        G.blob(f.x, f.y + 0.03, f.z, [0, 1, 0], f.r * on, "#2a1206", 0.6); G.blob(f.x, f.y + 0.045, f.z, [0, 1, 0], f.r * 0.7 * on, "#ff7a1f", 0.45, null, 1);
        // each flame climbs up, shrinks and starts again from the ground
        for (let i = 0; i < (low ? 14 : 40); i++) { const a = i * 2.4, r = f.r * Math.sqrt((i + 0.5) / 40) * 0.9, t = (clock * 1.3 + i * 0.37) % 1; G.puff(f.x + Math.sin(a) * r, f.y + 0.15 + t * 1.1, f.z + Math.cos(a) * r, (0.42 - t * 0.3) * on, t < 0.35 ? "#ffd36a" : t < 0.7 ? "#ff8a26" : "#d8401a", (1 - t) * 0.75, true); }
      });
      clouds.forEach(c => { const n = low ? 24 : 46, on = Math.min(1, c.t, (7 - c.t) * 3 + 0.2); for (let i = 0; i < n; i++) { const a = i * 2.4 + clock * 0.05, r = c.r * Math.sqrt((i + 0.5) / n) * 0.85; G.puff(c.x + Math.sin(a) * r, c.y + Math.sin(i * 1.7 + clock * 0.4) * 0.9 + 0.2, c.z + Math.cos(a) * r, 1.6 + (i % 3) * 0.35, i % 2 ? "#dfe3ea" : "#c4cad4", 0.8 * on); } });
      bits.forEach(b => { const z = 0.03 + b.t * 0.08; G.box(G.basis(b.x, b.y, b.z, Math.atan2(b.vx, b.vz), Math.atan2(b.vy, Math.hypot(b.vx, b.vz))), 0, 0, 0, z, z, z * 1.7, b.col, "", 0, 3, 1); });
      if (eyes) {   // your own hands
        const bob = Hub.lessMotion() ? 0 : Math.sin(you.walk) * 0.012 * Math.min(1, Math.hypot(you.vx, you.vz) / 5), gun = gearOf(you), col = TEAM[0].col, zoomed = keys.zoom && you.using === "main";
        const dip = you.reload > 0 ? Math.sin(Math.min(1, you.reload / you.main.reload) * Math.PI) * 0.8 : 0, sw = you.using === "side" ? Math.sin(you.swing * Math.PI) : 0;
        if (!(zoomed && gun.zoom)) {
          const h = G.tilt(M, (zoomed ? 0.02 : gun.block && you.using === "side" ? 0.08 : 0.3) - sw * (gun.block || gun.saw ? 0 : gun.wide ? 0.7 : 0.25), -0.28 + bob - dip * 0.12, 0.68 - you.kick * 0.07 + sw * 0.2, (you.using === "side" && gun.id !== "gloves" ? gun.block ? 0 : gun.saw ? 0.2 - sw * 0.2 : 0.9 - sw * 1.7 : 0.03 + you.kick * 0.06) - dip);
          drawGear(h, gun.id, col, "hand");
          const L = "hand", skin = you.look.sleeve || you.look.skin;
          if (gun.id === "gloves") { [h, G.tilt(M, -0.3 + sw * 0.1, -0.27 + bob, 0.55 - sw * 0.1, 0)].forEach((g2, i) => { if (i) drawGear(g2, "gloves", col, L); G.box(g2, 0, -0.03, -0.18, 0.1, 0.1, 0.36, skin, L, 0, 0.9, 0.3); }); }
          else P.hands(h, gun, you.using === "main", you.look, col);
        }
      }
      // your hands get darker when you step into the shade
      if (eyes && !low) { const d = G.sunDir, e = eyeOf(you), sun = canSee(...e, e[0] + d[0] * 30, e[1] + d[1] * 30, e[2] + d[2] * 30) ? 1 : 0; handLight += (sun - handLight) * Math.min(1, dt * 8); if (!sliding(you)) drawShade(you); }
      G.end(clock, low ? 1 : handLight);
      drawHud(dt, eyes);
    }

    const FONT = `"Bricolage Grotesque", system-ui, sans-serif`;
    function text(s, x, y, size, col, align){
      ctx.font = `800 ${size}px ${FONT}`; ctx.textAlign = align || "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
      ctx.lineWidth = size * 0.22; ctx.strokeStyle = "rgba(10,12,30,0.8)"; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y);
    }
    function bar(x, y, w, h, part, col){ ctx.fillStyle = "rgba(10,12,30,0.65)"; ctx.fillRect(x - 2, y - 2, w + 4, h + 4); ctx.fillStyle = col; ctx.fillRect(x, y, w * clamp(part, 0, 1), h); }
    function drawHud(dt, eyes){
      ctx.setTransform(hudScale, 0, 0, hudScale, 0, 0); ctx.clearRect(0, 0, W, H);
      if (state === "menu") return;
      if (state === "over") { fx.draw(ctx, dt); return; }
      // names and health over everyone you can see (teammates always)
      bodies.forEach(b => {
        if (b.dead || b === you || b.dummy) return;
        const q = G.at(b.x, b.y + tall(b) + 0.45 * b.size, b.z, W, H);
        if (!q || q[0] < -50 || q[0] > W + 50 || (b.team && !clearView(cam.x, cam.y, cam.z, b.x, b.y + tall(b) * 0.8, b.z))) return;
        const k = clamp(9 / q[2], 0.55, 1.1);
        text(b.name, q[0], q[1] - 12 * k, 17 * k, b.team ? "#ffc08a" : "#a8d2ff"); bar(q[0] - 24 * k, q[1], 48 * k, 5 * k, b.hp / b.max, TEAM[b.team].col);
      });
      // who is still in the round: a row of dots for each team
      if (aiming()) { text(`🎯 ${points}`, W / 2, 56, 30, "#ffe14d"); if (streak > 1) text(`${streak} in a row`, W / 2, 84, 16, "#9dff7a"); }
      else bodies.forEach(b => {
        const x = W / 2 + (b.team ? 1 : -1) * (34 + b.slot * 24);
        ctx.beginPath(); ctx.arc(x, 24, 9, 0, 7); ctx.fillStyle = b.dead ? "rgba(10,12,30,0.5)" : TEAM[b.team].col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#ffffff"; ctx.stroke();
        if (b.dead) text("✕", x, 25, 12, "#ffffff");
      });
      text(String(Math.max(0, Math.ceil(roundT))), W / 2, 25, 20, roundT < 10 ? "#ff8a8a" : "#ffffff");
      feed.forEach((f, i) => text(f.text, W - 14, 24 + i * 24, 16, f.col, "right"));
      if (eyes) {
        const scope = keys.zoom && you.using === "main" && you.main.zoom;
        if (scope) {
          ctx.fillStyle = "rgba(5,8,20,0.88)"; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(W / 2, H / 2, H * 0.44, 0, 7, true); ctx.fill();
          ctx.strokeStyle = "rgba(10,12,30,0.8)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(W / 2 - H * 0.44, H / 2); ctx.lineTo(W / 2 + H * 0.44, H / 2); ctx.moveTo(W / 2, H * 0.06); ctx.lineTo(W / 2, H * 0.94); ctx.stroke();
        }
        const g = 5 + you.kick * 7;
        [["rgba(10,12,30,0.7)", 5], [hitMark > 0 ? "#ffe14d" : "#ffffff", 2.4]].forEach(([c, w]) => {
          ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, y]) => { ctx.moveTo(W / 2 + x * g, H / 2 + y * g); ctx.lineTo(W / 2 + x * (g + 9), H / 2 + y * (g + 9)); });
          if (hitMark > 0) [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([x, y]) => { ctx.moveTo(W / 2 + x * 12, H / 2 + y * 12); ctx.lineTo(W / 2 + x * 20, H / 2 + y * 20); });
          ctx.stroke();
        });
        if (hurt > 0) {   // an orange arc on the side the paint came from
          const d = turnTo(hurtFrom, you.a) - Math.PI / 2;
          ctx.strokeStyle = `rgba(255,90,60,${hurt})`; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(W / 2, H / 2, 95, d - 0.45, d + 0.45); ctx.stroke();
          const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.6); v.addColorStop(0, "rgba(255,90,40,0)"); v.addColorStop(1, `rgba(255,90,40,${hurt * 0.55})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
        }
        if (you.frozen > 0) { ctx.fillStyle = "rgba(150,225,255,0.22)"; ctx.fillRect(0, 0, W, H); }
        // on touch screens the joystick sits at the bottom left, so health goes in the middle
        const mid = matchMedia("(pointer: coarse)").matches ? W / 2 - 110 : 24;
        if (!aiming()) { text("❤️ " + Math.ceil(you.hp), mid, H - 46, 22, "#ffffff", "left"); bar(mid, H - 28, 220, 12, you.hp / you.max, you.hp > you.max * 0.5 ? "#5fe07a" : you.hp > you.max * 0.25 ? "#ffd84d" : "#ff6b6b"); }
        const main = you.using === "main";
        text(main ? you.reload > 0 ? "Reloading…" : `${you.ammo} / ${you.main.mag}` : you.side.name, W - 24, H - 64, 24, you.ammo <= you.main.mag * 0.25 && main ? "#ffb15c" : "#ffffff", "right");
        [["1", you.main, main, 1], ["2", you.side, !main, 1], ["E", you.toss, false, 1 - clamp(you.tossCd / you.toss.wait, 0, 1)]].forEach(([k, g2, on, ready], i) => {
          const x = W - 136 + i * 42, y = H - 46;
          ctx.fillStyle = on ? "rgba(47,139,255,0.85)" : "rgba(10,12,30,0.6)"; ctx.fillRect(x, y, 38, 36);
          ctx.globalAlpha = ready < 1 ? 0.35 : 1; ctx.font = "20px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.fillText(g2.icon, x + 21, y + 20); ctx.globalAlpha = 1;
          if (ready < 1) { ctx.fillStyle = "#ffe14d"; ctx.fillRect(x, y + 33, 38 * ready, 3); }
          text(k, x + 6, y + 7, 11, "#ffffff");
        });
      } else if (state === "play") text(me.size > 1 && bodies.some(b => b.team === 0 && !b.dead) ? "Watching your team · fire to switch" : "You're back next round!", W / 2, H - 40, 20, "#ffffff");
      if (state === "count") { text(aiming() ? "Hit the targets!" : `Round ${score[0] + score[1] + 1}`, W / 2, H * 0.24, 34, "#ffffff"); text(String(Math.ceil(timer)), W / 2, H * 0.38, 72, "#ffe14d"); text(`${mapNow.icon} ${mapNow.name}`, W / 2, H * 0.17, 18, "#ffffff"); }
      fx.draw(ctx, dt);
    }
    let shown = "";
    function showHud(){
      const t = [aiming() ? `🎯 ${points}` : `🔵 ${score[0]} – ${score[1]} 🟠`, `⏱ ${Math.max(0, Math.ceil(roundT))}`, `🔑 ${me.keys}`], j = t.join();
      if (j === shown) return;
      shown = j; scoreEl.textContent = t[0]; timeEl.textContent = t[1]; keysEl.textContent = t[2];
    }

    /* ---------------- the menu, pause and end panels ---------------- */
    let panelKind = "";
    function hidePanel(){ panel.hidden = true; panelKind = ""; }
    const chip = (group, value, label, on, extra) => `<button class="sd-chip${on ? " on" : ""}" type="button" data-group="${group}" data-value="${value}" aria-pressed="${on}"${extra || ""}>${label}</button>`;
    const row = (name, chips) => `<div class="sd-row" role="group" aria-label="${name}"><span class="sd-name">${name}</span><span class="sd-chips">${chips}</span></div>`;
    let note = "";
    function showPanel(kind){
      panelKind = kind; panel.hidden = false; panel.classList.toggle("sd-menu", kind === "menu");
      if (kind === "menu") {
        const gear = (name, group, list) => row(name, list.map(g => chip(group, g.id, `${g.icon} ${g.name}${owns(g) ? "" : ` <b>🔑${g.price}</b>`}`, me[group] === g.id)).join(""));
        const aim = aiming(), lvl = Math.min(2, me.level);
        panel.innerHTML = `
          <div class="sd-top"><div class="game-panel-title">Rivals</div><button class="btn" data-do="play" type="button">▶ Play ${aim ? "targets" : `${me.size}v${me.size}`}</button><button class="btn ghost small sd-light sd-leave" data-do="leave" type="button">✕ Exit</button></div>
          ${row("Play", chip("mode", "bots", "🤖 Against bots", !aim) + chip("mode", "targets", "🎯 Shoot at targets", aim))}
          ${aim ? row("Targets", LEVELS.slice(0, 3).map((l, i) => chip("level", i, `${l.icon} ${l.name}${me.best[i] ? ` · best ${me.best[i]}` : ""}`, lvl === i)).join("")) : `${row("Teams", [1, 2, 3, 4, 5].map(n => chip("size", n, `${n}v${n}`, me.size === n)).join(""))}
          ${row("Rivals", LEVELS.map((l, i) => chip("level", i, `${l.icon} ${l.name}`, me.level === i)).join(""))}`}
          ${row("Map", chip("map", "random", "🎲 Surprise", me.map === "random") + SplatMaps.list.map(m => chip("map", m.id, `${m.icon} ${m.name}`, me.map === m.id)).join(""))}
          ${gear("Main", "main", MAINS)}${gear("Close-up", "side", SIDES)}${gear("Throw", "toss", TOSSES)}${gear("Outfit", "outfit", OUTFITS)}
          <p class="sd-note" aria-live="polite">${note || (aim ? `${TARGET_TIME} seconds! Middle 50, next ring 25, edge 10. Gold counts double. Points earn 🔑 keys. You have 🔑 ${me.keys}.` : `First to ${TO_WIN} rounds wins. Winning earns 🔑 keys for new gear. You have 🔑 ${me.keys}.`)}</p>`;
      } else if (kind === "paused") {
        panel.innerHTML = `<div class="game-panel-title">Paused</div><button class="btn" data-do="resume" type="button">▶ Carry on</button><button class="btn ghost sd-light" data-do="menu" type="button">Back to the menu</button>`;
      } else if (aiming()) {
        panel.innerHTML = `<div class="game-panel-title">${record ? "🏆 New record!" : "Time's up!"} ${points} points</div>
          <div class="game-panel-text">You hit ${hits} target${hits === 1 ? "" : "s"} with ${fired} shot${fired === 1 ? "" : "s"}. Best streak: ${bestStreak} in a row. Your record: ${me.best[Math.min(2, me.level)]}.<br>+${lastPrize} 🔑, so now you have ${me.keys}.</div>
          <button class="btn" data-do="play" type="button">▶ Play again</button><button class="btn ghost sd-light" data-do="menu" type="button">🎒 Change gear or map</button>`;
      } else {
        const won = score[0] >= TO_WIN, best = bodies.slice().sort((a, b) => b.splats - a.splats)[0];
        panel.innerHTML = `<div class="game-panel-title">${won ? "🏆 You win!" : "Good fight!"} ${score[0]} – ${score[1]}</div>
          <div class="game-panel-text">You made ${you.splats} splat${you.splats === 1 ? "" : "s"}. Top splatter: ${best === you ? "you! ⭐" : best.name + " with " + best.splats}.<br>+${lastPrize} 🔑, so now you have ${me.keys}.</div>
          <button class="btn" data-do="play" type="button">▶ Play again</button><button class="btn ghost sd-light" data-do="menu" type="button">🎒 Change gear or map</button>`;
      }
    }
    function toMenu(){
      state = "menu"; paused = false; note = ""; clock = 0; score = [0, 0]; points = 0; falling = []; roundT = aiming() ? TARGET_TIME : ROUND_TIME;
      loadMap(me.map, 1); showYou(); showPanel("menu"); showHud();
    }
    function showYou(){
      you = makeBody(0, 0, "You"); bodies = [you]; resetBody(you);
      Object.assign(you, { x: 0, main: pickFrom(MAINS, me.main), look: pickFrom(OUTFITS, me.outfit) });
    }
    panel.addEventListener("click", e => {
      const go = e.target.closest("[data-do]"), c = e.target.closest("[data-group]");
      if (go) {
        const what = go.dataset.do;
        if (what === "menu") { toMenu(); return; }
        if (what === "leave") { Hub.leave(); return; }
        if (what === "play") { Hub.saveStore(); startMatch(); } else { paused = false; Fun.release(keys); hidePanel(); }
        grabMouse(); canvas.focus();
        return;
      }
      if (!c) return;
      const group = c.dataset.group, v = c.dataset.value, list = { main: MAINS, side: SIDES, toss: TOSSES, outfit: OUTFITS }[group];
      note = "";
      if (list) {
        const g = pickFrom(list, v);
        note = `${g.icon} ${g.name}: ${g.text || "a new look for you!"}`;
        if (!owns(g)) {
          if (me.keys < g.price) { note += ` It costs 🔑 ${g.price} and you have 🔑 ${me.keys}. Win matches to get more!`; Fun.sfx.nope(); showPanel("menu"); refocus(group, v); return; }
          me.keys -= g.price; me.own[g.id] = true; note = `🎉 Unlocked! ${note}`; Fun.sfx.coin(); if (!Hub.lessMotion()) Hub.confettiBurst(c);
        } else Fun.sfx.pop();
        me[group] = g.id;
      } else { me[group] = group === "map" || group === "mode" ? v : +v; Fun.sfx.pop(); if (group === "map") loadMap(me.map, 1); }
      if (group === "mode") roundT = aiming() ? TARGET_TIME : ROUND_TIME;
      Hub.saveStore(); showYou(); showPanel("menu"); showHud(); refocus(group, v);
    });
    function refocus(group, v){ const b = panel.querySelector(`[data-group="${group}"][data-value="${v}"]`); if (b) b.focus({ preventScroll: true }); }
    const playing = () => open && !paused && (state === "count" || state === "play" || state === "after");
    function pause(){ if (!playing()) return; paused = true; Fun.release(keys); stick.reset(); showPanel("paused"); if (locked()) document.exitPointerLock(); }

    /* ---------------- mouse, keys and thumbs ---------------- */
    let noLock = false, drag = null, wasLocked = false, lockedAt = 0;
    function grabMouse(){
      if (!matchMedia("(pointer: fine)").matches || locked()) return;
      if (!canvas.requestPointerLock) { noLock = true; return; }
      try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { noLock = true; }
    }
    function look(dx, dy, speed){
      if (!you || you.dead || !playing()) return;
      const k = speed * cam.fov / 72;
      you.a += dx * k; you.p = clamp(you.p - dy * k, -1.35, 1.35);
    }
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
      if (locked()) { if (e.button === 2) keys.zoom = true; else keys.fire = true; return; }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };   // until the mouse is grabbed, dragging turns you
      if (noLock) keys.fire = true; else grabMouse();
    });
    canvas.addEventListener("pointermove", e => { if (!drag || drag.id !== e.pointerId || locked()) return; look(e.clientX - drag.x, e.clientY - drag.y, 0.006); drag.x = e.clientX; drag.y = e.clientY; });
    ["pointerup", "pointercancel"].forEach(n => window.addEventListener(n, e => { if (drag && drag.id === e.pointerId) drag = null; }));
    // mouse buttons are listened to one by one, so you can zoom and fire at the same time
    window.addEventListener("mousedown", e => { if (open && locked()) { if (e.button === 2) keys.zoom = true; else if (e.button === 0) keys.fire = true; } });
    window.addEventListener("mouseup", e => { if (!open) return; if (e.button === 2) keys.zoom = false; else if (e.button === 0) keys.fire = false; });
    canvas.addEventListener("contextmenu", e => e.preventDefault());
    canvas.addEventListener("wheel", e => { if (playing()) { e.preventDefault(); swapTo(e.deltaY > 0 ? "side" : "main"); } }, { passive: false });
    const touchButtons = overlay.querySelectorAll("[data-sdkey]");
    Fun.holdButtons(touchButtons, keys, "sdkey");
    // the fire button is also a look-around pad, so one thumb can aim and fire
    const fireBtn = overlay.querySelector('[data-sdkey="fire"]');
    let thumb = null;
    fireBtn.addEventListener("pointerdown", e => { thumb = [e.clientX, e.clientY]; });
    fireBtn.addEventListener("pointermove", e => { if (!thumb || !keys.fire) return; look(e.clientX - thumb[0], e.clientY - thumb[1], 0.006); thumb = [e.clientX, e.clientY]; });

    const KEYS = { KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", KeyD: "right", ArrowLeft: "turnL", ArrowRight: "turnR", Space: "jump", ShiftLeft: "slide", ShiftRight: "slide", KeyC: "slide",
      KeyF: "fire", KeyE: "toss", KeyG: "toss", KeyQ: "swap", KeyR: "reload", KeyZ: "zoom" };
    window.addEventListener("keydown", e => {
      if (!playing() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "KeyP") { pause(); return; }
      if (e.code === "Digit1") swapTo("main");
      if (e.code === "Digit2") swapTo("side");
      const k = KEYS[e.code];
      if (k) { e.preventDefault(); keys[k] = true; }
    });
    window.addEventListener("keyup", e => { const k = KEYS[e.code]; if (k) keys[k] = false; });
    window.addEventListener("blur", () => { Fun.release(keys); pause(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
    $("sdExit").addEventListener("click", () => Hub.leave());

    const loop = Fun.animate(dt => {
      if (!paused) { step(dt); showHud(); }
      draw(paused ? 0 : dt);
    });
    // for tests/splat-duels.mjs: lets a robot play your part, as fast as the computer can go
    window.__sd = {
      get towers(){ return towers; }, climb(b, t, dt){ const u = SplatMaps.climb(b, t) || [0, 0]; if (u[2]) jump(b); move(b, u[0], u[1], dt); },
      get state(){ return state; }, get score(){ return score; }, get you(){ return you; }, get bodies(){ return bodies; }, get keys(){ return keys; }, me, step, wayTo,
      gear: { MAINS, SIDES, TOSSES }, get S(){ return S; }, get grid(){ return grid; }, get points(){ return points; },
      start(opts, brain){ Object.assign(me, { mode: "bots" }, opts); startMatch(); if (brain !== undefined) { you.auto = true; you.brain = BRAINS[brain]; } }
    };

    return {
      open(){
        open = true; Fun.screen(overlay, true); sound.refresh();
        if (!G) { panel.innerHTML = `<div class="game-panel-title">Rivals</div><div class="game-panel-text">This game needs 3D graphics (WebGL), and this browser doesn't have them switched on. Try another browser or a newer device.</div>`; return; }
        toMenu(); loop.open();
      },
      close(){ open = false; loop.close(); Fun.release(keys); stick.reset(); hint.hide(); if (locked()) document.exitPointerLock(); Fun.screen(overlay, false); }
    };
  }
})();
