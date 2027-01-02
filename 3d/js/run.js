// The Hearth (where every run starts), the rooms of a floor, the doors, the rewards and the saved run.
const FLOORS = [
  { n: 'The Ember Crypt', mobs: { minion: 6, archer: 2, mage: 2 }, boss: 'bishop', banner: 'banner_thin_red', big: 'brute', late: 'mage', bodies: [], theme: {} },
  { n: 'The Briar Hollows', locked: 'Defeat Morvane to open it', mobs: { thornling: 5, minion: 2, stalker: 2, witch: 2 }, boss: 'mother', banner: null, big: 'hulk', late: 'witch', bodies: [['thornling', 18], ['stalker', 7], ['witch', 5], ['hulk', 4], ['mother', 1]], room: { wild: 2.1, floor: ['#454f45'], flame: '#c8e07a' },
    theme: { sky: '#8cb8a4', ground: '#26362c', sun: '#b8ecd0', bright: 2.7, fog: '#123028', dark: '#08150f', wall: '#a8c8ac', trim: '#6c8272', top: '#3f5045', ledge: '#2c4036', mote: '#b8ff6a' } },
  { n: 'The Cinder Forge', locked: 'Defeat the Briar Mother to open it', mobs: { imp: 4, sentry: 2, minion: 1.5, scorcher: 2, pyre: 2 }, boss: 'warden', banner: 'banner_patternA_red', big: 'golem', late: 'pyre', bodies: [['imp', 18], ['sentry', 9], ['scorcher', 7], ['pyre', 5], ['golem', 4], ['warden', 1]], room: { bare: true, floor: ['#4c4340'], flame: '#ff7a2a' },
    theme: { sky: '#b89a90', ground: '#3a2a24', sun: '#ffc8a4', bright: 2.5, fog: '#2c1510', dark: '#150a08', wall: '#d8a890', trim: '#7c6c66', top: '#4c403c', ledge: '#3c2e2a', mote: '#ff6a1a' } },
  { n: 'The Hollow Crown', locked: 'Defeat Ashmaw to open it', mobs: { squire: 5, minion: 1, lancer: 1.8, duelist: 2, herald: 2 }, boss: 'king', banner: 'banner_patternA_red', big: 'sentinel', late: 'herald', bodies: [['squire', 18], ['lancer', 7], ['duelist', 7], ['herald', 6], ['sentinel', 4], ['king', 1]], room: { wild: .5, floor: ['#4b4659'], flame: '#ffd090' },
    theme: { sky: '#a497cc', ground: '#2e2842', sun: '#dccdff', bright: 2.7, fog: '#201738', dark: '#0e0a1a', wall: '#c0aee0', trim: '#a68f58', top: '#4c4560', ledge: '#383049', mote: '#ffd070' } },
];
// How strong the monsters are. one: you walked straight to that floor, with a fresh pack. all: you come from the floors above, with everything you found there
const HARD = { one: [{ hp: 1, boss: 1, dmg: 1, n: 1 }, { hp: 1.25, boss: 1.05, dmg: 1.1, n: 1 }, { hp: 1.5, boss: 1.1, dmg: 1.2, n: 1.05 }, { hp: 1.8, boss: 1.7, dmg: 1.3, n: 1.1 }], all: [{ hp: 1, boss: 1, dmg: 1, n: 1 }, { hp: 2.9, boss: 3, dmg: 1.4, n: 1.2 }, { hp: 5.8, boss: 5.4, dmg: 1.85, n: 1.4 }, { hp: 8, boss: 6.2, dmg: 2.3, n: 1.5 }] };
const ARM_COST = 40, KEEP_LV = 3; // embers for a weapon to start with; the highest level a saved weapon comes back with
const ROOMS_PER_FLOOR = 7; // rooms before the boss
const HEARTS = .25; // chance that a heart drops once a room is cleared; nothing else drops hearts
const MEND = 25; // health you get back after each room, before upgrades
const STARTERS = ['sword', 'maul', 'crossbow']; // the weapons on the stands in the Hearth
// Rooms, in squares of 2 x 2 metres, the same shapes as in the 2D game. w, h: size. cut: solid blocks [x, y, w, h]. at: [x, y, what]
// P pillar (when left out)   x crates   b barrel   t table   k trunk   r rubble   c candles   L fire bowl (the corners get one too, 6 at most)
// g gravestone   f coffin   T dead tree   F fire bowl of the forge
// O the middle   S where you come in   B the boss   h the hearth fire   m weapon stands   d training dummies
// Doors and windows land on random places of the two far walls, and half of the rooms are mirrored.
const LAYOUTS = [
  { n: 'Pillared court', w: 14, h: 14, at: [[3, 3], [10, 3], [3, 10], [10, 10]] },
  { n: 'Long hall', w: 18, h: 10, at: [[4, 2], [4, 7], [9, 2], [9, 7], [13, 2], [13, 7]] },
  { n: 'Crossing', w: 16, h: 16, cut: [[0, 0, 4, 4], [12, 0, 4, 4], [0, 12, 4, 4]], at: [[6, 9, 'r'], [10, 6, 'r'], [5, 1, 'c'], [14, 9, 'b'], [15, 10, 'b']] },
  { n: 'The round hall', w: 15, h: 15, cut: [[0, 0, 2, 2], [13, 0, 2, 2], [0, 13, 2, 2], [13, 13, 2, 2]], at: [[4, 4], [10, 4], [4, 10], [10, 10]] },
  { n: 'Cloister', w: 16, h: 16, cut: [[4, 4, 3, 1], [4, 5, 1, 2], [9, 4, 3, 1], [11, 5, 1, 2], [4, 11, 3, 1], [4, 9, 1, 2], [9, 11, 3, 1], [11, 9, 1, 2]], at: [[1, 8, 'c'], [14, 3, 'x']] },
  { n: 'The old gate', w: 16, h: 14, cut: [[0, 6, 4, 2], [12, 6, 4, 2]], at: [[5, 6, 'L'], [10, 7, 'L'], [8, 3, 'T'], [8, 10, 'T'], [2, 12, 'k']] },
  { n: 'Rows of the dead', w: 13, h: 15, at: [[3, 3, 'g'], [6, 3, 'g'], [9, 3, 'g'], [3, 7, 'g'], [9, 7, 'g'], [3, 11, 'g'], [6, 11, 'g'], [9, 11, 'g'], [1, 13, 'f'], [11, 1, 'f']] },
  { n: 'The bend', w: 17, h: 17, cut: [[0, 9, 8, 8]], at: [[4, 4, 'T'], [12, 4], [12, 12, 'T'], [1, 7, 'x'], [9, 15, 'b']] },
  { n: 'Twin chambers', w: 18, h: 13, cut: [[8, 0, 2, 4], [8, 9, 2, 4]], at: [[4, 6], [13, 6], [7, 1, 'b'], [10, 2, 'x']] },
  { n: 'Octagon', w: 16, h: 16, cut: [[0, 0, 4, 1], [0, 1, 3, 1], [0, 2, 2, 1], [0, 3, 1, 1], [12, 0, 4, 1], [13, 1, 3, 1], [14, 2, 2, 1], [15, 3, 1, 1], [0, 15, 4, 1], [0, 14, 3, 1], [0, 13, 2, 1], [0, 12, 1, 1], [12, 15, 4, 1], [13, 14, 3, 1], [14, 13, 2, 1], [15, 12, 1, 1]], at: [[5, 5, 'L'], [10, 5, 'L'], [5, 10, 'L'], [10, 10, 'L']] },
  { n: 'Broken walls', w: 17, h: 14, cut: [[5, 3, 1, 5], [11, 6, 1, 5]], at: [[8, 2], [8, 11], [5, 8, 'r'], [11, 5, 'r']] },
  { n: 'The refectory', w: 18, h: 12, at: [[4, 3, 't'], [7, 3, 't'], [11, 3, 't'], [4, 8, 't'], [7, 8, 't'], [11, 8, 't'], [16, 1, 'b'], [15, 1, 'b']] },
  // only on the first floor
  { f: 0, n: 'The ossuary', w: 16, h: 13, cut: [[0, 0, 3, 3], [13, 10, 3, 3]], at: [[5, 3, 'f'], [10, 3, 'f'], [5, 9, 'f'], [10, 9, 'f'], [8, 6], [1, 11, 'c'], [14, 1, 'c']] },
  { f: 0, n: 'The stepped vault', w: 18, h: 14, cut: [[0, 0, 6, 4], [12, 10, 6, 4]], at: [[8, 3], [9, 10], [3, 8], [14, 5], [7, 12, 'b'], [16, 1, 'x']] },
  { f: 0, n: 'Chapel of ash', w: 14, h: 17, cut: [[0, 0, 2, 5], [12, 0, 2, 5]], at: [[4, 7], [9, 7], [4, 12], [9, 12], [6, 3, 'c'], [8, 3, 'c'], [2, 15, 'g'], [11, 15, 'g']] },
  { f: 0, n: 'The long crypt', w: 12, h: 18, cut: [[0, 7, 3, 4], [9, 7, 3, 4]], at: [[3, 3, 'f'], [8, 3, 'f'], [3, 14, 'f'], [8, 14, 'f'], [1, 5, 'g'], [10, 12, 'g']] },
  // only on the second floor
  { f: 1, n: 'The hunter’s clearing', w: 18, h: 16, cut: [[0, 0, 4, 2], [0, 2, 2, 2], [15, 13, 3, 3]], at: [[6, 4, 'T'], [13, 3, 'T'], [4, 10, 'T'], [12, 10, 'T'], [9, 13, 'T'], [15, 6, 'k'], [3, 6, 'b']] },
  { f: 1, n: 'The fallen chapel', w: 16, h: 17, cut: [[0, 5, 3, 3], [13, 9, 3, 3]], at: [[5, 3], [10, 3], [5, 12, 'r'], [10, 13], [8, 8, 'T'], [2, 15, 'g'], [14, 2, 'g']] },
  { f: 1, n: 'The grove', w: 17, h: 15, cut: [[0, 0, 2, 1], [15, 13, 2, 2]], at: [[4, 3, 'T'], [11, 2, 'T'], [7, 7, 'T'], [14, 7, 'T'], [3, 11, 'T'], [11, 12, 'T'], [1, 6, 'r']] },
  { f: 1, n: 'The sunken graves', w: 16, h: 16, cut: [[0, 0, 5, 3], [11, 11, 5, 5]], at: [[8, 3, 'g'], [11, 3, 'g'], [8, 6, 'g'], [3, 8, 'g'], [6, 9, 'g'], [3, 12, 'g'], [7, 13, 'f'], [13, 6, 'f'], [13, 1, 'T']] },
  { f: 1, n: 'The winding path', w: 18, h: 15, cut: [[5, 0, 2, 8], [11, 7, 2, 8]], at: [[2, 3, 'T'], [3, 11, 'T'], [9, 3, 'T'], [8, 11, 'T'], [15, 4, 'T'], [15, 11, 'T']] },
  // only on the third
  { f: 2, n: 'The slag yard', w: 18, h: 15, cut: [[0, 0, 5, 2], [13, 13, 5, 2], [0, 12, 2, 3]], at: [[5, 5, 'r'], [12, 4, 'F'], [6, 11, 'F'], [13, 9, 'r'], [9, 7]] },
  { f: 2, n: 'The bellows hall', w: 14, h: 17, cut: [[0, 4, 2, 3], [12, 4, 2, 3], [0, 11, 2, 3], [12, 11, 2, 3]], at: [[7, 3, 'F'], [4, 8, 'x'], [10, 9, 'x'], [7, 13, 'F'], [1, 1, 'b'], [12, 15, 'b']] },
  { f: 2, n: 'The foundry', w: 17, h: 14, cut: [[7, 0, 3, 3]], at: [[4, 4, 'F'], [12, 4, 'F'], [4, 10, 'F'], [12, 10, 'F'], [8, 8, 't'], [1, 1, 'x'], [15, 1, 'b']] },
  { f: 2, n: 'The ash kilns', w: 18, h: 12, cut: [[4, 3, 2, 2], [12, 3, 2, 2], [4, 8, 2, 2], [12, 8, 2, 2]], at: [[8, 2, 'F'], [9, 9, 'F'], [1, 6, 'b'], [16, 6, 'x']] },
  { f: 2, n: 'The smelter', w: 16, h: 16, cut: [[0, 0, 3, 3], [13, 0, 3, 3], [0, 13, 3, 3], [13, 13, 3, 3]], at: [[8, 8, 'F'], [4, 8], [11, 8], [8, 4], [8, 12]] },
  // only on the last
  { f: 3, n: 'The long gallery', w: 19, h: 11, at: [[3, 3], [7, 3], [11, 3], [15, 3], [3, 8], [7, 8], [11, 8], [15, 8], [17, 1, 'k']] },
  { f: 3, n: 'The dead rose court', w: 16, h: 16, cut: [[0, 0, 3, 3], [13, 13, 3, 3]], at: [[5, 5, 'T'], [10, 5, 'T'], [5, 10, 'T'], [10, 10, 'T'], [13, 2, 'c'], [2, 13, 'c']] },
  { f: 3, n: 'The last banquet', w: 17, h: 14, cut: [[0, 0, 2, 3], [15, 0, 2, 3]], at: [[5, 5, 't'], [8, 5, 't'], [11, 5, 't'], [5, 9, 't'], [8, 9, 't'], [11, 9, 't'], [1, 12, 'b'], [15, 12, 'c']] },
  { f: 3, n: 'The crown vault', w: 15, h: 16, cut: [[0, 0, 3, 2], [12, 0, 3, 2], [0, 14, 3, 2], [12, 14, 3, 2]], at: [[3, 5, 'k'], [11, 5, 'k'], [4, 10], [10, 10], [7, 4, 'c'], [1, 8, 'x']] },
  { f: 3, n: 'The split stair', w: 18, h: 15, cut: [[7, 0, 4, 4], [0, 11, 4, 4]], at: [[4, 4], [13, 4], [8, 9], [14, 11], [6, 13, 'r'], [16, 1, 'c'], [1, 1, 'c']] },
];
const LAY = f => LAYOUTS.map((L, i) => i).filter(i => LAYOUTS[i].f === f);
const THRONE = { n: 'The bone throne', w: 17, h: 17, cut: [[0, 0, 2, 2], [15, 0, 2, 2], [0, 15, 2, 2]], at: [[8, 2, 'B'], [3, 4], [13, 4], [3, 12], [13, 12]], seal_r: 6, floor: ['#4e505c'], gold: '#8a86c0', flame: '#9a8cff' };
const THRONES = [THRONE,
  { n: 'The mother tree', w: 17, h: 17, cut: [[0, 0, 3, 1], [0, 1, 1, 2], [14, 0, 3, 1], [0, 14, 1, 3], [1, 16, 2, 1]], at: [[8, 2, 'B'], [3, 4, 'T'], [13, 3, 'T'], [3, 12, 'T'], [13, 13, 'T'], [5, 1, 'g'], [11, 1, 'g'], [1, 8, 'g']], seal_r: 6, seal_k: 1, gold: '#7da06a' },
  { n: 'The great forge', w: 18, h: 16, cut: [[0, 0, 2, 2], [16, 0, 2, 2], [0, 14, 2, 2]], at: [[9, 2, 'B'], [4, 4, 'F'], [14, 4, 'F'], [4, 12, 'F'], [14, 12, 'F'], [6, 0, 'b'], [12, 0, 'x'], [0, 7, 'k']], seal_r: 6, seal_k: 2, gold: '#c07a4a' },
  { n: 'The empty throne', w: 18, h: 18, cut: [[0, 0, 3, 3], [15, 0, 3, 3], [0, 15, 2, 3], [16, 16, 2, 2]], at: [[9, 2, 'B'], [4, 5], [13, 5], [4, 12], [13, 12], [6, 1, 'c'], [12, 1, 'c'], [1, 9, 'c']], seal_r: 6.5, seal_k: 0, gold: '#d8b060' }];
const HEARTH = { n: 'The Hearth', w: 21, h: 12, seal_r: 3.4, banner: 'banner_patternA_red', ray: '#8c84e0', cut: [[0, 10, 2, 2], [19, 0, 2, 1]], at: [[2, 2, 'h'], [16, 4, 'm'], [16, 6, 'm'], [16, 8, 'm'], [18, 10, 'k'], [4, 8, 'd'], [7, 10, 'd'], [11, 10, 'd'], [20, 11, 'x'], [20, 2, 'b'], [0, 9, 'L'], [10, 0, 'L'], [15, 0, 'L'], [13, 11, 'b'], [9, 6, 'O']],
  gates: [{ side: 'W', i: 0, j: 6, floor: 0, long: true, c: '#c8a0ff' }, { side: 'N', i: 4, j: 0, floor: 0, c: '#ff8a2a' }, { side: 'N', i: 8, j: 0, floor: 1, c: '#8fe08a' }, { side: 'N', i: 12, j: 0, floor: 2, c: '#ff5a3a' }, { side: 'N', i: 17, j: 0, floor: 3, c: '#ffd070' }] };
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five'];
const DOORS = {
  relic: { n: 'Reliquary', d: 'Choose a relic', c: 'white', icon: 'bell' }, anvil: { n: 'Anvil', d: 'Raise a weapon two levels', c: 'white', icon: 'maul' },
  font: { n: 'Font of life', d: 'Heal or grow stronger', c: 'blood', icon: 'heart' }, elite: { n: 'Champion', d: 'A harder fight, a better prize', c: 'blood', icon: 'skull' }, boss: { n: 'The boss', d: 'The boss of this floor', c: 'soul', icon: 'skull' }, down: { n: 'The way down', d: 'On to the next floor', c: 'white', icon: 'rune' },
};
const bossName = f => MOBS[FLOORS[f].boss].n.split(',')[0];
const doorInfo = t => t === 'boss' && Run.r ? { ...DOORS.boss, n: bossName(Run.r.floor) } : t === 'down' && Run.r ? { ...DOORS.down, n: FLOORS[Run.r.floor + 1]?.n || DOORS.down.n } : DOORS[t] || { n: SETS[t].n, d: 'Choose one of their weapons', c: t, icon: SETS[t].relic };
const pickFrom = a => a[Math.random() * a.length | 0], shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
function weighted(o) { let t = 0; for (const k in o) t += o[k]; t *= Math.random(); for (const k in o) if ((t -= o[k]) <= 0) return k; return Object.keys(o)[0]; }

const Run = {
  rn: 0, r: null, hub: false, calm: true, state: 'hub', queue: [], spots: [], opts: null, wait: 0,
  // at: rooms done on this floor. depth: rooms done since you began, and the help a lower floor gives to the gifts of sets
  get at() { return this.r ? this.r.room - 1 : 0; }, get depth() { const r = this.r; return r ? r.room - 1 + r.floor * (r.long ? 8 : 1) : 0; },
  get level() { const r = this.r; return r ? HARD[r.long ? 'all' : 'one'][r.floor] : HARD.one[0]; }, get hard() { return (1 + .05 * this.at) * this.level.dmg; }, tough(d) { return d.boss ? this.level.boss : (1 + .16 * this.at) * this.level.hp; },

  // draws a layout into the map; flip swaps the two directions
  room(L, flip) {
    const sw = (x, y, a, b) => flip ? [y, x, b, a] : [x, y, a, b], [w, h] = sw(L.w, L.h), g = Array.from({ length: h + 2 }, (_, j) => Array.from({ length: w + 2 }, (_, i) => i && j && i <= w && j <= h ? '.' : '#')), is = (i, j, c = '.') => g[j]?.[i] === c; let fires = 0;
    for (const c of L.cut || []) { const [x, y, a, b] = sw(...c); for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) g[j + 1][i + 1] = '#'; } const put = (x, y, c) => { if (is(x + 1, y + 1) && (c !== 'L' || ++fires < 7)) g[y + 1][x + 1] = c; }; for (const [x, y, c = 'P'] of L.at || []) { const [u, v] = sw(x, y); put(u, v, c); }
    if (L !== HEARTH) for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) put(x, y, 'L'); if (!fires || (fires < 3 && L !== HEARTH)) for (const c of [[w >> 1, 0], [0, h >> 1], [w - 1, h >> 1], [w >> 1, h - 1]]) put(...c, 'L');
    const near = (x, y, c) => { let b = 1e9, q = null; for (let j = 1; j <= h; j++) for (let i = 1; i <= w; i++) { const d = hyp(i - x, j - y); if (d < b && is(i, j) && !'#P'.includes(g[j][i + 1]) && !'#P'.includes(g[j + 1][i])) { b = d; q = [i, j]; } } if (q) g[q[1]][q[0]] = c; }; if (!(L.at || []).some(a => a[2] === 'O')) near((w + 1) / 2, (h + 1) / 2, 'O');
    let bd = -1, q = [1, 1]; for (let j = 2; j < h; j++) for (let i = 2; i < w; i++) { const d = i + j - Math.abs(i / w - j / h) * 3; if (d > bd && is(i, j) && is(i - 1, j - 1) && is(i, j - 1) && is(i - 1, j)) { bd = d; q = [i, j]; } } g[q[1]][q[0]] = 'S'; MAP.read(g.map(r => r.join('')));
  },
  place(d) { const x = MAP.x(d.i) + 1, z = MAP.z(d.j) + 1; return { ...d, x, z, nx: d.side === 'W' ? 1 : 0, nz: d.side === 'W' ? 0 : 1 }; }, // the middle of the doorstep, and the way the door faces
  // n doors on random places of the far walls: apart from each other, and not all on the same wall
  gates(n) {
    const all = [], open = (i, j) => !MAP.at(i, j) && !'PLxbtkr'.includes(MAP.g[j][i]); for (let j = 0; j < MAP.H; j++) for (let i = 0; i < MAP.W; i++) { let N = true, W = true; for (let k = -1; k < 3; k++) { N &&= MAP.at(i + k, j) && MAP.tall(i + k, j) && !MAP.at(i + k, j + 1); W &&= MAP.at(i, j + k) && MAP.tall(i, j + k) && !MAP.at(i + 1, j + k); } if (N && open(i, j + 1) && open(i + 1, j + 1)) all.push({ side: 'N', i, j }); if (W && open(i + 1, j) && open(i + 1, j + 1)) all.push({ side: 'W', i, j }); }
    let best = [], bs = -1; for (let t = 0; t < 300; t++) { const c = shuffle(all).slice(0, n), P = c.map(d => this.place(d)); let gap = 99; P.forEach((a, i) => P.slice(i + 1).forEach(b => { gap = Math.min(gap, hyp(a.x - b.x, a.z - b.z)); })); const sc = Math.min(gap, 8) + (n < 2 || new Set(c.map(d => d.side)).size > 1 ? 10 : 0); if (sc > bs) { bs = sc; best = c; } if (bs >= 18 || (n < 2 && best.length)) break; } return best;
  },
  // ---- the Hearth
  home(rn) {
    this.rn = rn ?? this.rn + 1; this.r = null; this.hub = this.calm = true; this.state = 'hub'; this.opts = null; this.queue = []; A.sweep(); this.gate = null; this.kit(Meta.owns(Meta.d.start) ? Meta.d.start : 'sword'); View.theme();
    this.room(HEARTH); const [hx, hz] = MAP.find('h')[0], M = MAP.find('m'); PILLARS.length = 0; View.build({ ...HEARTH, lamps: [[hx, 2, hz, 60, 14], [M[1][0], 3, M[1][1], 30, 14, '#ffc890']], rugs: [[MAP.x(8) + 1, MAP.z(0) + 1, MAP.z(7), 3, '#6a2028']], doors: HEARTH.gates.map(d => this.place(d)) }); View.plinths(M); View.brazier(hx, hz, 1.9); for (const [x, z] of M) PILLARS.push([x, z, .7]); PILLARS.push([hx, hz, 1]); MAP.ready(); for (const d of View.doors) { d.to = Net.guest || Meta.opens(d.floor, d.long); d.open = d.to ? 1 : 0; }
    A.slot = 'main'; { const [x, z] = MAP.find('O')[0]; A.arrive(x + (Net.guest ? 1.4 : 0), z + 1, A.maxHp); } A.on = true; A.p.inv = 0; for (const [x, z] of MAP.find('d')) { const m = A.spawn('dummy', x, z); m.home = [x, z]; m.st = 'move'; m.t = 0; m.face = Math.PI; }
    this.spots = [{ x: hx, z: hz, r: 3, n: 'The Hearth', d: 'Spend embers on lasting upgrades', key: true, icon: 'rune', act: () => UI.hearth('hub') }, ...STARTERS.map((w, i) => ({ x: M[i][0], z: M[i][1], r: 2.2, w, n: WEAPONS[w].n_, d: '', key: true, act: () => this.pickStart(w) })), ...MAP.find('k').map(([x, z]) => ({ x, z, r: 2.4, n: 'The Armory', d: 'Weapons you can start with', key: true, act: () => UI.armory() }))];
    this.cards?.forEach(c => c.removeFromParent()); this.cards = this.spots.filter(s => s.w).map(s => { const c = Arms.make(s.w); c.position.set(s.x, 1.35, s.z); c.scale.setScalar(.85); c.userData.w = s.w; View.s.add(c); return c; }); this.stands(); UI.room(); UI.refresh();
  },
  // what you begin with: one weapon, and the item you saved from the last run, in the Stash
  kit(w, up = 0) { Pack.reset(); const s = Meta.d.keep, same = s && s.k === w, lv = 1 + Meta.rank('forge') + up; Pack.add(makeItem(w, same ? Math.max(lv, s.lv) : lv)); if (s && !same) { const it = makeItem(s.k, s.lv || 1), p = Pack.free(it, 'stash'); [it.gx, it.gy] = p; it.bag = 'stash'; Pack.items.push(it); Pack.settle(); } },
  pickStart(w) { Meta.d.start = w; Meta.save(); this.kit(w); A.slot = 'main'; A.arm(); UI.refresh(); Sound.play('pick', w); this.stands(); },
  stands() { const own = this.inHandAtHome(); for (const s of this.spots) if (s.w) s.d = s.w === own ? 'You carry this one' : 'Take it for the next run'; for (const c of this.cards) c.visible = c.userData.w !== own; },
  inHandAtHome() { return Pack.slots.main?.k; },

  // ---- a run
  fresh() { this.leaveHome(); this.r = { floor: 0, room: 0, type: pickFrom(Object.keys(SETS)), hp: 0, rerolls: Meta.rank('fate'), kills: 0, time: 0, embers: 0, li: -1, coop: Net.on }; },
  // someone who walks straight to a lower floor gets a weapon one level higher for each floor skipped
  begin(g = this.gate) { this.fresh(); this.r.floor = g?.floor || 0; this.r.long = !!g?.long; this.help(); this.enter(this.r.type); },
  help() { const r = this.r; if (!r.floor || r.long) return; const it = Pack.slots.main; if (it) Pack.raise(it, r.floor); },
  follow(q, rn) { if (!this.r || (q.room === 1 && !(q.long && q.floor))) { this.fresh(); this.r.floor = q.floor; this.r.long = q.long; this.help(); } this.enter(q.type, false, q, rn); }, // the guest comes along to the host's next room
  leaveHome() { this.hub = false; this.cards?.forEach(c => c.removeFromParent()); this.cards = []; this.spots = []; },
  rollDoors() { const r = this.r; if (r.room >= ROOMS_PER_FLOOR) return ['boss']; const w = { relic: 1.9, anvil: 1.3, font: 1, elite: r.room > 1 ? 1.2 : 0 }, out = []; for (const s in SETS) w[s] = .75 + .45 * (Pack.sets[s] || 0); while (out.length < 3) { const k = weighted(w); out.push(k); delete w[k]; } return out; },
  plan(r) { return r.type === 'boss' ? THRONES[r.floor] : LAYOUTS[r.li]; },
  // again: the saved run, back in the room where it stopped
  enter(type, again, q, rn) {
    const r = this.r, hp = A.p?.hp ?? P.hp, down = type === 'down', first = down || (!again && (q ? q.room === 1 : r.room === 0)); if (down) { r.floor++; r.room = 0; type = pickFrom(Object.keys(SETS)); } this.rn = rn ?? this.rn + 1; r.chest = null; if (q) Object.assign(r, q); else if (!again) { r.type = type; r.room++; r.next = type === 'boss' ? (r.long && r.floor < FLOORS.length - 1 ? ['down'] : []) : this.rollDoors(); const used = r.used ||= [], own = LAY(r.floor).filter(i => !used.includes(i)), all = LAY(undefined).filter(i => !used.includes(i)); r.li = pickFrom(own.length && Math.random() < .5 ? own : all.length ? all : LAY(undefined)); used.push(r.li); if (used.length > 12) used.splice(0, 4); // no room twice in a row, nor soon after
      r.flip = Math.random() < .5; r.gates = null; }
    A.sweep(); this.opts = null; this.chest = null; this.spots = []; const F = FLOORS[r.floor], L = this.plan(r);
    this.room(L, r.flip); const g = (r.gates ||= this.gates(r.next.length)).map(d => this.place(d)), S = MAP.find('S')[0] || MAP.find('O')[0]; View.stock(F.bodies); View.theme(F.theme); View.build({ ...L, ...F.room, banner: F.banner, doors: g.map((d, i) => ({ ...d, type: r.next[i], c: GLOW[doorInfo(r.next[i]).c] })) });
    A.arrive(S[0] - (Net.guest ? 1.1 : 0), S[1] - (Net.guest ? 1.1 : 0), again ? hp : first ? A.maxHp : Math.min(hp, A.maxHp)); A.on = true; this.calm = false; this.state = 'fight'; this.queue = []; this.wait = 1;
    if (Net.guest) A.boss = null; else if (type === 'boss') { const [bx, bz] = MAP.find('B')[0]; A.boss = A.spawn(F.boss, bx + 1, bz + 2); A.later(.3, () => Sound.play('roar')); } else { const all = this.rollMobs(), part = Math.ceil(all.length / (all.length > 20 ? 4 : 3)); this.list = all; if (type === 'elite') A.later(.4, () => A.champion(A.spawn(F.big))); for (let i = 0; i < all.length; i += part) this.queue.push(all.slice(i, i + part)); this.wait = .5; }
    UI.room(); UI.refresh(); if (!again) Save.write();
  },
  rollMobs() { const r = this.r, D = this.at, F = FLOORS[r.floor]; let b = [21, 28, 33, 38, 43, 48, 53][Math.min(6, D)] * (r.type === 'elite' ? 1.1 : 1) * (Net.on ? COOP.mobs : 1) * this.level.n; const m = { ...F.mobs }, out = []; if (!D) delete m[F.late]; if (D > 1) { m[F.big] = .7; } let brutes = 0, far = 0; while (b > 1) { const k = weighted(m); if (k === F.big && ++brutes > clamp(D - 2, 1, 2)) { delete m[k]; continue; } if (MOBS[k].keep && ++far > 3 + Math.min(4, D)) { for (const o in m) if (MOBS[o].keep) delete m[o]; continue; } out.push(k); b -= COST[k]; } return out; },
  step(dt) {
    const p = A.p; if (!p || (p.st === 'dead' && !Net.on)) return; p.door = -1; if (this.r && !this.calm) this.r.time += dt; this.spot = null; if (this.hub) for (const c of this.cards) c.rotation.y = A.t * .8;
    if (this.state === 'fight' && !Net.guest) { const left = A.mobs.filter(m => m.st !== 'dead').length; if ((this.wait -= dt) <= 0) { if (this.queue.length && left < 4) { this.queue.shift().forEach((k, i) => A.later(.1 + i * .1, () => A.spawn(k))); this.wait = 2.5; } else if (!left && !this.queue.length) this.cleared(); } } if (p.st === 'dead') return;
    for (const o of A.loot) if (hyp(o.x - p.x, o.z - p.z) < 1.1 && !(o.no > A.t) && p.st !== 'leap') { if (this.take(o)) { A.unloot(o); o.gone = true; View.burst(o.x, 1, o.z, '#ffe0a0', 12, 3, { up: 4, k: 2 }); } else o.no = A.t + 1.5; } A.loot = A.loot.filter(o => !o.gone);
    if (this.state === 'chest' && hyp(this.chest.x - p.x, this.chest.z - p.z) < 1.9 && p.st === 'free' && !(this.shut > A.t)) { this.shut = A.t + 1; UI.draft(); }
    let bd = 1e9; for (const s of this.spots) { const d = hyp(s.x - p.x, s.z - p.z); if (d < s.r && d < bd) { bd = d; this.spot = s; } }
    if (!this.going && p.st !== 'leap') for (const [i, d] of View.doors.entries()) if (d.to && d.open > .5 && Math.abs((p.x - d.x) * d.nz - (p.z - d.z) * d.nx) < 1.2 && (p.x - d.x) * d.nx + (p.z - d.z) * d.nz < 1.1) { p.door = i; if (Net.on && !(Net.host && Net.mate.here && Net.mate.door === i)) break; this.going = true; Sound.play('enter'); UI.fade(() => { this.going = false; if (this.hub) { this.gate = d; this.begin(); } else this.enter(d.type); }); break; }
  },
  interact() { if (!this.spot?.act) return false; this.spot.act(); return true; },
  cleared() {
    const r = this.r, boss = r.type === 'boss', last = boss && !(r.long && r.floor < FLOORS.length - 1), pay = 4 + r.room + r.floor * 2 + (r.type === 'elite' ? 6 : 0) + (boss ? 25 + r.floor * 10 : 0); this.state = 'chest'; this.calm = true; if (Net.on && A.p.st === 'dead') A.rise(.4); r.embers += pay; Meta.earn(pay); A.zones = A.zones.filter(z => !z.foe || void View.drop(z.d)); for (const s of A.shots) if (s.foe) s.t = 99; A.p.hp = Math.min(A.maxHp, A.p.hp + MEND + 6 * Meta.rank('mend')); Sound.play('holy'); UI.cleared(pay);
    if (boss) { const f = Math.min(FLOORS.length, r.floor + 2); if (f > Meta.d.floors) { Meta.d.floors = f; r.opened = f - 1; } Meta.save(); }
    if (last) { if (!r.coop) Save.clear(); Meta.d.wins++; Meta.save(); this.state = 'won'; A.later(2.4, () => UI.end(true)); return; }
    this.opts = this.rewards(); this.placeChest(); if (Math.random() < HEARTS) { A.drop(this.chest.x + 2, this.chest.z + 1, null, true); } Save.write();
  },
  placeChest() { const q = { x: 0, z: 0 }, at = this.r.chest; let best = 1e9; if (at) { [q.x, q.z] = at; best = -1; } const [ox, oz] = MAP.find('O')[0]; for (let j = 0; j < MAP.H; j++) for (let i = 0; i < MAP.W; i++) { const x = MAP.x(i), z = MAP.z(j), d = hyp(x - ox, z - oz); if (d < best && !MAP.at(i, j) && MAP.dist(x, z) !== -1 && hyp(A.p.x - x, A.p.z - z) > 2.2 && !PILLARS.some(w => hyp(w[0] - x, w[1] - z) < w[2] + 1.6)) { best = d; q.x = x; q.z = z; } } this.r.chest = [q.x, q.z]; this.chest = { ...q, o: View.chest(q.x, q.z) }; PILLARS.push([q.x, q.z, .8]); MAP.ready(); View.burst(q.x, .6, q.z, '#ffd070', 26, 5, { up: 6, k: 2.2 }); const d = View.decal(6, { ...q, r: 1.7, c: '#ffd070', k: 1.2 }); d.o.mode = 'keep'; this.chest.d = d; this.spots = [{ ...q, r: 99, n: 'Spoils', d: '', icon: null }]; this.shut = A.t + .4; },
  rewards() { // what the chest offers, depending on the door you took
    const r = this.r, lv = 1 + (r.room > 3) + r.floor + Meta.rank('forge'), type = r.type, out = [], W = (k, l) => { const own = Pack.find(k); out.push(own && (own.evo || own.lv >= MAX_LV) ? { k: SETS[WEAPONS[k].set].relic } : { k, lv: l, own }); }, uniq = a => a.filter((o, i) => a.findIndex(q => q.k === o.k) === i);
    if (SETS[type]) { Object.keys(WEAPONS).filter(k => WEAPONS[k].set === type).forEach(k => W(k, lv)); const u = uniq(out); if (u.length < 3) u.push(...shuffle(Object.keys(RELICS)).map(k => ({ k })).filter(o => !u.some(q => q.k === o.k)).slice(0, 3 - u.length)); return u; }
    if (type === 'relic') return shuffle(Object.keys(RELICS)).slice(0, 3).map(k => ({ k })); if (type === 'font') return [{ act: 'heal', n: 'Drink deep', d: 'Heal 70% of your health.', icon: 'heart' }, { act: 'vigor', n: 'Grow stronger', d: '25 more maximum health for this run.', icon: 'shield' }, { act: 'embers', n: 'Kindle', d: '12 embers to keep between runs.', icon: 'rune' }];
    if (type === 'anvil') { const own = shuffle(Pack.items.filter(i => Pack.isWeapon(i) && i.lv < MAX_LV)).slice(0, 3).map(i => ({ act: 'anvil', it: i, k: i.k })); return own.length ? own : shuffle(Object.keys(RELICS)).slice(0, 3).map(k => ({ k })); }
    shuffle(Object.keys(WEAPONS)).slice(0, 3).forEach(k => W(k, lv + 1)); return uniq(out);
  },
  claim(o) { // true, or why it cannot be taken
    const p = A.p, r = this.r, full = 'No room for it. Open your inventory and melt something down, or take something else.'; if (o.it && !Pack.items.includes(o.it)) return 'You no longer have that weapon.';
    if (o.act === 'heal') p.hp = Math.min(A.maxHp, p.hp + A.maxHp * .7); else if (o.act === 'vigor') { r.hp += 25; p.hp += 25; } else if (o.act === 'embers') { Meta.earn(12); r.embers += 12; } else if (o.act === 'anvil') { Pack.raise(o.it, 2); UI.afterXp([o.it]); }
    else if (o.own) { Pack.raise(o.own, Math.max(1, o.lv - o.own.lv)); UI.afterXp([o.own]); } else { const it = makeItem(o.k, o.lv || 1), bag = Pack.add(it); if (!bag) return full; UI.got(it, bag); }
    UI.embers(); Pack.refresh(); A.arm(); Sound.play(o.act === 'anvil' || o.own ? 'level' : o.act === 'vigor' ? 'heart' : 'pick'); this.openDoors(); return true;
  },
  // at the end of a run you may take one item home
  save(it) { Meta.d.keep = it ? { k: it.k, lv: Pack.isWeapon(it) ? Math.min(KEEP_LV, it.lv) : 1 } : null; Meta.save(); },
  skip() { Meta.earn(5); this.r.embers += 5; this.openDoors(); },
  openDoors(again) { const c = this.chest; this.state = 'doors'; this.opts = null; if (c) { const lid = c.o.getObjectByName('chest_lid'); if (lid) lid.rotation.x = -1.3; View.drop(c.d); } for (const d of View.doors) d.to = true; Sound.play('gate'); this.spots = View.doors.map(d => { const I = doorInfo(d.type); return { x: d.x - d.nx * .6, z: d.z - d.nz * .6, r: 0, far: true, n: I.n, d: I.d, icon: I.icon, c: GLOW[I.c] }; }); Save.write(); },
  take(o) {
    const p = A.p; if (o.heart) { if (p.hp >= A.maxHp) return false; p.hp = Math.min(A.maxHp, p.hp + 25); A.num(p.x, p.z, '+25', '#8af0a0', true); Sound.play('heart'); return true; }
    const own = Pack.isWeapon(o.it) && Pack.find(o.it.k); if (own) { if (own.lv < MAX_LV) { Pack.raise(own, 1); UI.toast(`${Pack.name(own)} is now level ${own.lv}`, Pack.icon(own)); UI.afterXp([own]); } else { Meta.earn(3); this.r.embers += 3; UI.toast('Melted down for 3 embers'); } Sound.play('level'); UI.refresh(); return true; }
    const bag = Pack.add(o.it); if (!bag) { if (!o.told) UI.toast('No room left. Press I and melt something down.'); o.told = true; return false; } Sound.play('pick', o.it.k); A.arm(); UI.got(o.it, bag); return true;
  },
  fell() { UI.end(false); },
};

// The saved run lives in this browser. It is written at the start of a room, when the room is cleared and when a door opens.
// Leaving in the middle of a fight brings you back to the start of that room. Death ends the run, so it also removes the save.
const Save = {
  KEY: 'emberthorn3d-run',
  read() { try { const d = JSON.parse(localStorage.getItem(this.KEY)); return d && d.v === 2 && FLOORS[d.r.floor] && d.pack.some(i => WEAPONS[i.k]) ? d : null; } catch { return null; } }, clear() { try { localStorage.removeItem(this.KEY); } catch {} },
  write() { const r = Run.r; if (!r || r.coop || !A.p || A.p.st === 'dead' || Run.state === 'won' || (Run.state === 'fight' && r.time > (this.at ?? -1) && this.room === r.room)) return false; this.at = r.time; this.room = r.room; const at = i => Pack.items.indexOf(i); const d = { v: 2, r: { ...r }, hp: A.p.hp, state: Run.state, slot: A.slot, pack: Pack.items.map(i => ({ k: i.k, lv: i.lv, xp: i.xp, evo: i.evo, gx: i.gx, gy: i.gy, bag: i.bag })), slots: Object.fromEntries(SLOTS.map(([k]) => [k, at(Pack.slots[k])])), opts: Run.opts && Run.opts.map(o => ({ ...o, own: o.own ? at(o.own) : undefined, it: o.it ? at(o.it) : undefined })), loot: A.loot.map(o => ({ heart: !!o.heart, k: o.it?.k, lv: o.it?.lv, x: o.x, z: o.z })) }; try { localStorage.setItem(this.KEY, JSON.stringify(d)); return true; } catch { return false; } },
  // rooms that were taken out of the game (Trial, a strong foe, the peddler, the fire, strange events) become ordinary ones in an older save
  known(r) { const ok = t => DOORS[t] || SETS[t]; if (!ok(r.type)) r.type = 'relic'; const free = ['elite', 'relic', 'anvil', 'font'].filter(t => !r.next?.includes(t)); if (r.next) r.next = r.next.map(t => ok(t) ? t : free.shift()); return r; },
  load() {
    const d = this.read(); if (!d) return false; Run.leaveHome(); const known = k => WEAPONS[k] || RELICS[k]; Pack.reset(); const all = d.pack.map(o => known(o.k) ? Object.assign(makeItem(o.k, o.lv), { xp: o.xp, evo: !!o.evo, gx: o.gx, gy: o.gy, bag: o.bag }) : null); Pack.items = all.filter(Boolean); for (const [k] of SLOTS) Pack.slots[k] = all[d.slots[k]] || null; Pack.settle(); Run.r = this.known(d.r); A.slot = d.slot || 'main'; A.p = { hp: d.hp }; const opts = d.opts && d.opts.map(o => ({ ...o, own: all[o.own], it: all[o.it] })).filter(o => o.act || known(o.k)); Run.enter(d.r.type, true); this.at = d.r.time; this.room = d.r.room;
    if (d.state !== 'fight') { A.soon = []; Run.queue = []; Run.calm = true; Run.opts = opts; Run.state = 'chest'; Run.placeChest(); for (const o of d.loot || []) if (o.heart || known(o.k)) A.drop(o.x, o.z, o.heart ? null : makeItem(o.k, o.lv), o.heart); if (d.state === 'doors' || !Run.opts?.length) Run.openDoors(true); } return true;
  },
};
