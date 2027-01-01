// Playing together, for two. Each player runs their own hero, weapons and loot.
// The host also runs the mobs; the guest sends back the damage it deals.
// Everything travels as one small state object, sent about 20 times a second, so a lost message does no harm:
// things that must arrive (hits, enemy attacks) stay in a list until the other side says it has them.
const MOB_KEYS = Object.keys(MOBS), WEAPON_KEYS = Object.keys(WEAPONS), SHOT_KEYS = ['p-fire', 'p-arrow', 'p-soul', 'p-thorn'], STATES = ['idle', 'wind', 'rest', 'lunge'], COLORS = Object.keys(GLOW);
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, num = (v, d = 0) => Number.isFinite(v) ? v : d;

// The line between the two pages: the artifact's own room, or two windows of one browser when tried out locally
const Wire = {
  async open() {
    if (this.t) return this.t; let room = null;
    if (window.claude?.use) room = await Promise.race([claude.use('room'), new Promise(r => setTimeout(r, 15000, null))]).catch(() => null);
    if (room) { let dead = false; room.onPeers(() => {}, () => { dead = true; this.t = null; }); for (let i = 0; i < 40 && !dead && !room.connected(); i++) await new Promise(r => setTimeout(r, 100)); if (dead || !room.connected()) return null; return this.t = { set: o => { room.presence(o).catch(() => {}); }, peers: () => room.peers().filter(p => p.kind === 'viewer' && !p.sameTab).map(p => ({ id: p.peer, s: p.presence, at: p.updatedAt })), me: () => room.peers().find(p => p.sameTab)?.peer }; }
    if (!/[?&]local/.test(location.search)) return null;
    const ch = new BroadcastChannel('emberthorn'), id = Math.random().toString(36).slice(2), P = {}, mine = {}; ch.onmessage = e => { P[e.data.id] = { id: e.data.id, s: e.data.s, at: Date.now() }; }; return this.t = { set: o => { for (const k in o) o[k] === null ? delete mine[k] : mine[k] = o[k]; ch.postMessage({ id, s: JSON.parse(JSON.stringify(mine)) }); }, peers: () => Object.values(P).filter(p => Date.now() - p.at < 4000), me: () => id };
  },
};

const Net = {
  on: false, guest: false, mate: null, out: [], seq: 0, got: 0, dmgs: new Map(), next: 0,
  get host() { return this.on && !this.guest; },
  // ---- meeting
  async lobby() { this.stop(); const t = this.t = await Wire.open(); if (!t) return false; this.role = 'idle'; this.say(); clearInterval(this.iv); this.iv = setInterval(() => this.meet(), 250); return true; },
  say(x = {}) { this.t?.set({ game: 'emberthorn', role: this.role, of: this.of || null, ...x }); },
  open() { this.role = 'host'; this.of = null; this.say(); }, join(id) { this.role = 'guest'; this.of = id; this.say(); },
  others() { return this.t ? this.t.peers().filter(p => p.s?.game === 'emberthorn') : []; },
  meet() { if (!this.t) return; if (!this.on) { this.say(); const me = this.t.me(), all = this.others(); if (this.role === 'host') { const g = all.find(p => p.s.role === 'guest' && p.s.of === me); if (g) return this.begin(g.id, false); } if (this.role === 'guest') { const h = all.find(p => p.id === this.of); if (!h || h.s.role !== 'host') { this.role = 'idle'; this.of = null; } else if (h.s.of === me && h.s.run) return this.begin(h.id, true, h.s.run); } UI.lobby(all); } },
  begin(id, guest, run) { clearInterval(this.iv); Object.assign(this, { on: true, guest, of: id, out: [], got: 0, seq: 0, next: 0, lastAt: Date.now(), quiet: false }); this.dmgs.clear(); this.mate = { x: 0, y: 0, tx: 0, ty: 0, aim: 0, hp: 1, mhp: 1, dead: 0, war: [], sig: '', door: -1, rn: -1, r: .28, mate: true, main: null, floats: [] }; clearInterval(this.iv2); this.iv2 = setInterval(() => { if (document.hidden) { world.update(); this.tick(0); } }, 250); world.newRun(run && this.cleanRun(run)); UI.begin(); },
  stop() { clearInterval(this.iv); clearInterval(this.iv2); if (this.t) this.t.set({ role: 'idle', of: null, run: null, me: null, mobs: null, ev: null, ack: null, c: null, n: null }); this.on = this.guest = false; this.role = 'idle'; this.of = null; this.mate = null; this.t = null; },
  lost() { const was = this.guest; this.stop(); this.out = []; this.dmgs.clear(); world.paused = world.busy; if (world.mateOut) world.mateOut(); UI.toast('Your friend left. You go on alone.'); if (UI.mode === 'end') UI.end(world.won); if (was) for (const e of world.ents) { e.state = 'rest'; e.t = 1; } if (world.p.dead > 0) world.p.dead = 1.5; if (!was && !world.ents.some(e => !e.d.urn) && !world.waves.length) world.clearRoom(); else if (was) world.waves = []; },
  cleanRun(q) { const t = q.type, ok = k => SETS[k] || DOORS[k]; return { id: num(q.id), rn: num(q.rn), floor: clamp(num(q.floor) | 0, 0, FLOORS.length - 1), room: clamp(num(q.room) | 0, 0, 9), depth: clamp(num(q.depth) | 0, 0, 40), type: ok(t) ? t : 'fire', next: (Array.isArray(q.next) ? q.next : []).filter(k => ok(k) || k === 'none').slice(0, 3), seed: clamp(num(q.seed, 1) | 0, 1, 2147483646), li: clamp(num(q.li) | 0, -1, LAYOUTS.length - 1) }; },

  // ---- things that must arrive
  ev(...a) { if (this.host) this.out.push([++this.seq, world.run.rn, ...a]); },
  cast(it) { if (this.on) this.out.push([++this.seq, world.run.rn, 'c', WEAPON_KEYS.indexOf(it.k), it.evo ? 1 : 0]); },
  hit(e, amt, kx, ky, s) { const d = this.dmgs.get(e.id) || [e.id, 0, 0, 0, 0, 0, 0, 0]; d[1] += amt; d[2] += kx; d[3] += ky; d[4] = Math.max(d[4], s.burn); d[5] += s.psn; d[6] = Math.max(d[6], s.slow); d[7] = Math.max(d[7], s.freeze); this.dmgs.set(e.id, d); },

  // ---- 20 times a second
  tick(dt) {
    if (!this.on) return; this.read(); if (!this.on || (this.next -= dt) > 0) return; this.next = .05; const w = world, p = w.p, r = w.run;
    if (this.dmgs.size && this.out.length < 8) { this.out.push([++this.seq, r.rn, 'd', [...this.dmgs.values()].map(d => d.map((v, i) => i === 1 ? Math.round(v) || 1 : i ? r1(v) : v))]); this.dmgs.clear(); }
    const ev = [];     const s = { role: this.guest ? 'guest' : 'host', of: this.of, ack: this.got, t: this.beat = (this.beat || 0) + 1, ev, me: [r2(p.x), r2(p.y), r2(p.aim), p.moving ? 1 : 0, Math.ceil(p.hp), Math.round(w.maxHp), p.dead > 0 ? 1 : 0, p.guard > 0 ? 1 : 0, p.door ?? -1, r.rn, p.dashT > 0 ? 1 : 0], war: Pack.war.filter(i => WEAPONS[i.k]).map(i => [WEAPON_KEYS.indexOf(i.k), i.evo ? 1 : 0, (i.fx.reach ? 1 : 0) | (i.fx.multi ? 2 : 0) | (i.fx.haste ? 4 : 0) | (i === Pack.slots.main ? 8 : 0)]) };
    if (!this.guest) { s.run = { id: r.id, rn: r.rn, floor: r.floor, room: r.room, depth: r.depth, type: r.type, next: r.next, seed: r.seed, li: r.li }; s.c = w.cleared ? 1 : 0; s.n = w.waves.length;
      s.mobs = w.ents.filter(e => !e.d.urn).slice(0, 45).map(e => [e.id, MOB_KEYS.indexOf(e.k), r1(e.x), r1(e.y), Math.max(1, Math.round(e.hp / e.max * 1000)), STATES.indexOf(e.state), (e.champ ? 1 : 0) | (e.rage ? 2 : 0) | (e.rise > 0 ? 4 : 0) | (e.freeze > 0 ? 8 : 0) | (e.slow > 0 ? 16 : 0) | (e.psn > 0 ? 32 : 0) | (e.moving ? 64 : 0) | (e.dir > 0 ? 128 : 0), ...(e.state === 'wind' || e.state === 'lunge' ? [r1(e.ta || 0)] : [])]); }
    let size = JSON.stringify(s).length + 40; for (const e of this.out) { size += JSON.stringify(e).length + 1; if (size > 3900 && ev.length) break; ev.push(e); } // one message may hold 4 KiB
    this.t.set(s);
  },
  read() {
    const o = this.t.peers().find(p => p.id === this.of), now = Date.now(); if (o && o.s !== this.seen) { this.seen = o.s; this.lastAt = now; try { this.take(o.s); } catch (e) { console.error(e); } if (!this.on) return; }
    const gap = now - this.lastAt; this.quiet = gap > 1500; if ((!o && gap > 2500) || gap > 20000) this.lost();
  },
  take(s) {
    const w = world, m = this.mate; if (!s || (s.role !== 'host' && s.role !== 'guest')) return s?.role === 'idle' && this.lastAt && this.lost(); if (this.guest && s.run) { const r = this.cleanRun(s.run); if (r.id !== w.run.id) { w.newRun(r); UI.begin(); } else if (r.rn !== w.run.rn) { UI.fade(() => {}); Object.assign(w.run, r); w.enter(r.type, true); } }
    this.out = this.out.filter(e => e[0] > num(s.ack)); const a = Array.isArray(s.me) ? s.me.map(v => num(v)) : null;
    if (a) { m.rn = a[9]; if (m.rn === w.run.rn) { m.tx = a[0]; m.ty = a[1]; if (!m.here) { m.here = true; m.x = a[0]; m.y = a[1]; } m.aim = a[2]; m.moving = !!a[3]; m.hp = a[4]; m.mhp = a[5] || 1; m.dead = a[6]; m.guard = a[7]; m.door = a[8]; } else { m.here = false; m.door = -1; } }
    const sig = JSON.stringify(s.war || []); if (sig !== m.sig && Array.isArray(s.war)) { m.sig = sig; m.main = null; m.war = s.war.slice(0, 30).filter(i => WEAPON_KEYS[i[0]]).map(i => { const it = makeItem(WEAPON_KEYS[i[0]], 1); it.evo = !!i[1]; it.fx = { reach: !!(i[2] & 1), multi: !!(i[2] & 2), haste: !!(i[2] & 4) }; if (i[2] & 8) m.main = it; return it; }); }
    if (this.guest && Array.isArray(s.mobs) && num(s.run?.rn) === w.run.rn) w.syncMobs(s.mobs, s.c === 1, num(s.n)); for (const e of Array.isArray(s.ev) ? s.ev : []) if (e[0] > this.got) { this.got = e[0]; if (e[1] === w.run.rn) this.play(e.slice(2)); }
  },
  play([k, ...a]) {
    const w = world, n = i => num(a[i]); if (k === 'c') { const it = this.mate.war.find(i => i.k === WEAPON_KEYS[a[0]]); return it && w.asMate(() => w.cast(it, true)); }
    if (k === 'd' && !this.guest) { for (const d of a[0] || []) { const e = w.ents.find(o => o.id === d[0]); if (!e) continue; e.awake = true; w.wakeNear(e); e.kx = clamp(e.kx + num(d[2]), -9, 9); e.ky = clamp(e.ky + num(d[3]), -9, 9); if (hyp(num(d[2]), num(d[3])) >= 3 && e.state === 'wind' && e.d.r < .5) { e.state = 'rest'; e.t = .35; } if (d[4]) { e.burn = 3; e.burnD = Math.max(e.burnD, num(d[4])); } if (d[5]) { e.psn = 4; e.psnD = e.psnD + num(d[5]); } if (d[6]) e.slow = 2; if (d[7]) w.freeze(e, num(d[7])); e.flash = .06; w.dot(e, Math.max(0, num(d[1]))); } return; }
    if (!this.guest) return; const e = w.ents.find(o => o.id === a[0]) || { x: 0, y: 0, d: MOBS.skel, hp: 0 };
    if (k === 'm') w.melee(e, n(1)); if (k === 's') w.slam(e, n(1), n(2), n(3), n(4), COLORS[a[5]] || 'fire'); if (k === 'w') w.warn(n(1), n(2), n(3), n(4), e.hp ? e : null, hex(COLORS[a[5]] || 'fire')); if (k === 'b') w.boom(n(1), n(2), n(3), n(4), e, n(5), hex(COLORS[a[6]] || 'fire')); if (k === 'v') w.volley(e, { k: SHOT_KEYS[a[1]] || 'p-fire', x: n(2), y: n(3), a: n(4), step: n(5), n: clamp(n(6), 1, 20), spd: n(7), dmg: n(8), life: n(9) });
  },
};
