// Runs and rooms. A run has three floors. Each floor is five rooms and a boss,
// and after every room you pick one of three doors.
const MAP_W = campaignMode ? 72 : 30, MAP_H = MAP_W, T = { FLOOR: 0, WALL: 1, PROP: 3 };
const FLOORS = [
  { n: 'The Ember Crypt', tint: 0xf0ecff, deco: 5, vines: .22, props: ['pillar', 'tomb', 'crystals'], mobs: { skel: 5, imp: 3, cult: 2, arch: 2 }, boss: 'bishop' },
  { n: 'The Briar Hollows', tint: 0xb8e8d0, deco: 4, vines: .5, props: ['thorns', 'thorns', 'pillar'], mobs: { craw: 5, skel: 3, arch: 2, wraith: 2, cult: 1, brute: 1 }, boss: 'briar' },
  { n: 'The Cinder Forge', tint: 0xffb8a0, deco: 2, vines: .1, props: ['pillar', 'tomb'], mobs: { imp: 5, skel: 2, wraith: 3, arch: 2, cult: 2, brute: 2 }, boss: 'boss' },
];
const ROOMS_PER_FLOOR = 5;
// Layouts: size, cut = solid blocks [x, y, w, h], at = pillars and other props
const LAYOUTS = [
  { n: 'Pillared court', w: 14, h: 14, at: [[3, 3], [10, 3], [3, 10], [10, 10]] },
  { n: 'Long hall', w: 18, h: 10, at: [[4, 2], [4, 7], [9, 2], [9, 7], [13, 2], [13, 7]] },
  { n: 'Crossing', w: 16, h: 16, cut: [[0, 0, 4, 4], [12, 0, 4, 4], [0, 12, 4, 4]], at: [[7, 7], [8, 8]] },
  { n: 'The round hall', w: 15, h: 15, at: [[4, 4], [10, 4], [4, 10], [10, 10], [7, 2], [2, 7]] },
  { n: 'Cloister', w: 16, h: 16, at: [[5, 5], [10, 5], [5, 10], [10, 10], [3, 3], [12, 12]] },
  { n: 'The old gate', w: 16, h: 14, cut: [[0, 6, 2, 2], [14, 6, 2, 2]], at: [[8, 3], [8, 10], [4, 7], [11, 7]] },
  { n: 'Rows of the dead', w: 13, h: 15, at: [[3, 3], [6, 3], [9, 3], [3, 7], [9, 7], [3, 11], [6, 11], [9, 11]] },
  { n: 'The bend', w: 17, h: 17, cut: [[0, 9, 8, 8]], at: [[4, 4], [12, 4], [12, 12]] },
  { n: 'Overgrowth', w: 15, h: 15, at: [[2, 5], [5, 2], [7, 7], [11, 4], [4, 11], [12, 9], [9, 12]] },
  { n: 'Twin chambers', w: 18, h: 13, cut: [[8, 0, 2, 4], [8, 9, 2, 4]], at: [[4, 6], [13, 6]] },
  { n: 'Octagon', w: 16, h: 16, cut: [[0, 0, 3, 2], [0, 0, 2, 3], [13, 0, 3, 2], [14, 0, 2, 3], [0, 14, 3, 2], [0, 13, 2, 3]], at: [[5, 5], [10, 5], [5, 10]] },
  { n: 'Four shrines', w: 16, h: 16, at: [[4, 4], [11, 4], [4, 11], [11, 11], [4, 7], [11, 7]] },
  { n: 'Broken walls', w: 17, h: 14, cut: [[5, 4, 1, 4], [11, 6, 1, 4]], at: [[8, 2], [8, 11]] },
  { n: 'The gallery', w: 18, h: 12, at: [[4, 3], [7, 3], [11, 3], [4, 8], [7, 8], [11, 8]] },
];
const ARENA = { n: 'Throne', w: 18, h: 17, at: [[3, 3], [14, 3], [3, 13]] };

// What can wait behind a door
const DOORS = {
  relic: { n: 'Reliquary', d: 'Choose a relic', c: 'white', icon: 'bell' }, anvil: { n: 'Anvil', d: 'Raise a weapon two levels', c: 'white', icon: 'maul' },
  font: { n: 'Font of life', d: 'Heal or grow stronger', c: 'blood', icon: null }, elite: { n: 'Champion', d: 'A harder fight, a better prize', c: 'blood', icon: 'skull' }, boss: { n: 'The boss', d: 'There is no way around', c: 'blood', icon: 'skull' },
};
const doorInfo = t => DOORS[t] || { n: SETS[t].n, d: 'Choose one of their weapons', c: t, icon: SETS[t].relic };
let RND = Math.random; // rooms are built from a seed, so two players see the same one
const pickFrom = a => a[RND() * a.length | 0];
function weighted(o) { let t = 0; for (const k in o) t += o[k]; t *= RND(); for (const k in o) if ((t -= o[k]) <= 0) return k; return Object.keys(o)[0]; }
function rollDoors(run) { // three different doors; sets you already have come up more often
  if (run.room >= ROOMS_PER_FLOOR) return ['boss']; const w = { relic: 1.9, anvil: 1.3, font: 1, elite: run.depth > 1 ? 1.2 : 0 }; for (const s in SETS) w[s] = .75 + .45 * (Pack.sets[s] || 0); const out = []; while (out.length < 3) { const k = weighted(w); out.push(k); delete w[k]; } return out;
}

const ROOM_SCALE = 1.25; // every layout is drawn this much larger
const grow = L => { const k = v => Math.round(v * ROOM_SCALE); return { ...L, w: k(L.w), h: k(L.h), cut: (L.cut || []).map(([x, y, w, h]) => [k(x), k(y), k(x + w) - k(x), k(y + h) - k(y)]), at: (L.at || []).map(([x, y]) => [Math.floor((x + .5) * ROOM_SCALE), Math.floor((y + .5) * ROOM_SCALE)]) }; };
function buildRoom(run) {
  const boss = run.type === 'boss', F = FLOORS[run.floor], L = grow(boss ? ARENA : LAYOUTS[run.li] || LAYOUTS[0]);
  const flip = !boss && RND() < .5, sw = r => flip ? [r[1], r[0], r[3], r[2]] : r, w = flip ? L.h : L.w, h = flip ? L.w : L.h, ox = (MAP_W - w) >> 1, oy = (MAP_H - h) >> 1, g = Array.from({ length: MAP_H }, () => new Uint8Array(MAP_W).fill(T.WALL));
  const fill = (r, v) => { const [x, y, a, b] = sw(r); for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) g[oy + j][ox + i] = v; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g[oy + j][ox + i] = T.FLOOR;
  (L.cut || []).forEach(r => fill(r, T.WALL));
  const props = [], floor = (x, y) => g[y]?.[x] === T.FLOOR, put = (k, x, y) => { if (!floor(x, y)) return; g[y][x] = T.PROP; props.push({ k, x: x + .5, y: y + .5 }); };
  // start near the bottom corner of the screen
  let sx = 0, sy = 0, bd = -1; for (let y = oy; y < oy + h - 1; y++) for (let x = ox; x < ox + w - 1; x++) if (floor(x, y) && floor(x + 1, y) && floor(x, y + 1) && x + y - Math.abs((x - ox) / w - (y - oy) / h) * 3 > bd) { bd = x + y - Math.abs((x - ox) / w - (y - oy) / h) * 3; sx = x; sy = y; }
  const free = new Set(); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) free.add((sy + j) * MAP_W + sx + i);
  // doors sit in the two far walls
  const doors = [], left = f => { const y = oy + Math.round(h * f); for (let x = ox; x < ox + w; x++) if (floor(x, y)) return { x: x - 1, y, fx: x + .5, fy: y + .5, side: 'R' }; }, right = f => { const x = ox + Math.round(w * f); for (let y = oy; y < oy + h; y++) if (floor(x, y)) return { x, y: y - 1, fx: x + .5, fy: y + .5, side: 'L' }; };
  for (const d of run.next.length === 1 ? [right(.5)] : [left(.6), left(.2) && right(.22), right(.72)]) if (d) { doors.push({ ...d, type: run.next[doors.length] }); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) free.add((d.fy + j | 0) * MAP_W + (d.fx + i | 0)); }
  const mid = [(MAP_W >> 1), (MAP_H >> 1)];
  (L.at || []).forEach(([x, y]) => { const a = flip ? y : x, b = flip ? x : y; if (!free.has((oy + b) * MAP_W + ox + a)) put(L.n === 'Rows of the dead' && run.floor !== 1 ? 'tomb' : boss ? 'pillar' : pickFrom(F.props), ox + a, oy + b); });
  const corners = [[ox, oy], [ox + w - 1, oy], [ox, oy + h - 1], [ox + w - 1, oy + h - 1], [ox + (w >> 1), oy], [ox, oy + (h >> 1)]]; corners.forEach(([x, y]) => { if (!free.has(y * MAP_W + x)) put('brazier', x, y); });
  const decor = [], urns = []; for (let n = 0; n < 22; n++) { const x = ox + RND() * w | 0, y = oy + RND() * h | 0; if (!floor(x, y)) continue; if (n < 14) decor.push({ k: n < 9 ? 'bones' : 'candle', x: x + .2 + RND() * .6, y: y + .2 + RND() * .6 }); else if (!boss && !free.has(y * MAP_W + x)) urns.push({ x: x + .5, y: y + .5 }); }
  let cx = mid[0], cy = mid[1]; for (let r = 0, ok = false; r < 7 && !ok; r++) for (let j = -r; j <= r && !ok; j++) for (let i = -r; i <= r && !ok; i++) if (floor(mid[0] + i, mid[1] + j)) { cx = mid[0] + i; cy = mid[1] + j; ok = true; }
  return { g, props, decor, urns, doors, F, start: { x: sx + .5, y: sy + .5 }, chest: { x: cx + .5, y: cy + .5 }, ox, oy, w, h, n: L.n };
}
// Who you fight: each mob has a cost, and deeper rooms have more to spend
const COST = { imp: 1, craw: 1.3, skel: 1.5, cult: 2.2, arch: 2.2, wraith: 2.5, brute: 6 };
function rollMobs(run) { let b = (21 + run.depth * 3) * (run.type === 'elite' ? 1.35 : 1) * (Net.on ? 1.25 : 1); const out = [], m = { ...FLOORS[run.floor].mobs }; if (run.depth === 0) { delete m.arch; b = 15; } let brutes = 0; while (b > .9) { const k = weighted(m); if (k === 'brute' && ++brutes > 3) { delete m.brute; continue; } out.push(k); b -= COST[k]; } return out; }
