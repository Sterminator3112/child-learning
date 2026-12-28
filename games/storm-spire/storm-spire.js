/* Storm Spire: climb round an old lighthouse, high up above the clouds, and switch its lamp back on.
   The tower is put together from pieces in a new order every time: stepping stones, sliding planks, tiles that crumble under
   your feet, bouncy mushrooms, thin beams, lifts, and storm crystals that ZAP you off if you touch them.
     🌤️ Breezy    3 pieces, and a flag after each one: fall down and you go back to the last flag
     🌧️ Stormy    5 pieces and no flags. If you fall, you climb up again from wherever you land!
     ⛈️ Thunder   7 pieces, no flags, and everything moves faster
   You see your climber from behind; V (or 👁️) looks through their eyes instead. The 3D drawing and the people come from
   Rivals (games/splat-duels). Your best times are in store.stormSpire. */
(function(){
  "use strict";
  const store = Hub.store;
  const me = store.stormSpire = Object.assign({ level: 0, best: [0, 0, 0], tops: 0, eyes: false }, store.stormSpire || {});
  const LEVELS = [
    { icon: "🌤️", name: "Breezy", pieces: 3, flags: true, fast: 0.8, time: 480 },
    { icon: "🌧️", name: "Stormy", pieces: 5, flags: false, fast: 1, time: 540 },
    { icon: "⛈️", name: "Thunder", pieces: 7, flags: false, fast: 1.35, time: 600 }
  ];
  const W = 960, H = 540, RING = 5.6, COLUMN = 1.7, GRAVITY = 22, JUMP = 8.6, RUN = 6, R = 0.32, TALL = 1.8, YARD = 13;
  const LOOK = { skin: "#d9a273", pants: "#2f4a5a", hat: "band", hatCol: "#ffb52e", glove: "#7a4a24" };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turnTo = (a, b) => ((a - b) % 6.28319 + 9.42478) % 6.28319 - 3.14159;

  /* ---------------- the pieces ----------------
     Every piece puts down platforms one after the other, going round the tower. add(size, gap, rise, more):
     size = how long it is, gap = how far you jump from the last one, rise = how much higher it is. You can jump 1.6 high. */
  const PIECES = {
    stones(add){ for (let i = 0; i < 9; i++) add(1.1, 1.5, 0.95, { wide: 1.1, round: true, colour: i % 2 ? "#8d8fa6" : "#a3a5ba" }); },
    planks(add){ for (let i = 0; i < 7; i++) add(1.7, 1.2, 0.9, { wide: 1.5, colour: "#b07a48", slide: 1.2, speed: 1.1, phase: i * 1.7 }); },
    tiles(add){ for (let i = 0; i < 9; i++) add(1.5, 1, 0.8, { wide: 1.7, colour: "#d98a5a", crumble: true }); },
    mushrooms(add){ for (let i = 0; i < 3; i++) { add(1.7, 1.3, i ? 2.7 : 0.4, { wide: 1.7, round: true, colour: "#e0607a", bounce: true }); } add(2, 1.4, 2.7, { wide: 2, colour: "#8a9a6a" }); },
    beams(add){ for (let i = 0; i < 6; i++) add(3.4, 1.1, 0.95, { wide: 0.42, colour: "#6a7f94" }); },
    crystals(add){ for (let i = 0; i < 5; i++) add(3.2, 1.2, 0.9, { wide: 2.8, colour: "#6d6a92", crystals: i % 2 ? [[0, -0.75], [0, 0]] : [[0, 0.75], [0, 0]] }); },
    sweepers(add){ for (let i = 0; i < 4; i++) add(4, 1.2, 1, { wide: 4, round: true, colour: "#5f8a8a", sweep: i % 2 ? 1.2 : -1.2 }); },
    lifts(add){ for (let i = 0; i < 5; i++) add(1.7, 1.1, 1.5, { wide: 1.7, colour: "#c9a24a", lift: 1.2, speed: 1, phase: i * 2.1 }); },
    pillars(add){ for (let i = 0; i < 8; i++) add(0.75, 1.35, i % 3 === 2 ? 0.2 : 1.15, { wide: 0.75, tall: 2.2, colour: "#b8a88a" }); }
  };

  Hub.register({
    id: "storm-spire", section: "games", title: "Storm Spire", icon: "⛈️",
    blurb: "Climb a lighthouse above the clouds! A new tower every time, and if you fall, you really fall.",
    stat: () => me.tops ? "Lamps lit: " + me.tops : "",
    badges: [
      { id: "spireTop", icon: "💡", name: "Lamp Lighter", desc: "Reach the top in Storm Spire", test: () => me.tops >= 1 },
      { id: "spireStorm", icon: "⛈️", name: "Storm Climber", desc: "Reach the top of a Thunder tower in Storm Spire", test: () => me.best[2] > 0 }
    ],
    mount
  });

  function mount(host){
    host.innerHTML = `
    <section class="game-screen" id="spOverlay" hidden aria-label="Storm Spire">
      <div class="game-box">
        <div class="game-hud">
          <h2>⛈️ Storm Spire</h2>
          <span class="mono game-stat" id="spHigh">⬆ 0 m</span>
          <span class="mono game-stat" id="spTime">⏱ 0:00</span>
          <button class="btn ghost small" id="spExit" type="button">✕ Exit</button>
        </div>
        <div class="game-stage" id="spStage">
          <canvas id="spCanvas" width="960" height="540"></canvas>
          <canvas id="spHud" width="960" height="540" aria-hidden="true"></canvas>
          <div class="game-panel sp-panel" id="spPanel"></div>
        </div>
        <div class="game-help">W A S D or ↑ ↓ move · Space jump · mouse or ← → look around · V own eyes · P pause. Purple crystals zap you off!</div>
        <div class="game-touch">
          <button class="btn" data-spkey="jump" type="button" aria-label="Jump">⤴️ Jump</button>
          <button class="btn ghost" data-spkey="turnL" type="button" aria-label="Look left">↺</button>
          <button class="btn ghost" data-spkey="turnR" type="button" aria-label="Look right">↻</button>
          <button class="btn ghost" data-spkey="eyes" type="button" aria-label="Own eyes">👁️</button>
        </div>
      </div>
    </section>`;
    const $ = id => document.getElementById(id);
    const overlay = $("spOverlay"), canvas = $("spCanvas"), hudCanvas = $("spHud"), ctx = hudCanvas.getContext("2d"), panel = $("spPanel"), stage = $("spStage");
    const G = window.SplatGL(canvas), P = window.SplatPeople(G);
    const sound = Fun.soundButton($("spExit")), hint = Fun.hint(stage), stick = Fun.joystick(stage), fx = Fun.pops();
    const keys = { left: false, right: false, up: false, down: false, turnL: false, turnR: false, jump: false, eyes: false };
    let open = false, state = "menu", paused = false, clock = 0, time = 0, timer = 0, scale = 0, hudScale = 0, eyesHeld = false, jumpHeld = false, early = 0;
    let blocks = [], top = 10, order = [], flag = null, bits = [], falls = 0, highest = 0, record = false;
    const cam = { x: 0, y: 3, z: 0, a: 0, p: -0.25, fov: 70 }, b = { size: 1, look: LOOK, slide: 0, frozen: 0, swing: 0, using: "none" };
    const locked = () => document.pointerLockElement === canvas, level = () => LEVELS[clamp(me.level, 0, 2)];

    /* ---------------- putting a tower together ---------------- */
    function build(pieces, fast){
      let angle = 0, y = 0, last = 2.4, first = true;
      blocks = []; order = pieces;
      const add = (size, gap, rise, more) => {
        angle += first ? 0 : (last / 2 + gap + size / 2) / RING; first = false; last = size; y += rise;
        const q = Object.assign({ size, wide: size, tall: 0.4, colour: "#888888", angle, a: angle + Math.PI / 2, y, baseY: y, x: Math.sin(angle) * RING, z: Math.cos(angle) * RING, dx: 0, dy: 0, dz: 0, gone: 0, shake: 0, phase: 0 }, more);
        q.speed = (q.speed || 1) * fast; if (q.sweep) q.sweep *= fast;
        blocks.push(q); return q;
      };
      add(2.4, 0, 0.7, { wide: 2.4, colour: "#8a9a6a" });
      pieces.forEach(name => { PIECES[name](add); add(3, 1.2, 0.7, { wide: 2.8, colour: "#8a9a6a", rest: true }); });
      // the lamp room: a big round floor on top of the lighthouse
      top = y + 1; blocks.push({ size: 8, wide: 8, tall: 0.5, round: true, colour: "#d8d2c4", angle: 0, a: 0, x: 0, z: 0, y: top, baseY: top, dx: 0, dy: 0, dz: 0, gone: 0, shake: 0, phase: 0, lamp: true });
      if (G) G.world([], YARD, { skyTop: "#3f5f9e", skyLow: "#c3b4e4", cloud: "#ffe3dc", floor: ["#6f9a55"], wall: "#9a94a8", trim: "#d8d2e0", crates: ["#888888"], sun: [0.7, 0.55, -0.45], high: top + 8, mat: { floor: "grass", wall: "stone" } }, []);
    }
    function shuffled(n){
      const l = Object.keys(PIECES); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
      return l.slice(0, n);
    }
    // a spot as the platform sees it: [along, across]
    const local = (q, x, z) => { const s = Math.sin(q.a), c = Math.cos(q.a), dx = x - q.x, dz = z - q.z; return [dx * s + dz * c, dx * c - dz * s]; };
    const over = (q, x, z, more) => { const [u, v] = local(q, x, z); return q.round ? Math.hypot(u, v) < q.size / 2 + more : Math.abs(u) < q.size / 2 + more && Math.abs(v) < q.wide / 2 + more; };

    function moveBlocks(dt){
      clock += dt;
      blocks.forEach(q => {
        const x = q.x, y = q.y, z = q.z;
        if (q.slide) { const r = RING + Math.sin(clock * q.speed + q.phase) * q.slide; q.x = Math.sin(q.angle) * r; q.z = Math.cos(q.angle) * r; }
        if (q.lift) q.y = q.baseY + Math.sin(clock * q.speed + q.phase) * q.lift;
        q.dx = q.x - x; q.dy = q.y - y; q.dz = q.z - z;
        if (q.shake > 0) { q.shake -= dt; if (q.shake <= 0) { q.gone = 2.5; burst(q.x, q.y, q.z, q.colour, 10); Fun.sfx.thunk(); } }
        else if (q.gone > 0) q.gone -= dt;
      });
    }
    function burst(x, y, z, col, n){ for (let i = 0; i < n && bits.length < 120; i++) bits.push({ x: x + (Math.random() - 0.5), y, z: z + (Math.random() - 0.5), vx: (Math.random() - 0.5) * 4, vy: Math.random() * 4, vz: (Math.random() - 0.5) * 4, t: 0.5 + Math.random() * 0.6, col }); }

    /* ---------------- your climber ---------------- */
    function place(q){ Object.assign(b, { x: q.x, y: q.y, z: q.z, vx: 0, vy: 0, vz: 0, ground: true, on: q, last: q, walk: 0, a: q.angle + Math.PI / 2, p: 0, air: 0, zapped: 0 }); cam.a = b.a; cam.p = -0.22; }
    function zap(x, z){
      if (b.zapped > 0) return;
      const d = Math.hypot(b.x - x, b.z - z) || 1;
      b.vx = (b.x - x) / d * 7; b.vz = (b.z - z) / d * 7; b.vy = 5; b.ground = false; b.on = null; b.zapped = 0.7;
      burst(b.x, b.y + 1, b.z, "#c58bff", 14); fx.pop("ZAP!", W / 2, H * 0.4, "#d9a8ff", 40); Fun.sfx.zap();
    }
    function move(wx, wz, jump, dt){
      if (b.on) { b.x += b.on.dx; b.y += b.on.dy; b.z += b.on.dz; }   // platforms take you with them
      b.zapped = Math.max(0, b.zapped - dt); b.air = b.ground ? 0 : b.air + dt; early = jump ? 0.12 : early - dt;
      const l = Math.hypot(wx, wz), k = l > 0.05 ? RUN / Math.max(1, l) : 0, grip = 1 - Math.exp(-dt * (b.zapped > 0 ? 0.6 : b.ground ? 14 : 5));
      b.vx += (wx * k - b.vx) * grip; b.vz += (wz * k - b.vz) * grip;
      if (l > 0.05) b.a += turnTo(Math.atan2(wx, wz), b.a) * Math.min(1, dt * 14);
      // you may press jump a tiny bit too early or too late: that still counts
      if (early > 0 && b.air < 0.1 && b.vy <= 0.01) { b.vy = JUMP; b.ground = false; b.on = null; b.air = 1; early = 0; Fun.sfx.boing(); }
      b.vy = Math.max(-30, b.vy - GRAVITY * dt);
      const was = b.y;
      b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt;
      const solid = blocks.filter(q => q.gone <= 0 && Math.abs(q.y - b.y) < 6);
      for (const q of solid) {   // bumping into the side of a platform
        if (q.lamp || b.y + 0.35 >= q.y || b.y + TALL <= q.y - q.tall || !over(q, b.x, b.z, R)) continue;
        const [u, v] = local(q, b.x, b.z), s = Math.sin(q.a), c = Math.cos(q.a);
        if (b.vy > 0 && was + TALL <= q.y - q.tall + 0.15) { b.vy = 0; b.y = q.y - q.tall - TALL; continue; }   // your head bumps underneath
        let du = 0, dv = 0;
        if (q.round) { const d = Math.hypot(u, v) || 1, out = q.size / 2 + R - d; du = u / d * out; dv = v / d * out; }
        else { const a = q.size / 2 + R - Math.abs(u), e = q.wide / 2 + R - Math.abs(v); if (a < e) du = Math.sign(u) * a; else dv = Math.sign(v) * e; }
        b.x += du * s + dv * c; b.z += du * c - dv * s;
      }
      if (b.y < top - 0.4) { const d = Math.hypot(b.x, b.z); if (d < COLUMN + R) { const out = (COLUMN + R) / (d || 1); b.x *= out; b.z *= out; } }
      b.x = clamp(b.x, -YARD + R, YARD - R); b.z = clamp(b.z, -YARD + R, YARD - R);
      const stood = b.on; b.ground = false; b.on = null;
      if (b.vy <= 0) for (const q of solid) {
        if (was < q.y - 0.12 - Math.max(0, q.dy) || b.y > q.y + (stood === q ? 0.1 : 0) || !over(q, b.x, b.z, 0.2)) continue;
        b.y = q.y; b.last = q;
        if (q.bounce) { b.vy = 12.6; b.air = 1; q.squash = 0.3; burst(b.x, b.y, b.z, "#ffd0dc", 5); Fun.sfx.boing(); break; }
        b.vy = 0; b.ground = true; b.on = q;
        if (q.crumble && q.shake <= 0) { q.shake = 0.75; Fun.sfx.crunch ? Fun.sfx.crunch() : Fun.sfx.pop(); }
        break;
      }
      if (b.y <= 0) { b.y = 0; b.vy = 0; b.ground = true; b.on = null; }
      b.walk += Math.hypot(b.vx, b.vz) * dt * 1.7;
      if (b.calm) return;
      for (const q of solid) {   // storm crystals and sweeping arms
        const rise = b.y - q.y; if (rise < -1 || rise > 1.1) continue;
        const [u, v] = local(q, b.x, b.z), s = Math.sin(q.a), c = Math.cos(q.a);
        (q.crystals || []).forEach(([cu, cv]) => { if (Math.hypot(u - cu, v - cv) < 0.3 + R) zap(q.x + cu * s + cv * c, q.z + cu * c - cv * s); });
        if (q.sweep && rise < 0.62) {
          const t = clock * q.sweep, d = Math.hypot(b.x - q.x, b.z - q.z), side = Math.abs((b.x - q.x) * Math.cos(t) - (b.z - q.z) * Math.sin(t));
          if (d < 0.35 + R || (d < q.size / 2 && side < 0.1 + R)) zap(q.x, q.z);
        }
      }
    }

    /* ---------------- starting, climbing and getting there ---------------- */
    function start(same){
      build(same && order.length ? order : shuffled(level().pieces), level().fast);
      place(blocks[0]); flag = blocks[0]; bits = []; falls = 0; highest = 0; record = false; time = 0; timer = 0; clock = 0; early = 0; jumpHeld = true;
      state = "play"; paused = false; panel.hidden = true; fx.clear(); Fun.release(keys);
      fx.pop("Climb!", W / 2, H * 0.32, "#ffd27a", 54); showTop();
    }
    function finish(won){
      state = "over"; timer = 1.6;
      if (won) { const i = clamp(me.level, 0, 2); record = !me.best[i] || time < me.best[i]; if (record) me.best[i] = Math.round(time * 10) / 10; me.tops++; Hub.saveStore(); Hub.checkBadges(); Fun.sfx.tada(); if (!Hub.lessMotion()) Hub.confettiBurst(stage); }
      else Fun.sfx.wah();
      b.won = won; if (locked()) document.exitPointerLock();
    }
    function step(dt){
      bits = bits.filter(q => { q.t -= dt; q.vy -= 12 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; return q.t > 0; });
      moveBlocks(dt);
      if (state === "over") { if (b.won) { b.walk += dt * 6; } if (timer > 0) { timer -= dt; if (timer <= 0) showPanel("over"); } return; }
      if (state !== "play") return;
      time += dt;
      Fun.stickKeys(stick, keys, { left: "left", right: "right", up: "up", down: "down" });
      cam.a += ((keys.turnR ? 1 : 0) - (keys.turnL ? 1 : 0)) * 2.4 * dt;
      if (keys.eyes && !eyesHeld) { me.eyes = !me.eyes; Hub.saveStore(); } eyesHeld = keys.eyes;
      const f = (keys.up ? 1 : 0) - (keys.down ? 1 : 0), r = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), s = Math.sin(cam.a), c = Math.cos(cam.a), was = b.y;
      move(s * f + c * r, c * f - s * r, keys.jump && !jumpHeld, dt); jumpHeld = keys.jump;
      if (b.ground) {
        if (b.on && b.on.rest && level().flags && b.on.y > flag.y) { flag = b.on; fx.pop("🚩 Flag!", W / 2, H * 0.3, "#9dff7a", 38); Fun.sfx.coin(); }
        if (b.on && b.on.lamp) { finish(true); return; }
        if (b.from - b.y > 5) { falls++; fx.pop(falls % 3 ? "Oops!" : "Never give up!", W / 2, H * 0.35, "#ffb0a0", 36); Fun.sfx.bonk(); }
        b.from = b.y;
      } else b.from = Math.max(b.from || 0, was);
      if (level().flags && flag !== blocks[0] && b.y < flag.y - 4) { falls++; place(flag); b.from = flag.y; fx.pop("Back to the flag", W / 2, H * 0.35, "#ffd27a", 32); Fun.sfx.whoosh(); }
      highest = Math.max(highest, b.y);
      if (time >= level().time) finish(false);
    }

    /* ---------------- drawing ---------------- */
    const upright = (x, y, z, a) => G.tilt(G.basis(x, y, z, a || 0), 0, 0, 0, Math.PI / 2);   // pipes lie down; this stands them up
    function crystal(x, y, z, n){
      const g = 0.5 + 0.5 * Math.sin(clock * 6 + n); [[0, 0, 0.95], [0.16, 0.5, 0.6], [-0.15, -0.6, 0.5]].forEach(([o, t, h]) => G.box(G.tilt(G.basis(x + o, y, z + o * 0.6, n), 0, 0, 0, t * 0.5), 0, h / 2 - 0.05, 0, 0.17, h, 0.17, "#a05af0", "", 0, 0.5, 1));
      G.puff(x, y + 0.5, z, 0.6 + g * 0.15, "#b070ff", 0.5, true);
    }
    function drawBlock(q){
      if (q.gone > 0.4) return;
      const j = q.shake > 0 && !Hub.lessMotion() ? Math.sin(clock * 60) * 0.03 : 0, M = G.basis(q.x + j, q.y, q.z, q.a), T = q.tall, d = Math.hypot(q.x, q.z);
      if (q.bounce) {
        q.squash = Math.max(0, (q.squash || 0) - 0.02); const s = 1 - q.squash;
        G.box(M, 0, -0.22 * s, 0, q.wide * 1.08, 0.62 * s, q.size * 1.08, q.colour, "", 0, 3, 0.6); G.box(M, 0, -0.75, 0, 0.42, 0.9, 0.42, "#f2e6d4", "", 0, 0.9, 0.2);
        for (let i = 0; i < 5; i++) G.box(M, Math.sin(i * 1.26) * 0.52, -0.05 * s - 0.03, Math.cos(i * 1.26) * 0.52, 0.24, 0.1, 0.24, "#fff4ea", "", 0, 3, 0.4);
      } else if (q.round) {
        const U = upright(q.x, q.y - T / 2, q.z); G.box(U, 0, 0, 0, q.size, q.size, T, q.colour, "", 0, 2, 0.3); G.box(U, 0, 0, T / 2 - 0.03, q.size * 0.88, q.size * 0.88, 0.08, "#ffffff", "", 0, 2, 0.2);
        G.box(U, 0, 0, T / 2 - 0.022, q.size * 0.83, q.size * 0.83, 0.08, q.colour, "", 0, 2, 0.3);
      } else {
        G.box(M, 0, -T / 2, 0, q.wide, T, q.size, q.colour, "", 0, 0.25, q.rest ? 0.15 : 0.35);
        if (q.rest || q.wide > 1.4) G.box(M, 0, -T + 0.02, 0, q.wide * 0.82, 0.2, q.size * 0.85, "#5a4a42", "", 0, 0.4, 0.2);
        if (q.crumble) [[-0.3, 0.2, 0.4], [0.25, -0.3, 1.2], [0.1, 0.35, -0.6]].forEach(([x, z, t]) => G.box(G.basis(q.x + j, q.y + 0.004, q.z, q.a + t), x, 0, z, 0.04, 0.012, 0.8, "#7a4028", "", 0, 0));
        if (q.slide || q.lift) [-1, 1].forEach(s => G.box(M, s * q.wide * 0.42, 0.012, 0, 0.09, 0.03, q.size * 0.9, "#ffd27a", "", 1, 0.5));
      }
      // an iron arm that holds it to the lighthouse
      if (!q.lamp && !q.slide && !q.lift && d > 1) { const A = G.basis(q.x / d * (d + COLUMN) / 2, q.y - T - 0.05, q.z / d * (d + COLUMN) / 2, Math.atan2(q.x, q.z)); G.box(A, 0, 0, 0, 0.13, 0.16, d - COLUMN, "#3c4252", "", 0, 0.4, 0.7); }
      const s = Math.sin(q.a), c = Math.cos(q.a);
      (q.crystals || []).forEach(([u, v], i) => crystal(q.x + u * s + v * c, q.y, q.z + u * c - v * s, i + q.y));
      if (q.sweep) { const t = clock * q.sweep, A = G.basis(q.x, q.y + 0.32, q.z, t); G.box(A, 0, 0, 0, 0.16, 0.16, q.size * 0.96, "#b070ff", "", 1, 2); G.box(A, 0, 0.1, 0, 0.42, 0.9, 0.42, "#3c4252", "", 0, 0.7, 0.8); [-1, 1].forEach(e => { const g = q.size * 0.46 * e; G.puff(q.x + Math.sin(t) * g, q.y + 0.35, q.z + Math.cos(t) * g, 0.4, "#b070ff", 0.7, true); }); }
      if (q.rest && level().flags) { const on = flag && flag.y >= q.y; G.box(M, q.wide * 0.4, 0.8, 0, 0.06, 1.6, 0.06, "#e8e4dc", "", 0, 0.9, 0.5); G.box(M, q.wide * 0.4, 1.35, 0.32, 0.03, 0.4, 0.6, on ? "#4fd07a" : "#8d8fa6", "", 0, 0.3); }
    }
    function draw(dt){
      const low = Fun.quality() === "low", s = Math.sin(cam.a), c = Math.cos(cam.a);
      if (state === "menu") { const t = clock * 0.12, y = 5 + (Math.sin(clock * 0.15) * 0.5 + 0.5) * Math.max(0, top - 6); Object.assign(cam, { x: Math.sin(t) * 13, z: Math.cos(t) * 13, y: y + 3, a: t + Math.PI, p: -0.2 }); }
      else if (state === "over" && b.won) {   // you made it: fly round the top while your climber dances
        const t = Math.atan2(b.x, b.z) + (Hub.lessMotion() ? 0.4 : 0.4 + Math.sin(clock * 0.3) * 0.5); Object.assign(cam, { x: Math.sin(t) * 10.5, z: Math.cos(t) * 10.5, y: top + 3.6, a: t + Math.PI, p: -0.2, dist: 9 });
      }
      else if (me.eyes && state === "play") Object.assign(cam, { x: b.x, y: b.y + 1.62, z: b.z });
      else {   // behind your climber, but never inside the lighthouse or a platform
        const cp = Math.cos(cam.p), sp = Math.sin(cam.p), hy = b.y + 1.7; let back = 0;
        while (back < 5.6) { const n = back + 0.25, x = b.x - s * cp * n, y = hy - sp * n, z = b.z - c * cp * n; if (y < 0.3 || (y < top && Math.hypot(x, z) < COLUMN + 0.35) || blocks.some(q => q.gone <= 0 && y < q.y + 0.2 && y > q.y - q.tall - 0.2 && over(q, x, z, 0.2))) break; back = n; }
        cam.dist = cam.dist === undefined || back < cam.dist ? back : cam.dist + (back - cam.dist) * Math.min(1, dt * 5);
        Object.assign(cam, { x: b.x - s * cp * cam.dist, y: hy - sp * cam.dist, z: b.z - c * cp * cam.dist });
      }
      scale = Fun.fit(canvas, W, H, scale, 2); hudScale = Fun.fit(hudCanvas, W, H, hudScale, 2);
      P.clock = clock; G.begin(cam, W / H, low);
      // the lighthouse: stripes, little windows, and the lamp room on top
      for (let y = 0, i = 0; y < top; y += 4, i++) {
        if (Math.abs(y - cam.y) > 60) continue;
        const h = Math.min(4, top - y); G.box(upright(0, y + h / 2, 0), 0, 0, 0, COLUMN * 2, COLUMN * 2, h, i % 2 ? "#2f7f88" : "#efe6d6", "", 0, 2, 0.35); G.box(upright(0, y, 0), 0, 0, 0, COLUMN * 2.08, COLUMN * 2.08, 0.18, "#3c4252", "", 0, 2, 0.6);
        const W2 = G.basis(0, y + 2, 0, i * 1.9); G.box(W2, 0, 0, COLUMN - 0.02, 0.6, 1, 0.16, "#3c4252", "", 0, 0.4); G.box(W2, 0, 0, COLUMN + 0.03, 0.44, 0.84, 0.14, "#ffd98a", "", 1, 0.3);
      }
      const lit = state === "over" && b.won;
      for (let i = 0; i < 8; i++) { const a = i * 0.785; G.box(G.basis(Math.sin(a) * 1.5, top + 1.5, Math.cos(a) * 1.5, a), 0, 0, 0, 0.12, 3, 0.12, "#3c4252", "", 0, 0.5, 0.7); }
      G.box(upright(0, top + 3.1, 0), 0, 0, 0, 3.8, 3.8, 0.3, "#c0503c", "", 0, 2, 0.4); G.box(G.basis(0, top + 3.2, 0, 0), 0, 0, 0, 3.2, 2, 3.2, "#c0503c", "", 0, 3, 0.4);
      G.box(G.basis(0, top + 1.5, 0, 0), 0, 0, 0, 1.1, 1.5, 1.1, lit ? "#fff0b0" : "#6a6f86", "", lit, 3, 1);
      if (lit) { G.puff(0, top + 1.5, 0, 2.2, "#ffd060", 0.45, true); [0, Math.PI].forEach(o => { const B = G.basis(0, top + 1.5, 0, clock * 1.4 + o); for (let i = 2; i < 13; i++) G.puff(B.f[0] * i * 1.5, top + 1.5, B.f[2] * i * 1.5, 0.6 + i * 0.1, "#ffdc80", 0.09, true); }); }
      blocks.forEach(q => { if (Math.abs(q.y - cam.y) < (low ? 22 : 40)) drawBlock(q); });
      // clouds drift round the tower, so you can tell how high you are
      for (let y = 12, i = 0; y < top + 10; y += 5, i++) { if (Math.abs(y - cam.y) > 40) continue; const a = i * 2.3 + clock * 0.03; for (let k = 0; k < 4; k++) G.puff(Math.sin(a + k * 0.09) * 17, y + (k % 2) * 0.5, Math.cos(a + k * 0.09) * 17, 2.2 + (k % 3) * 0.5, "#fff1ea", 0.5); }
      if (state !== "menu") {
        const under = blocks.filter(q => q.gone <= 0 && q.y <= b.y + 0.05 && over(q, b.x, b.z, 0)).reduce((y, q) => Math.max(y, q.y), 0);
        G.blob(b.x, under + 0.03, b.z, [0, 1, 0], 0.34, "#000000", 0.35);   // a round shadow right below you shows where you'll land
        if (!(me.eyes && state === "play") && !(cam.dist < 0.8)) P.body(b, { col: "#e8743a", gear: "", two: false, party: !!(state === "over" && b.won), empty: true }); else if (!low) P.shade(b);
      }
      bits.forEach(q => G.box(G.basis(q.x, q.y, q.z, q.t * 9, q.t * 7), 0, 0, 0, 0.12, 0.12, 0.12, q.col, "", 0, 0.4));
      G.end(clock, 1); drawHud(dt);
    }
    function text(s, x, y, size, col, align){
      ctx.font = `800 ${size}px "Bricolage Grotesque", system-ui, sans-serif`; ctx.textAlign = align || "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
      ctx.lineWidth = size * 0.22; ctx.strokeStyle = "rgba(20,18,44,0.8)"; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y);
    }
    const clockText = t => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
    function drawHud(dt){
      ctx.setTransform(hudScale, 0, 0, hudScale, 0, 0); ctx.clearRect(0, 0, W, H);
      if (state === "menu") return;
      // a little tower on the right shows how far up you are
      const x = W - 34, y0 = H - 50, h = H - 120, at = v => y0 - clamp(v / top, 0, 1) * h;
      ctx.fillStyle = "rgba(20,18,44,0.6)"; ctx.fillRect(x - 9, y0 - h - 4, 18, h + 8); ctx.fillStyle = "#efe6d6"; ctx.fillRect(x - 5, y0 - h, 10, h);
      ctx.fillStyle = "#2f7f88"; for (let i = 0; i < 6; i++) ctx.fillRect(x - 5, y0 - h + (i * 2 + 1) * h / 12, 10, h / 12);
      ctx.fillStyle = "#ffd27a"; ctx.fillRect(x - 11, at(highest) - 1.5, 22, 3); ctx.font = "20px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("💡", x, y0 - h - 18);
      ctx.beginPath(); ctx.arc(x, at(b.y), 8, 0, 7); ctx.fillStyle = "#e8743a"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.stroke();
      const rest = level().time - time; text(clockText(Math.max(0, rest)), W / 2, 26, 24, rest < 30 ? "#ff9d8a" : "#ffffff");
      fx.draw(ctx, dt);
    }
    let shown = "";
    function showTop(){ const t = [`⬆ ${Math.round(state === "menu" ? 0 : b.y)} m`, `⏱ ${clockText(time)}`]; if (t.join() !== shown) { shown = t.join(); $("spHigh").textContent = t[0]; $("spTime").textContent = t[1]; } }

    /* ---------------- the menu, pause and end panels ---------------- */
    function showPanel(kind){
      panel.hidden = false;
      const best = me.best[clamp(me.level, 0, 2)];
      if (kind === "menu") panel.innerHTML = `<div class="game-panel-title">Storm Spire</div>
        <div class="game-panel-text">The storm blew the lighthouse's lamp out! Climb to the top and light it again. Don't touch the purple crystals, and don't look down…</div>
        <button class="btn" data-do="play" type="button">▶ Climb!</button>
        <div class="sp-row" role="group" aria-label="How hard">${LEVELS.map((l, i) => `<button class="sp-chip${me.level === i ? " on" : ""}" data-level="${i}" aria-pressed="${me.level === i}" type="button">${l.icon} ${l.name}</button>`).join("")}</div>
        <div class="game-panel-text">${level().pieces} pieces, ${level().flags ? "with flags to go back to" : "no flags: fall and you climb again!"}${best ? ` Best time: ${clockText(best)}.` : ""}</div>`;
      else if (kind === "paused") panel.innerHTML = `<div class="game-panel-title">Paused</div><button class="btn" data-do="resume" type="button">▶ Carry on</button><button class="btn ghost" data-do="menu" type="button">Back to the menu</button>`;
      else panel.innerHTML = `<div class="game-panel-title">${b.won ? record ? "🏆 New best time!" : "💡 The lamp is on!" : "The storm got you!"}</div>
        <div class="game-panel-text">${b.won ? `You climbed ${Math.round(top)} m in ${clockText(time)}` : `Time's up! You got ${Math.round(highest)} of ${Math.round(top)} m high`}, with ${falls} big fall${falls === 1 ? "" : "s"}.${best ? ` Best time: ${clockText(best)}.` : ""}</div>
        <button class="btn" data-do="play" type="button">▶ New tower</button><button class="btn ghost" data-do="same" type="button">🔁 Same tower again</button><button class="btn ghost" data-do="menu" type="button">Back to the menu</button>`;
    }
    function toMenu(){ state = "menu"; paused = false; time = 0; build(shuffled(level().pieces), level().fast); showPanel("menu"); showTop(); }
    panel.addEventListener("click", ev => {
      const go = ev.target.closest("[data-do]"), l = ev.target.closest("[data-level]");
      if (l) { me.level = +l.dataset.level; Hub.saveStore(); Fun.sfx.pop(); toMenu(); panel.querySelector(`[data-level="${me.level}"]`).focus({ preventScroll: true }); return; }
      if (!go) return;
      const what = go.dataset.do;
      if (what === "menu") { toMenu(); return; }
      if (what === "resume") { paused = false; Fun.release(keys); panel.hidden = true; } else start(what === "same");
      grabMouse(); canvas.focus();
    });
    const playing = () => open && !paused && state === "play";
    function pause(){ if (!playing()) return; paused = true; Fun.release(keys); stick.reset(); showPanel("paused"); if (locked()) document.exitPointerLock(); }

    /* ---------------- mouse, keys and thumbs ---------------- */
    let drag = null, wasLocked = false, lockedAt = 0;
    function grabMouse(){ if (!matchMedia("(pointer: fine)").matches || locked() || !canvas.requestPointerLock) return; try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) { /* dragging still works */ } }
    function look(dx, dy, speed){ if (!playing()) return; cam.a += dx * speed; cam.p = clamp(cam.p - dy * speed, -1.2, me.eyes ? 1.2 : 0.5); }
    canvas.tabIndex = -1;
    document.addEventListener("pointerlockchange", () => {
      if (locked()) { wasLocked = true; lockedAt = performance.now(); hint.show("Esc gives you your mouse back", 2500); if (!playing()) document.exitPointerLock(); }
      else if (wasLocked) { wasLocked = false; pause(); }
    });
    // browsers sometimes report one giant jump just as the mouse is grabbed; skip those so your view doesn't spin
    document.addEventListener("mousemove", e => { if (locked() && performance.now() - lockedAt > 150 && Math.hypot(e.movementX, e.movementY) < 300) look(e.movementX, e.movementY, 0.0026); });
    canvas.addEventListener("pointerdown", e => { e.preventDefault(); canvas.focus(); if (!playing() || locked()) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (e.pointerType === "mouse") grabMouse(); else canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", e => { if (!drag || drag.id !== e.pointerId || locked()) return; look(e.clientX - drag.x, e.clientY - drag.y, 0.007); drag.x = e.clientX; drag.y = e.clientY; });
    ["pointerup", "pointercancel"].forEach(n => window.addEventListener(n, e => { if (drag && drag.id === e.pointerId) drag = null; }));
    Fun.holdButtons(overlay.querySelectorAll("[data-spkey]"), keys, "spkey");
    const KEYS = { KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", KeyD: "right", ArrowLeft: "turnL", ArrowRight: "turnR", Space: "jump", KeyV: "eyes" };
    window.addEventListener("keydown", e => {
      if (!playing() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "KeyP") { pause(); return; }
      const k = KEYS[e.code]; if (k) { e.preventDefault(); keys[k] = true; }
    });
    window.addEventListener("keyup", e => { const k = KEYS[e.code]; if (k) keys[k] = false; });
    window.addEventListener("blur", () => { Fun.release(keys); pause(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
    $("spExit").addEventListener("click", () => Hub.leave());

    const loop = Fun.animate(dt => { if (!paused) { step(dt); showTop(); } draw(paused ? 0 : dt); });
    // for tests/storm-spire.mjs: a robot climbs a tower of the pieces you name, as fast as the computer can go. Gives back the
    // number of the platform it got stuck on, or -1 when it reached the lamp. Crystals are switched off: it isn't clever enough to dodge
    window.__sp = {
      pieces: Object.keys(PIECES), get top(){ return top; }, get blocks(){ return blocks; }, body: b,
      climb(pieces, fast){
        state = "test"; build(pieces, fast); clock = 0; place(blocks[0]); b.calm = true;
        let on = 0, t = 0; const dt = 1 / 60;
        while (t < 60 * pieces.length + 30) {
          t += dt; moveBlocks(dt);
          on = Math.max(on, blocks.indexOf(b.last));
          if (on === blocks.length - 1) { b.calm = false; return -1; }
          if (b.y < blocks[on].y - 5) break;
          const q = blocks[Math.min(on + 1, blocks.length - 1)], d = Math.hypot(q.x, q.z), tx = q.lamp ? b.x * 0.55 : q.x, tz = q.lamp ? b.z * 0.55 : q.z, dx = tx - b.x, dz = tz - b.z, l = Math.hypot(dx, dz) || 1;
          let wx = dx / l, wz = dz / l, jump = false;
          if (b.ground) {
            const edge = !b.on || !over(b.on, b.x + wx * 0.3, b.z + wz * 0.3, 0.05), ready = q.y - b.y < 1.25 && q.gone <= 0 && (l < 3.7 || q.size > 2.5 || d === 0);
            if (edge) { if (ready) jump = true; else wx = wz = 0; }
          } else if (l < 0.25) wx = wz = 0;
          move(wx, wz, jump, dt);
        }
        b.calm = false; return on;
      },
      show(pieces, i){ start(); build(pieces, 1); place(blocks[i]); flag = blocks[0]; }
    };

    return {
      open(){
        open = true; Fun.screen(overlay, true); sound.refresh();
        if (!G) { panel.innerHTML = `<div class="game-panel-title">Storm Spire</div><div class="game-panel-text">This game needs 3D graphics (WebGL), and this browser doesn't have them switched on. Try another browser or a newer device.</div>`; return; }
        toMenu(); loop.open();
      },
      close(){ open = false; loop.close(); Fun.release(keys); stick.reset(); hint.hide(); if (locked()) document.exitPointerLock(); Fun.screen(overlay, false); }
    };
  }
})();
