/* Rivals' materials: what things are made of. Every picture here (bricks, planks, grass, rusty metal...) is
   worked out with a bit of maths instead of being downloaded, so the game stays small and works offline.
     SplatMaterials.make(name, N)   an N × N picture as numbers. Red and green say which way each dot leans
                                    (so light catches the bumps), blue is how bright it is, alpha how shiny
     SplatMaterials.tile(name)      { size: how many metres one picture covers, fit: true if it has to fit a side exactly }
   A material is a little recipe: for a spot (u, v) it gives [height, brightness, shine], each from 0 to 1. */
(function(){
  "use strict";
  // cloudy random patterns that join up at the edges, made once and used by every recipe
  const C = 256;
  let cloud = null;
  function makeCloud(){
    cloud = new Float32Array(C * C);
    let seed = 7, amp = 0.5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let cells = 4; cells <= 128; cells *= 2, amp *= 0.55) {
      const g = Float32Array.from({ length: cells * cells }, rnd), ease = t => t * t * (3 - 2 * t);
      for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
        const X = x / C * cells, Y = y / C * cells, i = X | 0, j = Y | 0, a = ease(X - i), b = ease(Y - j), i2 = (i + 1) % cells, j2 = (j + 1) % cells;
        cloud[y * C + x] += amp * ((g[j * cells + i] * (1 - a) + g[j * cells + i2] * a) * (1 - b) + (g[j2 * cells + i] * (1 - a) + g[j2 * cells + i2] * a) * b);
      }
    }
    let lo = 9, hi = -9;
    for (const v of cloud) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let i = 0; i < cloud.length; i++) cloud[i] = (cloud[i] - lo) / (hi - lo);
  }
  // a look at the clouds; the multipliers have to be whole numbers, so the picture still joins up
  function cl(u, v){
    const x = (u - Math.floor(u)) * C, y = (v - Math.floor(v)) * C, i = x | 0, j = y | 0, a = x - i, b = y - j, i2 = (i + 1) % C, j2 = (j + 1) % C;
    return (cloud[(j % C) * C + i % C] * (1 - a) + cloud[(j % C) * C + i2] * a) * (1 - b) + (cloud[j2 * C + i % C] * (1 - a) + cloud[j2 * C + i2] * a) * b;
  }
  const dice = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const frac = x => x - Math.floor(x);
  // 0 on the line between two tiles, 1 in the middle of one
  const joint = (x, w) => step(0, w, Math.min(x, 1 - x));

  function bricks(u, v, across, up, gap){
    const row = Math.floor(v * up), x = u * across + (row % 2) * 0.5, col = Math.floor(x) % across, e = joint(frac(x), gap) * joint(frac(v * up), gap * across / up * 2.2);
    return [e, dice(col + 3, row + 1)];
  }
  function planks(u, v, n, along){
    const row = Math.floor(v * n), e = joint(frac(v * n), 0.05), d = dice(row, 5), grain = cl(u * along + d, v * 9 * n / 4 + d), fine = cl(u * 2 + d, v * 24);
    return [0.55 * e + 0.25 * grain + 0.2 * fine, 0.3 + 0.18 * d + 0.24 * grain + 0.14 * fine - 0.35 * (1 - e), 0.22];
  }

  // size: metres, bump: how deep it looks, make: the recipe
  const LIST = {
    plain:    { size: 2, bump: 0.2, make: (u, v) => { const n = cl(u * 8, v * 8); return [n * 0.3, 0.47 + n * 0.06, 0.5]; } },
    plaster:  { size: 3, bump: 2.2, make: (u, v) => { const n = cl(u * 6, v * 6), m = cl(u, v); return [n * 0.5 + m * 0.4, 0.4 + m * 0.14 + n * 0.06, 0.2]; } },
    concrete: { size: 4, bump: 2.6, make: (u, v) => {
      const m = cl(u, v), n = cl(u * 9, v * 9), e = joint(u, 0.006) * joint(v, 0.006), hole = step(0.72, 0.8, cl(u * 5 + 0.3, v * 5));
      return [0.5 * n + e * 0.6 - hole * 0.35, 0.28 + m * 0.28 + n * 0.08 - hole * 0.1 - (1 - e) * 0.2, 0.18 + m * 0.18]; } },
    paving:   { size: 3, bump: 4, make: (u, v) => {
      const [e, d] = bricks(u, v, 4, 6, 0.03), n = cl(u * 7, v * 7);
      return [e * 0.75 + n * 0.25, 0.2 + e * 0.2 + d * 0.1 + n * 0.12, 0.2 * e + 0.08]; } },
    asphalt:  { size: 3, bump: 3.6, make: (u, v) => { const n = cl(u * 14, v * 14), g = dice(Math.floor(u * 230), Math.floor(v * 230)), m = cl(u * 2, v * 2); return [n * 0.6 + g * 0.25, 0.33 + n * 0.16 + (g > 0.93 ? 0.16 : 0) + m * 0.12, 0.2 + (1 - m) * 0.3]; } },
    brick:    { size: 2, bump: 5, make: (u, v) => {
      const [e, d] = bricks(u, v, 6, 16, 0.05), n = cl(u * 8, v * 8);
      return [e * 0.7 + n * 0.3 * e, e < 0.5 ? 0.56 + n * 0.1 : 0.24 + d * 0.2 + n * 0.16, 0.1 + 0.1 * e]; } },
    stone:    { size: 3, bump: 6, make: (u, v) => {
      const [e, d] = bricks(u, v, 3, 6, 0.045), n = cl(u * 4, v * 4), f = cl(u * 13, v * 13);
      return [e * 0.6 + n * 0.35 + f * 0.12, 0.12 + e * 0.18 + d * 0.12 + n * 0.16, 0.14]; } },
    wood:     { size: 1.6, bump: 3, make: (u, v) => planks(u, v, 6, 1) },
    // a crate: planks with a frame round the edge and a beam across it, held on by nails
    crate:    { size: 1.7, fit: true, bump: 4.5, make: (u, v) => {
      const edge = Math.min(u, 1 - u, v, 1 - v), beam = Math.abs(u - v) * 0.72, frame = edge < 0.12, on = frame || beam < 0.075;
      const p = !on ? planks(u, v, 6, 1) : frame && Math.min(u, 1 - u) < Math.min(v, 1 - v) ? planks(v, u, 1, 1) : planks(u, v, 1, 1);
      const k = Math.min(step(0, 0.012, Math.abs(edge - 0.12)), edge < 0.12 ? 1 : step(0, 0.012, Math.abs(beam - 0.075)));
      const nail = [[0.06, 0.06], [0.94, 0.06], [0.06, 0.94], [0.94, 0.94], [0.5, 0.06], [0.5, 0.94]].some(q => Math.hypot(u - q[0], v - q[1]) < 0.013);
      return [p[0] * 0.35 + (on ? 0.6 : 0), nail ? 0.16 : (p[1] * (on ? 1.12 : 0.8)) * (0.55 + 0.45 * k), nail ? 0.8 : 0.22]; } },
    // a shipping container's wavy metal, with a few rusty patches
    container:{ size: 2.4, bump: 7, make: (u, v) => {
      const w = frac(u * 10), h = step(0.08, 0.24, w) * (1 - step(0.58, 0.74, w)), n = cl(u * 3, v * 3), rust = step(0.62, 0.78, cl(u * 2 + 0.4, v * 2) * 0.7 + cl(u * 9, v * 9) * 0.3);
      return [h * 0.8 + rust * 0.05 * n, 0.4 + h * 0.08 + n * 0.08 - rust * 0.2, 0.6 - rust * 0.48]; } },
    metal:    { size: 2.5, bump: 3.5, make: (u, v) => {
      const e = joint(u, 0.008) * joint(v, 0.008), n = cl(u * 2, v * 14), m = cl(u * 2, v * 2), x = Math.min(u, 1 - u), y = Math.min(frac(v * 5), 1 - frac(v * 5));
      const rivet = Math.hypot(x - 0.035, (y - 0.5) / 5) < 0.011;
      return [e * 0.7 + (rivet ? 0.3 : 0) + n * 0.05, 0.38 + m * 0.12 + n * 0.05 - (1 - e) * 0.25 + (rivet ? 0.08 : 0), 0.68 - m * 0.3]; } },
    // one floor of a brick house with a window in it
    house:    { size: 2.9, fit: true, bump: 5, make: (u, v) => {
      const x = Math.abs(u - 0.5), y = Math.abs(v - 0.55), frame = x < 0.23 && y < 0.27, glass = x < 0.195 && y < 0.235 && x > 0.012 && Math.abs(v - 0.62) > 0.012, sill = x < 0.27 && v > 0.235 && v < 0.285;
      if (sill) return [1, 0.7, 0.2];
      if (glass) { const m = cl(u, v); return [0.1, 0.05 + m * 0.07, 0.98]; }
      if (frame) return [0.75, 0.78, 0.35];
      const [e, d] = bricks(u, v, 8, 24, 0.05), n = cl(u * 8, v * 8);
      return [0.25 + e * 0.3 + n * 0.12, (e < 0.5 ? 0.5 : 0.26 + d * 0.16) + n * 0.14, 0.14]; } },
    // one floor of a plastered house, with a window and shutters
    facade:   { size: 2.9, fit: true, bump: 4, make: (u, v) => {
      const x = Math.abs(u - 0.5), y = Math.abs(v - 0.55), n = cl(u * 6, v * 6), m = cl(u, v);
      if (x < 0.15 && y < 0.24 && x > 0.01 && Math.abs(v - 0.63) > 0.01) return [0.2, 0.06 + m * 0.07, 0.95];
      if (x < 0.18 && y < 0.27) return [0.7, 0.62, 0.3];
      if (x > 0.19 && x < 0.33 && y < 0.26) { const s = frac(v * 26); return [0.6 + 0.3 * s, 0.13 + 0.07 * s, 0.25]; }
      return [0.4 + n * 0.15, 0.44 + m * 0.08 + n * 0.04, 0.15]; } },
    // roof tiles, in rows that lie over each other
    tiles:    { size: 2, bump: 6, make: (u, v) => {
      const row = Math.floor(v * 10), y = frac(v * 10), x = u * 12 + (row % 2) * 0.5, d = dice(Math.floor(x) % 12, row), n = cl(u * 5, v * 5);
      return [(1 - y) * 0.6 + joint(frac(x), 0.08) * 0.3, 0.24 + d * 0.16 + n * 0.16 - (y > 0.9 ? 0.14 : 0), 0.2]; } },
    grass:    { size: 3, bump: 7, make: (u, v) => {
      const a = cl(u * 11, v * 5), b = cl(u * 5 + 0.3, v * 13), c = cl(u * 23, v * 23), m = cl(u, v), h = Math.max(a, b) * 0.6 + c * 0.4;
      return [h, 0.08 + h * 0.46 + m * 0.14, 0.12]; } },
    leaves:   { size: 1.6, bump: 9, make: (u, v) => { const a = cl(u * 7, v * 7), b = cl(u * 15 + 0.4, v * 15), h = Math.abs(a - 0.5) * 1.1 + b * 0.5; return [h, 0.08 + h * 0.6, 0.3]; } },
    dirt:     { size: 4, bump: 6, make: (u, v) => {
      const m = cl(u * 2, v * 2), n = cl(u * 9, v * 9), stone = step(0.68, 0.74, cl(u * 13 + 0.2, v * 13));
      return [m * 0.45 + n * 0.3 + stone * 0.2, 0.26 + m * 0.2 + n * 0.12 + stone * 0.08, 0.1 + (1 - m) * 0.12]; } },
    snow:     { size: 4, bump: 3.4, make: (u, v) => { const m = cl(u * 2, v * 2), n = cl(u * 16, v * 16); return [m * 0.7 + n * 0.18, 0.44 + m * 0.07 + n * 0.03, 0.3 + (dice(Math.floor(u * 300), Math.floor(v * 300)) > 0.985 ? 0.5 : 0)]; } },
    ice:      { size: 2.2, bump: 4, make: (u, v) => {
      const [e, d] = bricks(u, v, 2, 4, 0.03), n = cl(u * 3, v * 3), crack = step(0, 0.025, Math.abs(cl(u * 2 + d, v * 2) - 0.5));
      return [e * 0.7 + n * 0.3, 0.34 + e * 0.1 + d * 0.06 + (1 - crack) * 0.1, 0.35 + 0.5 * n * e]; } },
    carpet:   { size: 1.5, bump: 5, make: (u, v) => { const n = cl(u * 32, v * 32), m = cl(u * 2, v * 2), g = dice(Math.floor(u * 180), Math.floor(v * 180)); return [n * 0.5 + g * 0.4, 0.28 + n * 0.16 + g * 0.12 + m * 0.12, 0.03]; } },
    // striped old wallpaper
    wallpaper:{ size: 1.8, bump: 1.4, make: (u, v) => { const s = frac(u * 6), stripe = s > 0.42 && s < 0.58 ? 0.06 : 0, n = cl(u * 2, v * 2), d = cl(u * 10, v * 10); return [d * 0.4 + stripe * 3, 0.4 + n * 0.12 - stripe + d * 0.03, 0.14]; } }
  };

  LIST.snowcloud = { size: 1, bump: 0, make: (u, v) => { const n = cl(u, v); return [0, n, n]; } };   // just clouds, for the sky and for smoke
  const ready = {};
  function make(name, N){
    const key = name + N;
    if (ready[key]) return ready[key];
    if (!cloud) makeCloud();
    const m = LIST[name] || LIST.plain, H = new Float32Array(N * N), out = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, q = m.make((x + 0.5) / N, (y + 0.5) / N);
      H[i] = q[0]; out[i * 4 + 2] = Math.max(0, Math.min(255, q[1] * 255)); out[i * 4 + 3] = Math.max(0, Math.min(255, q[2] * 255));
    }
    const k = m.bump * N / 512;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (H[y * N + (x + N - 1) % N] - H[y * N + (x + 1) % N]) * k, dy = (H[((y + N - 1) % N) * N + x] - H[((y + 1) % N) * N + x]) * k, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
      out[i] = 127.5 + dx / l * 127; out[i + 1] = 127.5 + dy / l * 127;
    }
    return ready[key] = out;
  }
  window.SplatMaterials = { make, tile: name => LIST[name] || LIST.plain };
})();
