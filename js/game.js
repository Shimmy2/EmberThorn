// The world: player, mobs, combat and drawing. Positions are in tiles; iso() turns them into pixels.
const iso = (x, y) => [(x - y) * TW / 2, (x + y) * TH / 2];
const unIso = (px, py) => [(px / (TW / 2) + py / (TH / 2)) / 2, (py / (TH / 2) - px / (TW / 2)) / 2];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), hyp = (x, y) => Math.sqrt(x * x + y * y);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), angDiff = (a, b) => Math.abs(wrap(a - b));
const scrAng = a => Math.atan2(Math.sin(a) + Math.cos(a), (Math.cos(a) - Math.sin(a)) * 2); // tile angle -> angle on screen
const hex = k => parseInt(GLOW[k].slice(1), 16);

// reach: how close it must be to attack, wind: warning before the hit, rest: pause after it
// From the second floor on, each room adds this much on top of the steady growth; champions is how many per floor lead a normal room
const LATE = { hp: .12, dmg: .12, haste: .1, champions: [0, 1, 2] };
const HEARTS = { urn: .1, brute: .3, mob: .03 }; // chance to drop a heart
const MOBS = {
  skel: { n: 'Skeleton', hp: 46, dmg: 11, spd: 2.5, r: .3, s: .62, xp: 1, reach: .95, wind: .4, rest: .8, foot: 64 },
  imp: { n: 'Cinder Imp', hp: 22, dmg: 7, spd: 3.5, r: .24, s: .5, xp: 1, reach: .75, wind: .25, rest: .7, foot: 46 },
  craw: { n: 'Briar Crawler', hp: 30, dmg: 9, spd: 2.9, r: .28, s: .55, xp: 1, reach: 2.6, wind: .45, rest: 1.1, foot: 42, lunge: 8 },
  cult: { n: 'Ash Cultist', hp: 36, dmg: 12, spd: 1.9, r: .3, s: .62, xp: 2, reach: 6, keep: 4, wind: .55, rest: 1.7, foot: 64, shoot: ['p-fire', 5.6] },
  arch: { n: 'Bone Archer', hp: 32, dmg: 13, spd: 2.1, r: .3, s: .62, xp: 2, reach: 7.5, keep: 5, wind: .75, rest: 1.6, foot: 64, shoot: ['p-arrow', 10], line: true },
  wraith: { n: 'Wraith', hp: 50, dmg: 16, spd: 2.4, r: .3, s: .66, xp: 2, reach: 4, wind: .6, rest: 1.5, foot: 62, lunge: 12 },
  brute: { n: 'Cinder Golem', hp: 300, dmg: 26, spd: 1.6, r: .55, s: .78, xp: 6, reach: 1.7, wind: .85, rest: 1.3, foot: 88, slam: 1.7 },
  bishop: { n: 'Morvane, the Bone Bishop', hp: 4200, dmg: 24, spd: 1.7, r: .6, s: 1.15, xp: 20, reach: 2, wind: .8, rest: 1.1, foot: 70, boss: true, moves: ['fan', 'call', 'ring', 'fan', 'blink'], adds: { skel: 3 }, el: 'soul', shot: 'p-soul' },
  briar: { n: 'The Briar Mother', hp: 25000, dmg: 40, spd: 1.2, r: .9, s: 1.05, xp: 25, reach: 2.4, wind: .85, rest: 1, foot: 82, boss: true, moves: ['spikes', 'rain', 'call', 'spikes', 'ring'], adds: { craw: 4 }, el: 'venom', shot: 'p-thorn' },
  boss: { n: 'Ashmaw, the Ember Warden', hp: 72000, dmg: 54, spd: 1.9, r: .85, s: 1.2, xp: 30, reach: 2.3, wind: .8, rest: .9, foot: 88, boss: true, moves: ['ring', 'rain', 'call', 'fan', 'charge'], adds: { imp: 4 }, el: 'fire', shot: 'p-fire' },
  urn: { n: 'Urn', hp: 1, dmg: 0, spd: 0, r: .3, s: .8, xp: 0, urn: true },
};
const PLAYER = { hp: 130, mana: 100, regen: 8, spd: 4.3, dash: 1.2 };

class World extends Phaser.Scene {
  constructor() { super('world'); }
  create() {
    this.cameras.main.setBackgroundColor('#06070b'); this.dark = document.getElementById('dark'); this.dctx = this.dark.getContext('2d');
    this.keys = {}; this.mouse = { x: innerWidth / 2 + 80, y: innerHeight / 2 - 40, l: false }; this.paused = true; this.cam = { x: 0, y: 0 }; this.Q = 1; this.slowF = 0; this.ema = 16; this.fit(); addEventListener('resize', () => this.fit());
    loadArt(this, () => { this.textStyle = { fontFamily: 'Metamorphous, serif', fontSize: '24px', color: '#fff', stroke: '#07080c', strokeThickness: 6, align: 'center' }; this.newRun(); this.ready = true; UI.ready(); });
  }
  fit() { this.scale.resize(Math.round(innerWidth * this.Q), Math.round(innerHeight * this.Q)); this.zoom = clamp(innerHeight / 780, .7, 2); }

  // alone, opening the pack stops the world; together, it goes on
  get paused() { return this.stopped; } set paused(v) { this.stopped = v && !Net.on; this.busy = v; }

  // ---- runs and rooms
  get maxHp() { return PLAYER.hp + 15 * Meta.rank('vigor') + this.run.hp + (Pack.has('holy', 2) ? 40 : 0); }
  newRun(info) { Pack.reset(); this.run = { floor: 0, room: 0, depth: -1, type: pickFrom(Object.keys(SETS)), hp: 0, rerolls: Meta.rank('fate'), kills: 0, time: 0, embers: 0, li: -1, rn: 0, id: Math.random() * 1e9 | 0, coop: Net.on }; if (info) Object.assign(this.run, info); this.p = { hp: 1, mana: PLAYER.mana }; this.p.hp = this.maxHp; this.won = false; this.enter(this.run.type, !!info); }
  enter(type, told) { // told: the host has already decided everything about this room
    const r = this.run; r.final = type === 'boss' && r.floor === FLOORS.length - 1;
    if (!told) { if (r.type === 'boss') { r.floor++; r.room = 0; } r.type = type; r.room++; r.depth++; r.final = type === 'boss' && r.floor === FLOORS.length - 1; r.next = r.final ? ['none'] : rollDoors(type === 'boss' ? { ...r, room: 0 } : r); r.rn++; r.seed = 1 + Math.floor(Math.random() * 2e9); const was = r.li; do r.li = Math.random() * LAYOUTS.length | 0; while (r.li === was); }
    const m = this.mountRoom(buildRoom), F = m.F;
    if (Net.guest) { if (type === 'boss') this.later(.4, () => Sound.play('roar')); }
    else if (type === 'boss') { this.boss = this.mob(F.boss, m.ox + 7.5, m.oy + 6); this.boss.state = 'rest'; this.boss.t = 1.8; this.boss.awake = true; this.later(.4, () => Sound.play('roar')); }
    else { const all = rollMobs(r), part = Math.ceil(all.length / (all.length > 11 ? 3 : 2)); this.spawn(all.slice(0, part), false); for (let i = part; i < all.length; i += part) this.waves.push(all.slice(i, i + part)); const lead = e => this.champion(e); if (type === 'elite') lead(this.spawn(['brute'], false)[0] || this.ents.find(o => !o.d.urn)); for (let i = 0; i < LATE.champions[r.floor]; i++) lead(this.ents.find(o => !o.d.urn && !o.champ)); }
    UI.room(r, m); Save.write();
  }
  // Shared scene setup. Each mode owns its map builder and encounter lifecycle.
  mountRoom(build) {
    const r = this.run;
    this.children.removeAll(true); this.tweens.killAll(); if (this.textures.exists('bake')) this.textures.remove('bake');
    Object.assign(this, { t: 0, ents: [], allies: [], shots: [], lobs: [], items: [], fx: [], glows: [], clouds: [], late: [], walls: [], flowT: 0, sparkT: 2, frostT: 7, shakeT: 0, boss: null, cleared: false, opts: null, chest: null, doorsOpen: false, waves: [], ghost: false });
    RND = rng(r.seed); const m = this.map = build(r), F = m.F; this.g = m.g; if (r.final) m.doors = []; this.bake(m); RND = Math.random; this.mid = 0;
    for (const p of m.props) { const [px, py] = iso(p.x, p.y), s = this.spr(p.k, px, py, ['brazier', 'thorns', 'crystals'].includes(p.k) ? .8 : 1).setDepth(py); if (p.k === 'pillar' || p.k === 'tomb') s.setTint(F.tint); else if (p.k === 'brazier') this.glow(p.x, p.y, 250, null, px, py); if (p.k === 'pillar') this.walls.push({ s, px, py }); }
    for (const d of m.decor) if (d.k === 'candle') { const [px, py] = iso(d.x, d.y); this.spr('candle', px, py, .6).setDepth(py); this.glow(d.x, d.y, 110); }
    for (const d of m.doors) { const [px, py] = iso(d.x + .5, d.y + .5), I = doorInfo(d.type); d.s = this.spr('port' + d.side, px, py).setDepth(py + 1).setTint(hex(I.c)).setVisible(false); d.b = this.spr('bars', px, py).setDepth(py + 2); if (d.side === 'L') d.b.setFlipX(true).setOrigin(1 - ART.bars.ox, ART.bars.oy); d.px = px; d.py = py; d.I = I; }
    this.gfx0 = this.add.graphics().setDepth(-8e4); this.gfx1 = this.add.graphics().setDepth(9e5);
    this.nums = Array.from({ length: 30 }, () => ({ t: 0, d: Array.from({ length: 5 }, () => this.add.image(0, 0, 'digits', '0').setVisible(false).setDepth(1e6)) })); this.nums.i = 0;
    this.words = Array.from({ length: 5 }, () => ({ t: 0, s: this.add.text(0, 0, '', this.textStyle).setOrigin(.5).setDepth(1e6).setVisible(false) })); this.words.i = 0;
    this.pool = Array.from({ length: 150 }, () => ({ t: 0, s: this.add.image(0, 0, 'shard').setVisible(false).setDepth(8e5) })); this.pool.i = 0; this.shotPool = [];
    this.makeHero(this.p, m.start); if (Net.on) { const q = Net.mate; q.here = false; q.war.forEach(i => i.auto = .5); this.makeHero(q, { x: m.start.x - .6, y: m.start.y }); q.tx = q.x; q.ty = q.y; q.s.setVisible(false); } this.flow = new Int16Array(MAP_W * MAP_H).fill(-1); this.findPaths(); [this.cam.x, this.cam.y] = iso(m.start.x, m.start.y);
    m.urns.forEach(u => this.mob('urn', u.x, u.y));
    return m;
  }
  champion(e) { if (!e) return; e.hp = e.max = e.max * 1.5; e.champ = true; e.in.setScale(e.sc *= 1.18); }
  bake(m) { // the whole floor becomes one picture, so a big room costs the same as a single sprite
    const { g, ox, oy, w, h, F } = m, S = 1.25, x0 = (ox - oy - h - 2) * 48, y0 = (ox + oy - 2) * 24, W = (w + h + 4) * 48, Hh = (w + h + 4) * 24, c = document.createElement('canvas'); c.width = W * S; c.height = Hh * S; const q = c.getContext('2d'); q.scale(S, S); q.translate(-x0, -y0);
    const src = k => this.textures.get(k).getSourceImage(), tc = '#' + F.tint.toString(16).padStart(6, '0'), tinted = {}; const tint = k => { if (tinted[k]) return tinted[k]; const i = src(k), d = document.createElement('canvas'); d.width = i.width; d.height = i.height; const e = d.getContext('2d'); e.drawImage(i, 0, 0); e.globalCompositeOperation = 'multiply'; e.fillStyle = tc; e.fillRect(0, 0, d.width, d.height); e.globalCompositeOperation = 'destination-in'; e.drawImage(i, 0, 0); return tinted[k] = d; };
    const stamp = (i, k, px, py, s = 1) => { const a = ART[k], ww = i.width / a.s * s, hh = i.height / a.s * s; q.drawImage(i, px - ww * a.ox, py - hh * a.oy, ww, hh); }, shine = (x, y, r, k, al) => { const [px, py] = iso(x, y); q.globalCompositeOperation = 'lighter'; q.globalAlpha = al; q.drawImage(src('g-' + k), px - r, py - r / 2, r * 2, r); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; };
    const open = (x, y) => (g[y]?.[x] ?? T.WALL) !== T.WALL, wallsAt = [];
    for (let y = oy - 1; y <= oy + h; y++) for (let x = ox - 1; x <= ox + w; x++) { const [px, py] = iso(x + .5, y + .5);
      if (open(x, y)) { const k = 'floor' + weighted({ 0: 30, 3: 25, 5: 19, 2: 12, 1: 9, 4: 5 }); stamp(tint(k), k, px, py); continue; }
      let any = false; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) any = any || open(x + i, y + j); if (!any) continue;
      const tall = open(x + 1, y) || open(x, y + 1) || open(x + 1, y + 1), face = open(x, y + 1) || open(x + 1, y), v = RND(), door = m.doors.find(d => d.x === x && d.y === y), k = door ? 'door' + door.side : tall ? 'wall' + (face && v < F.vines ? F.deco : face && v < F.vines + .07 ? 2 : face && v < F.vines + .15 ? 3 : v < .6 ? 0 : 1) : 'low'; const outer = x === ox - 1 || y === oy - 1; if (tall && !outer) stamp(tint('floor0'), 'floor0', px, py); wallsAt.push([k, px, py, tall, outer, door]); } // floor under walls that fade
    for (const p of m.props) { if (p.k === 'brazier') shine(p.x, p.y, 230, 'fire', .42); if (p.k === 'crystals') shine(p.x, p.y, 130, 'emerald', .4); if (p.k === 'thorns' || p.k === 'crystals') this.glow(p.x, p.y, 120); }
    for (const d of m.decor) { const [px, py] = iso(d.x, d.y); if (d.k === 'bones') stamp(src('bones'), 'bones', px, py, .6); else shine(d.x, d.y, 110, 'fire', .25); }
    this.textures.addCanvas('bake', c); this.add.image(x0, y0, 'bake').setOrigin(0).setScale(1 / S).setDepth(-1e5);
    for (const [k, px, py, tall, outer] of wallsAt) { const s = this.spr(k, px, py).setDepth(outer && tall ? py - 400 : py).setTint(F.tint); if (tall && !outer) this.walls.push({ s, px, py }); }
  }
  spr(key, x = 0, y = 0, s = 1) { const a = ART[key]; return this.add.image(x, y, key).setOrigin(a.ox, a.oy).setScale(s / a.s); }
  glow(x, y, r, life, fx, fy) { const [px, py] = iso(x, y), l = { px, py, r, r0: r, life, max: life, ph: Math.random() * 9 }; if (fx !== undefined) { l.flame = this.spr('flame', fx, fy - 2, .8).setDepth(fy + 1); l.fs = l.flame.scaleX; } this.glows.push(l); return l; }
  flashLight(x, y, r, c, life = .35) { const l = this.glow(x, y, r, life); this.add_(life, (g, k) => { g.fillStyle(hex(c), .16 * (1 - k)); g.fillEllipse(l.px, l.py, r * 1.3, r * .65, 28); }, true); }
  makeHero(p, at) {
    Object.assign(p, { door: -1, floats: [], revive: 0, x: at.x, y: at.y, aim: -2.2, kx: 0, ky: 0, r: .28, dashCd: 0, dashT: 0, inv: 1, guard: 0, blockCd: 0, holyCd: 0, walk: 0, swing: 0, dead: 0, flash: 0, weapK: null, tint: 0xffffff, behind: undefined, side: 1 }); const W = s => this.spr(s);
    p.sh = this.add.image(0, 20, 'shadow'); p.legL = W('h-legL'); p.legR = W('h-legR'); p.cape = W('h-cape' + (p.mate ? 2 : '')); p.front = W('h-front' + (p.mate ? 2 : '')); p.back = W('h-back' + (p.mate ? 2 : '')); p.weap = this.add.image(0, 0, 'i-sword');
    p.body = this.add.container(0, 0, [p.cape, p.legL, p.legR, p.front, p.back]).setScale(.62); p.s = this.add.container(0, 0, [p.sh, p.body, p.weap]); p.light = this.glow(p.x, p.y, p.mate ? 380 : 540);
  }
  spawn(kinds, rise) { const p = this.p, m = this.map, out = []; for (const k of kinds) { let x, y, n = 0; do { x = rand(m.ox + .5, m.ox + m.w - .5); y = rand(m.oy + .5, m.oy + m.h - .5); } while (++n < 80 && (this.blocked(x, y, Math.max(.35, MOBS[k].r)) || hyp(x - p.x, y - p.y) < (n < 50 ? 5.5 : 3) || this.flow[(y | 0) * MAP_W + (x | 0)] < 0)); if (n >= 80) { const c = [m.chest, m.start].find(c => !this.blocked(c.x, c.y, .3)); if (!c) continue; ({ x, y } = c); } const e = this.mob(k, x, y); if (rise) { e.rise = .9; e.awake = true; } out.push(e); } return out; }
  mob(k, x, y) {
    const d = MOBS[k], dp = this.run.depth, late = Math.max(0, dp - 5), hp = d.urn ? 1 : Math.round((Net.on ? 1.7 : 1) * (d.boss ? d.hp : d.hp * (.9 + dp * .26 + dp * dp * .022) * (1 + late * LATE.hp))), e = { id: d.urn ? 0 : ++this.mid, k, d, x, y, hp, max: hp, dmg: d.boss ? d.dmg : d.dmg * (1 + dp * .08 + late * LATE.dmg), kx: 0, ky: 0, state: 'idle', t: rand(.2, 1.2), walk: rand(0, 6), slow: 0, freeze: 0, burn: 0, burnD: 0, psn: 0, psnD: 0, flash: 0, dir: 1, awake: false, rise: 0, sc: d.s, tint: 0xffffff };
    const c = e.s = this.add.container(0, 0); if (d.urn) { e.b = this.spr('urn', 0, 0, .8); c.add(e.b); } else {
      const sh = this.add.image(0, 0, 'shadow').setScale(d.s * (d.r > .5 ? 2.6 : 1.3)), legs = k === 'arch' ? 'skel' : k; e.in = this.add.container(0, 0).setScale(d.s); e.foot = -d.foot * d.s + 4; if (ART[legs + '-l'] && ART[legs + '-r']) { e.ll = this.spr(legs + '-l'); e.lr = this.spr(legs + '-r'); } else if (ART[k + '-l']) e.lb = this.spr(k + '-l');
      e.b = this.spr(k + '-b'); if (ART[k + '-a']) e.a = this.spr(k + '-a', ...({ skel: [50, -10], cult: [34, -4], arch: [44, -14], bishop: [56, -6] }[k])); e.in.add([e.ll, e.lr, e.lb, e.a, e.b].filter(Boolean)); if (k === 'wraith') e.in.setAlpha(.88); c.add([sh, e.in]); }
    this.place(e); this.ents.push(e); return e;
  }
  place(e, up = 0) { const [px, py] = iso(e.x, e.y); e.px = px; e.py = py; e.s.setPosition(px, py - up).setDepth(py); }
  clearRoom() {
    if (this.cleared) return; this.cleared = true; const r = this.run, p = this.p; if (Net.on && p.dead > 0) this.rise(.4); const pay = 3 + r.floor * 2 + (r.type === 'elite' ? 6 : 0) + (r.type === 'boss' ? 20 : 0); r.embers += pay; Meta.earn(pay); this.shots = this.shots.filter(s => !s.foe || void this.recycle(s)); p.hp = Math.min(this.maxHp, p.hp + 6 * Meta.rank('mend') + (r.type === 'boss' ? 999 : 0)); Sound.play('holy'); UI.cleared(pay);
    if (r.final) { this.won = true; if (!r.coop) Save.clear(); Meta.d.wins++; Meta.save(); return this.later(2.2, () => UI.end(true)); }
    const c = this.map.chest, near = hyp(c.x - p.x, c.y - p.y) < 1 ? { x: c.x + 1, y: c.y } : c, at = this.blocked(near.x, near.y, .3) ? c : near; this.placeChest(at); this.burst(at.x, at.y, 0xffd070, 16); this.opts = this.rewards(); Save.write();
  }
  placeChest({ x, y }) { const [px, py] = iso(x, y); this.chest = { x, y, px, py, s: this.spr('chest', px, py, .72).setDepth(py) }; this.glow(x, y, 170); }
  rise(f) { const p = this.p; p.dead = 0; p.hp = this.maxHp * f; p.inv = 2; p.revive = 0; $('#died').hidden = true; this.ring(p.x, p.y, 2.5, 0xffd968, .6); this.burst(p.x, p.y, 0xffe9a0, 20); Sound.play('holy'); }
  rewards() { // what the chest offers, depending on the door you took
    const r = this.run, lv = 1 + r.floor + Meta.rank('forge'), type = r.type, out = [], W = (k, l) => { const own = Pack.find(k); out.push(own && (own.evo || own.lv >= MAX_LV) ? { k: SETS[WEAPONS[k].set].relic } : { k, lv: l, own }); }, shuffle = a => a.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]), uniq = a => a.filter((o, i) => a.findIndex(q => q.k === o.k) === i);
    if (SETS[type]) { Object.keys(WEAPONS).filter(k => WEAPONS[k].set === type).forEach(k => W(k, lv)); const u = uniq(out); if (u.length < 3) u.push(...uniq(shuffle(Object.keys(RELICS)).map(k => ({ k }))).filter(o => !u.some(q => q.k === o.k)).slice(0, 3 - u.length)); return u; }
    if (type === 'relic') return shuffle(Object.keys(RELICS)).slice(0, 3).map(k => ({ k }));
    if (type === 'font') return [{ act: 'heal', n: 'Drink deep', d: 'Heal 70% of your health.', icon: 'heart' }, { act: 'vigor', n: 'Grow stronger', d: '25 more maximum health for this run.', icon: 'shield' }, { act: 'embers', n: 'Kindle', d: '12 embers to keep between runs.', icon: 'rune' }];
    if (type === 'anvil') { const own = shuffle(Pack.items.filter(i => Pack.isWeapon(i) && i.lv < MAX_LV)).slice(0, 3).map(i => ({ act: 'anvil', it: i, k: i.k })); return own.length ? own : shuffle(Object.keys(RELICS)).slice(0, 3).map(k => ({ k })); }
    shuffle(Object.keys(WEAPONS)).slice(0, 3).forEach(k => W(k, lv + 1)); return uniq(out);
  }
  claim(o) { // returns false when there is no room
    if (o.act === 'heal') this.p.hp = Math.min(this.maxHp, this.p.hp + this.maxHp * .7); else if (o.act === 'vigor') { this.run.hp += 25; this.p.hp += 25; } else if (o.act === 'embers') { Meta.earn(12); this.run.embers += 12; } else if (o.act === 'anvil') { Pack.raise(o.it, 2); UI.afterXp([o.it]); }
    else if (o.own) { Pack.raise(o.own, Math.max(1, o.lv - o.own.lv)); UI.afterXp([o.own]); } else { const it = makeItem(o.k, o.lv || 1), bag = Pack.add(it); if (!bag) return false; UI.got(it, bag); }
    Pack.refresh(); Sound.play(o.act === 'anvil' || o.own ? 'level' : 'pick'); this.openDoors(); return true;
  }
  skip() { Meta.earn(5); this.run.embers += 5; this.openDoors(); }
  openDoors(again) { const c = this.chest; if (c) { c.done = true; c.s.setTexture('chest-open').setOrigin(ART['chest-open'].ox, ART['chest-open'].oy); } if (this.doorsOpen) return; this.doorsOpen = true; Sound.play('gate');
    if (this.run.type === 'elite' && !again) this.drop(pickFrom(Object.keys(RELICS)), this.p.x, this.p.y);
    for (const d of this.map.doors) { d.s.setVisible(true); this.tweens.add({ targets: d.b, alpha: 0, y: d.b.y - 50, duration: 700 }); this.glow(d.fx, d.fy, 210); this.glow(d.fx, d.fy, 230).py -= 190; const [x, y] = [d.px + (d.side === 'L' ? -24 : 24), d.py - 136]; d.lab = this.add.text(x, y, d.I.n + '\n', this.textStyle).setOrigin(.5, 1).setDepth(7e5).setScale(.8); this.add.text(x, y - 2, d.I.d, { ...this.textStyle, fontFamily: 'Alegreya Sans, sans-serif', fontSize: '20px', strokeThickness: 5, color: '#e6dcc4' }).setOrigin(.5, 1).setDepth(7e5).setScale(.85); const ic = d.I.icon ? this.spr('i-' + d.I.icon, x - d.side.length * 0, y - 74, .36) : this.spr('heart', x, y - 74, 1); if (d.I.icon) ic.setOrigin(.5); ic.setDepth(7e5); } }

  // ---- movement
  cell(x, y) { return this.g[y | 0]?.[x | 0] ?? T.WALL; }
  blocked(x, y, r) { return !!(this.cell(x - r, y - r) || this.cell(x + r, y - r) || this.cell(x - r, y + r) || this.cell(x + r, y + r)); }
  walk(e, dx, dy) { const r = Math.min(e.r ?? e.d.r, .45); if (dx && !this.blocked(e.x + dx, e.y, r)) e.x += dx; if (dy && !this.blocked(e.x, e.y + dy, r)) e.y += dy; }
  wallAt(x, y) { const c = this.cell(x, y); return c === T.WALL || c === T.PROP; }
  sees(a, b) { const dx = b.x - a.x, dy = b.y - a.y, n = Math.ceil(hyp(dx, dy) * 2.5); for (let i = 1; i < n; i++) if (this.wallAt(a.x + dx * i / n, a.y + dy * i / n)) return false; return true; }
  findPaths() { this.flood(this.flow, this.p); if (Net.host && Net.mate.here) this.flood(Net.mate.flow ??= new Int16Array(MAP_W * MAP_H), Net.mate); }
  flood(f, p) { f.fill(-1); const q = [(p.y | 0) * MAP_W + (p.x | 0)]; f[q[0]] = 0; for (let i = 0; i < q.length; i++) { const c = q[i], d = f[c]; for (const n of [c - 1, c + 1, c - MAP_W, c + MAP_W]) if (f[n] < 0 && !this.g[n / MAP_W | 0][n % MAP_W]) { f[n] = d + 1; q.push(n); } } }
  aimOf(e) { const p = this.p, q = Net.mate; if (!Net.host || !q.here || q.dead > 0) return p; if (p.dead > 0) return q; return hyp(q.x - e.x, q.y - e.y) < hyp(p.x - e.x, p.y - e.y) - .3 ? q : p; }
  chase(e, p) {
    const flow = p.mate ? p.flow || this.flow : this.flow, d = hyp(p.x - e.x, p.y - e.y); if ((e.clrT = (e.clrT || 0) - 1) <= 0) { e.clrT = 8; e.clr = d < 8 && this.clearWalk(e, p); } if (e.clr) return [(p.x - e.x) / d, (p.y - e.y) / d];
    const x = e.x | 0, y = e.y | 0; let best = flow[y * MAP_W + x], bx = 0, by = 0; if (best < 0) best = 999; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const v = flow[(y + j) * MAP_W + x + i]; if (v >= 0 && v < best && !(i && j && (this.cell(x + i, y) || this.cell(x, y + j)))) { best = v; bx = x + i + .5; by = y + j + .5; } }
    if (!bx) return [0, 0]; const l = hyp(bx - e.x, by - e.y) || 1; return [(bx - e.x) / l, (by - e.y) / l];
  }
  clearWalk(a, b) { const r = Math.min(.4, a.d?.r || .25), dx = b.x - a.x, dy = b.y - a.y, n = Math.ceil(hyp(dx, dy) * 2.5); for (let i = 1; i < n; i++) if (this.blocked(a.x + dx * i / n, a.y + dy * i / n, r)) return false; return true; }

  // ---- effects
  num(x, y, v, color, size, up) { const o = this.nums[this.nums.i++ % this.nums.length], [px, py] = iso(x, y); o.t = .8; o.x = px + rand(-14, 14); o.y = py - up; o.z = size; o.c = [...('' + v)].slice(0, 5); o.d.forEach((s, i) => { s.setVisible(i < o.c.length); if (i < o.c.length) s.setFrame(o.c[i]).setTint(color); }); }
  say(x, y, txt, color = '#fff', size = 1, up = 62) { const o = this.words[this.words.i++ % this.words.length], [px, py] = iso(x, y); o.t = .95; o.x = px; o.y = py - up; o.z = size; o.s.setText(txt).setColor(color).setVisible(true); }
  burst(x, y, color, n = 8, up = 30, spd = 130) { if (this.Q < .7) n = Math.ceil(n / 2); const [px, py] = iso(x, y); for (let i = 0; i < n; i++) { const o = this.pool[this.pool.i++ % this.pool.length], a = rand(0, 6.3), v = rand(.3, 1) * spd; o.t = o.life = rand(.25, .55); o.x = px; o.y = py - up; o.vx = Math.cos(a) * v; o.vy = Math.sin(a) * v * .7 - 60; o.s.setVisible(true).setTint(color).setScale(rand(.5, 1.1)); } }
  add_(life, drawFn, ground = false) { if (this.fx.length < 70 || ground) this.fx.push({ t: 0, life, draw: drawFn, ground }); }
  arc(x, y, a, half, r0, r1, col, life = .2, mv = true) { const up = 26, N = half > 1.6 ? 16 : 9, P0 = this.p; this.add_(life, (g, k) => { if (mv) { x = P0.x; y = P0.y; } const lead = a - half + 2 * half * Math.min(1, k * 1.7), tail = a - half + 2 * half * Math.max(0, k * 1.7 - .75); if (lead - tail < .02) return; const P1 = []; for (let i = 0; i <= N; i++) { const q = tail + (lead - tail) * i / N, [u, v] = iso(x + Math.cos(q) * r1, y + Math.sin(q) * r1); P1.push({ x: u, y: v - up }); } for (let i = N; i >= 0; i--) { const q = tail + (lead - tail) * i / N, rr = r1 - (r1 - r0) * (i / N), [u, v] = iso(x + Math.cos(q) * rr, y + Math.sin(q) * rr); P1.push({ x: u, y: v - up }); } g.fillStyle(col, .7 * (1 - k)); g.fillPoints(P1, true); g.lineStyle(3, 0xffffff, .9 * (1 - k)); g.strokePoints(P1.slice(0, N + 1)); }); }
  streak(x, y, a, len, wide, col, life = .16, white = true) { const [x0, y0] = iso(x + Math.cos(a) * .3, y + Math.sin(a) * .3), [x1, y1] = iso(x + Math.cos(a) * len, y + Math.sin(a) * len); this.add_(life, (g, k) => { const s = white ? Math.max(0, k * 1.6 - .6) : 0, u = x0 + (x1 - x0) * s, v = y0 + (y1 - y0) * s; g.lineStyle(wide * 40 * (1 - k * .6), col, .5 * (1 - k)); g.lineBetween(u, v - 27, x1, y1 - 27); g.lineStyle(wide * 12 * (1 - k * .5), 0xffffff, 1 - k); g.lineBetween(u, v - 27, x1, y1 - 27); }); }
  ring(x, y, r, col, life = .4) { const [px, py] = iso(x, y); this.add_(life, (g, k) => { const w = r * (1 - (1 - k) ** 2) * TW * 1.414; g.fillStyle(col, .2 * (1 - k)); g.fillEllipse(px, py, w, w / 2, 32); g.lineStyle(7 * (1 - k) + 1, col, 1 - k); g.strokeEllipse(px, py, w, w / 2, 32); }, true); }
  bolt(x0, y0, x1, y1, col, up0 = 30, up1 = 30) { const [a, b] = iso(x0, y0), [c, d] = iso(x1, y1), n = clamp(hyp(c - a, d - b) / 32 | 0, 3, 9), pts = []; for (let i = 0; i <= n; i++) { const k = i / n, j = i && i < n ? 13 : 0; pts.push({ x: a + (c - a) * k + rand(-j, j), y: b - up0 + (d - up1 - b + up0) * k + rand(-j, j) }); } this.add_(.18, (g, k) => { g.lineStyle(9, col, .35 * (1 - k)); g.strokePoints(pts); g.lineStyle(3, 0xffffff, 1 - k); g.strokePoints(pts); }); }
  warn(x, y, r, life, e, col = 0xff3a1a) { const [px, py] = iso(x, y), w = r * TW * 1.414; this.add_(life, (g, k) => { if (e && e.hp <= 0) return; g.fillStyle(col, .16); g.fillEllipse(px, py, w, w / 2, 32); g.fillStyle(col, .3); g.fillEllipse(px, py, w * k, w / 2 * k, 32); g.lineStyle(3, col, .9); g.strokeEllipse(px, py, w, w / 2, 32); }, true); }
  shake(v) { if (!this.calm) this.shakeT = Math.max(this.shakeT, v); }

  // ---- damage
  near(x, y, r, skip, sight = true) { let b = null, bd = r; for (const e of this.ents) if (!e.d.urn && !e.rise && e !== skip && !skip?.has?.(e)) { const d = hyp(e.x - x, e.y - y) - e.d.r; if (d < bd && (!sight || this.sees({ x, y }, e))) { bd = d; b = e; } } return b; }
  hit(e, amt, it, o = {}) {
    if (e.hp <= 0 || e.rise || this.ghost) return; const fx = it?.fx || {}, p = this.p, far = Net.guest && !e.d.urn, send = { burn: 0, psn: 0, slow: 0, freeze: o.freeze || 0 }; e.lastIt = it; let px = 0, py = 0; const crit = !e.d.urn && Math.random() < (fx.crit || Pack.has('thorn', 4) ? .28 : .12); amt *= rand(.88, 1.14) * (crit ? 1.9 : 1); if ((e.freeze > 0 || e.slow > 0) && Pack.has('ice', 3)) amt *= 1.3;
    if (far) e.hp = Math.max(1, e.hp - amt); else e.hp -= amt; e.flash = .08; e.awake = true; this.wakeNear(e);
    if (!e.d.urn) { e.acc = (e.acc || 0) + amt; if (crit || !(e.numT > this.t)) { this.num(e.x, e.y, Math.round(e.acc), crit ? 0xffd070 : o.col || 0xf4ecd8, crit ? 1.05 : .72, e.d.boss ? 180 : 58 + e.d.r * 60); e.acc = 0; e.numT = this.t + .16; } } // quick hits add up into one number
    const push = (o.kb ?? 1) * (fx.push ? 2 : 1) * (e.d.boss ? 0 : e.d.r > .5 ? .25 : 1); if (push) { const ox = o.x ?? p.x, oy = o.y ?? p.y, d = hyp(e.x - ox, e.y - oy) || 1; px = (e.x - ox) / d * push; py = (e.y - oy) / d * push; if (!far) { e.kx = clamp(e.kx + px, -9, 9); e.ky = clamp(e.ky + py, -9, 9); if (push >= 3 && e.state === 'wind' && e.d.r < .5) { e.state = 'rest'; e.t = .35; } } }
    if (fx.burn) send.burn = amt * .16; if (fx.poison || (Pack.has('venom', 2) && Math.random() < .3)) send.psn = amt * .09 * (Pack.has('venom', 3) ? 2 : 1); if (fx.slow || (Pack.has('ice', 2) && Math.random() < .25)) send.slow = 1;
    if (far) Net.hit(e, amt, px, py, send); else { if (send.burn) { e.burn = 3; e.burnD = Math.max(e.burnD, send.burn); } if (send.psn) { e.psn = 4; e.psnD = Math.min(e.psnD + send.psn, amt * 2); } if (send.slow) e.slow = 2; if (o.freeze) this.freeze(e, o.freeze); }
    if (!o.thorn && !e.d.urn && Pack.has('thorn', 3) && Math.random() < .12) this.spike(e.x, e.y, 10 + this.run.depth * 4, null); const heal = (fx.leech ? .015 : 0) + (Pack.has('soul', 2) ? .006 : 0) + (o.leech || 0); if (heal && p.dead <= 0 && !e.d.urn) p.hp = Math.min(this.maxHp, p.hp + Math.min(amt * heal, 2));
    this.burst(e.x, e.y, e.d.r > .5 || e.k === 'imp' ? 0xff8a3a : e.k === 'urn' ? 0xb98a5a : 0xe2d8b8, crit ? 5 : 2); Sound.play('hit'); if (e.hp <= 0) this.kill(e, it);
  }
  dot(e, amt) { e.hp -= amt; if (e.hp <= 0) this.kill(e, null); }
  wakeNear(e) { for (const o of this.ents) if (!o.awake && hyp(o.x - e.x, o.y - e.y) < 5) o.awake = true; }
  freeze(e, t) { if (e.d.urn) return; if (e.d.boss) { e.slow = 2; return; } e.freeze = Math.max(e.freeze, t); if (e.state === 'wind' || e.state === 'lunge') { e.state = 'rest'; e.t = .3; } }
  area_(x, y, r, amt, it, o = {}) { for (const e of this.ents.slice()) if (hyp(e.x - x, e.y - y) < r + e.d.r) this.hit(e, amt, it, { x, y, ...o }); }
  cloud(x, y, r, t, it, d) { if (this.ghost) d = 0; if (this.clouds.length > 9) this.clouds.shift(); this.clouds.push({ x, y, r, t, tick: 0, it, d, ph: rand(0, 6) }); }
  kill(e, it) {
    if (e.gone) return; e.hp = 0; e.gone = true; this.ents.splice(this.ents.indexOf(e), 1); e.s.destroy();
    if (e.d.urn) { Sound.play('urn'); this.burst(e.x, e.y, 0xb98a5a, 10); if (Math.random() < HEARTS.urn) this.drop('heart', e.x, e.y); return; }
    Sound.play('die'); this.burst(e.x, e.y, e.k === 'imp' || e.d.r > .5 ? 0xff7a2a : 0xe2d8b8, e.d.boss ? 60 : 9, 34, e.d.boss ? 380 : 160); this.run.kills++;
    const up = Pack.gain(e.d.xp); for (const w of up) { this.say(this.p.x, this.p.y, `${Pack.name(w)}  Lv ${w.lv}`, '#ffd070', .8, 120); Sound.play('level'); } if (up.length) UI.afterXp(up);
    if ((it && it.k === 'wand' && it.evo && Math.random() < .5) || (Pack.has('soul', 3) && Math.random() < .2)) this.raise(e.x, e.y);
    if (Pack.has('fire', 3)) this.later(.08, () => { this.ring(e.x, e.y, 1.5, 0xff8a2a, .3); this.area_(e.x, e.y, 1.5, 16 + this.run.depth * 5, null); Sound.play('fire'); }); if (Pack.has('venom', 4) && e.psn > 0) this.cloud(e.x, e.y, 1.4, 2.5, { fx: { poison: true } }, 6 + this.run.depth * 2);
    if (campaignMode) return this.campaignKill(e);
    if (e.d.boss) { this.shake(14); this.ring(e.x, e.y, 8, 0xff8a2a, .9); Sound.play('roar'); this.waves = []; this.late = []; this.ents.filter(o => !o.d.urn).forEach(o => this.kill(o)); UI.boss(null); }
    else if (Math.random() < (e.k === 'brute' ? HEARTS.brute : HEARTS.mob)) this.drop('heart', e.x, e.y); else if (Math.random() < (e.champ ? 1 : .035)) { const o = Pack.items.filter(w => Pack.isWeapon(w) && w.lv < MAX_LV); this.drop(o.length && Math.random() < .5 ? pickFrom(o).k : pickFrom(Object.keys(Math.random() < .25 ? RELICS : WEAPONS)), e.x, e.y); }
    if (!Net.guest && !this.ents.some(o => !o.d.urn) && !this.waves.length && (this.p.dead <= 0 || Net.on)) this.later(.5, () => { if (!this.ents.some(o => !o.d.urn)) this.clearRoom(); });
  }
  raise(x, y, life = 11) { if (this.ghost || this.blocked(x, y, .28)) return; if (Pack.has('soul', 4)) life *= 1.6; if (this.allies.length >= 6) { const o = this.allies.shift(); o.s.destroy(); } const a = { x, y, r: .28, t: 0, life, walk: 0, dir: 1 }; a.in = this.add.container(0, 0, [this.spr('skel-l'), this.spr('skel-r'), this.spr('skel-a', 50, -10), this.spr('thrall-b')]).setScale(.6); a.s = this.add.container(0, 0, [this.add.image(0, 0, 'shadow'), a.in]); a.foot = -36; this.place(a); this.allies.push(a); this.burst(x, y, 0x35ff8a, 8); Sound.play('soul'); }
  hurt(amt, src) {
    const p = this.p; if (p.dead > 0 || p.inv > 0 || this.cleared) return; const sh = Pack.find('shield', 'war');
    if (p.guard > 0) return this.block(sh, src); if (sh && p.blockCd <= 0) { p.blockCd = sh.fx.haste ? 4.5 : 6; return this.block(sh, src); } if (Pack.has('holy', 3) && p.holyCd <= 0) { p.holyCd = 8; return this.block(sh, src); }
    if (Pack.has('thorn', 2) && src && src.hp > 0) { this.spike(src.x, src.y, 25 + this.run.depth * 8, null); }
    p.hp -= amt; p.inv = .3; p.flash = .12; this.num(p.x, p.y, '-' + Math.round(amt), 0xff6a5a, 1, 100); this.burst(p.x, p.y, 0xd8332a, 8); this.shake(5); Sound.play('hurt'); UI.hurt(); if (p.hp <= 0) { p.hp = 0; p.flash = 0; p.dead = 1.9; if (Net.on) this.say(p.x, p.y, 'Down', '#ff8a7a', 1, 90); this.shake(10); Sound.play('roar'); UI.died(); }
  }
  block(sh, src) { const p = this.p; p.inv = .3; this.say(p.x, p.y, 'Blocked', '#ffe08a', .8, 104); Sound.play('block'); this.burst(p.x, p.y, 0xffe9a0, 8); const light = Pack.has('holy', 4); if (!sh && !light) return; const d = sh ? Pack.dmg(sh) : 20; if (light || sh.evo) { this.ring(p.x, p.y, 3, 0xffd968); this.flashLight(p.x, p.y, 320, 'holy'); this.area_(p.x, p.y, 3, d * 1.3, sh, { kb: 5 }); } else if (src && src.hp > 0 && hyp(src.x - p.x, src.y - p.y) < 2.5) this.hit(src, d, sh, { kb: 7 }); }
  later(t, f) { if (this.ghost) { const g = f; f = () => this.asMate(g); } this.late.push({ t, f }); }
  // plays your friend's attacks for show: same code, aimed from their hero, without damage
  asMate(f) { if (!Net.mate?.here) return; const me = this.p, c = this.cur, q = Net.mate; this.p = q; this.ghost = true; this.cur = [q.x + Math.cos(q.aim) * 4, q.y + Math.sin(q.aim) * 4]; try { f(); } finally { this.p = me; this.ghost = false; this.cur = c; } }

  // ---- weapons: every one in the Warpack fires by itself, towards the mouse, as far as its own range
  shot(it, a, o) { const s = this.shotPool.pop() || this.add.image(0, 0, o.k), A = ART[o.k]; s.setTexture(o.k).setOrigin(A.ox, A.oy).setScale((o.s || 1) / A.s).setRotation(scrAng(a)).setVisible(true).setAlpha(1); const q = { it, a, r: .24, pierce: 0, life: 1, dmg: 1, ...o, s, x: (o.x ?? this.p.x) + Math.cos(a) * .3, y: (o.y ?? this.p.y) + Math.sin(a) * .3, ghost: this.ghost, by: this.p, vx: Math.cos(a) * o.spd, vy: Math.sin(a) * o.spd, done: new Set() }; this.shots.push(q); return q; }
  recycle(s) { s.s.setVisible(false); this.shotPool.push(s.s); }
  line(a, len, wide, dmg, it, o) { const p = this.p, c = Math.cos(a), s = Math.sin(a); for (const e of this.ents.slice()) { const dx = e.x - p.x, dy = e.y - p.y, u = dx * c + dy * s, v = Math.abs(dy * c - dx * s); if (u > -.3 && u < len + e.d.r && v < wide + e.d.r && this.sees(p, e)) this.hit(e, dmg, it, o); } }
  spike(x, y, dmg, it, r = .6) { if (this.cell(x, y) === T.WALL) return; const [px, py] = iso(x, y), s = this.spr('spike', px, py, .2).setDepth(py + 1); this.tweens.add({ targets: s, scale: .95 / ART.spike.s, duration: 90, yoyo: true, hold: 260, onComplete: () => s.destroy() }); this.burst(x, y, 0xa8683e, 3, 6, 120); this.area_(x, y, r, dmg, it, { kb: 1, thorn: true, col: 0xffb0bc }); }
  spikes(it, a, len, dmg, r) { const p = this.p, x = p.x, y = p.y, L = this.reachTo(a, len); for (let i = 0, q = .9; q <= L + .1; q += .75, i++) this.later(i * .045, () => this.spike(x + Math.cos(a) * q, y + Math.sin(a) * q, dmg, it, r)); Sound.play('urn'); }
  reachTo(a, r) { const p = this.p; let q = .5; while (q < r && !this.wallAt(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q)) q += .25; return q; }
  target(r) { const p = this.p, [cx, cy] = this.cur, d = hyp(cx - p.x, cy - p.y), a = p.aim, q = Math.min(this.reachTo(a, r), d); return [p.x + Math.cos(a) * q, p.y + Math.sin(a) * q]; }
  fire(it) {
    const p = this.p, s = Pack.spec(it), dmg = Pack.dmg(it), a = p.aim, n = s.n, col = hex(s.set), fan = i => a + (i - (n - 1) / 2) * s.spread; it.swings++; it.sw = .2; if (it === (p.mate ? p.main : Pack.slots.main)) { p.swing = p.swingMax = Math.min(.24, Pack.rate(it)); p.side = -p.side; }
    if (s.kind === 'arc') {
      let target=null, best=Infinity;
      for(const e of this.ents.slice()){
        const q=hyp(e.x-p.x,e.y-p.y);
        if(q>=s.range+e.d.r) continue;
        const angle=angDiff(Math.atan2(e.y-p.y,e.x-p.x),a);
        if((q>=.7 && angle>=s.half+e.d.r/q) || !this.sees(p,e)) continue;
        if(!s.single) this.hit(e,dmg,it,{kb:s.kb});
        else if(!e.rise && angle+q*.1<best){ target=e; best=angle+q*.1; }
      }
      if(target) this.hit(target,dmg,it,{kb:s.kb});
      this.arc(p.x, p.y, a, s.half, s.range * .45, s.range, it.evo || s.set !== 'fire' ? col : 0xdfe6f2, it.k === 'maul' ? .26 : .19); Sound.play('swing'); }
    if (s.kind === 'line') { for (let i = 0; i < n; i++) { this.line(fan(i), s.range, s.wide, dmg, it, { kb: s.kb }); this.streak(p.x, p.y, fan(i), s.range, s.wide, col); } Sound.play('swing'); }
    if (s.kind === 'beam') { for (let i = 0; i < n; i++) { const L = this.reachTo(fan(i), s.range); this.line(fan(i), L, s.wide, dmg, it, { kb: 0 }); this.streak(p.x, p.y, fan(i), L, s.wide * 1.5, col, .28, false); } Sound.play('holy'); }
    if (s.kind === 'shot') { const m = (s.aimed || n < 2) && s.shot !== 'p-fang'; for (let i = 0; i < n; i++) this.shot(it, fan(i), { k: s.shot, dmg, spd: s.spd, life: s.range / s.spd, pierce: s.pierce, burst: s.burst, bounce: s.bounce, freeze: s.freeze, seek: s.seek, kb: s.kb, raise: s.raise, s: m ? 1 : .9 }); Sound.play({ 'p-frost': 'frost', 'p-soul': 'soul' }[s.shot] || 'shoot'); }
    if (s.kind === 'boomerang') { for (let i = 0; i < n; i++) this.shot(it, fan(i), { k: 'i-' + Pack.icon(it), dmg, spd: s.spd * 1.5, life: 3, pierce: 99, kb: 2, s: .34, boom: s.range, r: .4, spin: 14 }); Sound.play('swing'); }
    if (s.kind === 'lob') { for (let i = 0; i < n; i++) { let [x, y] = this.target(s.range); if (i) { x += Math.cos(i * 2.4 + a) * s.r; y += Math.sin(i * 2.4 + a) * s.r; if (this.wallAt(x, y)) continue; } this.lob(it, x, y, s, dmg); } Sound.play('shoot'); }
    if (s.kind === 'strike') { const [x, y] = this.target(s.range), used = new Set(); for (let i = 0; i < n; i++) this.later(i * .08, () => { const e = this.near(x, y, 3.2, used); if (e) used.add(e); this.strikeAt(e ? e.x : x + (i ? rand(-1.5, 1.5) : 0), e ? e.y : y + (i ? rand(-1.5, 1.5) : 0), s.r, dmg, it); }); }
    if (s.kind === 'spikes') for (let i = 0; i < n; i++) this.spikes(it, fan(i), s.range, dmg, s.r); if (s.spikes && it.swings % s.spikes === 0) this.spikes(it, a, 4.5, dmg * .9, .6);
    if (s.kind === 'chain') this.chain(it, dmg, this.inLine(a, s.range), a, s.jumps + (it.fx.multi ? 2 : 0), s.range);
    if (s.chain) this.chain(it, dmg * .7, this.inLine(a, s.range + 1), a, s.chain, s.range, true); if (s.wave && it.swings % s.wave === 0) this.wave(it, a, dmg); if (s.ring && it.swings % s.ring[0] === 0) { this.ring(p.x, p.y, s.ring[1], col); this.area_(p.x, p.y, s.ring[1], dmg * s.ring[2], it, { kb: 3 }); }
    if (s.snakes && it.swings % 2 === 0) for (let i = 0; i < s.snakes; i++) this.shot(it, a + (i - .5) * .7, { k: 'p-snake', dmg: dmg * .9, spd: 9, life: .7, pierce: 1, seek: 1, s: .8 });
  }
  lob(it, x, y, s, dmg, big = 1) { const p = this.p, k = s.cloud ? 'i-' + Pack.icon(it) : 'p-fire', A = ART[k], im = this.add.image(0, 0, k).setOrigin(s.cloud ? .5 : A.ox, s.cloud ? .5 : A.oy).setScale((s.cloud ? .26 : 1.5 * big) / A.s); const d = hyp(x - p.x, y - p.y); const gh = this.ghost; this.lobs.push({ ghost: gh, x0: p.x, y0: p.y, x, y, t: 0, T: .22 + d * .055, s: im, spin: s.cloud ? 9 : 0, land: () => { if (s.cloud) { this.area_(x, y, s.r, dmg, it, { kb: 0 }); this.cloud(x, y, s.r, s.cloud, it, dmg * .55); this.burst(x, y, 0x9cf04a, 8, 6); Sound.play('poison'); } else { this.ring(x, y, s.r, 0xff8a2a, .35); this.flashLight(x, y, s.r * 150, 'fire', .25); this.area_(x, y, s.r, dmg, it, { x, y, kb: 2 }); this.burst(x, y, 0xff8a2a, 10 * big, 8, 200); Sound.play(big > 1 ? 'slam' : 'fire'); if (big > 1) this.shake(7); } } }); }
  strikeAt(x, y, r, dmg, it) { this.bolt(x + .4, y + .4, x, y, 0x6d8dff, 420, 6); this.flashLight(x, y, 180, 'storm', .2); this.area_(x, y, r, dmg, it, { col: 0xc3d0ff, kb: 1 }); Sound.play('zap'); }
  inLine(a, r) { const p = this.p; let b = null, bd = 99; for (const e of this.ents) { const q = hyp(e.x - p.x, e.y - p.y), w = angDiff(Math.atan2(e.y - p.y, e.x - p.x), a); if (q < r && w < .45 && q + w * 6 < bd && !e.rise && this.sees(p, e)) { bd = q + w * 6; b = e; } } return b; }
  chain(it, dmg, t, a, jumps, range, quiet) { const p = this.p; if (!t) { if (quiet) return; const q = this.reachTo(a, range); Sound.play('zap'); return this.bolt(p.x, p.y, p.x + Math.cos(a) * q, p.y + Math.sin(a) * q, 0x6d8dff, 40); } Sound.play('zap'); const done = new Set(); let from = p, up = 40; for (let i = 0; i < jumps && t; i++) { this.bolt(from.x, from.y, t.x, t.y, 0x6d8dff, up); done.add(t); from = { x: t.x, y: t.y }; up = 30; this.hit(t, dmg * .88 ** i, it, { col: 0xc3d0ff, kb: 1 }); t = this.near(from.x, from.y, 3.2, done); } }
  wave(it, a, dmg) { Sound.play('fire'); for (let i = -2; i <= 2; i++) this.shot(it, a + i * .2, { k: 'p-fire', dmg: dmg * .7, spd: 9, life: .6, pierce: 9, s: 1.2, r: .35 }); }
  cast(slot) {
    const show = this.ghost, it = show ? slot : Pack.slots[slot], p = this.p; if (!it || p.dead > 0 || (!show && it.cd > 0)) return; const d = WEAPONS[it.k]; if (!show && p.mana < d.mana) { UI.noMana(); return Sound.play('no'); } const [k, , , o] = d.sp, D = Pack.dmg(it) * (it.evo ? 1.25 : 1), a = p.aim, col = hex(d.set), big = it.evo ? 1.2 : 1, [x, y] = this.target(7); if (!show) { p.mana -= d.mana; Net.cast(it); } it.cd = d.cd * (it.fx.haste ? .8 : 1); it.sw = .2;
    if (k === 'whirl') { for (let i = 0; i < 3; i++) this.later(i * .14, () => { this.arc(p.x, p.y, i * 2, 3.1, 1, o.r * big, col, .22); this.area_(p.x, p.y, o.r * big, D * o.m, it, { kb: 3, leech: o.leech }); Sound.play('swing'); }); this.shake(3); if (it.evo && it.k === 'sword') this.wave(it, a, D * 1.5); }
    if (k === 'axes') for (let i = 0; i < o.n; i++) this.shot(it, a + i * 6.283 / o.n, { k: 'i-' + Pack.icon(it), dmg: D * o.m, spd: 14, life: 3, pierce: 99, s: .34, boom: 4 * big, r: .4, spin: 14 });
    if (k === 'meteor') this.lob(it, x, y, { r: o.r * big }, D * o.m, 2);
    if (k === 'nova') { const [u, v] = o.at ? [x, y] : [p.x, p.y]; this.ring(u, v, o.r * big, col, .6); this.flashLight(u, v, 380, d.set, .6); this.area_(u, v, o.r * big, D * o.m, it, { x: u, y: v, freeze: o.freeze && o.freeze * big, kb: o.freeze ? 0 : 6 }); this.burst(u, v, col, 18, 10, 240); if (o.heal && !show) p.hp = Math.min(this.maxHp, p.hp + o.heal * big); Sound.play(o.freeze ? 'frost' : 'holy'); this.shake(4); }
    if (k === 'fan') { const n = Math.round(o.n * big); for (let i = 0; i < n; i++) this.shot(it, a + (i - (n - 1) / 2) * (o.n > 12 ? 6.283 / n : o.sp), { k: o.shot, dmg: D * o.m, spd: 13, life: .7, pierce: o.pierce, kb: 2 }); Sound.play(o.shot === 'p-frost' ? 'frost' : 'shoot'); }
    if (k === 'overload') this.chain(it, D * o.m, this.inLine(a, 7) || this.near(x, y, 4), a, o.n, 7);
    if (k === 'tempest') for (let i = 0; i < Math.round(o.n * big); i++) this.later(i * .08, () => { const t = Math.random() < .7 && this.near(x, y, 3.2); this.strikeAt(t ? t.x : x + rand(-2, 2), t ? t.y : y + rand(-2, 2), .95, D * o.m, it); });
    if (k === 'raise') for (let i = 0; i < o.n + (it.evo ? 1 : 0); i++) { const u = x + Math.cos(i * 2.1) * .7, v = y + Math.sin(i * 2.1) * .7; this.blocked(u, v, .28) ? this.raise(p.x, p.y, 16) : this.raise(u, v, 16); }
    if (k === 'guard') { p.guard = o.t * big; if (it.evo) { this.ring(p.x, p.y, 4, col, .7); this.area_(p.x, p.y, 4, D * 2, it, { kb: 7 }); } Sound.play('holy'); }
    if (k === 'rays') { for (let i = 0; i < o.n; i++) { const b = a + i * 6.283 / o.n, L = this.reachTo(b, 6 * big); this.line(b, L, .35, D * o.m, it, { kb: 1 }); this.streak(p.x, p.y, b, L, .6, col, .4, false); } Sound.play('holy'); }
    if (k === 'thicket') for (let i = 0; i < o.n; i++) this.spikes(it, a + i * 6.283 / o.n, 4 * big, D * o.m, .7);
    if (k === 'nest') { for (let i = 0; i < o.n * big; i++) this.shot(it, a + i * .785, { k: 'p-snake', dmg: D * o.m, spd: 8, life: 1.6, pierce: 2, seek: 1 }); Sound.play('poison'); } if (k === 'cloud') { this.cloud(x, y, o.r * big, o.t, it, D * o.m); Sound.play('poison'); }
  }

  // ---- loot on the ground
  drop(k, x, y, item) { const a = rand(0, 6.3); let tx = x + Math.cos(a) * .7, ty = y + Math.sin(a) * .7; if (this.blocked(tx, ty, .2)) { tx = x; ty = y; } const heart = k === 'heart', it = heart ? null : item || makeItem(k, 1 + this.run.floor), set = heart ? 'blood' : Pack.def(it).set, s = heart ? this.spr('heart', 0, 0, .8) : this.spr('i-' + Pack.icon(it), 0, 0, .3); if (!heart) s.setOrigin(.5); const o = { heart, it, x: tx, y: ty, s, set, t: 0, hold: !!item, l: this.glow(tx, ty, heart ? 70 : 150) }; this.place(o); this.items.push(o); return o; }
  take(o) { const p = this.p; if (o.heart) { if (p.hp >= this.maxHp) return false; p.hp = Math.min(this.maxHp, p.hp + 20); this.num(p.x, p.y, '+20', 0x8af0a0, .8, 100); Sound.play('heart'); return true; }
    const own = Pack.isWeapon(o.it) && Pack.find(o.it.k); if (own) { if (own.lv < MAX_LV) { Pack.raise(own, 1); UI.toast(`${Pack.name(own)} is now level ${own.lv}`, Pack.icon(own)); UI.afterXp([own]); } else { Meta.earn(3); this.run.embers += 3; UI.toast('Melted down for 3 embers'); } Sound.play('level'); UI.refresh(); return true; }
    const bag = Pack.add(o.it); if (!bag) { if (!o.told) UI.toast('No room left. Press I and melt something down.'); o.told = true; return false; } Sound.play('pick'); UI.got(o.it, bag); return true; }

  // ---- time. If the computer is slow the picture gets simpler, but the game never runs in slow motion.
  cursor() { const z = this.zoom; return unIso((this.mouse.x - innerWidth / 2) / z + this.cam.x, (this.mouse.y - innerHeight / 2) / z + this.cam.y + 26); }
  onScreen(e, pad = 140) { return Math.abs(e.px - this.cam.x) < innerWidth / 2 / this.zoom + pad && Math.abs(e.py - this.cam.y) < innerHeight / 2 / this.zoom + pad; }
  update() {
    if (!this.ready) return; const now = performance.now(), ms = now - (this.last || now); this.last = now; const dt = Math.min(ms / 1000, .2); if (ms < 250 && !document.hidden) { this.ema += (ms - this.ema) * .06; if (!this.paused && this.ema > 21 && this.Q > .5 && (this.slowF += ms) > 700) { this.Q = Math.max(.5, this.Q - (this.ema > 35 ? .25 : .15)); this.slowF = 0; this.ema = 16; this.fit(); } }
    if (!this.paused) { const n = Math.ceil(dt / .034); for (let i = 0; i < n && !this.paused; i++) this.step(dt / n); } if (Net.on) Net.tick(dt); this.render_(dt);
  }
  step(dt) {
    const p = this.p, room = this.map; this.t += dt; if (!this.won) this.run.time += dt; this.cur = this.cursor();
    for (const l of this.late.slice()) if ((l.t -= dt) <= 0) { const i = this.late.indexOf(l); if (i >= 0) { this.late.splice(i, 1); l.f(); } }
    if (Net.on) { this.mateStep(dt); if (p.dead > 0) this.downed(dt); else { if (UI.mode === 'draft' || Net.quiet) p.inv = Math.max(p.inv, .3); this.hero(dt); } }
    else if (p.dead > 0) { if ((p.dead -= dt) <= 0) { p.dead = 99; return UI.end(false); } } else this.hero(dt); if (this.map !== room) return;
    if ((this.flowT -= dt) <= 0) { this.flowT = .25; this.findPaths(); }
    for (const e of this.ents.slice()) if (!e.gone) Net.guest ? this.shadow(e, dt) : this.think(e, dt); for (const a of this.allies.slice()) this.follow(a, dt); this.fly(dt);
    if (this.waves.length && this.ents.filter(e => !e.d.urn).length <= 3) this.spawn(this.waves.shift(), true);
    for (const c of this.clouds.slice()) { c.t -= dt; if ((c.tick -= dt) <= 0) { c.tick = .4; for (const e of this.ents.slice()) if (c.d && hyp(e.x - c.x, e.y - c.y) < c.r + e.d.r) this.hit(e, c.d, c.it, { col: 0xb6f27a, kb: 0 }); } if (c.t <= 0) this.clouds.splice(this.clouds.indexOf(c), 1); }
    for (const o of this.items.slice()) { o.t += dt; const d = hyp(o.x - p.x, o.y - p.y); if (o.hold) { if (d > 1.5) o.hold = false; continue; } if (this.cleared && o.heart && d < 5 && p.hp < this.maxHp) { o.x += (p.x - o.x) * dt * 4; o.y += (p.y - o.y) * dt * 4; this.place(o); } if (o.t > .4 && p.dead <= 0 && d < 1 && this.take(o)) { this.items.splice(this.items.indexOf(o), 1); o.s.destroy(); this.unglow(o.l); } }
    const c = this.chest; if (c && !c.done) { const d = hyp(c.x - p.x, c.y - p.y); if (d > 1.6) c.wait = false; if (d < 1.15 && !c.wait) { c.wait = true; Sound.play('chest'); UI.draft(); } }
    if (Net.on) { p.door = this.doorsOpen && p.dead <= 0 ? room.doors.findIndex(d => hyp(d.fx - p.x, d.fy - p.y) < 1.1) : -1; if (p.door >= 0 && p.door !== this.told) UI.toast('Waiting for your friend at this door'); this.told = p.door; }
    if (this.doorsOpen && !Net.guest) for (const [i, d] of room.doors.entries()) if ((Net.on ? p.door === i && Net.mate.door === i : hyp(d.fx - p.x, d.fy - p.y) < .6) && !this.leaving) { this.leaving = true; Sound.play('dash'); UI.fade(() => { this.leaving = false; this.enter(d.type); }); }
  }
  // ---- two players
  mateOut() { const q = this.mateS; q?.destroy(); this.mateS = null; }
  mateStep(dt) { const q = Net.mate; this.mateS = q.s; if (!q.here) { q.s.setVisible(false); q.floats.forEach(s => s.setVisible(false)); return; } q.s.setVisible(true); const k = Math.min(1, dt * 14); q.x += (q.tx - q.x) * k; q.y += (q.ty - q.y) * k; if (q.moving) q.walk += dt * 11; q.swing = Math.max(0, q.swing - dt); if (q.dead > 0) return;
    let near = 99; for (const e of this.ents) if (!e.d.urn && !e.rise) near = Math.min(near, hyp(e.x - q.x, e.y - q.y) - e.d.r); for (const it of q.war) { it.sw = Math.max(0, it.sw - dt); if ((it.auto -= dt) <= 0) { if (near < Pack.spec(it).range + 1.6) { it.auto = WEAPONS[it.k].rate * (it.fx.haste ? .8 : 1); this.asMate(() => this.fire(it)); } else it.auto = .12; } } }
  downed(dt) { const p = this.p, q = Net.mate; p.mana = PLAYER.mana; if (q.dead > 0 && q.here) { if ((p.lastT = (p.lastT || 0) + dt) > 1.6 && UI.mode !== 'end') UI.end(false); return; } p.lastT = 0; p.revive = q.here && hyp(q.x - p.x, q.y - p.y) < 1.4 ? p.revive + dt / 2.5 : Math.max(0, p.revive - dt); if (p.revive >= 1) this.rise(.5); }
  // the guest sees the host's mobs: where they are, and what they are doing
  syncMobs(list, clear, waves) {
    const by = new Map(this.ents.filter(e => !e.d.urn).map(e => [e.id, e])); for (const a of list.slice(0, 60)) { const k = MOB_KEYS[a[1]]; if (!k || k === 'urn' || !a.every(Number.isFinite)) continue; let e = by.get(a[0]); by.delete(a[0]); if (!e) { if (this.dead?.has(a[0])) continue; e = this.mob(k, a[2], a[3]); e.id = a[0]; e.awake = true; if (e.d.boss) { this.boss = e; UI.boss(e); } if (a[6] & 1) { e.champ = true; e.max *= 1.5; e.in.setScale(e.sc *= 1.18); } }
      e.tx = a[2]; e.ty = a[3]; e.hp = e.max * a[4] / 1000; const st = STATES[a[5]] || 'idle', f = a[6]; if (st !== e.state) { if (st === 'wind') { e.t = e.d.wind; e.ta = a[7] || 0; if (!e.d.boss) this.aimLine(e, 1); } if (st === 'lunge') e.bit = false; if (st === 'rest') e.t = e.d.rest; e.state = st; } e.rage = !!(f & 2); e.rise = f & 4 ? Math.max(e.rise, .3) : 0; e.freeze = f & 8 ? 1 : 0; e.slow = f & 16 ? 1 : 0; e.psn = f & 32 ? 1 : 0; e.moving = !!(f & 64); e.dir = f & 128 ? 1 : -1; }
    for (const e of by.values()) this.kill(e, e.lastIt); this.waves.length = waves ? 1 : 0; if (clear && !this.cleared) this.clearRoom();
  }
  shadow(e, dt) { if (e.d.urn) { e.flash = Math.max(0, e.flash - dt); return; } const p = this.p; e.flash = Math.max(0, e.flash - dt); e.t -= dt; const k = Math.min(1, dt * 12); e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k; if (e.moving) e.walk += dt * e.d.spd * 4; if (e.state === 'lunge' && !e.bit && hyp(p.x - e.x, p.y - e.y) < e.d.r + .5) { e.bit = true; this.hurt(e.dmg, e); } }
  // enemy attacks. The host announces them, and each player checks their own hero.
  melee(e, dmg) { const p = this.p, a = Math.atan2(p.y - e.y, p.x - e.x); this.arc(e.x, e.y, a, .7, .4, e.d.reach + .2, 0xff9a80, .16, false); if (hyp(p.x - e.x, p.y - e.y) < e.d.reach + .35) this.hurt(dmg, e); }
  slam(e, x, y, r, dmg, c) { const p = this.p, col = hex(c); Sound.play('slam'); this.shake(6); this.ring(x, y, r, col); this.burst(x, y, col, 14, 5, 240); if (hyp(p.x - x, p.y - y) < r + .1) this.hurt(dmg, e); }
  volley(e, o) { for (let i = 0; i < o.n; i++) this.shot(null, o.a + i * o.step, { foe: e, k: o.k, x: o.x, y: o.y, dmg: o.dmg, spd: o.spd, life: o.life, s: .85 }); Sound.play(o.k === 'p-arrow' ? 'shoot' : 'fire'); }
  send(e, o) { this.volley(e, o); Net.ev('v', e.id, SHOT_KEYS.indexOf(o.k), r2(o.x), r2(o.y), r2(o.a), r2(o.step), o.n, o.spd, Math.round(o.dmg), o.life); }
  aimLine(e, sp) { const d = e.d; if (!d.line && !(d.lunge > 9)) return; const L = d.line ? 7 : 4.6, [a, b] = iso(e.x, e.y), [u, v] = iso(e.x + Math.cos(e.ta) * L, e.y + Math.sin(e.ta) * L); this.add_(d.wind / sp, (g, q) => { if (e.hp <= 0 || e.state !== 'wind') return; g.lineStyle(d.line ? 3 : 16, d.line ? 0xff6a3a : 0x9cc8f0, .25 + .35 * q); g.lineBetween(a, b, u, v); }, true); }
  warnAll(x, y, r, life, e, c) { this.warn(x, y, r, life, e, hex(c)); Net.ev('w', e.id, r2(x), r2(y), r, r2(life), COLORS.indexOf(c)); }

  hero(dt) {
    const p = this.p, k = this.keys; for (const t of ['dashCd', 'dashT', 'inv', 'guard', 'blockCd', 'holyCd', 'flash', 'swing']) p[t] = Math.max(0, p[t] - dt); p.mana = Math.min(PLAYER.mana, p.mana + PLAYER.regen * dt); if (Pack.has('holy', 4)) p.hp = Math.min(this.maxHp, p.hp + 2 * dt); p.hp = Math.min(p.hp, this.maxHp);
    const [cx, cy] = this.cur; p.aim = Math.atan2(cy - p.y, cx - p.x); if (this.busy) this.castQ = null; let sx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), sy = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0), mx = 0, my = 0;
    if (sx || sy) { mx = sx + sy * 1.25; my = sy * 1.25 - sx; const l = hyp(mx, my); mx /= l; my /= l; if (!sx) { mx *= 1.2; my *= 1.2; } } if (this.botMove) [mx, my] = this.botMove;
    if (k.Space && p.dashCd <= 0) { p.dashCd = PLAYER.dash; p.dashT = .17; p.inv = Math.max(p.inv, .28); const a = mx || my ? Math.atan2(my, mx) : p.aim; p.dx = Math.cos(a) * 15; p.dy = Math.sin(a) * 15; Sound.play('dash'); this.burst(p.x, p.y, 0x8f8aa0, 8, 4); }
    p.moving = !!(mx || my); const sp = PLAYER.spd * (this.moveSpeedScale ?? 1) * (1 + .04 * Meta.rank('swift')) * (Pack.has('storm', 4) ? 1.15 : 1); if (p.dashT > 0) this.walk(p, p.dx * dt, p.dy * dt); else this.walk(p, mx * sp * dt, my * sp * dt); if (p.moving) p.walk += dt * 11 * (this.moveSpeedScale ?? 1);
    if (!campaignMode && this.mouse.l) this.castQ = this.castQ || (Pack.slots.main?.cd <= 0 && p.mana >= WEAPONS[Pack.slots.main.k].mana ? 'main' : null); if (this.castQ) { if (!campaignMode) this.cast(this.castQ); this.castQ = null; }
    let near = 99; for (const e of this.ents) if (!e.d.urn && !e.rise) near = Math.min(near, hyp(e.x - p.x, e.y - p.y) - e.d.r);
    const attacking = !campaignMode || this.mouse.l;
    for (const it of Pack.war) if (WEAPONS[it.k]) {
      it.cd = Math.max(0, it.cd - dt);
      it.sw = Math.max(0, it.sw - dt);
      it.auto = Math.max(0, it.auto - dt);
      if (!attacking || it.auto > 0) continue;
      if (campaignMode || near < Pack.spec(it).range + 1.6) {
        it.auto = Pack.rate(it);
        this.fire(it);
        if (p.dead > 0) return;
      } else it.auto = .12;
    }
    if (Pack.has('storm', 3) && (this.sparkT -= dt) <= 0 && attacking) { const [x, y] = this.target(9), e = this.near(x, y, 5); this.sparkT = e ? 2.5 : .3; if (e) this.strikeAt(e.x, e.y, 1, 24 + this.run.depth * 7, null); }
    if (Pack.has('ice', 4) && (this.frostT -= dt) <= 0 && attacking) { if (near < 4) { this.frostT = 7; this.ring(p.x, p.y, 4, 0x7fd8ff, .6); this.area_(p.x, p.y, 4, 10 + this.run.depth * 4, null, { freeze: 1.6 }); Sound.play('frost'); } else this.frostT = .4; }
  }
  think(e, dt) {
    const p = this.aimOf(e), d = e.d; e.flash = Math.max(0, e.flash - dt); if (d.urn) return; if (e.rise > 0) { e.rise = Math.max(0, e.rise - dt); return; }
    if (e.burn > 0) { e.burn -= dt; if (Math.random() < dt * 4) this.burst(e.x, e.y, 0xff8a2a, 1, 30, 40); this.dot(e, e.burnD * dt); if (e.gone) return; if (e.burn <= 0) e.burnD = 0; } if (e.psn > 0) { e.psn -= dt; if (Math.random() < dt * 4) this.burst(e.x, e.y, 0x9cf04a, 1, 30, 40); this.dot(e, e.psnD * dt); if (e.gone) return; if (e.psn <= 0) e.psnD = 0; }
    if (e.kx || e.ky) { this.walk(e, e.kx * dt, e.ky * dt); const q = Math.exp(-9 * dt); e.kx *= q; e.ky *= q; if (Math.abs(e.kx) + Math.abs(e.ky) < .05) e.kx = e.ky = 0; }
    if (e.freeze > 0) { e.freeze -= dt; e.moving = false; return; } e.slow = Math.max(0, e.slow - dt); const sp = (e.slow > 0 ? d.boss ? .8 : .55 : 1) * (1 + LATE.haste * this.run.floor), dist = hyp(p.x - e.x, p.y - e.y);
    if (!e.awake) { e.moving = false; if (dist < 7 || this.t > 2.5) e.awake = true; return; } if (p.dead > 0) { e.moving = false; if (e.state === 'wind') e.state = 'rest'; return; }
    if (e.state !== 'lunge') e.dir = (p.x - p.y) - (e.x - e.y) >= 0 ? 1 : -1; e.t -= dt * sp; e.moving = false; if (e.state === 'lunge') return this.lungeStep(e, dt); if (d.boss) return this.bossThink(e, dt, dist, sp);
    if (e.state === 'wind') { if (e.t <= 0) { e.state = 'rest'; e.t = d.rest * rand(.8, 1.25); this.strike(e, dist); } return; } if (e.state === 'rest' && e.t <= 0) e.state = 'idle'; const see = dist < d.reach + 1 && this.sees(e, p);
    if (e.state === 'idle' && dist < d.reach && see) { e.state = 'wind'; e.t = d.wind; e.ta = Math.atan2(p.y - e.y, p.x - e.x); if (d.slam) this.warnAll(e.x, e.y, d.slam, d.wind / sp, e, 'blood'); this.aimLine(e, sp); return; }
    let vx = 0, vy = 0; if (d.keep && see && dist < d.keep) { if (e.state === 'rest') { vx = (e.x - p.x) / dist; vy = (e.y - p.y) / dist; } } else if (dist > d.reach * .8 || !see) [vx, vy] = this.chase(e, p); this.step_(e, vx, vy, d.spd * sp, dt);
  }
  lungeStep(e, dt) {
    const {x,y,d}=e;
    this.walk(e, Math.cos(e.ta) * e.ls * dt, Math.sin(e.ta) * e.ls * dt);
    if (!e.bit && hyp(this.p.x - e.x, this.p.y - e.y) < d.r + .5) {
      e.bit = true;
      this.hurt(e.dmg, e);
    }
    if (e.t <= 0 || (x === e.x && y === e.y)) {
      e.state = 'rest';
      e.t = d.rest;
    }
  }
  step_(e, vx, vy, sp, dt) { let ox = 0, oy = 0; for (const o of this.ents) if (o !== e) { const dx = e.x - o.x, dy = e.y - o.y, m = e.d.r + o.d.r + .08; if (Math.abs(dx) < m && Math.abs(dy) < m) { const q = hyp(dx, dy) || .01; if (q < m) { ox += dx / q * (m - q) * 5; oy += dy / q * (m - q) * 5; } } } this.walk(e, (vx * sp + ox) * dt, (vy * sp + oy) * dt); if (vx || vy) { e.moving = true; e.walk += dt * sp * 4; } }
  strike(e) { const d = e.d, p = this.aimOf(e); if (d.shoot) this.send(e, { k: d.shoot[0], x: e.x, y: e.y, a: d.line ? e.ta : Math.atan2(p.y - e.y, p.x - e.x), step: 0, n: 1, spd: d.shoot[1], dmg: e.dmg, life: d.line ? .85 : 2 }); else if (d.slam) { this.slam(e, e.x, e.y, d.slam, e.dmg, 'fire'); Net.ev('s', e.id, r2(e.x), r2(e.y), d.slam, Math.round(e.dmg), COLORS.indexOf('fire')); } else if (d.lunge) { e.state = 'lunge'; e.t = d.lunge > 9 ? .36 : .32; e.ls = d.lunge; e.bit = false; Sound.play('dash'); } else { this.melee(e, e.dmg); Net.ev('m', e.id, Math.round(e.dmg)); } }
  boomAll(x, y, r, dmg, e, wait, c) { this.boom(x, y, r, dmg, e, wait, hex(c)); Net.ev('b', e.id, r2(x), r2(y), r, Math.round(dmg), wait, COLORS.indexOf(c)); }
  boom(x, y, r, dmg, e, wait, col) { if (this.cell(x, y) === T.WALL) return; this.warn(x, y, r, wait, e, col); this.later(wait, () => { if (e.gone) return; this.ring(x, y, r + .1, col, .3); this.burst(x, y, col, 8, 5, 200); Sound.play('slam'); if (hyp(this.p.x - x, this.p.y - y) < r + .05) this.hurt(dmg, e); }); }
  bossThink(e, dt, dist, sp) {
    const p = this.aimOf(e), d = e.d, col = hex(d.el), rage = e.hp < e.max * .5, bolts = (a, step, n, spd = 4.8) => this.send(e, { k: d.shot, x: e.x, y: e.y, a, step, n, spd, dmg: e.dmg * .55, life: 3 }); if (rage && !e.rage) { e.rage = true; Sound.play('roar'); this.shake(9); this.ring(e.x, e.y, 5, col, .8); UI.toast(d.n.split(',')[0] + ' is enraged'); }
    if (e.state === 'wind') { if (e.t <= 0) { const a0 = Math.atan2(p.y - e.y, p.x - e.x); e.state = 'rest'; e.t = d.rest * (rage ? .65 : 1);
        if (e.mv === 'slam') { this.slam(e, e.tx, e.ty, 2.4, e.dmg, d.el); Net.ev('s', e.id, r2(e.tx), r2(e.ty), 2.4, e.dmg, COLORS.indexOf(d.el)); }
        if (e.mv === 'ring') for (let w = 0; w < (rage ? 2 : 1); w++) this.later(w * .5, () => { if (e.gone) return; bolts(a0 + w * .22, .449, 14); });
        if (e.mv === 'fan') for (let w = 0; w < (rage ? 4 : 3); w++) this.later(w * .38, () => { if (e.gone) return; bolts(Math.atan2(p.y - e.y, p.x - e.x) - .44, .22, 5, 6.5); });
        if (e.mv === 'call') { Sound.play('roar'); this.spawn(Object.entries(d.adds).flatMap(([k, n]) => Array(n + (rage ? 1 : 0)).fill(k)), true); }
        if (e.mv === 'rain') for (let i = 0; i < (rage ? 9 : 6); i++) this.later(i * .16, () => { if (!e.gone) this.boomAll(p.x + (i % 3 ? rand(-2.5, 2.5) : 0), p.y + (i % 3 ? rand(-2.5, 2.5) : 0), 1.1, e.dmg * .6, e, .9, d.el); });
        if (e.mv === 'spikes') for (const off of rage ? [-.35, 0, .35] : [0]) for (let i = 1; i < 9; i++) this.later(i * .09, () => { if (!e.gone) this.boomAll(e.x + Math.cos(a0 + off) * i * 1.15, e.y + Math.sin(a0 + off) * i * 1.15, .75, e.dmg * .8, e, .6, d.el); });
        if (e.mv === 'blink') { this.burst(e.x, e.y, col, 20); for (let n = 0; n < 30; n++) { const a = rand(0, 6.3), x = p.x + Math.cos(a) * 2.6, y = p.y + Math.sin(a) * 2.6; if (!this.blocked(x, y, .45)) { e.x = x; e.y = y; break; } } this.burst(e.x, e.y, col, 20); Sound.play('soul'); this.boomAll(e.x, e.y, 2.3, e.dmg, e, .75, d.el); e.t += .8; }
        if (e.mv === 'charge') { e.state = 'lunge'; e.ls = 11; e.t = .75; e.bit = false; e.ta = a0; Sound.play('roar'); } } return; }
    if (e.state === 'rest') { if (e.t <= 0) e.state = 'idle'; } if (e.state === 'idle') { e.n = (e.n || 0) + 1; e.mv = dist < d.reach + .3 && e.n % 3 && e.k !== 'bishop' ? 'slam' : d.moves[(e.m0 = (e.m0 ?? -1) + 1) % d.moves.length]; if (e.mv === 'call' && this.ents.filter(o => !o.d.urn).length > 7) e.mv = 'ring'; e.state = 'wind'; e.t = d.wind; if (e.mv === 'slam') { e.tx = p.x; e.ty = p.y; this.warnAll(p.x, p.y, 2.4, d.wind / sp, e, 'blood'); } return; }
    if (e.k === 'bishop' ? dist > 4.5 : dist > 1.9) { const [vx, vy] = this.chase(e, p); this.step_(e, vx, vy, d.spd * sp * (rage ? 1.3 : 1), dt); }
  }
  follow(a, dt) { a.life -= dt; if (a.life <= 0) { this.burst(a.x, a.y, 0x35ff8a, 8); a.s.destroy(); this.allies.splice(this.allies.indexOf(a), 1); return; } a.t -= dt; a.sw = Math.max(0, (a.sw || 0) - dt); if ((a.look = (a.look || 0) - dt) <= 0 || a.g?.gone) { a.look = .3; a.g = this.near(a.x, a.y, 7); } const t = a.g, g = t || this.p, d = hyp(g.x - a.x, g.y - a.y) || 1; a.dir = (g.x - g.y) - (a.x - a.y) >= 0 ? 1 : -1; a.moving = false; if (t && d < 1 + t.d.r) { if (a.t <= 0) { a.t = .8; a.sw = .2; this.hit(t, (12 + this.run.depth * 3.5) * (Pack.has('soul', 4) ? 2 : 1), null, { x: a.x, y: a.y, kb: 1, col: 0x8affb8 }); } } else if (t || d > 2) { this.walk(a, (g.x - a.x) / d * 3.4 * dt, (g.y - a.y) / d * 3.4 * dt); a.moving = true; a.walk += dt * 11; } }
  fly(dt) {
    const p = this.p; for (const s of this.shots.slice()) {
      if (s.seek) { if ((s.look = (s.look || 0) - dt) <= 0 || s.tg?.gone) { s.look = .15; s.tg = this.near(s.x, s.y, 5, s.done); } const t = s.tg; if (t) { s.a += clamp(wrap(Math.atan2(t.y - s.y, t.x - s.x) - s.a), -7 * dt, 7 * dt); s.vx = Math.cos(s.a) * s.spd; s.vy = Math.sin(s.a) * s.spd; s.s.setRotation(scrAng(s.a)); } }
      if (s.boom) { const p = s.by, d = hyp(p.x - s.x, p.y - s.y); if (!s.back && ((s.fl = (s.fl || 0) + s.spd * dt) > s.boom || this.wallAt(s.x + s.vx * dt, s.y + s.vy * dt))) { s.back = true; s.done.clear(); } if (s.back) { s.vx = (p.x - s.x) / d * s.spd; s.vy = (p.y - s.y) / d * s.spd; if (d < .6) s.life = 0; } }
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; let dead = s.life <= 0; if (this.wallAt(s.x, s.y) && !s.boom) { dead = true; this.burst(s.x, s.y, 0xaaaabb, 2); }
      else if (s.foe) { if (hyp(s.x - p.x, s.y - p.y) < .42 && p.dead <= 0 && p.dashT <= 0) { dead = true; this.hurt(s.dmg, s.foe); } }
      else for (const e of this.ents.slice()) if (!s.done.has(e) && !e.rise && hyp(e.x - s.x, e.y - s.y) < s.r + e.d.r) { s.done.add(e); if (!s.ghost) this.hit(e, s.dmg, s.it, { kb: s.kb || 1, x: s.x - s.vx, y: s.y - s.vy, freeze: !s.burst && s.freeze }); const nx = s.bounce > 0 && !e.d.urn && this.near(s.x, s.y, 4, s.done); if (nx) { s.bounce--; s.a = Math.atan2(nx.y - s.y, nx.x - s.x); s.vx = Math.cos(s.a) * s.spd; s.vy = Math.sin(s.a) * s.spd; s.life = .5; s.s.setRotation(scrAng(s.a)); break; } if (s.pierce-- <= 0 && !e.d.urn) { dead = true; break; } }
      if (dead) { const i = this.shots.indexOf(s); if (i < 0) continue; this.shots.splice(i, 1); this.recycle(s); s.onImpact?.(); if (s.burst) { this.ring(s.x, s.y, s.burst, 0x7fd8ff, .3); if (!s.ghost) this.area_(s.x, s.y, s.burst, s.dmg * .6, s.it, { col: 0xa8e6ff, kb: 0, freeze: s.freeze }); } } }
    for (const l of this.lobs.slice()) if ((l.t += dt) >= l.T) { this.lobs.splice(this.lobs.indexOf(l), 1); l.s.destroy(); l.ghost ? this.asMate(l.land) : l.land(); }
  }
  unglow(l) { l.flame?.destroy(); const i = this.glows.indexOf(l); if (i >= 0) this.glows.splice(i, 1); }

  // ---- drawing
  render_(dt) {
    const p = this.p, t = this.time.now / 1000, pz = this.paused ? 0 : dt, cam = this.cameras.main, z = this.zoom, [px, py] = iso(p.x, p.y), k = 1 - Math.exp(-8 * dt), lx = clamp((this.mouse.x - innerWidth / 2) * .12, -70, 70), ly = clamp((this.mouse.y - innerHeight / 2) * .12, -50, 50);
    const b = this.boss && !this.boss.gone ? this.boss : null, bx = b ? clamp((b.px - px) * .35, -200, 200) : 0, by = b ? clamp((b.py - 60 - py) * .4, -150, 150) : 0; this.cam.x += (px + lx + bx - this.cam.x) * k; this.cam.y += (py - 26 + ly + by - this.cam.y) * k; this.shakeT = Math.max(0, this.shakeT - dt * 22); const q = this.shakeT; cam.setZoom(z * this.Q); cam.centerOn(this.cam.x + rand(-q, q), this.cam.y + rand(-q, q));
    for (const w of this.walls) { const hide = w.py > py - 4 && w.py < py + 150 && Math.abs(w.px - px) < 90, a = hide ? .28 : 1; if (w.s.alpha !== a) w.s.alpha = Math.abs(a - w.s.alpha) < .03 ? a : w.s.alpha + (a - w.s.alpha) * Math.min(1, dt * 10); }
    this.drawHero(p, t, px, py); if (Net.on && Net.mate.here) { const q = Net.mate; this.drawHero(q, t, ...iso(q.x, q.y)); } const g0 = this.gfx0.clear(), g1 = this.gfx1.clear();
    for (const e of this.ents) { this.place(e); if (!(e.s.visible = this.onScreen(e, 220)) || e.d.urn) continue; const w = Math.sin(e.walk), m = e.moving ? 1 : 0, wind = e.state === 'wind' ? 1 - clamp(e.t / e.d.wind, 0, 1) : 0, big = e.d.r > .5, S = e.sc, fl = e.k === 'wraith' ? Math.sin(t * 3 + e.walk) * 5 - 6 : 0;
      e.in.setScale(S * e.dir * (big ? -1 : 1), S * (1 + (m ? 0 : Math.sin(t * 2.4 + e.walk) * .015) - (e.k === 'craw' ? wind * .25 : 0))); e.in.y = e.foot + (m ? -Math.abs(w) * (big ? 4 : 5) : 0) - (big ? wind * 12 : 0) + (e.rise ? e.rise * 50 : 0) + fl; e.in.rotation = e.dir * (m ? w * .04 : 0) + e.dir * (e.state === 'lunge' ? .3 : wind * -.1); e.s.alpha = e.rise ? 1 - e.rise : 1;
      if (e.ll) { e.ll.rotation = m * w * .35; e.lr.rotation = -m * w * .35; } if (e.a) e.a.rotation = e.k === 'skel' ? (wind ? -wind * 1.5 : e.state === 'rest' && e.t > e.d.rest - .2 ? 1.5 : .5) : wind * -.3;
      const tint = e.flash > 0 ? -1 : e.freeze > 0 ? 0x7fd0ff : e.slow > 0 ? 0xa8dcff : e.psn > 0 ? 0xc0f090 : (e.d.boss && e.rage) || e.champ ? 0xffb8a0 : 0xffffff; if (tint !== e.tint) { e.tint = tint; for (const s of e.in.list) this.paint(s, tint); }
      if (!e.d.boss && e.hp < e.max) { const W = big ? 64 : 42, Y = e.py + e.foot - (big ? 118 : 62); g1.fillStyle(0x07080c, 1).fillRect(e.px - W / 2 - 2, Y - 2, W + 4, 8).fillStyle(0xd8332a, 1).fillRect(e.px - W / 2, Y, W * clamp(e.hp / e.max, 0, 1), 4); } }
    for (const a of this.allies) { this.place(a); const w = Math.sin(a.walk), m = a.moving ? 1 : 0, l = a.in.list; a.in.setScale(.6 * a.dir, .6).setY(a.foot - m * Math.abs(w) * 5); l[0].rotation = m * w * .35; l[1].rotation = -m * w * .35; l[2].rotation = a.sw > 0 ? 1.4 : .4; }
    for (const s of this.shots) { const [x, y] = iso(s.x, s.y); s.s.setPosition(x, y - 28).setDepth(y); if (s.spin) s.s.rotation += s.spin * pz; }
    for (const l of this.lobs) { const u = l.t / l.T, [x, y] = iso(l.x0 + (l.x - l.x0) * u, l.y0 + (l.y - l.y0) * u), h = Math.sin(u * 3.14) * 90 + 28 * (1 - u); if (l.spin) l.s.rotation += l.spin * pz; else if (l.px !== undefined) l.s.rotation = Math.atan2(y - h - l.py, x - l.px); l.px = x; l.py = y - h; l.s.setPosition(x, y - h).setDepth(y + 20); }
    for (const o of this.items) o.s.setPosition(o.px, o.py - 20 - Math.sin(t * 3 + o.x) * 3).setDepth(o.py);
    for (const f of this.fx.slice()) { f.t += pz; if (f.t >= f.life) { this.fx.splice(this.fx.indexOf(f), 1); continue; } f.draw(f.ground ? g0 : g1, f.t / f.life); }
    for (const c of this.clouds) { const [x, y] = iso(c.x, c.y), a = Math.min(1, c.t), n = 6; for (let i = 0; i < n; i++) { const u = i * 2.4 + c.ph, r = c.r * 60 * Math.sqrt(i / n); g1.fillStyle(i % 2 ? 0x6fbf3a : 0x3f8a2c, .22 * a); g1.fillCircle(x + Math.cos(u + t * .4) * r, y - 12 + Math.sin(u + t * .4) * r / 2, c.r * 21 + Math.sin(t * 2 + i) * 5); } }
    const beam = (x, y, c, h = 190) => { g1.fillStyle(c, .16); g1.fillRect(x - 9, y - h - 20, 18, h); g1.fillStyle(c, .7); g1.fillRect(x - 2, y - h - 20, 4, h - 5); }; for (const o of this.items) if (!o.heart) beam(o.px, o.py, hex(o.set)); if (this.chest && !this.chest.done) beam(this.chest.px, this.chest.py - 20, 0xffd968, 230);
    for (const d of this.map.doors) if (this.doorsOpen) d.s.setAlpha(.5 + Math.sin(t * 3 + d.x) * .12);
    if (p.guard > 0 && p.dead <= 0) { g1.lineStyle(4, 0xffd968, .5 + .3 * Math.sin(t * 12)); g1.strokeEllipse(px, py - 30, 84, 112); g1.fillStyle(0xffd968, .1); g1.fillEllipse(px, py - 30, 84, 112); } this.pointer(g1, px, py); if (Net.on) this.drawMate(g1);
    for (const o of this.nums) if (o.t > 0) { o.t -= pz; const v = .8 - o.t, sc = o.z * (v < .08 ? 1.35 - v * 4.4 : 1), n = o.c.length, al = Math.min(1, o.t * 4); for (let i = 0; i < n; i++) o.d[i].setPosition(o.x + (i - (n - 1) / 2) * 17 * sc, o.y - v * 46).setScale(sc).setAlpha(al); if (o.t <= 0) o.d.forEach(s => s.setVisible(false)); }
    for (const o of this.words) if (o.t > 0) { o.t -= pz; o.s.setPosition(o.x, o.y - (.95 - o.t) * 40).setAlpha(Math.min(1, o.t * 4)).setScale(o.z); if (o.t <= 0) o.s.setVisible(false); }
    for (const o of this.pool) if (o.t > 0) { o.t -= pz; o.vy += 420 * pz; o.x += o.vx * pz; o.y += o.vy * pz; o.s.setPosition(o.x, o.y).setAlpha(Math.max(0, o.t / o.life)); if (o.t <= 0) o.s.setVisible(false); }
    this.drawDark(t, pz, px, py, z); UI.frame(this);
  }
  pointer(g, px, py) { // a small arrow towards the last enemies, the chest or the doors when they are out of sight
    if (this.p.dead > 0) return; let T_ = []; if (!this.cleared) { const l = this.ents.filter(e => !e.d.urn); if (l.length <= 4 && !this.waves.length) T_ = l.map(e => [e.px, e.py, 0xff5a4a]); } else if (this.chest && !this.chest.done) T_ = [[this.chest.px, this.chest.py, 0xffd968]]; else if (this.doorsOpen) T_ = this.map.doors.map(d => [d.px, d.py, hex(d.I.c)]);
    for (const [x, y, c] of T_) { if (this.onScreen({ px: x, py: y }, -50)) continue; const a = Math.atan2(y - py, x - px), u = px + Math.cos(a) * 110, v = py - 26 + Math.sin(a) * 80; g.fillStyle(c, .9); g.fillTriangle(u + Math.cos(a) * 16, v + Math.sin(a) * 16, u + Math.cos(a + 2.4) * 11, v + Math.sin(a + 2.4) * 11, u + Math.cos(a - 2.4) * 11, v + Math.sin(a - 2.4) * 11); }
  }
  paint(s, tint) { if (tint < 0) s.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL); else s.setTint(tint).setTintMode(Phaser.TintModes.MULTIPLY); }
  drawMate(g) { const p = this.p, q = Net.mate; if (!q.here) return; const [x, y] = iso(q.x, q.y); g.fillStyle(0x07080c, 1).fillRect(x - 24, y - 108, 48, 8).fillStyle(0x1fd68a, 1).fillRect(x - 22, y - 106, 44 * clamp(q.hp / q.mhp, 0, 1), 4); if (q.guard) { g.lineStyle(4, 0xffd968, .6); g.strokeEllipse(x, y - 30, 84, 112); }
    for (const [o, k] of [[p, p.revive], [q, q.dead > 0 && hyp(q.x - p.x, q.y - p.y) < 1.4 ? (q.up = (q.up || 0) + .016 / 2.5) : (q.up = 0)]]) if (o.dead > 0) { const [u, v] = iso(o.x, o.y); g.lineStyle(3, 0xffd968, .5); g.strokeEllipse(u, v, 1.4 * 135, 1.4 * 68); if (k > 0) { g.lineStyle(8, 0xffd968, 1); g.beginPath(); g.arc(u, v - 70, 20, -1.57, -1.57 + 6.283 * Math.min(1, k)); g.strokePath(); } }
    if (!this.onScreen({ px: x, py: y }, -40)) { const [a, b] = iso(p.x, p.y), w = Math.atan2(y - b, x - a), u = a + Math.cos(w) * 130, v = b - 26 + Math.sin(w) * 95; g.fillStyle(0x1fd68a, 1); g.fillTriangle(u + Math.cos(w) * 16, v + Math.sin(w) * 16, u + Math.cos(w + 2.4) * 12, v + Math.sin(w + 2.4) * 12, u + Math.cos(w - 2.4) * 12, v + Math.sin(w - 2.4) * 12); } }
  drawHero(p, t, px, py) {
    const main = p.mate ? p.main : Pack.slots.main, sa = scrAng(p.aim), back = Math.sin(sa) < -.35, dir = Math.cos(sa) >= 0 ? 1 : -1, w = Math.sin(p.walk), m = p.moving && p.dead <= 0 ? 1 : 0; p.s.setPosition(px, py - 20).setDepth(py).setAlpha(p.inv > .3 && Math.sin(t * 40) > 0 ? .55 : 1); p.s.rotation = p.dead > 0 ? 1.45 : 0; p.body.setScale(.62 * dir, .62 * (m ? 1 : 1 + Math.sin(t * 2.2) * .012)).setY(-18 - m * Math.abs(w) * 4);
    p.front.visible = p.cape.visible = !back; p.back.visible = back; p.legL.rotation = m * w * .35; p.legR.rotation = -m * w * .35; p.cape.rotation = m * (.1 + w * .05) + Math.sin(t * 1.7) * .02; const f = p.flash > 0 ? -1 : 0xffffff; if (f !== p.tint) { p.tint = f; for (const s of p.body.list) this.paint(s, f); }
    const show = (im, it, ic, sc) => { const d = WEAPONS[it.k], [hx, hy, s] = d.hold, I = ICONS[ic]; im.setTexture('i-' + ic).setOrigin((hx + 4) / (I.w * 100 + 8), (hy + 4) / (I.h * 100 + 8)).setScale(s / .6 * sc); };
    p.weap.visible = !!main; if (main) { const ic = Pack.icon(main), kind = WEAPONS[main.k].kind; if (p.weapK !== ic) { p.weapK = ic; show(p.weap, main, ic, 1); } const sw = p.swing > 0 ? 1 - p.swing / p.swingMax : -1; let rot, out = 20; if (WEAPONS[main.k].aimed) rot = main.k === 'bow' ? sa : sa + 1.57; else if (kind === 'arc' && main.k !== 'shield') { rot = sw >= 0 ? sa + 1.57 + p.side * (1.9 - 3.8 * sw) : dir * .55; } else if (kind === 'line') { rot = sa + 1.57; out = 16 + (sw >= 0 ? 24 * Math.sin(sw * 3.14) : 0); } else { rot = dir * .15; if (sw >= 0) out = 20 + 9 * Math.sin(sw * 3.14); }
      p.weap.setPosition(Math.cos(sa) * out + dir * 8, -24 + Math.sin(sa) * out * .6).setRotation(rot); if (p.behind !== back) { p.behind = back; p.s.moveTo(p.weap, back ? 1 : 2); } }
    // the other weapons hover around the hero and lunge when they attack
    const rest = p.dead > 0 ? [] : (p.mate ? p.war : Pack.war).filter(i => WEAPONS[i.k] && i !== main); while (p.floats.length < rest.length) p.floats.push(this.add.image(0, 0, 'i-sword')); p.floats.forEach((s, i) => { const it = rest[i]; if (!(s.visible = !!it)) return; const ic = Pack.icon(it); if (s.k !== ic) { s.k = ic; s.setTexture('i-' + ic).setOrigin(.5).setScale(.2 / .6 * (ICONS[ic].w > 1 && ICONS[ic].h > 1 ? .8 : 1)); } const n = rest.length, a = sa + Math.PI + (i - (n - 1) / 2) * Math.min(.62, 4.6 / n), L = it.sw > 0 ? Math.sin(it.sw / .2 * 3.14) : 0, x = Math.cos(a) * 64 * (1 - L) + Math.cos(sa) * 46 * L, y = Math.sin(a) * 30 * (1 - L) + Math.sin(sa) * 30 * L; s.setPosition(px + x, py - 46 + y + Math.sin(t * 2.6 + i) * 3).setDepth(py + y + 1).setRotation(L ? sa + 1.57 : Math.sin(t * 1.5 + i) * .15 + .3).setAlpha(.95); });
    const h = p.light; h.px = px; h.py = py;
  }
  drawDark(t, dt, px, py, z) { // darkness with holes cut by the lights, drawn small and stretched
    const c = this.dctx, D = 8, W = Math.ceil(innerWidth / D), Hh = Math.ceil(innerHeight / D); if (this.dark.width !== W || this.dark.height !== Hh) { this.dark.width = W; this.dark.height = Hh; }
    if (!this.hole) { const h = this.hole = document.createElement('canvas'); h.width = h.height = 64; const g = h.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(.5, 'rgba(0,0,0,.72)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
    c.globalCompositeOperation = 'copy'; c.globalAlpha = 1; c.fillStyle = 'rgba(5,5,12,.78)'; c.fillRect(0, 0, W, Hh); c.globalCompositeOperation = 'destination-out'; const cut = (x, y, r, a = 1) => { c.globalAlpha = a; r = r * 1.15 * z / D; x = ((x - this.cam.x) * z + innerWidth / 2) / D; y = ((y - 30 - this.cam.y) * z + innerHeight / 2) / D; c.drawImage(this.hole, x - r, y - r * .72, r * 2, r * 1.44); };
    for (const l of this.glows.slice()) { if (l.life) { l.life -= dt; if (l.life <= 0) { this.unglow(l); continue; } l.r = l.r0 * (.6 + .4 * l.life / l.max); } if (!this.onScreen(l, l.r * 1.2)) continue; if (l.flame) l.flame.setScale(l.fs * (1 + Math.sin(t * 11 + l.ph) * .07), l.fs * (1 + Math.sin(t * 8 + l.ph) * .12)); cut(l.px, l.py, l.r * (1 + Math.sin(t * 9 + l.ph) * .025), l.life ? l.life / l.max : 1); }
    for (const s of this.shots) if (s.foe) { const [u, v] = iso(s.x, s.y); cut(u, v + 2, 75); }
  }
  benchBoss() { const r = this.run; r.floor = 2; r.room = 5; r.depth = 16; ['bow', 'dagger', 'wand', 'orb', 'shield', 'axe', 'flask', 'mace'].forEach(k => { const i = makeItem(k, 5); i.evo = true; Pack.add(i); }); UI.first = false; r.hp = 1e9; this.p.hp = 1e9; this.enter('boss'); UI.resume(); } // used to measure speed
}
