/* Splat Duels' graphics: a small 3D painter made with WebGL. Everything in the game is built from boxes,
   and the computer's graphics chip works out which box is in front of which.
     const G = SplatGL(canvas)          gives back null if the browser has no WebGL
     G.world(boxes, S, theme)           builds the arena once: floor, walls, crates, sky and clouds
     G.begin(cam, aspect)               starts a picture; cam = { x, y, z, a, p, fov } (a = turn, 0 is +z; p = look up)
     G.basis(x, y, z, a, p)             a "stand here and face this way" frame that boxes can hang on
     G.tilt(M, x, y, z, swing)          a frame hanging on another one, swung forwards or back (arms and legs)
     G.box(M, x, y, z, w, h, d, colour, layer)  one box; x, y, z is its middle. Layer "hand" is drawn over everything
     G.blob(...)                        a flat splat of paint, or a round shadow
     G.end()                            sends it all to the screen
     G.at(x, y, z, W, H)                where a spot in the world is on a W × H screen: [x, y, distance], or null behind you */
(function(){
  "use strict";
  const PREC = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n";
  const VS = `attribute vec3 aPos; attribute vec4 aCol; uniform mat4 uVP; uniform vec3 uEye;
    varying vec4 vCol; varying float vDist;
    void main(){ gl_Position = uVP * vec4(aPos, 1.0); vCol = aCol; vDist = length(aPos - uEye); }`;
  const FS = PREC + `varying vec4 vCol; varying float vDist; uniform vec3 uFog; uniform vec2 uFogAt;
    void main(){ gl_FragColor = vec4(mix(vCol.rgb, uFog, clamp((vDist - uFogAt.x) / (uFogAt.y - uFogAt.x), 0.0, 1.0) * 0.8), vCol.a); }`;
  const NEAR = 0.06, FAR = 260, SUN = [0.42, 0.8, -0.42];

  // a list of numbers that grows when it's full
  function pile(){
    let a = new Float32Array(7 * 2048), n = 0;
    return {
      clear(){ n = 0; }, get count(){ return n / 7; }, get data(){ return a.subarray(0, n); },
      add(x, y, z, r, g, b, al){
        if (n + 7 > a.length) { const m = new Float32Array(a.length * 2); m.set(a); a = m; }
        a[n++] = x; a[n++] = y; a[n++] = z; a[n++] = r; a[n++] = g; a[n++] = b; a[n++] = al;
      }
    };
  }
  const colours = new Map();
  function rgb(hex){
    if (!colours.has(hex)) { const n = parseInt(hex.slice(1), 16); colours.set(hex, [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]); }
    return colours.get(hex);
  }
  // the six sides of a box: which way each one faces and its four corners
  const SIDES = [
    [[1, 0, 0], [1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [[-1, 0, 0], [-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]],
    [[0, 1, 0], [-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]], [[0, -1, 0], [-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]],
    [[0, 0, 1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[0, 0, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1]]
  ];
  const TRI = [1, 2, 3, 1, 3, 4];

  window.SplatGL = function(canvas){
    const gl = canvas.getContext("webgl", { alpha: false, antialias: true });
    if (!gl) return null;
    let prog, loc, buf, staticCount = 0, skyCount = 0;
    const solid = pile(), clear = pile(), hand = pile();
    let last = null;      // the arena that was built last, in case the graphics chip forgets it
    const cam = { x: 0, y: 0, z: 0, r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1], fx: 1, fy: 1 };
    let fog = [0, 0, 0], fogAt = [40, 120];

    function setup(){
      prog = gl.createProgram();
      [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); });
      gl.linkProgram(prog); gl.useProgram(prog);
      loc = { pos: gl.getAttribLocation(prog, "aPos"), col: gl.getAttribLocation(prog, "aCol"), vp: gl.getUniformLocation(prog, "uVP"), eye: gl.getUniformLocation(prog, "uEye"), fog: gl.getUniformLocation(prog, "uFog"), fogAt: gl.getUniformLocation(prog, "uFogAt") };
      buf = { world: gl.createBuffer(), sky: gl.createBuffer(), live: gl.createBuffer() };
      gl.enableVertexAttribArray(loc.pos); gl.enableVertexAttribArray(loc.col);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }
    canvas.addEventListener("webglcontextlost", e => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => { setup(); if (last) world(...last); });

    function basis(x, y, z, a, p){
      const s = Math.sin(a), c = Math.cos(a), sp = Math.sin(p || 0), cp = Math.cos(p || 0);
      return { o: [x, y, z], r: [c, 0, -s], u: [-s * sp, cp, -c * sp], f: [s * cp, sp, c * cp] };
    }
    const put = (M, x, y, z) => [0, 1, 2].map(i => M.o[i] + M.r[i] * x + M.u[i] * y + M.f[i] * z);
    function tilt(M, x, y, z, swing){
      const c = Math.cos(swing), s = Math.sin(swing);
      return { o: put(M, x, y, z), r: M.r, u: M.u.map((v, i) => v * c - M.f[i] * s), f: M.f.map((v, i) => v * c + M.u[i] * s) };
    }
    // glow: 1 ignores the light; foot: how dark the bottom edge is (a soft shadow where a box meets the floor)
    function addBox(list, M, x, y, z, w, h, d, colour, glow, foot){
      const [cr, cg, cb] = rgb(colour), C = put(M, x, y, z);
      for (const side of SIDES) {
        const n = side[0], nx = M.r[0] * n[0] + M.u[0] * n[1] + M.f[0] * n[2], ny = M.r[1] * n[0] + M.u[1] * n[1] + M.f[1] * n[2], nz = M.r[2] * n[0] + M.u[2] * n[1] + M.f[2] * n[2];
        const light = glow ? 1.05 : 0.62 + 0.16 * ny + 0.32 * Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]);
        for (const t of TRI) {
          const q = side[t], X = q[0] * w / 2, Y = q[1] * h / 2, Z = q[2] * d / 2, l = q[1] < 0 && foot ? light * foot : light;
          list.add(C[0] + M.r[0] * X + M.u[0] * Y + M.f[0] * Z, C[1] + M.r[1] * X + M.u[1] * Y + M.f[1] * Z, C[2] + M.r[2] * X + M.u[2] * Y + M.f[2] * Z, cr * l, cg * l, cb * l, 1);
        }
      }
    }
    function box(M, x, y, z, w, h, d, colour, layer, glow){ addBox(layer === "hand" ? hand : solid, M, x, y, z, w, h, d, colour, glow); }

    // a flat wobbly circle lying on a surface that faces n; edge = how far out each point goes
    function blob(x, y, z, n, size, colour, alpha, edge){
      const [r, g, b] = rgb(colour), k = edge ? edge.length : 14;
      const u = Math.abs(n[1]) > 0.5 ? [1, 0, 0] : [n[2], 0, -n[0]], v = Math.abs(n[1]) > 0.5 ? [0, 0, 1] : [0, 1, 0];
      const pt = i => { const t = i / k * Math.PI * 2, e = size * (edge ? edge[i % k] : 1), c = Math.cos(t) * e, s = Math.sin(t) * e; return [x + u[0] * c + v[0] * s, y + u[1] * c + v[1] * s, z + u[2] * c + v[2] * s]; };
      for (let i = 0; i < k; i++) { clear.add(x, y, z, r, g, b, alpha); clear.add(...pt(i), r, g, b, alpha); clear.add(...pt(i + 1), r, g, b, alpha); }
    }

    function world(boxes, S, theme){
      last = [boxes, S, theme];
      const list = pile(), I = basis(0, 0, 0, 0, 0), T = 2;
      // the floor is a checkerboard, with each team's end tinted in its own colour
      for (let x = -S; x < S; x += T) for (let z = -S; z < S; z += T) {
        const odd = ((x + z + 2 * S) / T) % 2 < 1, end = z < -S + 4 ? theme.home : z >= S - 4 ? theme.away : null;
        const w = Math.min(T, S - x), d = Math.min(T, S - z);
        addBox(list, I, x + w / 2, -0.25, z + d / 2, w, 0.5, d, end ? end[odd ? 0 : 1] : theme.floor[odd ? 0 : 1], theme.night);
      }
      [[0, -S - 0.5, 2 * S + 2, 1], [0, S + 0.5, 2 * S + 2, 1], [-S - 0.5, 0, 1, 2 * S], [S + 0.5, 0, 1, 2 * S]].forEach(([x, z, w, d]) => {
        addBox(list, I, x, 1.75, z, w, 4.5, d, theme.wall, 0, 0.7);
        addBox(list, I, x, 4.1, z, w + 0.1, 0.25, d + 0.1, theme.trim, 1);
      });
      // things painted on the floor: roads, rails, white lines
      (theme.marks || []).forEach(m => addBox(list, I, m[0] * S / 14, 0, m[1] * S / 14, m[2] * S / 14, m[5] || 0.04, m[3] * S / 14, m[4], 0));
      boxes.forEach((b, i) => {
        const col = b.colour || theme.crates[i % theme.crates.length];
        addBox(list, I, b.x, b.h / 2, b.z, b.w, b.h, b.d, col, 0, 0.6);
        addBox(list, I, b.x, b.h - 0.05, b.z, b.w + 0.08, 0.14, b.d + 0.08, theme.trim, theme.night);   // a bright rim, so you can see where to jump
      });
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.world); gl.bufferData(gl.ARRAY_BUFFER, list.data, gl.STATIC_DRAW); staticCount = list.count;

      const sky = pile(), top = rgb(theme.skyTop), hor = rgb(theme.skyLow), R = 120, K = 20;
      for (let i = 0; i < K; i++) {
        const a = i / K * 6.2832, b = (i + 1) / K * 6.2832, A = [Math.sin(a) * R, Math.cos(a) * R], B = [Math.sin(b) * R, Math.cos(b) * R];
        const low = p => sky.add(p[0], -30, p[1], ...hor, 1), high = p => sky.add(p[0] * 0.8, 70, p[1] * 0.8, ...top, 1);
        low(A); low(B); high(B); low(A); high(B); high(A);
        high(A); high(B); sky.add(0, 90, 0, ...top, 1);
      }
      for (let i = 0; i < 16; i++) {   // blocky clouds, or stars at night
        const a = i * 2.4, r = 70 + (i * 17) % 30, M = basis(Math.sin(a) * r, 24 + (i * 13) % 26, Math.cos(a) * r, a);
        if (theme.night) { for (let j = 0; j < 5; j++) addBox(sky, M, j * 9 - 18, (j * 7) % 13, 0, 0.45, 0.45, 0.45, "#ffffff", 1); }
        else { addBox(sky, M, 0, 0, 0, 15 + i % 4 * 3, 3, 6, theme.cloud, 1); addBox(sky, M, 2, 2.4, 0, 8, 3, 5, theme.cloud, 1); }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.sky); gl.bufferData(gl.ARRAY_BUFFER, sky.data, gl.STATIC_DRAW); skyCount = sky.count;
      fog = hor; fogAt = [S * 1.5, S * 5];
    }

    function begin(c, aspect){
      solid.clear(); clear.clear(); hand.clear();
      const M = basis(c.x, c.y, c.z, c.a, c.p);
      Object.assign(cam, { x: c.x, y: c.y, z: c.z, r: M.r, u: M.u, f: M.f });
      cam.fy = 1 / Math.tan((c.fov || 70) * Math.PI / 360); cam.fx = cam.fy / aspect;
      return M;
    }
    function draw(buffer, list, count){
      if (!count) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      if (list) gl.bufferData(gl.ARRAY_BUFFER, list.data, gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(loc.col, 4, gl.FLOAT, false, 28, 12);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }
    function matrix(eye){
      const A = (FAR + NEAR) / (FAR - NEAR), B = -2 * FAR * NEAR / (FAR - NEAR), { r, u, f, fx, fy } = cam, dot = v => v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2];
      const m = new Float32Array(16);
      for (let i = 0; i < 3; i++) { m[i * 4] = r[i] * fx; m[i * 4 + 1] = u[i] * fy; m[i * 4 + 2] = f[i] * A; m[i * 4 + 3] = f[i]; }
      m[12] = -dot(r) * fx; m[13] = -dot(u) * fy; m[14] = -dot(f) * A + B; m[15] = -dot(f);
      return m;
    }
    function end(){
      const eye = [cam.x, cam.y, cam.z];
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(fog[0], fog[1], fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3fv(loc.fog, fog); gl.uniform3fv(loc.eye, eye);
      // the sky goes first and never gets closer, however far you walk
      gl.disable(gl.DEPTH_TEST); gl.uniform2f(loc.fogAt, 9000, 9001); gl.uniformMatrix4fv(loc.vp, false, matrix([0, 0, 0])); draw(buf.sky, null, skyCount);
      gl.enable(gl.DEPTH_TEST); gl.uniform2f(loc.fogAt, fogAt[0], fogAt[1]); gl.uniformMatrix4fv(loc.vp, false, matrix(eye));
      draw(buf.world, null, staticCount); draw(buf.live, solid, solid.count);
      gl.enable(gl.BLEND); gl.depthMask(false); draw(buf.live, clear, clear.count); gl.depthMask(true); gl.disable(gl.BLEND);
      gl.clear(gl.DEPTH_BUFFER_BIT); draw(buf.live, hand, hand.count);
    }
    function at(x, y, z, W, H){
      const d = [x - cam.x, y - cam.y, z - cam.z], k = v => v[0] * d[0] + v[1] * d[1] + v[2] * d[2], f = k(cam.f);
      return f < 0.2 ? null : [W / 2 * (1 + k(cam.r) * cam.fx / f), H / 2 * (1 - k(cam.u) * cam.fy / f), f];
    }
    setup();
    return { world, begin, basis, tilt, box, blob, end, at };
  };
})();
