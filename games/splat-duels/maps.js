/* Rivals' maps. Every map is a square with boxes on it, seen from above: x goes across, z goes from your
   end (minus) to the rivals' end (plus). Only half of each map is written down; the other half is the same
   thing turned round, so both teams always get a fair map. Four copies of that make one big map, with a
   landmark in the middle. Maps are drawn up for a 1v1 and grow with the teams.
     SplatMaps.list                  [{ id, icon, name, theme }]
     SplatMaps.build(id, S)          the boxes of a map that runs from -S to S: [{ x, z, w, d, h, colour }]
     SplatMaps.lookouts(boxes, S, theme)   two towers to climb, for high ground (Laser Zone uses these too)
     SplatMaps.marks(id, S)          the flat things painted on its floor, like roads and rails
   theme.mat says what things are made of (see materials.js): the floor, the walls, the boxes, tall boxes, and "by"
   picks a material for one colour, so the brown boxes can be wooden crates. "van", "train" and "house" get windows.
   One line of a map is [x, z, width, depth, height, colour]. You can jump 1.4 high, so 1.1 is a crate you can
   climb, 2.2 needs a crate next to it, and anything over 3 is a wall. Keep z between -9 and 9, and the landmark
   between -2.5 and 2.5, so there's always a way through. */
(function(){
  "use strict";
  const HOME = ["#4d8fe0", "#5b9cec"], AWAY = ["#e58a45", "#ef9853"];
  const day = { home: HOME, away: AWAY, skyTop: "#3b8fe8", skyLow: "#c4e6ff", cloud: "#ffffff" };

  const MAPS = [
    { id: "toybox", icon: "🧸", name: "Toy Box",
      theme: { ...day, mat: { floor: "grass", wall: "brick", box: "crate", tall: "plaster" }, floor: ["#6fa84e", "#7fca86"], wall: "#f4c95d", trim: "#fff6d6", crates: ["#ff6f91", "#6fa8ff", "#ffd166", "#9b7bff", "#4fd1a5"] },
      middle: [[0, 0, 4, 4, 2.2]],
      landmark: [[0, 0, 3, 3, 5, "#ff6f91"], [3, 0, 2, 2, 1.1, "#ffd166"], [-3, 0, 2, 2, 1.1, "#ffd166"]],
      half: [[3.2, 0, 2.4, 3, 1.1], [-7, -3.5, 5, 1, 3.2], [7.5, -5.5, 1.2, 4.5, 3.2], [1, -6.5, 3, 1.2, 1.1], [-11.5, -7, 2, 2, 2.2], [11.5, -1, 2, 2, 1.1]] },
    { id: "crossing", icon: "🚦", name: "Town Crossing",
      theme: { ...day, mat: { floor: "paving", wall: "concrete", box: "metal", mark: "asphalt", marks: { "#ffffff": "plain" }, by: { "#c96f5a": "house", "#e0b15e": "house", "#e8484d": "van", "#3f7fe0": "van", "#d9dde6": "stone" } }, floor: ["#b9bdc6", "#aeb3bd"], wall: "#8a93a6", trim: "#f2f4f8", crates: ["#c96f5a"],
        marks: [[0, 0, 7, 28, "#4c5260"], [0, 0, 28, 5, "#4c5261", 0.03], ...[-11, -8, -5, 5, 8, 11].flatMap(v => [[0, v, 0.3, 1.6, "#ffffff", 0.06], [v, 0, 1.6, 0.3, "#ffffff", 0.06]])] },
      middle: [[0, 0, 2.2, 2.2, 1.1, "#79c7e8"]],
      landmark: [[0, 0, 1.6, 1.6, 7, "#3aa76d"], [0, 0, 4.4, 4.4, 1.1, "#d9dde6"]],
      half: [[-7.5, -5.5, 6, 5, 3.6, "#c96f5a"], [7.5, -5.5, 6, 5, 3.6, "#e0b15e"], [1.6, -5, 1.8, 3.4, 1.1, "#e8484d"], [6, 1.2, 3.4, 1.7, 1.1, "#3f7fe0"]] },
    { id: "site", icon: "🏗️", name: "Building Site",
      theme: { ...day, mat: { floor: "dirt", wall: "container", box: "concrete", by: { "#c98f55": "crate", "#b87f47": "crate", "#a8703b": "crate", "#e5734a": "container", "#ffc21f": "metal" } }, floor: ["#d9b98a", "#cfae7e"], wall: "#e08a2e", trim: "#ffe14d", crates: ["#9aa3b2", "#c98f55", "#e5734a"] },
      middle: [[0, 0, 1.4, 1.4, 6, "#ffc21f"]],
      landmark: [[0, 0, 3.4, 3.4, 3.3, "#e5734a"], [2.7, 0, 2, 2, 2.2, "#c98f55"], [-2.7, 0, 2, 2, 2.2, "#c98f55"], [4.6, 0, 1.8, 2, 1.1, "#9aa3b2"], [-4.6, 0, 1.8, 2, 1.1, "#9aa3b2"]],
      half: [[6, -4, 2, 2, 1.1, "#c98f55"], [8, -4, 2, 2, 2.2, "#b87f47"], [10, -4, 2, 2, 3.3, "#a8703b"], [-6, -5.5, 6, 1, 2.8, "#9aa3b2"], [-10, -1.5, 1, 3, 1.1], [2.5, -2.8, 2.2, 1, 1.1], [-1, -7.5, 2, 1.2, 1.1]] },
    { id: "harbour", icon: "⚓", name: "Harbour",
      theme: { ...day, mat: { floor: "concrete", wall: "container", box: "container", by: { "#c98f55": "crate", "#ffffff": "plaster" } }, floor: ["#9aa6b0", "#909ca7"], wall: "#2f6f9f", trim: "#e9f3fa", crates: ["#e2574c", "#3a8dde", "#3fae6c", "#f0a530"], skyTop: "#4aa3df" },
      landmark: [[0, 0, 2.4, 2.4, 8, "#ffffff"], [0, 0, 2.5, 2.5, 3, "#e2574c"], [3.4, 0, 1.6, 1.6, 1.1, "#c98f55"], [-3.4, 0, 1.6, 1.6, 1.1, "#c98f55"]],
      half: [[-9, -3, 2.4, 6, 2.6], [-4, -6.5, 6, 2.4, 2.6], [3.5, -2, 2.4, 5, 2.6], [9, -6.5, 5, 2.4, 2.6], [5.6, -2, 1.6, 1.6, 1.3, "#c98f55"], [-6.6, -1, 1.6, 1.6, 1.1, "#c98f55"]] },
    { id: "station", icon: "🚉", name: "Train Station",
      theme: { ...day, mat: { floor: "paving", wall: "brick", box: "stone", mark: "dirt", marks: { "#e6e9ee": "metal" }, by: { "#d8434e": "train", "#a8703b": "crate", "#3f4a5e": "metal" } }, floor: ["#cfc8bd", "#c4bcb0"], wall: "#7a5c4a", trim: "#ffd84d", crates: ["#8c96a8"],
        marks: [-3.5, 3.5].flatMap(z => [[0, z, 28, 2.6, "#6b625a"], [0, z - 0.8, 28, 0.15, "#e6e9ee", 0.08], [0, z + 0.8, 28, 0.15, "#e6e9ee", 0.08]]) },
      middle: [[0, 0, 3, 1, 1.1, "#a8703b"]],
      landmark: [[0, 0, 1.2, 1.2, 7, "#3f4a5e"], [4, 0, 3, 1.2, 1.1, "#a8703b"], [-4, 0, 3, 1.2, 1.1, "#a8703b"]],
      half: [[-5, -3.5, 11, 2.4, 3.2, "#d8434e"], [5, -3.5, 2.4, 1.2, 1.1, "#a8703b"], [9, -6.5, 1, 1, 4.5], [1, -7.5, 1, 1, 4.5], [-7, -7.5, 3, 1, 1.1, "#a8703b"], [-7, 0, 1, 1, 4.5]] },
    { id: "spooky", icon: "🎃", name: "Spooky Yard",
      theme: { moon: 1, mat: { floor: "grass", wall: "stone", box: "stone", by: { "#6a4a33": "wood", "#3f7a4a": "leaves", "#ff8a2b": "plaster" } }, home: ["#3a5f96", "#416aa6"], away: ["#9a6236", "#a86c3d"], floor: ["#5c8052", "#456349"], wall: "#51456e", trim: "#a98fe0", crates: ["#a3a9b8"], skyTop: "#1d1440", skyLow: "#6f4f96", cloud: "#8d73b5" },
      middle: [[0, 0, 4, 3, 3.2, "#7d7896"]],
      landmark: [[0, 0, 2, 2, 7, "#5d5678"], [0, 0, 4.4, 4.4, 1.1, "#7d7896"], [6, 0, 1.4, 1.4, 1.2, "#ff8a2b"], [-6, 0, 1.4, 1.4, 1.2, "#ff8a2b"]],
      half: [[-4.5, -3.5, 1.4, 0.6, 1.3], [-8, -3.5, 1.4, 0.6, 1.3], [-6, -6.5, 1.4, 0.6, 1.3], [2.5, -5.5, 1.4, 0.6, 1.3], [5, -3, 1.2, 1.2, 1.1, "#ff8a2b"], [8, -6, 1, 1, 4.5, "#6a4a33"], [-11, -6.5, 1, 1, 4.5, "#6a4a33"], [10.5, -2, 3, 0.8, 2.2, "#3f7a4a"], [-1.5, -7.8, 1.2, 1.2, 1.1, "#ff8a2b"]] },
    { id: "maze", icon: "🟨", name: "Yellow Maze",
      theme: { ...day, hills: -1, mat: { floor: "carpet", wall: "wallpaper", box: "wallpaper" }, floor: ["#c9b06a", "#c0a660"], wall: "#e6d27a", trim: "#fff3b8", crates: ["#eada86"], skyTop: "#d8c878", skyLow: "#f1e6ae", cloud: "#fff8d8" },
      landmark: [[0, 0, 5, 0.8, 3.6, "#eada86"], [0, 0, 0.8, 4.6, 3.6, "#eada86"]],
      half: [[-9, -5, 6, 0.8, 3.6], [-2.5, -7, 0.8, 4, 3.6], [3, -4, 6, 0.8, 3.6], [9, -7, 0.8, 4, 3.6], [-5.5, -1.8, 0.8, 5, 3.6], [10.5, -1.8, 5, 0.8, 3.6], [1.4, -1.2, 0.8, 3, 3.6]] },
    // Baar in the canton of Zug: the Langgasse runs down the middle, with houses and shops on both sides and the church behind them.
    // "whole" means it's drawn as one big map, not four little ones. It's only inspired by the real street, not measured
    { id: "baar", icon: "🏘️", name: "Baar, Langgasse", whole: true,
      theme: { ...day, sign: "LANGGASSE", floor: ["#b3aea4", "#b3aea4"], wall: "#b0a794", trim: "#e6e0d2", crates: ["#c98f55"],
        mat: { floor: "paving", wall: "stone", box: "facade", mark: "asphalt", marks: { "#ffffff": "plain", "#ffd21f": "plain" }, by: { "#d8262e": "van", "#e9ebee": "van", "#1f5fae": "bus", "#f3ede0": "church", "#3f7a4a": "leaves", "#8a8478": "stone", "#c98f55": "crate" } },
        marks: [[0, 0, 8.4, 56, "#4c5260"], ...[-24, -20, -16, -5, 5, 16, 20, 24].map(z => [0, z, 0.18, 2, "#ffffff", 0.06]), ...[-11, 11].flatMap(z => [-3.3, -2.2, -1.1, 0, 1.1, 2.2, 3.3].map(x => [x, z, 0.55, 3, "#ffd21f", 0.06]))] },
      landmark: [[0, 0, 2.6, 9, 3, "#1f5fae"], [20, 0, 4, 4, 12, "#f3ede0"], [25.5, 0, 7, 13, 6, "#f3ede0"], [-20, 0, 2.6, 2.6, 0.9, "#8a8478"], [-20, 0, 0.7, 0.7, 2.4, "#8a8478"]],
      half: [[-9.25, -17, 6.5, 8, 5.8, "#e8d9b0"], [-9.25, -6, 6.5, 7, 5.8, "#d9a78c"], [9.25, -14, 6.5, 9, 5.8, "#dfe0d8"], [9.25, -3, 6.5, 6.6, 5.8, "#e6c27e"], [3, -16, 1.8, 3.8, 1.2, "#d8262e"], [-3, -8.5, 1.8, 3.8, 1.2, "#e9ebee"],
        [-21, -15, 0.9, 8, 1.2, "#3f7a4a"], [20, -13, 6, 0.9, 2.2, "#3f7a4a"], [21, -20, 1.8, 1.8, 1.1, "#c98f55"], [-17, -10, 1.8, 1.8, 1.1, "#c98f55"]] },
    // Bahnhof Baar: two tracks with trains, a platform between them, the station building on one side and the buses on the other.
    // Like the Langgasse it's inspired by the real place, not measured
    { id: "bahnhof", icon: "🚆", name: "Bahnhof Baar", whole: true,
      theme: { ...day, signs: { "#e4dccb": "BAHNHOF BAAR", "#4a5568": "BAAR" }, floor: ["#aeaca6", "#aeaca6"], wall: "#a8a49a", trim: "#dcd8cc", crates: ["#c98f55"],
        mat: { floor: "paving", wall: "concrete", box: "stone", mark: "dirt", marks: { "#ffffff": "plain", "#9aa0a8": "metal", "#5a4030": "wood", "#4c5260": "asphalt" },
          by: { "#e4dccb": "facade", "#d9a78c": "facade", "#c9252d": "train", "#2a5c9a": "train", "#1f5fae": "bus", "#e9ebee": "van", "#d8262e": "van", "#4a5568": "board", "#6b7480": "canopy", "#c98f55": "crate", "#e6c27e": "plaster", "#3f7a4a": "leaves" } },
        marks: [...[-5, 5].flatMap(x => [[x, 0, 3.4, 56, "#7a7068"], ...Array.from({ length: 40 }, (_, i) => [x, i * 1.4 - 27.3, 2.4, 0.3, "#5a4030", 0.07]), [x - 0.72, 0, 0.1, 56, "#9aa0a8", 0.16], [x + 0.72, 0, 0.1, 56, "#9aa0a8", 0.16]]),
          ...[-7.2, -2.8, 2.8, 7.2].map(x => [x, 0, 0.16, 56, "#ffffff", 0.05]), [-18, 0, 7, 56, "#4c5260"], ...[-21, -14, -7, 7, 14, 21].map(z => [-18, z, 0.16, 2, "#ffffff", 0.06])] },
      landmark: [[22, 0, 8, 15, 5.8, "#e4dccb"], [-16.4, 0, 2.6, 9, 3, "#1f5fae"], [-19.6, -13, 1.8, 3.8, 1.2, "#e9ebee"], [-19.6, 13, 1.8, 3.8, 1.2, "#d8262e"], [0, 0, 1.2, 3, 0.9, "#c98f55"]],
      half: [[-5, -9.5, 2.7, 13, 3.2, "#c9252d"], [5, -17, 2.7, 9, 3.2, "#2a5c9a"], [0, -13, 0.35, 3, 2.4, "#4a5568"], [0, -7, 0.5, 0.5, 4.3, "#6b7480"], [0, -18.5, 0.5, 0.5, 4.3, "#6b7480"], [10.5, -9, 0.5, 0.5, 4.3, "#6b7480"],
        [-10.5, -4, 0.35, 3, 2.4, "#4a5568"], [-11, -12, 2.6, 3.6, 2.6, "#e6c27e"], [24, -15, 6.5, 8, 5.8, "#d9a78c"], [10.5, -15, 1.7, 1.7, 1.1, "#c98f55"], [0, -22, 1.2, 1.8, 0.9, "#c98f55"]] },
    { id: "snow", icon: "❄️", name: "Snow Fort",
      theme: { ...day, mat: { floor: "snow", wall: "ice", box: "ice", look: "ice", by: { "#ffffff": "snow" } }, floor: ["#eef6ff", "#dfecfa"], wall: "#8db9e6", trim: "#ffffff", crates: ["#a9cdf0", "#92bde8", "#bcd9f5"], skyTop: "#6fb1ea", skyLow: "#e6f4ff" },
      landmark: [[0, 0, 3.4, 3.4, 2.2, "#ffffff"], [2.6, 0, 1.8, 3, 1.1, "#bcd9f5"], [-2.6, 0, 1.8, 3, 1.1, "#bcd9f5"]],
      half: [[0, -3, 7, 1, 1.1], [-6.5, -1, 1, 6, 3], [8, -6, 5, 1, 2.2], [9.5, -2.2, 2, 2, 1.1], [-10.5, -6.5, 2.5, 2.5, 1.1], [-2, -7.5, 2.5, 1, 2.2]] },
    { id: "neon", icon: "🌃", name: "Neon Night",
      theme: { wet: 1, mat: { floor: "asphalt", wall: "metal", box: "metal" }, night: 1, home: ["#1d4a8f", "#22549f"], away: ["#8f4a1d", "#9f5422"], floor: ["#26224a", "#2d2857"], wall: "#3a2f78", trim: "#3df5e0", crates: ["#6a3fd0", "#c23fa8", "#3f62d0"], skyTop: "#090620", skyLow: "#3a1f66" },
      middle: [[0, 0, 1.6, 1.6, 4.2]],
      landmark: [[0, 0, 2.4, 2.4, 8, "#c23fa8"], [3.2, 0, 2, 3, 1.1, "#3f62d0"], [-3.2, 0, 2, 3, 1.1, "#3f62d0"]],
      half: [[5, -5, 4, 1, 3.2], [-5, -5, 1, 4, 3.2], [3.5, 0, 1, 3, 1.1], [0, -7.5, 4, 1, 1.1], [10, -2.5, 2.5, 2.5, 2.2], [7.9, -2.5, 1.6, 2.5, 1.1], [-10.5, -7, 1.5, 1.5, 3.2]] }
  ];

  // A whole map is four of these drawings, two and two, with a landmark in the open square between them.
  // Two of the four are flipped like in a mirror, so the corners don't all look the same.
  const TILES = [[-1, -1, 1], [1, 1, 1], [1, -1, -1], [-1, 1, -1]];
  const spread = (list, S, h) => {
    const k = S / 28;
    return TILES.flatMap(([tx, tz, flip]) => list.map(b => ({ x: (tx * 14 + b[0] * flip) * k, z: (tz * 12 + b[1]) * k, w: b[2] * k, d: b[3] * k, h: h(b), colour: h === tall ? b[5] : b[4] })));
  };
  const tall = b => b[4], flat = b => b[5] || 0.04;
  const find = id => MAPS.find(q => q.id === id) || MAPS[0];
  function build(id, S){
    if (find(id).whole) {   // one half, the same turned round, and whatever stands only once
      const m = find(id), k = S / 28, put = ([x, z, w, d, h, colour]) => ({ x: x * k, z: z * k, w: w * k, d: d * k, h, colour });
      return [...m.half.map(put), ...m.half.map(([x, z, ...rest]) => put([-x, -z, ...rest])), ...m.landmark.map(put)];
    }
    const m = find(id), k = S / 28, one = [];
    (m.middle || []).forEach(b => one.push([...b.slice(0, 5), b[5] || m.theme.crates[0]]));
    m.half.forEach((b, i) => {
      const colour = b[5] || m.theme.crates[i % m.theme.crates.length];
      one.push([b[0], b[1], b[2], b[3], b[4], colour], [-b[0], -b[1], b[2], b[3], b[4], colour]);
    });
    const mark = m.landmark.map(b => ({ x: b[0] * k, z: b[1] * k, w: b[2] * k, d: b[3] * k, h: b[4], colour: b[5] }));
    return [...spread(one, S, tall), ...mark];
  }

  /* ---------------- lookout towers: high ground on every map ----------------
     A tower is 3.3 high, with two steps (1.1 and 2.2) in front of it, so three jumps take you to the top. It's put in the
     free spot nearest the middle line, and there's a second one turned round on the other side, so it's fair.
     Gives back the towers: [{ boxes, steps: [[x, z, height], ...] }], with the lowest step first and the top last. */
  function lookouts(boxes, S, theme){
    const night = theme.night, mat = theme.mat && theme.mat.look || (night ? "metal" : "crate"), colour = night ? "#5b6ea8" : mat === "ice" ? "#bcd9f5" : "#c98f55";
    const clear = (x0, x1, z0, z1, gap) => !boxes.some(b => x1 + gap > b.x - b.w / 2 && x0 - gap < b.x + b.w / 2 && z1 + gap > b.z - b.d / 2 && z0 - gap < b.z + b.d / 2);
    for (const [top, step, gap] of [[3.4, 1.7, 2.1], [3, 1.6, 2.1], [3, 1.6, 1.6], [2.6, 1.5, 1.6], [2.6, 1.5, 1.2]]) {
      const L = top + step * 2;
      let best = null;
      for (let x = -S; x <= S; x += 0.5) for (let z = -S; z <= 0; z += 0.5) for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        // u points from the lowest step to the top; x, z is the middle of the whole thing
        const w = ux ? L / 2 : top / 2, d = uz ? L / 2 : top / 2;
        if (Math.abs(x) + w > S - gap || Math.abs(z) + d > S - 6 || (Math.abs(x) < w + gap / 2 && Math.abs(z) < d + gap / 2) || !clear(x - w, x + w, z - d, z + d, gap) || !clear(-x - w, -x + w, -z - d, -z + d, gap)) continue;
        const score = Math.abs(z) + Math.abs(Math.abs(x) - S * 0.5) * 0.3;
        if (!best || score < best.score) best = { x, z, ux, uz, score };
      }
      if (!best) continue;
      return [1, -1].map(side => {
        const spot = (k, size, h) => ({ x: side * (best.x + best.ux * k), z: side * (best.z + best.uz * k), w: size, d: size, h, colour, mat }), a = -L / 2 + step / 2;
        const all = [spot(a, step, 1.1), spot(a + step, step, 2.2), spot(L / 2 - top / 2, top, 3.3)];
        return { boxes: all, steps: all.map(b => [b.x, b.z, b.h]) };
      });
    }
    return [];
  }
  // which way a robot has to go to get up a tower: [x, z, jump?], or null while it's still too far from the steps
  function climb(b, tower){
    const on = tower.steps.findIndex(s => s[2] > b.y + 0.3), [x, z] = tower.steps[on < 0 ? 2 : on], dx = x - b.x, dz = z - b.z, far = Math.hypot(dx, dz);
    if (on === 0 && far > 2.4) return null;
    return far < 0.3 ? [0, 0, false] : [dx / far, dz / far, on >= 0 && far < 2.6];
  }
  // the tower somebody is standing on top of, if they are
  const towerOf = (towers, b) => towers.find(t => { const q = t.boxes[2]; return b.y > 2.8 && Math.abs(b.x - q.x) < q.w / 2 + 0.4 && Math.abs(b.z - q.z) < q.d / 2 + 0.4; });
  const marks = (id, S) => find(id).whole ? find(id).theme.marks.map(m => { const k = S / 28; return { x: m[0] * k, z: m[1] * k, w: m[2] * k, d: m[3] * k, h: flat(m), colour: m[4] }; }) : spread(find(id).theme.marks || [], S, flat);
  window.SplatMaps = { list: MAPS, build, marks, lookouts, climb, towerOf };
})();
