/* Rivals' graphics: a small 3D painter made with WebGL. The computer's graphics chip works out where the sun
   shines, which things throw a shadow, how shiny everything is and what is in front of what. What things are
   made of (brick, wood, grass...) comes from materials.js.
     const G = SplatGL(canvas)          gives back null if the browser has no WebGL
     G.world(boxes, S, theme, marks)    builds the arena once: floor, walls, crates, painted lines
     G.begin(cam, aspect, low)          starts a picture; cam = { x, y, z, a, p, fov } (a = turn, 0 is +z; p = look up),
                                        low = true leaves out the shadows and bumps for slower devices
     G.basis(x, y, z, a, p)             a "stand here and face this way" frame that boxes can hang on
     G.tilt(M, x, y, z, swing, turn)    a frame hanging on another one, swung forwards or back and turned (arms and legs)
     G.box(M, x, y, z, w, h, d, colour, layer, glow, round, shine)
                                        one box; x, y, z is its middle. round: 0 sharp to 1 as round as can be, 2 a pipe or
                                        a plate facing forwards, 3 an egg. Layer "hand" is drawn over everything, "shade" only throws a shadow
     G.blob(...)                        a flat spot on the ground, like a round shadow
     G.stains(list)                     all the wet paint that's lying about
     G.puff(x, y, z, size, colour, alpha, glow)   a soft ball of smoke, or a flame when it glows
     G.end(clock, handLight)            sends it all to the screen; handLight: 1 if you stand in the sun, 0 in the shade
     G.at(x, y, z, W, H)                where a spot in the world is on a W × H screen: [x, y, distance], or null behind you */
(function(){
  "use strict";
  const PREC = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n";
  const NEAR = 0.06, FAR = 260, SHADOW = 2048;
  const SPOTS = ["aPos", "aNor", "aCol", "aUV", "aRow0", "aRow1", "aRow2", "aPar"];   // where each list of numbers plugs in

  // turns one rounded-box shape into any box, pipe or egg. aPos.xyz = which corner, aPos.w = which side, aNor = which way it bulges
  const SHAPE = `attribute vec4 aPos; attribute vec3 aNor; attribute vec4 aCol; attribute vec4 aRow0; attribute vec4 aRow1; attribute vec4 aRow2; attribute vec4 aPar;
    vec3 place(out vec3 nor, out vec3 local){
      vec3 X = aRow0.xyz, Y = aRow1.xyz, Z = aRow2.xyz, size = vec3(length(X), length(Y), length(Z)) + 1e-5, h = size * 0.5;
      float m = min(h.x, min(h.y, h.z)), r = aPar.x;
      vec3 b = r > 2.5 ? h : r > 1.5 ? vec3(h.xy, min(h.z, m * 0.25)) : vec3(m * max(r, 0.02));
      local = aPos.xyz * (h - b) + aNor * b;
      vec3 n = normalize(aNor / b);
      nor = normalize(X / size.x * n.x + Y / size.y * n.y + Z / size.z * n.z);
      vec3 q = local / size;
      return vec3(aRow0.w, aRow1.w, aRow2.w) + X * q.x + Y * q.y + Z * q.z;
    }`;
  const FLAT = "attribute vec3 aPos; attribute vec3 aNor; attribute vec4 aCol; attribute vec3 aUV;";
  const VS = inst => (inst ? SHAPE : FLAT) + `uniform mat4 uVP; uniform mat4 uSun; uniform vec3 uEye;
    varying vec4 vCol; varying vec3 vNor, vPos, vT, vB, vSun; varying vec2 vUV, vShine;
    void main(){
      ${inst ? `vec3 n, l; vec3 p = place(n, l);
        vec2 uv = aPos.w < 0.5 ? l.zy : aPos.w < 1.5 ? l.xz : l.xy; vUV = uv * 0.5; vShine = aPar.yz;
        vT = normalize(aPos.w < 0.5 ? aRow2.xyz : aRow0.xyz); vB = normalize(aPos.w > 0.5 && aPos.w < 1.5 ? aRow2.xyz : aRow1.xyz);`
      : `vec3 p = aPos, n = aNor; vUV = aUV.xy; vShine = vec2(min(aUV.z, 1.0), step(1.5, aUV.z));
        vT = abs(n.x) > 0.7 ? vec3(0, 0, 1) : vec3(1, 0, 0); vB = abs(n.y) > 0.7 ? vec3(0, 0, 1) : vec3(0, 1, 0);`}
      vCol = aCol; vNor = n; vPos = p; vSun = (uSun * vec4(p + n * 0.05, 1.0)).xyz * 0.5 + 0.5;
      gl_Position = uVP * vec4(p, 1.0);
    }`;
  // light that adds up like real light does, then squeezed to fit on a screen
  const TONE = `vec3 lin(vec3 c){ return c * c * (c * 0.3 + 0.7); }
    vec3 film(vec3 c){ c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0); return pow(c, vec3(0.4545)); }`;
  const FS = low => (low ? "#define LOW\n" : "") + PREC + TONE + `
    varying vec4 vCol; varying vec3 vNor, vPos, vT, vB, vSun; varying vec2 vUV, vShine;
    uniform sampler2D uTex, uDepth; uniform vec3 uEye, uSunDir, uSunCol, uSkyCol, uGround, uFog; uniform vec2 uFogAt; uniform float uShade;
    float lit(vec2 at, float z){ return step(z, dot(texture2D(uDepth, at), vec4(1.0, 1.0 / 255.0, 1.0 / 65025.0, 1.0 / 16581375.0))); }
    float sunny(){
      if (uShade >= 0.0) return uShade;
      #ifdef LOW
      return 1.0;
      #else
      if (vSun.x < 0.0 || vSun.y < 0.0 || vSun.x > 1.0 || vSun.y > 1.0) return 1.0;
      vec2 t = vSun.xy * ${SHADOW}.0 - 0.5, f = fract(t); vec2 o = (floor(t) + 0.5) / ${SHADOW}.0; float s = 0.0, z = vSun.z - 0.0012, e = 1.0 / ${SHADOW}.0;
      vec3 wx = vec3(1.0 - f.x, 1.0, f.x), wy = vec3(1.0 - f.y, 1.0, f.y);
      s += wy.x * (wx.x * lit(o + vec2(-e, -e), z) + lit(o + vec2(0.0, -e), z) + wx.z * lit(o + vec2(e, -e), z));
      s += wx.x * lit(o + vec2(-e, 0.0), z) + lit(o, z) + wx.z * lit(o + vec2(e, 0.0), z);
      s += wy.z * (wx.x * lit(o + vec2(-e, e), z) + lit(o + vec2(0.0, e), z) + wx.z * lit(o + vec2(e, e), z));
      return s * 0.25;
      #endif
    }
    void main(){
      vec4 t = texture2D(uTex, vUV);
      vec3 N = normalize(vNor), base = lin(vCol.rgb), c;
      float far = length(vPos - uEye), shine = clamp(t.a * 2.0 * vShine.x, 0.0, 1.0);
      if (vShine.y > 0.5) c = base * 1.5;
      else {
        vec3 V = (uEye - vPos) / far;
        #ifndef LOW
        vec2 b = t.xy * 2.0 - 1.0; N = normalize(N + vT * b.x + vB * b.y);
        #endif
        // big soft patches, so you don't see the same picture again and again
        base *= t.b * 2.0 * (0.7 + 0.6 * texture2D(uTex, vUV * 0.137 + 0.31).b);
        float sun = max(dot(N, uSunDir), 0.0) * sunny(), up = N.y * 0.5 + 0.5;
        vec3 sky = mix(uGround, uSkyCol, up);
        c = base * (uSunCol * sun + sky);
        vec3 H = normalize(V + uSunDir); float p = exp2(2.0 + shine * 8.0), edge = pow(1.0 - max(dot(N, V), 0.0), 5.0);
        c += uSunCol * sun * pow(max(dot(N, H), 0.0), p) * shine * shine * (p + 8.0) * 0.012;
        #ifndef LOW
        vec3 R = reflect(-V, N); c += mix(uGround, uSkyCol * 1.3, smoothstep(-0.2, 0.4, R.y)) * (0.05 + 0.6 * edge) * shine * shine * vCol.a;
        #endif
      }
      c = mix(c, uFog, clamp((far - uFogAt.x) / (uFogAt.y - uFogAt.x), 0.0, 1.0) * 0.7);
      gl_FragColor = vec4(film(c), vCol.a);
    }`;
  const VS_DEPTH = inst => (inst ? SHAPE : "attribute vec3 aPos;") + `uniform mat4 uVP; void main(){ ${inst ? "vec3 n, l; vec3 p = place(n, l);" : "vec3 p = aPos;"} gl_Position = uVP * vec4(p, 1.0); }`;
  const FS_DEPTH = PREC + `void main(){ vec4 e = fract(gl_FragCoord.z * vec4(1.0, 255.0, 65025.0, 16581375.0)); e -= e.yzww * vec4(1.0 / 255.0, 1.0 / 255.0, 1.0 / 255.0, 0.0); gl_FragColor = e; }`;
  const VS_SKY = `attribute vec2 aPos; uniform vec3 uR, uU, uF; uniform vec2 uZoom; varying vec3 vDir;
    void main(){ gl_Position = vec4(aPos, 0.99999, 1.0); vDir = uF + uR * aPos.x / uZoom.x + uU * aPos.y / uZoom.y; }`;
  // the sky: the sun, drifting clouds, far-away mountains, and stars at night
  const FS_SKY = PREC + TONE + `varying vec3 vDir; uniform sampler2D uTex; uniform vec3 uTop, uLow, uCloud, uSunDir, uSunCol, uFog; uniform float uClock, uNight, uHills;
    float n(vec2 p){ return texture2D(uTex, p).b; }
    void main(){
      vec3 d = normalize(vDir), c = mix(uLow, uTop, pow(clamp(d.y * 1.5, 0.0, 1.0), 0.65));
      float s = max(dot(d, uSunDir), 0.0);
      if (uNight > 0.5 && d.y > 0.0) { vec3 g = d * 90.0, i = floor(g); float h = fract(sin(dot(i, vec3(12.9, 78.2, 37.7))) * 43758.5); c += step(0.988, h) * smoothstep(0.42, 0.0, length(fract(g) - 0.5)) * (0.7 + 0.3 * sin(uClock * 2.0 + h * 900.0)); }
      if (d.y > 0.02 && uHills > -0.5) {
        vec2 p = d.xz / (d.y + 0.16) * 0.055 + uClock * 0.0007;
        float a = n(p) * 0.6 + n(p * 2.7 + 0.2) * 0.28 + n(p * 7.0) * 0.12, a2 = n(p + uSunDir.xz * 0.02) * 0.6 + n((p + uSunDir.xz * 0.02) * 2.7 + 0.2) * 0.28 + 0.06;
        float cover = smoothstep(0.47, 0.68, a) * smoothstep(0.02, 0.2, d.y);
        c = mix(c, uCloud * (0.75 + clamp((a - a2) * 2.0, -0.25, 0.4)) + uSunCol * pow(s, 8.0) * 0.12, cover * (uNight > 0.5 ? 0.35 : 0.9));
      }
      c += uSunCol * (smoothstep(0.9993, 0.9997, s) * 8.0 + pow(s, 350.0) * 0.5 + pow(s, 12.0) * 0.07);
      if (uHills > 0.5) for (int i = 0; i < 2; i++) {
        float k = float(i), an = atan(d.x, d.z) / 6.28318, r = 0.17 - k * 0.075 + (n(vec2(an * 2.0 + k * 0.37, 0.13 + k * 0.3)) - 0.5) * 0.28 + (n(vec2(an * 9.0, 0.6 + k * 0.2)) - 0.5) * 0.06;
        if (d.y < r) {
          float rough = n(vec2(an * 24.0, d.y * 5.0)), snow = (1.0 - k) * smoothstep(0.13, 0.17, d.y + (rough - 0.5) * 0.12);
          vec3 rock = mix(mix(vec3(0.09, 0.15, 0.2), vec3(0.04, 0.1, 0.07), k), vec3(0.85, 0.9, 1.0), snow) * (0.6 + rough * 0.8) * (uNight > 0.5 ? 0.12 : 1.0);
          c = mix(rock, uFog, 0.62 - k * 0.22);
        }
      }
      gl_FragColor = vec4(film(c), 1.0);
    }`;
  const VS_PUFF = `attribute vec3 aPos; attribute vec4 aCol; attribute vec3 aUV; uniform mat4 uVP; varying vec4 vCol; varying vec3 vUV; void main(){ gl_Position = uVP * vec4(aPos, 1.0); vCol = aCol; vUV = aUV; }`;
  const FS_PUFF = PREC + TONE + `varying vec4 vCol; varying vec3 vUV; uniform sampler2D uTex; uniform vec3 uSkyCol, uSunCol;
    void main(){
      vec2 q = vUV.xy; float r = length(q), n = texture2D(uTex, q * 0.17 + vCol.rg * 0.7 + vUV.z).b, a = smoothstep(1.0, 0.25, r + (n - 0.5) * 0.9) * vCol.a, glow = step(0.5, vUV.z);
      vec3 c = lin(vCol.rgb) * mix((uSkyCol + uSunCol * 0.35) * (0.8 + 0.25 * q.y) * (0.75 + n * 0.5), vec3(2.2), glow);
      gl_FragColor = vec4(film(c) * a, a * (1.0 - glow * 0.75));
    }`;

  // a list of numbers that grows when it's full; "wide" is how many numbers belong together
  function pile(wide){
    let a = new Float32Array(wide * 512), n = 0;
    return {
      clear(){ n = 0; }, get count(){ return n / wide; }, get data(){ return a.subarray(0, n); },
      add(...v){
        if (n + v.length > a.length) { const m = new Float32Array(a.length * 2); m.set(a); a = m; }
        for (let i = 0; i < v.length; i++) a[n++] = v[i];
      }
    };
  }
  const colours = new Map();
  function rgb(hex){
    if (!colours.has(hex)) { const n = parseInt(hex.slice(1), 16); colours.set(hex, [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]); }
    return colours.get(hex);
  }
  const lin = c => c.map(v => v * v * (v * 0.3 + 0.7));
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  // real walls aren't as bright as toys: a colour with some of the colour taken out
  const tame = (hex, k) => { const c = rgb(hex), g = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return mix(c, [g, g, g], k); };

  // one rounded box, cut into little pieces. More cuts make rounder corners
  function shape(cuts){
    const pts = [], out = [], idx = [];
    for (const s of [-1, 1]) for (let i = 0; i <= cuts; i++) pts.push([s, s * (s < 0 ? cuts - i : i) / cuts]);
    const n = pts.length;
    for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
      const first = out.length / 7;
      for (const [cu, u] of pts) for (const [cv, v] of pts) {
        const c = [0, 0, 0], q = [0, 0, 0], a = (axis + 1) % 3, b = (axis + 2) % 3;
        c[axis] = side; c[a] = cu; c[b] = cv; q[axis] = side; q[a] = Math.tan(u * Math.PI / 4); q[b] = Math.tan(v * Math.PI / 4);
        const l = Math.hypot(...q);
        out.push(...c, axis, ...q.map(k => k / l));
      }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) { const k = first + i * n + j; idx.push(k, k + 1, k + n, k + 1, k + n + 1, k + n); }
    }
    return { data: new Float32Array(out), idx: new Uint16Array(idx) };
  }

  window.SplatGL = function(canvas){
    const gl = canvas.getContext("webgl", { alpha: false, antialias: true }), many = gl && gl.getExtension("ANGLE_instanced_arrays");
    if (!many) return null;
    const FLATW = 13, INST = 20;
    const solid = pile(INST), shade = pile(INST), hand = pile(INST), clear = pile(FLATW), puffs = pile(10);
    const cam = { x: 0, y: 0, z: 0, r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1], fx: 1, fy: 1 };
    let progs, buf, tex, shapes, depth, parts = [], skirts = 0, stainCount = 0, stainKey = "", low = false;
    let last = null;      // the arena that was built last, in case the graphics chip forgets it
    let sun = null, light = null;

    function program(name, vs, fs){
      if (progs[name]) return progs[name];
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error("Rivals graphics:", name, gl.getShaderInfoLog(s)); });
      SPOTS.forEach((a, i) => gl.bindAttribLocation(p, i, a));
      gl.linkProgram(p);
      const at = {};
      return progs[name] = { p, at: u => u in at ? at[u] : at[u] = gl.getUniformLocation(p, u) };
    }
    function setup(){
      progs = {}; tex = {}; depth = null; stainKey = "";
      buf = {}; ["world", "skirt", "stain", "live", "many", "sky"].forEach(k => { buf[k] = gl.createBuffer(); });
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.sky); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      shapes = [2, 3].map(cuts => {
        const s = shape(cuts), o = { v: gl.createBuffer(), i: gl.createBuffer(), n: s.idx.length };
        gl.bindBuffer(gl.ARRAY_BUFFER, o.v); gl.bufferData(gl.ARRAY_BUFFER, s.data, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.idx, gl.STATIC_DRAW);
        return o;
      });
    }
    canvas.addEventListener("webglcontextlost", e => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => { gl.getExtension("ANGLE_instanced_arrays"); setup(); if (last) world(...last); });

    function material(name){
      if (tex[name]) return tex[name];
      const t = tex[name] = gl.createTexture(), N = 512, more = gl.getExtension("EXT_texture_filter_anisotropic");
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, window.SplatMaterials.make(name, N));
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (more) gl.texParameterf(gl.TEXTURE_2D, more.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      return t;
    }
    // the picture taken from the sun: whatever it can't see is in the shadow
    function shadowMap(){
      if (depth) return depth;
      const t = gl.createTexture(), f = gl.createFramebuffer(), r = gl.createRenderbuffer();
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SHADOW, SHADOW, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
      gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SHADOW, SHADOW);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return depth = { t, f };
    }

    function basis(x, y, z, a, p){
      const s = Math.sin(a), c = Math.cos(a), sp = Math.sin(p || 0), cp = Math.cos(p || 0);
      return { o: [x, y, z], r: [c, 0, -s], u: [-s * sp, cp, -c * sp], f: [s * cp, sp, c * cp] };
    }
    const put = (M, x, y, z) => [0, 1, 2].map(i => M.o[i] + M.r[i] * x + M.u[i] * y + M.f[i] * z);
    function tilt(M, x, y, z, swing, turn){
      const o = put(M, x, y, z), c = Math.cos(swing), s = Math.sin(swing);
      let r = M.r, f = M.f;
      if (turn) { const ct = Math.cos(turn), st = Math.sin(turn); r = M.r.map((v, i) => v * ct - M.f[i] * st); f = M.f.map((v, i) => v * ct + M.r[i] * st); }
      return { o, r, u: M.u.map((v, i) => v * c - f[i] * s), f: f.map((v, i) => v * c + M.u[i] * s) };
    }
    function box(M, x, y, z, w, h, d, colour, layer, glow, round, shine){
      const c = rgb(colour), { r, u, f } = M, C = put(M, x, y, z);
      (layer === "hand" ? hand : layer === "shade" ? shade : solid).add(r[0] * w, r[1] * w, r[2] * w, C[0], u[0] * h, u[1] * h, u[2] * h, C[1], f[0] * d, f[1] * d, f[2] * d, C[2], c[0], c[1], c[2], 1, round === undefined ? 0.25 : round, shine === undefined ? 0.4 : shine, glow ? 1 : 0, 0);
    }

    // a flat wobbly spot lying on a surface that faces n; edge = how far out each point goes. Its rim leans outwards, so it looks thick and wet
    function spot(list, x, y, z, n, size, c, alpha, edge, shine, thick){
      const k = edge ? edge.length * 3 : 16, flat = Math.abs(n[1]) > 0.5, u = flat ? [1, 0, 0] : [Math.abs(n[2]), 0, Math.abs(n[0])], v = flat ? [0, 0, 1] : [0, 1, 0];
      const far = i => { if (!edge) return 1; const q = i / 3, a = Math.floor(q), t = q - a, s = t * t * (3 - 2 * t), m = edge.length; return edge[a % m] * (1 - s) + edge[(a + 1) % m] * s; };
      const ring = Array.from({ length: k + 1 }, (_, i) => {
        const t = i / k * Math.PI * 2, e = size * far(i % k), c2 = Math.cos(t), s2 = Math.sin(t), drip = !flat && edge && s2 < -0.6 && i % 4 === 1 ? 1.9 : 1;
        return q => { const g = e * q * (q > 0.9 ? drip : 1), nn = [0, 1, 2].map(j => n[j] + (u[j] * c2 + v[j] * s2) * (q > 0.9 ? thick : 0)), l = Math.hypot(...nn); return [x + u[0] * c2 * g + v[0] * s2 * g, y + u[1] * c2 * g + v[1] * s2 * g, z + u[2] * c2 * g + v[2] * s2 * g, nn[0] / l, nn[1] / l, nn[2] / l, c[0], c[1], c[2], alpha, x + c2 * g, y + s2 * g, shine]; };
      });
      const mid = [x, y, z, n[0], n[1], n[2], c[0], c[1], c[2], alpha, x, y, shine];
      for (let i = 0; i < k; i++) {
        const a = ring[i], b = ring[i + 1];
        if (!thick) { list.add(...mid, ...a(1), ...b(1)); continue; }
        const a1 = a(0.78), b1 = b(0.78), a2 = a(1), b2 = b(1);
        list.add(...mid, ...a1, ...b1, ...a1, ...a2, ...b2, ...a1, ...b2, ...b1);
      }
    }
    function blob(x, y, z, n, size, colour, alpha, edge, glow){ spot(clear, x, y, z, n, size, rgb(colour), alpha, edge, glow ? 2 : 0, 0); }
    function stains(list){
      const a = list[0], b = list[list.length - 1], key = list.length + (a ? [a.x, a.z, b.x, b.y, b.z].join() : "");
      if (key === stainKey) return;
      stainKey = key;
      const l = pile(FLATW);
      list.forEach(p => spot(l, p.x, p.y, p.z, p.n, p.size, rgb(p.col), 0.96, p.edge, 0.95, 0.9));
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.stain); gl.bufferData(gl.ARRAY_BUFFER, l.data, gl.DYNAMIC_DRAW); stainCount = l.count;
    }
    function puff(x, y, z, size, colour, alpha, glow){
      const c = rgb(colour), { r, u } = cam, id = (glow ? 1 : 0) + Math.abs(Math.sin(size * 91)) * 0.4;
      const p = (a, b) => [x + (r[0] * a + u[0] * b) * size, y + (r[1] * a + u[1] * b) * size, z + (r[2] * a + u[2] * b) * size, ...c, alpha, a, b, id];
      puffs.add(...p(-1, -1), ...p(1, -1), ...p(1, 1), ...p(-1, -1), ...p(1, 1), ...p(-1, 1));
    }

    /* ---------------- building an arena ---------------- */
    function world(boxes, S, theme, marks){
      last = [boxes, S, theme, marks];
      const lists = {}, mats = Object.assign({ floor: "concrete", wall: "concrete", box: "concrete", mark: "plain" }, theme.mat), by = mats.by || {};
      const into = name => lists[name] || (lists[name] = pile(FLATW));
      const SIDES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
      // a box that never moves. It has 6 sides, and each side is covered with the material's picture
      function add(name, x, y, z, w, h, d, c, opt){
        const o = opt || {}, T = window.SplatMaterials.tile(name), list = into(name), C = [x, y, z], half = [w / 2, h / 2, d / 2];
        for (const [ax, s] of SIDES) {
          if (o.only !== undefined && ax !== o.only) continue;
          if (o.skip === ax || (ax === 1 && s < 0)) continue;
          const u = ax === 0 ? 2 : 0, v = ax === 1 ? 2 : 1, n = [0, 0, 0]; n[ax] = s;
          const across = Math.max(1, Math.round(half[u] * 2 / T.size)), up = Math.max(1, Math.round(half[v] * 2 / T.size));
          const corner = (a, b) => {
            const p = C.slice(); p[ax] += s * half[ax]; p[u] += a * half[u]; p[v] += b * half[v];
            const k = o.foot && ax !== 1 && b < 0 ? o.foot : 1;
            list.add(p[0], p[1], p[2], n[0], n[1], n[2], c[0] * k, c[1] * k, c[2] * k, 1, T.fit ? (a + 1) / 2 * across : p[u] / T.size, T.fit ? (b + 1) / 2 * up : p[v] / T.size, o.glow ? 2 : o.shine || 0.5);
          };
          [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(q => corner(...q));
        }
      }
      const night = !!theme.night, floor = tame(theme.floor[0], 0.2).map(v => v * 0.86), wall = tame(theme.wall, 0.35), trim = night ? rgb(theme.trim) : mix(tame(theme.trim, 0.6), wall, 0.35), wet = theme.wet ? 1 : 0.5;
      // the floor, in strips so the light stays smooth; each team's end is painted in its own colour
      add(mats.floor, 0, -0.25, 0, 2 * S + 2, 0.5, 2 * S + 2, floor, { only: 1, shine: wet });
      [[-1, theme.home], [1, theme.away]].forEach(([s, c]) => {
        if (!c) return;
        const col = mix(tame(c[0], 0.1), floor, 0.25);
        add(mats.floor, 0, 0, s * (S - 2), 2 * S, 0.02, 4, col, { only: 1, shine: wet });
        add("plain", 0, 0.004, s * (S - 4.1), 2 * S, 0.02, 0.16, [0.92, 0.92, 0.9], { only: 1, glow: night });
      });
      [[0, -S - 0.5, 2 * S + 2, 1], [0, S + 0.5, 2 * S + 2, 1], [-S - 0.5, 0, 1, 2 * S], [S + 0.5, 0, 1, 2 * S]].forEach(([x, z, w, d], i) => {
        add(mats.wall, x, 2, z, w, 4, d, wall, { foot: 0.75 });
        add(night ? "plain" : "concrete", x, 4.1, z, w + 0.24, 0.22, d + 0.24, trim, { glow: night });
        // pillars, so the long walls aren't so flat
        const n = Math.round(S / 3.5);
        for (let j = 1; j < n; j++) { const q = -S + j * 2 * S / n; if (i < 2) add(mats.wall, q, 2, z, 0.6, 4, 1.24, mix(wall, [1, 1, 1], 0.08), { foot: 0.7 }); else add(mats.wall, x, 2, q, 1.24, 4, 0.6, mix(wall, [1, 1, 1], 0.08), { foot: 0.7 }); }
      });
      // things painted on the floor: roads, rails, white lines
      (marks || []).forEach(m => add(mats.marks && mats.marks[m.colour] || mats.mark, m.x, 0, m.z, m.w, m.h, m.d, tame(m.colour, 0.2), { shine: m.w < 0.4 || m.d < 0.4 ? 0.9 : 0.5 }));

      // a blue street sign with white letters, made of little dots, on the side of a house that faces the street
      const LETTERS = { L: "10000100001000010000100001000011111", A: "01110100011000111111100011000110001", N: "10001110011010110011100011000110001", G: "01111100001000010111100011000101111", S: "01111100001000001110000010000111110", E: "11111100001000011110100001000011111",
        B: "11110100011000111110100011000111110", R: "11110100011000111110101001001010001", H: "10001100011000111111100011000110001", O: "01110100011000110001100011000101110", F: "11111100001000011110100001000010000", " ": "0".repeat(35) };
      function sign(b, word, y = 3.45, s = b.x < 0 ? 1 : -1){
        const dot = 0.062, x = b.x + s * b.w / 2, wide = (word.length * 6 + 3) * dot;
        add("plain", x, y, b.z, 0.08, dot * 12, wide + 0.1, [0.95, 0.95, 0.95], {}); add("plain", x, y, b.z, 0.1, dot * 11, wide, [0.05, 0.2, 0.58], { shine: 0.9 });
        [...word].forEach((q, n) => [...LETTERS[q]].forEach((on, j) => { if (on === "1") add("plain", x + s * 0.05, y + (3 - Math.floor(j / 5)) * dot, b.z + s * ((n * 6 + j % 5 + 2) * dot - wide / 2), 0.02, dot, dot, [0.97, 0.97, 0.97], {}); }));
      }
      const dark = pile(FLATW), glass = [0.07, 0.09, 0.12], rubber = [0.05, 0.05, 0.06];
      boxes.forEach((b, i) => {
        const hex = b.colour || theme.crates[i % theme.crates.length], kind = b.mat || by[hex] || (b.h > 2.5 && mats.tall) || mats.box, c = tame(hex, kind === "crate" ? 0.1 : 0.3);
        const y = b.h / 2, foot = { foot: 0.72 }, long = b.w >= b.d, L = Math.max(b.w, b.d), D = Math.min(b.w, b.d);
        // a piece stuck on both long sides: a = how far along, w and h = its size
        const stick = (a, py, w, h, col, out, o) => [-1, 1].forEach(s => long ? add("plain", b.x + a, py, b.z + s * (D / 2), w, h, out * 2, col, o) : add("plain", b.x + s * (D / 2), py, b.z + a, out * 2, h, w, col, o));
        // a slanted roof: "point" makes it end in one spot, like on a church tower
        const roof = (high, point, col) => {
          const l = into("tiles"), T = 2, o = 0.35, x0 = b.x - b.w / 2 - o, x1 = b.x + b.w / 2 + o, z0 = b.z - b.d / 2 - o, z1 = b.z + b.d / 2 + o, y0 = b.h - 0.05, y1 = b.h + high;
          const ends = point ? [[b.x, b.z], [b.x, b.z]] : long ? [[x0, b.z], [x1, b.z]] : [[b.x, z0], [b.x, z1]], [A, B] = ends.map(q => [q[0], y1, q[1]]);
          const tri = (p, q, r, c2, list) => {
            const e = q.map((v, i) => v - p[i]), f = r.map((v, i) => v - p[i]); let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const len = Math.hypot(...n) || 1, s = n[1] < 0 || (Math.abs(n[1]) < 1e-6 && n[0] * (p[0] - b.x) + n[2] * (p[2] - b.z) < 0) ? -1 : 1; n = n.map(v => v / len * s);
            [p, q, r].forEach(v => (list || l).add(...v, ...n, ...c2, 1, (Math.abs(n[0]) > Math.abs(n[2]) ? v[2] : v[0]) / T, v[1] / T, 0.5));
          };
          const P = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], wall = into("plaster");
          if (point || long) { tri(P[0], P[1], B, col); if (!point) { tri(P[0], B, A, col); tri(P[2], A, B, col); } tri(P[2], P[3], A, col); tri(P[1], P[2], B, point ? col : c, point ? l : wall); tri(P[3], P[0], A, point ? col : c, point ? l : wall); }
          else { tri(P[0], P[3], B, col); tri(P[0], B, A, col); tri(P[1], P[2], B, col); tri(P[1], B, A, col); tri(P[0], P[1], A, c, wall); tri(P[2], P[3], B, c, wall); }
        };
        if (kind === "facade") {
          add("facade", b.x, y, b.z, b.w, b.h, b.d, c, { skip: 1, foot: 0.85, shine: 0.6 });
          roof(D * 0.42, false, [[0.55, 0.27, 0.18], [0.42, 0.24, 0.19], [0.36, 0.3, 0.27]][i % 3]);
          // a shop downstairs: big windows, a door and an awning
          const awn = [[0.72, 0.16, 0.14], [0.13, 0.36, 0.62], [0.14, 0.45, 0.27], [0.82, 0.58, 0.14]][i % 4];
          stick(0, 1.3, L * 0.9, 2.5, mix(c, [0, 0, 0], 0.45), 0.015); [-0.3, 0.08, 0.32].forEach(q => stick(L * q, 1.4, L * 0.2, 1.8, glass, 0.03, { shine: 1 })); stick(-L * 0.11, 1.1, 1, 2.1, [0.3, 0.2, 0.13], 0.035); stick(0, 2.6, L * 0.92, 0.2, awn, 0.55);
          const word = theme.signs ? theme.signs[hex] : i % 10 === 0 && theme.sign;
          if (word) sign(b, word);
        } else if (kind === "board") {   // a name board on a platform, to read from both sides
          add("metal", b.x, y, b.z, b.w, b.h, b.d, c, foot); [1, -1].forEach(s => sign(b, theme.signs[hex], b.h - 0.6, s));
        } else if (kind === "canopy") {   // a pillar with a long roof on top, to wait under when it rains
          add("metal", b.x, y, b.z, b.w, b.h, b.d, c, foot); add("metal", b.x, b.h + 0.1, b.z, 4.4, 0.2, 9, [0.5, 0.53, 0.56], {}); add("wood", b.x, b.h - 0.03, b.z, 4.2, 0.06, 8.8, [0.62, 0.46, 0.3], {});
          [-1, 1].forEach(q => add("plain", b.x, b.h - 0.09, b.z + q * 2.4, 0.2, 0.06, 1.8, [1, 0.97, 0.88], { glow: true }));
        } else if (kind === "church") {
          add("plaster", b.x, y, b.z, b.w, b.h, b.d, c, { foot: 0.85 });
          if (b.h < 9) { roof(D * 0.6, false, [0.5, 0.25, 0.18]); for (let q = -2; q <= 2; q++) stick(q * L / 5.5, b.h * 0.55, 0.8, b.h * 0.5, glass, 0.03, { shine: 1 }); }
          else {
            roof(4.5, true, [0.42, 0.22, 0.17]);
            // a clock on all four sides, at ten past ten
            [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([nx, nz]) => { const put = (u, v, w, h, out, col) => add("plain", b.x + nx * (b.w / 2 + out) + (nx ? 0 : u * nz), b.h - 2.2 + v, b.z + nz * (b.d / 2 + out) + (nx ? -u * nx : 0), nx ? 0.04 : w, h, nx ? w : 0.04, col, {}); put(0, 0, 2.1, 2.1, 0.01, [0.75, 0.58, 0.2]); put(0, 0, 1.9, 1.9, 0.03, [0.95, 0.94, 0.9]); for (let q = 0; q < 12; q++) put(Math.sin(q * 0.5236) * 0.78, Math.cos(q * 0.5236) * 0.78, 0.13, 0.13, 0.045, rubber); for (let q = 0; q < 7; q++) { put(q * 0.085, q * 0.05, 0.1, 0.1, 0.05, rubber); if (q < 5) put(-q * 0.08, q * 0.055, 0.12, 0.12, 0.05, rubber); } });
          }
        } else if (kind === "van" || kind === "train" || kind === "bus") {
          add("metal", b.x, y, b.z, b.w, b.h, b.d, tame(hex, 0.12), { shine: 0.9, foot: 0.85 });
          stick(0, 0.14, L * 0.99, 0.28, rubber, 0.012);
          // windscreens and lights at both ends
          [-1, 1].forEach(s => {
            const end = (a, py, w, h, col, out, o) => long ? add("plain", b.x + s * L / 2, py, b.z + a, out * 2, h, w, col, o) : add("plain", b.x + a, py, b.z + s * L / 2, w, h, out * 2, col, o);
            end(0, b.h * 0.7, D * 0.86, b.h * 0.36, glass, 0.012, { shine: 1 }); end(0, 0.16, D, 0.3, rubber, 0.03);
            [-1, 1].forEach(q => end(q * D * 0.36, b.h * 0.36, 0.26, 0.14, s > 0 ? [1, 0.96, 0.8] : [0.75, 0.08, 0.06], 0.02, { shine: 1 }));
          });
          if (kind === "van") {
            stick(L * 0.02, b.h * 0.74, L * 0.74, b.h * 0.3, glass, 0.012, { shine: 1 });
            [-1, 1].forEach(s => { stick(s * L * 0.31, 0.2, 0.46, 0.4, rubber, 0.05); stick(s * L * 0.31, 0.2, 0.2, 0.2, [0.7, 0.72, 0.76], 0.058, { shine: 1 }); });
          } else {
            const n = Math.max(3, Math.round(L / 2));
            if (kind === "bus") [-1, 1].forEach(s => { stick(s * L * 0.33, 0.45, 0.95, 0.9, rubber, 0.03); stick(s * L * 0.33, 0.45, 0.45, 0.45, [0.6, 0.62, 0.66], 0.04, { shine: 1 }); });
            stick(0, b.h * 0.36, L, 0.1, [0.9, 0.9, 0.88], 0.014);
            for (let j = 0; j < n; j++) { const a = -L / 2 + (j + 0.5) * L / n, door = j % 3 === 1; stick(a, door ? b.h * 0.49 : b.h * 0.64, L / n * (door ? 0.5 : 0.72), door ? b.h * 0.7 : b.h * 0.28, door ? [0.75, 0.76, 0.78] : glass, door ? 0.018 : 0.02, { shine: 1 }); if (door) stick(a, b.h * 0.64, L / n * 0.32, b.h * 0.26, glass, 0.028, { shine: 1 }); }
          }
        } else if (kind === "house") {
          add("house", b.x, y, b.z, b.w, b.h, b.d, c, { skip: 1, foot: 0.8, shine: 0.6 });
          add("concrete", b.x, b.h - 0.01, b.z, b.w, 0.02, b.d, [0.5, 0.48, 0.46], { only: 1 });
        } else add(kind, b.x, y, b.z, b.w, b.h, b.d, c, { ...foot, shine: theme.wet ? 0.8 : 0.5 });
        // a rim round the top of tall things, and a glowing one at night, so you can see where to jump
        if (night || kind === "house") add("plain", b.x, b.h - 0.04, b.z, b.w + 0.1, 0.1, b.d + 0.1, night ? rgb(theme.trim) : [0.8, 0.78, 0.74], { glow: night });
        else if (!["crate", "van", "train", "bus", "board", "canopy", "facade", "church", "snow", "leaves", "container"].includes(kind)) add(kind, b.x, b.h - 0.05, b.z, b.w + 0.06, 0.12, b.d + 0.06, mix(c, [1, 1, 1], 0.22), {});
        // where a box meets the floor it's always a bit darker
        const e = 0.55, x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, I = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], O = [[x0 - e, z0 - e], [x1 + e, z0 - e], [x1 + e, z1 + e], [x0 - e, z1 + e]];
        for (let j = 0; j < 4; j++) { const k = (j + 1) % 4, p = (q, al) => dark.add(q[0], 0.022, q[1], 0, 1, 0, 0, 0, 0, al, 0, 0, 0); p(I[j], 0.42); p(I[k], 0.42); p(O[k], 0); p(I[j], 0.42); p(O[k], 0); p(O[j], 0); }
      });
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => {
        const p = (along, inn, al) => { const q = S - inn; dark.add(a ? a * q : along, 0.024, b ? b * q : along, 0, 1, 0, 0, 0, 0, al, 0, 0, 0); };
        p(-S, 0, 0.45); p(S, 0, 0.45); p(S, 0.9, 0); p(-S, 0, 0.45); p(S, 0.9, 0); p(-S, 0.9, 0);
      });

      // one long list for the graphics chip, with the things made of the same stuff next to each other
      const total = Object.values(lists).reduce((n, l) => n + l.data.length, 0), all = new Float32Array(total);
      let at = 0; parts = [];
      for (const [name, l] of Object.entries(lists)) { all.set(l.data, at); parts.push({ name, from: at / FLATW, count: l.count }); material(name); at += l.data.length; }
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.world); gl.bufferData(gl.ARRAY_BUFFER, all, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.skirt); gl.bufferData(gl.ARRAY_BUFFER, dark.data, gl.STATIC_DRAW); skirts = dark.count;

      /* the light: a warm sun with a blue sky, or the moon */
      const moon = night || theme.moon, d = theme.sun || [0.5, 0.72, -0.48], l = Math.hypot(...d), top = lin(rgb(theme.skyTop)), hor = lin(rgb(theme.skyLow));
      light = {
        dir: d.map(v => v / l), sun: moon ? [0.6, 0.7, 1.0] : [1.75, 1.5, 1.15], sky: moon ? [0.42, 0.42, 0.66] : mix(hor, [0.62, 0.72, 0.9], 0.5).map(v => v * 0.52),
        ground: mix(lin(floor), moon ? [0.16, 0.14, 0.26] : [0.3, 0.29, 0.27], 0.6).map(v => v * 0.55), top, low: hor, cloud: lin(rgb(theme.cloud || theme.skyLow)), fog: mix(hor, moon ? top : [0.6, 0.7, 0.82], 0.35), fogAt: [S * 0.9, S * 6], night: moon ? 1 : 0, hills: theme.hills === undefined ? 1 : theme.hills
      };
      // the sun's own camera: just big enough to see the whole arena
      const M = basis(0, 0, 0, Math.atan2(-light.dir[0], -light.dir[2]), Math.asin(-light.dir[1])), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (const x of [-S - 1, S + 1]) for (const y of [0, theme.high || 14]) for (const z of [-S - 1, S + 1]) [M.r, M.u, M.f].forEach((q, i) => { const v = q[0] * x + q[1] * y + q[2] * z; lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); });
      sun = new Float32Array(16);
      [M.r, M.u, M.f].forEach((q, i) => { const k = 2 / (hi[i] - lo[i]); for (let j = 0; j < 3; j++) sun[j * 4 + i] = q[j] * k; sun[12 + i] = -(hi[i] + lo[i]) / (hi[i] - lo[i]); });
      sun[15] = 1;
    }

    /* ---------------- drawing one picture ---------------- */
    function begin(c, aspect, isLow){
      [solid, shade, hand, clear, puffs].forEach(p => p.clear()); low = !!isLow;
      const M = basis(c.x, c.y, c.z, c.a, c.p);
      Object.assign(cam, { x: c.x, y: c.y, z: c.z, r: M.r, u: M.u, f: M.f });
      cam.fy = 1 / Math.tan((c.fov || 70) * Math.PI / 360); cam.fx = cam.fy / aspect;
      return M;
    }
    function matrix(eye){
      const A = (FAR + NEAR) / (FAR - NEAR), B = -2 * FAR * NEAR / (FAR - NEAR), { r, u, f, fx, fy } = cam, dot = v => v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2];
      const m = new Float32Array(16);
      for (let i = 0; i < 3; i++) { m[i * 4] = r[i] * fx; m[i * 4 + 1] = u[i] * fy; m[i * 4 + 2] = f[i] * A; m[i * 4 + 3] = f[i]; }
      m[12] = -dot(r) * fx; m[13] = -dot(u) * fy; m[14] = -dot(f) * A + B; m[15] = -dot(f);
      return m;
    }
    // plugs lists of numbers into the drawing program: [spot, how many, wide, start, 1 = once per box]
    function plug(list){
      for (let i = 0; i < 8; i++) {
        const q = list.find(v => v[0] === i);
        if (!q) { gl.disableVertexAttribArray(i); many.vertexAttribDivisorANGLE(i, 0); continue; }
        gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, q[1], gl.FLOAT, false, q[2] * 4, q[3] * 4); many.vertexAttribDivisorANGLE(i, q[4] || 0);
      }
    }
    const flat = () => plug([[0, 3, FLATW, 0], [1, 3, FLATW, 3], [2, 4, FLATW, 6], [3, 3, FLATW, 10]]);
    function boxesOf(list){
      if (!list.count) return;
      const s = shapes[low ? 0 : 1];
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.many); gl.bufferData(gl.ARRAY_BUFFER, list.data, gl.DYNAMIC_DRAW);
      plug([[4, 4, INST, 0, 1], [5, 4, INST, 4, 1], [6, 4, INST, 8, 1], [2, 4, INST, 12, 1], [7, 4, INST, 16, 1]]);
      gl.bindBuffer(gl.ARRAY_BUFFER, s.v); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, s.i); many.drawElementsInstancedANGLE(gl.TRIANGLES, s.n, gl.UNSIGNED_SHORT, 0, list.count);
    }
    function use(name, vs, fs, vp, shadeNow){
      const P = program(name, vs, fs); gl.useProgram(P.p);
      if (vp) gl.uniformMatrix4fv(P.at("uVP"), false, vp);
      if (shadeNow !== undefined) {
        gl.uniformMatrix4fv(P.at("uSun"), false, sun); gl.uniform3f(P.at("uEye"), cam.x, cam.y, cam.z);
        gl.uniform3fv(P.at("uSunDir"), light.dir); gl.uniform3fv(P.at("uSunCol"), light.sun); gl.uniform3fv(P.at("uSkyCol"), light.sky); gl.uniform3fv(P.at("uGround"), light.ground);
        gl.uniform3fv(P.at("uFog"), light.fog); gl.uniform2fv(P.at("uFogAt"), light.fogAt); gl.uniform1f(P.at("uShade"), shadeNow);
        gl.uniform1i(P.at("uTex"), 0); gl.uniform1i(P.at("uDepth"), 1);
      }
      return P;
    }
    const wear = name => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, material(name)); };
    function end(clock, handLight){
      if (!sun || gl.isContextLost()) return;
      const vp = matrix([cam.x, cam.y, cam.z]), all = parts.reduce((n, p) => n + p.count, 0), tag = low ? "low" : "high";
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null);
      if (!low) {   // first the sun's picture
        const map = shadowMap();
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, map.f); gl.viewport(0, 0, SHADOW, SHADOW); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        use("dFlat", VS_DEPTH(0), FS_DEPTH, sun); gl.bindBuffer(gl.ARRAY_BUFFER, buf.world); plug([[0, 3, FLATW, 0]]); gl.drawArrays(gl.TRIANGLES, 0, all);
        use("dMany", VS_DEPTH(1), FS_DEPTH, sun); boxesOf(solid); boxesOf(shade);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, map.t);
      }
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0.5, 0.6, 0.7, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      use("flat" + tag, VS(0), FS(low), vp, -1);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.world); flat();
      parts.forEach(p => { wear(p.name); gl.drawArrays(gl.TRIANGLES, p.from, p.count); });
      wear("plain");
      use("many" + tag, VS(1), FS(low), vp, -1); boxesOf(solid);
      // the sky only where nothing else is
      const K = use("sky", VS_SKY, FS_SKY); wear("snowcloud");
      gl.uniform3fv(K.at("uR"), cam.r); gl.uniform3fv(K.at("uU"), cam.u); gl.uniform3fv(K.at("uF"), cam.f); gl.uniform2f(K.at("uZoom"), cam.fx, cam.fy); gl.uniform1i(K.at("uTex"), 0);
      gl.uniform3fv(K.at("uTop"), light.top); gl.uniform3fv(K.at("uLow"), light.low); gl.uniform3fv(K.at("uCloud"), light.cloud); gl.uniform3fv(K.at("uFog"), light.fog); gl.uniform3fv(K.at("uSunDir"), light.dir); gl.uniform3fv(K.at("uSunCol"), light.sun);
      gl.uniform1f(K.at("uClock"), clock || 0); gl.uniform1f(K.at("uNight"), light.night); gl.uniform1f(K.at("uHills"), light.hills);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.sky); plug([[0, 2, 2, 0]]); gl.drawArrays(gl.TRIANGLES, 0, 3);
      // then what you can see through: soft dark corners, wet paint, smoke and flames
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      wear("plain"); use("flat" + tag, VS(0), FS(low), vp, -1);
      const see = (b, n) => { if (!n) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); flat(); gl.drawArrays(gl.TRIANGLES, 0, n); };
      see(buf.skirt, skirts); see(buf.stain, stainCount);
      if (clear.count) { gl.bindBuffer(gl.ARRAY_BUFFER, buf.live); gl.bufferData(gl.ARRAY_BUFFER, clear.data, gl.DYNAMIC_DRAW); see(buf.live, clear.count); }
      if (puffs.count) {
        const F = use("puff", VS_PUFF, FS_PUFF, vp); wear("snowcloud"); gl.uniform1i(F.at("uTex"), 0); gl.uniform3fv(F.at("uSkyCol"), light.sky); gl.uniform3fv(F.at("uSunCol"), light.sun);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.live); gl.bufferData(gl.ARRAY_BUFFER, puffs.data, gl.DYNAMIC_DRAW); plug([[0, 3, 10, 0], [2, 4, 10, 3], [3, 3, 10, 7]]); gl.drawArrays(gl.TRIANGLES, 0, puffs.count);
      }
      gl.depthMask(true); gl.disable(gl.BLEND);
      if (hand.count) { gl.clear(gl.DEPTH_BUFFER_BIT); wear("plain"); use("many" + tag, VS(1), FS(low), vp, handLight === undefined ? 1 : handLight); boxesOf(hand); }
    }
    function at(x, y, z, W, H){
      const d = [x - cam.x, y - cam.y, z - cam.z], k = v => v[0] * d[0] + v[1] * d[1] + v[2] * d[2], f = k(cam.f);
      return f < 0.2 ? null : [W / 2 * (1 + k(cam.r) * cam.fx / f), H / 2 * (1 - k(cam.u) * cam.fy / f), f];
    }
    setup();
    return { world, begin, basis, tilt, box, blob, stains, puff, end, at, get sunDir(){ return light ? light.dir : [0, 1, 0]; } };
  };
})();
