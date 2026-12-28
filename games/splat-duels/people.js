/* The people, gear and targets that Rivals and Laser Zone are drawn with. Everything hangs on frames from paint3d.js.
     const P = SplatPeople(G)                  G is the painter from SplatGL
     P.clock = seconds                         so spinning things spin
     P.gear(M, id, colour, layer)              a blaster, sword or other gear, held at the frame M
     P.body(b, { col, gear, two, party, empty })  a player: b has x, y, z, a (turn), p (look up), size, look, vx, vz, ground, walk, slide, frozen, swing;
                                               col is the shirt, gear is what they hold, two = with both hands, party = dancing, empty = empty hands
     P.hands(h, gun, main, look, col)          your own hands round the gear you hold
     P.shade(b)                                only the shadow of a body, for the player whose eyes you look through
     P.target(b, fall)                         a round target on a stand: b has x, y, z, a, r (size), t (how long it's been up), gold, friend, silly (one of SplatPeople.SILLY)
     SplatPeople.MIDDLE                        how high the bullseye is */
(function(){
  "use strict";
  const MIDDLE = 1.35;
  window.SplatPeople = function(G){
    const me = { clock: 0 };
    // a blaster, sword or whatever it is, held at the frame M and pointing forwards
    function drawGear(M, id, col, L){
      // greys and blacks are metal, browns are wood, and the team colour is a little tank of paint
      const n = q => parseInt(q, 16), feel = c => { const r = n(c.slice(1, 3)), g = n(c.slice(3, 5)), q = n(c.slice(5, 7)), hi = Math.max(r, g, q); return c === col ? 0.95 : (hi - Math.min(r, g, q)) / (hi || 1) < 0.45 ? 0.8 : r > q * 2 && hi < 190 ? 0.3 : 0.6; };
      const b = (x, y, z, w, h, d, c, glow, round) => { const pipe = round === undefined && z > 0.3 && d > 0.12 && Math.abs(w - h) < 0.011; G.box(M, x, y, z, w, h, d, c, L, glow === 0.9 ? 1 : 0, pipe ? 2 : round === undefined ? 0.35 : round, feel(c)); };
      const grip = c => { const g = G.tilt(M, 0, -0.1, -0.03, 0.28); G.box(g, 0, -0.04, 0, 0.055, 0.17, 0.075, c, L, 0, 0.6, 0.3); G.box(M, 0, -0.09, 0.075, 0.018, 0.018, 0.1, "#15181f", L, 0, 0.5, 0.7); G.box(M, 0, -0.065, 0.12, 0.016, 0.06, 0.016, "#15181f", L, 0, 0.5, 0.7); };
      if (id === "blaster") {
        b(0, 0.01, 0.1, 0.085, 0.11, 0.44, "#d3d8df"); b(0, 0.045, 0.1, 0.06, 0.05, 0.46, "#39404d"); b(0, 0.02, 0.42, 0.055, 0.055, 0.24, "#39404d"); b(0, 0.02, 0.55, 0.075, 0.075, 0.05, "#15181f", 0, 2); b(0, 0.02, 0.577, 0.04, 0.04, 0.012, "#000000", 0, 2);
        b(0, 0.125, 0.06, 0.09, 0.09, 0.2, col, 0, 1); b(0, 0.125, 0.165, 0.07, 0.07, 0.03, "#39404d", 0, 2); b(0, 0.085, 0.34, 0.012, 0.04, 0.02, "#15181f"); b(0, -0.035, 0.26, 0.06, 0.05, 0.2, "#39404d", 0, 0.5); grip("#2a2f3a"); return;
      }
      if (id === "assault") {
        b(0, 0.01, 0.06, 0.07, 0.1, 0.42, "#434a45"); b(0, 0.02, 0.36, 0.075, 0.085, 0.26, "#353b37", 0, 0.5); [0.28, 0.34, 0.4, 0.46].forEach(z => b(0, 0.03, z, 0.079, 0.02, 0.03, "#15181f"));
        b(0, 0.025, 0.6, 0.032, 0.032, 0.26, "#22262c", 0, 2); b(0, 0.025, 0.73, 0.05, 0.05, 0.09, "#15181f", 0, 2); b(0, 0.025, 0.777, 0.024, 0.024, 0.01, "#000000", 0, 2);
        const m = G.tilt(M, 0, -0.06, 0.16, -0.22); G.box(m, 0, -0.09, 0, 0.045, 0.2, 0.085, col, L, 0, 0.3, 0.9); b(0, 0.068, 0.12, 0.035, 0.014, 0.4, "#22262c");
        b(0, 0.11, 0.08, 0.05, 0.065, 0.13, "#22262c", 0, 0.4); b(0, 0.115, 0.147, 0.036, 0.042, 0.006, "#7fd8ff", 0, 2); b(0, 0.115, 0.013, 0.036, 0.042, 0.006, "#7fd8ff", 0, 2);
        b(0, -0.005, -0.2, 0.05, 0.05, 0.14, "#22262c", 0, 0.9); b(0, -0.02, -0.3, 0.055, 0.13, 0.12, "#434a45", 0, 0.4); grip("#22262c"); return;
      }
      if (id === "sniper") {
        b(0, -0.01, 0.06, 0.07, 0.1, 0.56, "#4a5a40"); b(0, 0.03, 0.62, 0.034, 0.034, 0.72, "#22262c", 0, 2); b(0, 0.03, 1.0, 0.055, 0.055, 0.1, "#15181f", 0, 2); b(0, -0.03, -0.27, 0.06, 0.13, 0.18, "#4a5a40", 0, 0.5);
        b(0, 0.125, 0.08, 0.05, 0.05, 0.3, "#15181f", 0, 2); [0.25, -0.09].forEach(z => b(0, 0.125, z, 0.075, 0.075, 0.07, "#15181f", 0, 2)); [0.287, -0.127].forEach(z => b(0, 0.125, z, 0.055, 0.055, 0.006, "#6fb8ff", 0, 2)); [0, 0.16].forEach(z => b(0, 0.08, z, 0.03, 0.05, 0.03, "#22262c"));
        b(0.06, 0.02, -0.02, 0.07, 0.02, 0.02, "#c9d1de", 0, 1); b(0, -0.09, 0.15, 0.045, 0.09, 0.1, col); grip("#3a4732"); return;
      }
      if (id === "scatter") {
        [-1, 1].forEach(i => { b(i * 0.026, 0.035, 0.42, 0.048, 0.048, 0.5, "#39404d", 0, 2); b(i * 0.026, 0.035, 0.673, 0.032, 0.032, 0.008, "#000000", 0, 2); });
        b(0, 0.01, 0.08, 0.085, 0.11, 0.24, "#aeb6c2"); b(0, -0.02, 0.36, 0.08, 0.06, 0.24, "#7a4a24", 0, 0.7); b(0, -0.03, -0.18, 0.06, 0.12, 0.26, "#7a4a24", 0, 0.6); [-0.04, 0, 0.04].forEach(z => b(0.048, 0.02, 0.08 + z, 0.02, 0.07, 0.026, col, 0, 1)); grip("#7a4a24"); return;
      }
      if (id === "minigun") {
        for (let i = 0; i < 6; i++) { const a = i * 1.047 + me.clock * 9, x = Math.sin(a) * 0.045, y = Math.cos(a) * 0.045; b(x, y, 0.5, 0.032, 0.032, 0.62, "#8d95a3", 0, 2); b(x, y, 0.812, 0.02, 0.02, 0.006, "#000000", 0, 2); }
        [0.3, 0.55, 0.76].forEach(z => b(0, 0, z, 0.15, 0.15, 0.035, "#22262c", 0, 2)); b(0, 0, 0.1, 0.16, 0.16, 0.26, "#4a515e", 0, 2); b(0, 0, -0.06, 0.12, 0.12, 0.12, "#22262c", 0, 2);
        b(-0.12, -0.02, 0.08, 0.1, 0.17, 0.17, col, 0, 0.3); b(0, 0.12, 0.06, 0.03, 0.03, 0.2, "#22262c", 0, 1); [-0.03, 0.15].forEach(z => b(0, 0.095, z, 0.025, 0.06, 0.025, "#22262c")); grip("#22262c"); return;
      }
      if (id === "rocket") {
        b(0, 0.05, 0.12, 0.15, 0.15, 0.95, "#56654a", 0, 2); b(0, 0.05, 0.6, 0.19, 0.19, 0.07, "#22262c", 0, 2); b(0, 0.05, -0.36, 0.2, 0.2, 0.08, "#22262c", 0, 2); b(0, 0.05, 0.64, 0.12, 0.12, 0.2, col, 0, 3);
        [-0.12, 0.3].forEach(z => b(0, 0.05, z, 0.158, 0.158, 0.025, "#c9b36a", 0, 2)); b(-0.1, 0.1, 0.12, 0.05, 0.07, 0.12, "#22262c", 0, 0.4); b(-0.1, 0.1, 0.057, 0.036, 0.05, 0.006, "#7fd8ff", 0, 2); b(0, -0.06, 0.28, 0.05, 0.1, 0.06, "#22262c"); grip("#22262c"); return;
      }
      if (id === "bubble") {
        b(0, 0.02, 0.2, 0.12, 0.12, 0.5, "#8d95a3", 0, 2); b(0, 0.02, 0.46, 0.17, 0.17, 0.05, "#22262c", 0, 2); b(0, 0.02, 0.487, 0.12, 0.12, 0.008, "#000000", 0, 2); b(0, -0.01, -0.03, 0.09, 0.12, 0.2, "#39404d");
        b(0, -0.05, 0.16, 0.17, 0.17, 0.12, "#4a515e", 0, 2); for (let i = 0; i < 5; i++) b(Math.sin(i * 1.257) * 0.052, -0.05 + Math.cos(i * 1.257) * 0.052, 0.21, 0.045, 0.045, 0.04, col, 0, 3); b(0, 0.1, 0.42, 0.012, 0.04, 0.02, "#22262c"); b(0, -0.02, -0.2, 0.05, 0.12, 0.18, "#39404d", 0, 0.5); grip("#22262c"); return;
      }
      if (id === "crossbow") {
        b(0, -0.01, 0.12, 0.05, 0.065, 0.6, "#7a4a24", 0, 0.4); b(0, -0.03, -0.24, 0.05, 0.13, 0.18, "#7a4a24", 0, 0.5); b(0, 0.03, 0.18, 0.026, 0.014, 0.5, "#22262c");
        [-1, 1].forEach(i => { const w = G.tilt(M, i * 0.02, 0.015, 0.4, 0, -i * 1.15), k = G.tilt(M, i * 0.28, 0.015, 0.27, 0, i * 1.03 + 3.14); G.box(w, 0, 0, -0.14, 0.025, 0.045, 0.3, "#39404d", L, 0, 0.5, 0.8); G.box(k, 0, 0.02, -0.16, 0.006, 0.006, 0.34, "#e8e2d0", L, 0, 1); });
        b(0, 0.048, 0.24, 0.014, 0.014, 0.46, col, 0, 2); b(0, 0.048, 0.48, 0.03, 0.03, 0.05, "#c9d1de", 0, 3); b(0, 0.1, 0.02, 0.035, 0.035, 0.16, "#15181f", 0, 2); b(0, 0.065, 0.02, 0.02, 0.04, 0.05, "#15181f"); grip("#6a3f1e"); return;
      }
      if (id === "zoomer") {
        b(0, 0, 0.06, 0.065, 0.1, 0.5, "#5a606b"); b(0, 0.025, 0.55, 0.036, 0.036, 0.56, "#22262c", 0, 2); b(0, 0.025, 0.83, 0.06, 0.06, 0.08, "#15181f", 0, 2); b(0, -0.02, -0.26, 0.055, 0.12, 0.18, "#5a606b", 0, 0.5); b(0, 0.115, 0.08, 0.05, 0.05, 0.26, "#15181f", 0, 2);
        [0.23, -0.07].forEach(z => b(0, 0.115, z, 0.07, 0.07, 0.06, "#15181f", 0, 2)); [0.262, -0.102].forEach(z => b(0, 0.115, z, 0.05, 0.05, 0.006, "#6fb8ff", 0, 2)); b(0, 0.075, 0.08, 0.025, 0.04, 0.12, "#22262c"); b(0, -0.09, 0.16, 0.042, 0.1, 0.09, col); grip("#22262c"); return;
      }
      if (id === "bow") {
        // the bow bends towards you at both ends, with a string between the tips
        b(0, 0, 0.12, 0.035, 0.18, 0.045, "#4a2c18", 0, 0.7);
        [1, -1].forEach(i => {
          let y = 0.07, z = 0.12;   // each piece starts where the last one stopped
          for (let j = 0; j < 6; j++) { const a = 0.05 + j * 0.17; G.box(G.tilt(M, 0, i * y, z, i * a), 0, i * 0.04, 0, 0.034 - j * 0.003, 0.1, 0.026, j === 5 ? "#22262c" : "#9a6232", L, 0, 0.8, 0.4); y += Math.cos(a) * 0.08; z -= Math.sin(a) * 0.08; }
          b(0, i * y / 2, z, 0.006, y, 0.006, "#e8e2d0", 0, 1);
        });
        b(0, 0, 0.14, 0.014, 0.014, 0.6, "#c9a06a", 0, 2); b(0, 0, 0.45, 0.03, 0.03, 0.06, col, 0, 3); [0, 1].forEach(i => b(0, 0, -0.1, i ? 0.05 : 0.006, i ? 0.006 : 0.05, 0.09, col, 0, 0.2)); return;
      }
      if (id === "revolver") {
        b(0, 0.045, 0.22, 0.04, 0.04, 0.32, "#c9d1de", 0, 2); b(0, 0.02, 0.2, 0.03, 0.03, 0.26, "#8d95a3"); b(0, 0.045, 0.383, 0.022, 0.022, 0.006, "#000000", 0, 2); b(0, 0.015, 0.02, 0.045, 0.11, 0.17, "#c9d1de");
        b(0, 0.015, 0.03, 0.095, 0.095, 0.11, "#8d95a3", 0, 2); for (let i = 0; i < 6; i++) b(Math.sin(i * 1.047) * 0.03, 0.015 + Math.cos(i * 1.047) * 0.03, 0.088, 0.02, 0.02, 0.008, col, 0, 2); b(0, 0.075, 0.36, 0.01, 0.025, 0.03, "#22262c"); b(0, 0.075, -0.07, 0.02, 0.05, 0.03, "#8d95a3"); grip("#7a4a24"); return;
      }
      if (id === "sword") { b(0, 0, 0, 0.06, 0.06, 0.2, "#4a5268"); b(0, 0, 0.12, 0.24, 0.07, 0.05, "#ffcf33"); b(0, 0, 0.52, 0.12, 0.05, 0.76, col, 0.9); }
      else if (id === "hammer") { b(0, 0, 0.3, 0.06, 0.06, 0.75, "#ffcf33"); b(0, 0, 0.72, 0.24, 0.46, 0.24, "#ff5d6c"); b(0, 0.25, 0.72, 0.27, 0.05, 0.27, "#fff3b8"); b(0, -0.25, 0.72, 0.27, 0.05, 0.27, "#fff3b8"); }
      else if (id === "katana") { b(0, 0, 0, 0.05, 0.05, 0.28, "#22283a"); b(0, 0, 0.15, 0.15, 0.13, 0.03, "#ffcf33"); b(0, 0, 0.62, 0.025, 0.07, 0.92, "#eef3fa"); b(0, -0.035, 0.62, 0.03, 0.02, 0.92, col, 1); }
      else if (id === "scythe") { b(0, 0, 0.35, 0.05, 0.05, 1.3, "#6a4423"); b(-0.18, 0, 1, 0.42, 0.05, 0.13, "#c9d1de"); b(-0.46, 0, 0.93, 0.22, 0.05, 0.1, "#c9d1de"); b(-0.62, 0, 0.84, 0.14, 0.04, 0.07, col, 1); }
      else if (id === "chainsaw") { const j = Math.sin(me.clock * 90) * 0.012; b(0, j, 0.05, 0.2, 0.22, 0.32, "#ff7a1a"); b(0, 0.15, 0.02, 0.05, 0.06, 0.26, "#22283a"); b(0, j, 0.55, 0.05, 0.15, 0.7, "#c9d1de"); for (let i = 0; i < 6; i++) { const z = 0.25 + ((i * 0.11 + me.clock * 2) % 0.66); b(0, 0.085 + j, z, 0.055, 0.03, 0.05, col, 1); b(0, -0.085 + j, 1.13 - z, 0.055, 0.03, 0.05, col, 1); } }
      else if (id === "shield") { b(0, 0.12, 0.2, 0.62, 0.34, 0.05, "#39435c"); b(0, -0.3, 0.2, 0.62, 0.5, 0.05, "#39435c"); b(0, 0.42, 0.2, 0.62, 0.08, 0.05, "#39435c"); [-1, 1].forEach(s => b(s * 0.24, 0.33, 0.2, 0.14, 0.12, 0.05, "#39435c")); b(0, -0.22, 0.235, 0.4, 0.13, 0.02, col, 1); }
      else { b(0, 0, 0.16, 0.24, 0.22, 0.26, "#ff4d5e"); b(0, 0, 0, 0.17, 0.16, 0.1, "#ffffff"); }
    }
    // a target on its stand: rings of red and white (or gold), all facing you. It flips up, and falls over backwards when you hit it
    // silly targets: a homework monster, an alarm clock or a stinky sock. They're as big as a round target, and the little bullseye is the middle
    function drawSilly(b, up){
      const t = me.clock * 6 + b.x, hop = Math.abs(Math.sin(t)) * 0.06, F = G.tilt(G.basis(b.x, b.y, b.z, b.a, 0), 0, 0, 0, -(1 - up) * 1.5), k = b.r / 0.55, C = MIDDLE;
      const B = (x, y, z, w, h, d, q, round, shine) => G.box(F, x * k, C + y * k, z * k, w * k, h * k, d * k, q, "", 0, round === undefined ? 0.5 : round, shine === undefined ? 0.25 : shine);
      const eyes = (x, y, z, size) => [-1, 1].forEach(s => { B(s * x, y, z, size, size, size * 0.7, "#ffffff", 3, 0.9); B(s * x + Math.sin(t * 0.4) * size * 0.14, y, z + size * 0.32, size * 0.45, size * 0.45, size * 0.2, "#14161c", 3, 1); });
      const middle = z => { B(0, 0, z, 0.34, 0.34, 0.02, "#f2efe8", 2); B(0, 0, z + 0.008, 0.24, 0.24, 0.02, "#c8202c", 2); B(0, 0, z + 0.016, 0.12, 0.12, 0.02, "#f0b51e", 2); };
      const legs = (x, y, q) => [-1, 1].forEach(s => { const h = C + (y - 0.02) * k; G.box(F, s * x * k, h / 2, 0, 0.09, h, 0.09, q, "", 0, 0.9, 0.2); G.box(F, s * x * k, 0.06 + (s > 0 ? hop : 0), 0.07, 0.17, 0.12, 0.3, "#23211f", "", 0, 0.9, 0.5); });
      if (b.silly === "monster") {   // a sheet of homework with teeth, and red marks all over it
        legs(0.2, -0.5, "#7a4ab0"); B(0, 0, 0, 0.92, 1.1, 0.1, "#f4f1e6", 0.25); B(-0.36, 0, 0.052, 0.015, 1.02, 0.01, "#e06a6a", 0);
        for (let i = 0; i < 9; i++) B(0, 0.46 - i * 0.115, 0.05, 0.86, 0.012, 0.01, "#8fb4e0", 0);
        eyes(0.17, 0.34, 0.08, 0.2); [-1, 1].forEach(s => G.box(G.tilt(F, s * 0.17 * k, C + 0.47 * k, 0.12 * k, 0), 0, 0, 0, 0.2 * k, 0.05 * k, 0.05 * k, "#5a2d8a", "", 0, 0.8));
        B(0, -0.34, 0.055, 0.56, 0.2, 0.03, "#5a1420", 0.6); for (let i = 0; i < 6; i++) B(-0.21 + i * 0.084, i % 2 ? -0.28 : -0.4, 0.08, 0.06, 0.08, 0.03, "#ffffff", 0.4);
        [-1, 1].forEach(s => { const A = G.tilt(F, s * 0.46 * k, C + 0.05 * k, 0, 1.2 + Math.sin(t + s) * 0.5, s * 0.5); G.box(A, 0, -0.2 * k, 0, 0.08 * k, 0.4 * k, 0.08 * k, "#7a4ab0", "", 0, 0.9); G.box(A, 0, -0.42 * k, 0, 0.15 * k, 0.15 * k, 0.15 * k, "#7a4ab0", "", 0, 3); });
        middle(0.07);
      } else if (b.silly === "clock") {   // a grumpy alarm clock that never stops ringing
        const j = Math.sin(t * 9) * 0.02; legs(0.26, -0.42, "#aeb6c2"); B(j, 0, -0.03, 1.08, 1.08, 0.24, "#d8342c", 2, 0.85); B(j, 0, 0.07, 0.92, 0.92, 0.06, "#f6f3ea", 2);
        [-1, 1].forEach(s => { B(s * 0.32 + j * 2, 0.56, -0.03, 0.36, 0.26, 0.3, "#e0b030", 3, 1); B(s * 0.32, 0.45, -0.03, 0.05, 0.14, 0.05, "#aeb6c2"); }); B(j * 6, 0.62, -0.03, 0.09, 0.16, 0.09, "#aeb6c2", 1, 1);
        for (let i = 0; i < 12; i++) B(Math.sin(i * 0.5236) * 0.39 + j, Math.cos(i * 0.5236) * 0.39, 0.1, 0.05, 0.05, 0.02, "#22262c", 0.5); eyes(0.16, 0.24, 0.1, 0.15);
        [-1, 1].forEach(s => B(s * 0.16, 0.34, 0.14, 0.17, 0.035, 0.03, "#22262c", 0.8)); B(j, -0.27, 0.1, 0.26, 0.05, 0.02, "#22262c", 0.9); middle(0.11);
      } else {   // a stinky sock with flies buzzing round it
        const q = "#e9e6da", s2 = "#3a8a5c"; B(0, 0.12, 0, 0.5, 0.86, 0.3, q, 0.7); B(0.2, -0.34, 0, 0.82, 0.36, 0.32, q, 1); B(0.53, -0.34, 0, 0.2, 0.33, 0.33, s2, 1); B(-0.1, -0.4, 0, 0.32, 0.28, 0.33, s2, 1);
        [0.5, 0.36].forEach(y => B(0, y, 0, 0.53, 0.08, 0.33, s2, 0.6)); eyes(0.12, 0.25, 0.14, 0.15); B(0.36, -0.28, 0.15, 0.13, 0.11, 0.04, "#8a6a4a", 1); G.box(F, 0, (C - 0.5 * k) / 2, 0, 0.07, C - 0.5 * k, 0.07, "#8a6238", "", 0, 0.5); G.box(F, 0, 0.04, 0, 0.45, 0.08, 0.36, "#6e4a2a", "", 0, 0.2);
        for (let i = 0; i < 4; i++) { const a = t * 0.7 + i * 1.57; B(Math.sin(a) * 0.6, 0.45 + Math.sin(a * 2.3) * 0.2, Math.cos(a) * 0.5, 0.045, 0.035, 0.055, "#14161c", 3); }
        for (let i = 0; i < 3; i++) { const h = (me.clock * 0.5 + i / 3) % 1; G.puff(b.x + Math.sin(i * 2 + h * 4) * 0.2, b.y + C + (0.6 + h * 0.6) * k, b.z, 0.16 + h * 0.16, "#9acb4a", (1 - h) * 0.5 * up); }
        middle(0.17);
      }
    }
    function drawTarget(b, fall){
      if (b.silly) { drawSilly(b, fall === undefined ? Math.min(1, b.t * 5) : fall); return; }
      const up = fall === undefined ? Math.min(1, b.t * 5) : fall, M = G.tilt(G.basis(b.x, b.y, b.z, b.a, 0), 0, 0.08, 0, -(1 - up) * 1.5), R = b.r * 2;
      const A = b.friend ? "#2a9d4a" : b.gold ? "#e0a21a" : "#c8202c", B = b.gold ? "#fff0b8" : "#f2efe8";
      G.box(G.basis(b.x, b.y, b.z, b.a, 0), 0, 0.04, 0, 0.5, 0.08, 0.4, "#6e4a2a", "", 0, 0.2, 0.25);
      G.box(M, 0, (MIDDLE - b.r) / 2, -0.05, 0.09, MIDDLE - b.r + 0.2, 0.07, "#8a6238", "", 0, 0.2, 0.25);
      G.box(M, 0, MIDDLE - 0.08, -0.03, R * 1.05, R * 1.05, 0.07, "#7a5530", "", 0, 2, 0.2);
      [[1, A], [0.82, B], [0.65, A], [0.47, B], [0.3, b.friend ? "#2a9d4a" : b.gold ? "#ffffff" : "#f0b51e"]].forEach(([k, c], i) => G.box(M, 0, MIDDLE - 0.08, 0.012 + i * 0.005, R * k, R * k, 0.02, c, "", 0, 2, b.gold ? 0.95 : 0.3));
    }
    // a player: joints at the knees, hips, shoulders and elbows, and clothes made of cloth
    function drawBody(b, o){
      const M = G.basis(b.x, b.y, b.z, b.a, 0), k = b.size, team = o.col, look = b.look, party = o.party, cold = b.frozen > 0, c = q => cold ? "#a8e4ff" : q;
      const speed = Math.min(1, Math.hypot(b.vx, b.vz) / 5), stride = b.ground ? Math.sin(b.walk) * speed * 0.75 : 0.45, sliding = b.slide > 0, low = sliding ? -0.55 : 0;
      const part = (F, x, y, z, w, h, d, q, round, shine, glow) => G.box(F, x * k, y * k, z * k, w * k, h * k, d * k, c(q), "", glow, round === undefined ? 0.8 : round, cold ? 0.9 : shine === undefined ? 0.12 : shine);
      const from = (F, x, y, z, swing, turn) => G.tilt(F, x * k, y * k, z * k, swing, turn);
      const vest = "#2b3038", boot = "#23211f";
      const lean = from(M, 0, 0.92 + low, 0, sliding ? 0.35 : -speed * 0.08);
      [[-0.115, stride], [0.115, -stride]].forEach(([x, s]) => {
        const thigh = from(M, x, 0.93 + low, 0, sliding ? 1.35 + x : s), shin = from(thigh, 0, -0.42, 0, sliding ? -0.35 : -Math.max(0.06, b.ground ? speed * (0.5 - Math.cos(b.walk + (x < 0 ? 0 : 3.14)) * 0.45) : 0.7));
        part(thigh, 0, -0.2, 0, 0.19, 0.5, 0.2, look.pants); part(shin, 0, -0.17, 0, 0.15, 0.44, 0.16, look.pants); part(shin, 0, 0, 0.05, 0.13, 0.14, 0.1, vest, 0.7);
        part(shin, 0, -0.36, 0, 0.155, 0.16, 0.17, boot, 0.6, 0.45); part(shin, 0, -0.455, 0.055, 0.15, 0.1, 0.29, boot, 0.8, 0.45);
      });
      // hips, belt, shirt in the team colour, and a vest with pockets
      part(lean, 0, 0.02, 0, 0.36, 0.2, 0.24, look.pants); part(lean, 0, 0.1, 0, 0.37, 0.06, 0.25, "#17181c", 0.4, 0.5); part(lean, 0, 0.1, 0.125, 0.07, 0.05, 0.015, "#c9b36a", 0.3, 0.95);
      part(lean, 0, 0.32, 0, 0.42, 0.52, 0.26, team, 0.75); part(lean, 0, 0.46, 0, 0.52, 0.2, 0.23, team, 1);
      part(lean, 0, 0.33, 0, 0.39, 0.36, 0.3, vest, 0.4); [-0.12, 0, 0.12].forEach(x => part(lean, x, 0.24, 0.16, 0.1, 0.13, 0.05, "#3b424d", 0.35)); [-0.13, 0.13].forEach(x => part(lean, x, 0.5, 0, 0.07, 0.12, 0.27, vest, 0.4)); part(lean, 0, 0.42, 0.155, 0.16, 0.06, 0.015, team, 0.3, 0.3);
      part(lean, 0, 0.36, -0.18, 0.26, 0.3, 0.1, "#3b424d", 0.5);
      const chest = { ...M, o: lean.o };
      // arms: a shoulder and an elbow, with both hands on big gear
      const aim = b.p, swing = b.swing > 0 ? Math.sin(b.swing * 3) * 1.1 : 0, two = o.two;
      const arm = (side, a, e, turn) => {
        const upper = from(chest, side * 0.29, 0.51, 0, a, turn), fore = from(upper, 0, -0.27, 0, e);
        part(upper, 0, -0.02, 0, 0.18, 0.18, 0.19, team, 1); part(upper, 0, -0.13, 0, 0.14, 0.32, 0.15, team, 0.9); part(fore, 0, -0.12, 0, 0.11, 0.3, 0.115, look.sleeve || look.skin, 0.9, 0.3);
        part(fore, 0, -0.29, 0, 0.09, 0.12, 0.1, look.glove || "#2b2b2e", 0.8, 0.3);
        return G.tilt(fore, 0, -0.3 * k, 0.02 * k, 0);
      };
      let hand;
      if (party) { hand = arm(1, 2.5 - Math.sin(b.walk) * 0.4, 0.3, 0); arm(-1, 2.5 + Math.sin(b.walk) * 0.4, 0.3, 0); }
      else if (o.empty) { arm(1, b.ground ? -stride * 0.8 : 2.2, 0.5, 0); arm(-1, b.ground ? stride * 0.8 : 2.2, 0.5, 0); }   // nothing in your hands: arms swing, or go up when you jump
      else { hand = arm(1, 0.5 + aim * 0.6 + swing, 1.0 + aim * 0.4, -0.25); if (two) arm(-1, 0.95 + aim * 0.8, 0.5 + aim * 0.2, 0.62); else arm(-1, -stride * 0.8, 0.5, 0); }
      if (!party && !o.empty) drawGear(G.tilt({ ...M, o: hand.o }, 0, 0.09 * k, 0.03 * k, aim + swing), o.gear, team);
      // the head: a neck, a jaw, ears, a nose and eyes that look where you look
      const hd = from(chest, 0, 0.6, 0.01, b.p * 0.7), B = (x, y, z, w, h, d, q, round, shine, glow) => part(hd, x, y, z, w, h, d, q, round, shine, glow), skin = look.skin, h = look.hat, hc = look.hatCol, ninja = look.id === "ninja";
      B(0, 0, -0.01, 0.13, 0.18, 0.13, skin, 1, 0.3); B(0, 0.2, 0, 0.25, 0.3, 0.27, skin, 0.95, 0.3); B(0, 0.11, 0.03, 0.18, 0.13, 0.2, skin, 0.9, 0.3);
      [-0.125, 0.125].forEach(x => B(x, 0.19, -0.01, 0.03, 0.07, 0.05, skin, 0.9, 0.3));
      if (ninja) B(0, 0.215, 0.118, 0.2, 0.055, 0.04, "#e6b98c", 0.6, 0.3);
      [-0.055, 0.055].forEach(x => { B(x, 0.215, 0.119, 0.05, 0.03, 0.034, "#f4f4f2", 3, 0.95); B(x, 0.215, 0.133, 0.024, 0.026, 0.012, "#2a2018", 3, 1); if (!ninja) B(x, b.boss ? 0.248 : 0.253, 0.126, 0.065, 0.014, 0.02, b.boss ? "#8a1420" : hc === skin ? "#5a4a3a" : h === "hair" ? hc : "#4a3420", 0.8); });
      if (!ninja) { B(0, 0.175, 0.138, 0.036, 0.06, 0.04, skin, 0.9, 0.3); B(0, 0.115, 0.127, 0.075, 0.018, 0.012, b.boss ? "#5a1414" : "#a4564c", 0.9, 0.4); }
      else B(0, 0.12, 0.05, 0.21, 0.12, 0.2, skin, 0.7);
      if (h === "hair") { B(0, 0.31, -0.025, 0.28, 0.13, 0.29, hc, 0.9, 0.35); B(0, 0.2, -0.09, 0.275, 0.24, 0.13, hc, 0.9, 0.35); [-0.08, -0.02, 0.05].forEach((x, i) => B(x, 0.315, 0.11, 0.09, 0.07 - i * 0.008, 0.06, hc, 1, 0.35)); }
      if (h === "cap") { B(0, 0.3, -0.005, 0.275, 0.14, 0.295, hc, 0.9); B(0, 0.265, 0.19, 0.2, 0.02, 0.16, hc, 0.9); B(0, 0.17, -0.1, 0.25, 0.14, 0.1, "#2e2018", 0.9, 0.35); B(0, 0.375, -0.005, 0.03, 0.015, 0.03, hc, 1); }
      if (h === "ears") { B(0, 0.27, -0.03, 0.29, 0.21, 0.27, hc, 0.95); [-0.07, 0.07].forEach(x => { B(x, 0.49, -0.02, 0.07, 0.3, 0.045, hc, 1); B(x, 0.48, 0.002, 0.036, 0.22, 0.012, "#f08fae", 1); }); }
      if (h === "eyes") [-0.08, 0.08].forEach(x => { B(x, 0.35, 0.03, 0.11, 0.11, 0.11, hc, 3, 0.6); B(x, 0.36, 0.055, 0.085, 0.085, 0.08, "#f4f4f2", 3, 0.95); B(x, 0.36, 0.093, 0.04, 0.045, 0.012, "#14161c", 3, 1); });
      if (h === "band") { B(0, 0.2, -0.02, 0.265, 0.31, 0.27, skin, 0.95); B(0, 0.275, 0, 0.27, 0.045, 0.285, hc, 0.9); B(0.03, 0.24, -0.19, 0.045, 0.02, 0.17, hc, 0.7); B(-0.02, 0.21, -0.18, 0.04, 0.02, 0.15, hc, 0.7); }
      if (h === "crown") { B(0, 0.31, -0.02, 0.27, 0.11, 0.28, "#3a2618", 0.95, 0.35); B(0, 0.36, 0, 0.25, 0.06, 0.26, hc, 0.9, 1); for (let i = 0; i < 8; i++) { const a = i * 0.785; B(Math.sin(a) * 0.11, 0.41, Math.cos(a) * 0.115, 0.035, 0.09, 0.035, hc, 0.9, 1); if (i % 2 === 0) B(Math.sin(a) * 0.125, 0.36, Math.cos(a) * 0.13, 0.03, 0.03, 0.03, "#d02040", 3, 1); } }
    }
    // you can't see your own body, but the sun can: a simple one that only makes a shadow
    function drawShade(b){
      const M = G.basis(b.x, b.y, b.z, b.a, 0), s = b.ground ? Math.sin(b.walk) * Math.min(1, Math.hypot(b.vx, b.vz) / 5) * 0.75 : 0.45, B = (F, x, y, z, w, h, d) => G.box(F, x, y, z, w, h, d, "#000000", "shade", 0, 0.8);
      [[-0.115, s], [0.115, -s]].forEach(([x, q]) => B(G.tilt(M, x, 0.93, 0, q), 0, -0.45, 0, 0.18, 0.92, 0.2));
      B(M, 0, 1.2, 0, 0.44, 0.6, 0.28); B(M, 0, 1.73, 0, 0.26, 0.31, 0.28); B(M, 0.25, 1.3, 0.25, 0.14, 0.14, 0.5); B(M, 0.2, 1.36, 0.6, 0.08, 0.1, 0.7);
    }
    function hands(h, gun, main, look, col){
      // a gloved hand with fingers round the handle, and an arm in a sleeve behind it
      const glove = look.glove || "#2b2b2e", skin = look.sleeve || look.skin, L = "hand";
      const holding = (F, x, y, z, swing, turn, wrap) => {
        const A = G.tilt(F, x, y, z, swing, turn);
        G.box(A, 0, -0.005, -0.03, 0.085, 0.1, 0.12, glove, L, 0, 0.7, 0.3); G.box(A, 0, -0.01, -0.12, 0.085, 0.085, 0.07, "#1b1c20", L, 0, 0.8, 0.3);
        G.box(A, 0, -0.015, -0.26, 0.085, 0.085, 0.3, skin, L, 0, 0.95, 0.3); G.box(A, 0, -0.02, -0.52, 0.13, 0.13, 0.36, col, L, 0, 0.8, 0.1);
        for (let i = 0; i < 4; i++) { if (wrap) G.box(F, x + 0.012, y + 0.045 - i * 0.026, z + 0.035, 0.09, 0.024, 0.04, glove, L, 0, 0.9, 0.3); else G.box(F, x + 0.045, y + 0.035, z - 0.045 + i * 0.027, 0.024, 0.075, 0.024, glove, L, 0, 0.9, 0.3); }
        G.box(F, x - 0.045, y + 0.05, z + 0.005, 0.026, 0.028, 0.09, glove, L, 0, 0.9, 0.3);
      };
      const wood = gun.id === "bow" || !main;
      holding(h, 0, wood ? 0 : -0.13, wood && main ? 0.12 : gun.block ? 0.05 : -0.02, main || gun.block || gun.saw ? 0.3 : -0.5, -0.12, true);
      if (main && gun.id !== "revolver" && gun.id !== "bow") holding(h, 0, gun.id === "rocket" || gun.id === "minigun" ? -0.12 : -0.07, 0.3, 0.42, 0.55, false);
    }
    return Object.assign(me, { gear: drawGear, body: drawBody, target: drawTarget, shade: drawShade, hands });
  };
  window.SplatPeople.MIDDLE = MIDDLE;
  // what the silly targets are called, and what pops up when you hit one
  window.SplatPeople.SILLY = { monster: "NO HOMEWORK!", clock: "SNOOZE!", sock: "PEEEW!", pencil: "SNAP!" };
  window.SplatPeople.silly = () => ["monster", "clock", "sock"][Math.floor(Math.random() * 3)];
})();
