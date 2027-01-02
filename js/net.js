// Playing together, for two. Each player runs their own knight, weapons, chest and embers.
// The host also runs the monsters; the guest sees them, and sends back the damage it deals.
// Everything travels as one small state object, about 20 times a second, so a lost message does no harm:
// things that must arrive (hits, enemy attacks, abilities) stay in a list until the other side says it has them.
const COOP = { hp: 1.7, mobs: 1.25, raise: 2.5 }; // monsters against two: health, how many, and seconds to raise a fallen friend
const W_KEYS = Object.keys(WEAPONS), M_KEYS = Object.keys(MOBS), M_ST = ['spawn', 'move', 'rest', 'stun', 'wind', 'leap'], B_KEYS = ['fan', 'lanes', 'rain', 'ring', 'slam', 'call', 'blink', 'rows', 'spiral', 'charge', 'cross'];
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, num = (v, d = 0) => Number.isFinite(v) ? v : d;

// The line between the two pages. On claude.ai it is the artifact's own room. Everywhere else one player makes a room and gives the other its code:
// PeerJS (lib/peerjs.min.js) uses the code only to introduce the two browsers, then they talk to each other directly.
const PAGE = 'https://shimmy2.github.io/EmberThorn/', LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE = new RegExp(`^[${LETTERS}]{5}$`);
const Wire = {
  get byCode() { return !window.claude?.use && !/[?&]local/.test(location.search); },
  asked() { const c = location.hash.slice(1).toUpperCase(); return this.byCode && CODE.test(c) ? c : ''; }, // the page was opened from a friend's link
  tidy: s => s.toUpperCase().replace(/[^A-Z0-9]/g, ''),
  lib() { return this.got ||= window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = ok; s.onerror = () => { this.got = null; no({ type: 'network' }); }; document.head.append(s); }); },
  // opens a room (no code given) or goes into one. Gives back the same small set of functions as open(), or throws { type }
  async room(code) {
    await this.lib(); const host = !code, mine = {}, id = 'emberthorn-3d-', opt = window.PEER || {}; let peer, line = null, them = null, last = -1, over = false, n = 0;
    const up = name => new Promise((ok, no) => { const p = peer = name ? new Peer(name, opt) : new Peer(opt), t = setTimeout(() => no({ type: 'network' }), 15000); p.on('open', () => { clearTimeout(t); ok(); }); p.on('error', e => { clearTimeout(t); no(e); }); p.on('disconnected', () => { if (!over && !p.destroyed) setTimeout(() => { if (!over && !p.destroyed && p.disconnected) p.reconnect(); }, 1500); }); });
    const use = c => { line = c; last = -1; them = null; c.on('data', d => { if (c !== line || typeof d !== 'string' || d.length > 20000) return; try { const [k, s] = JSON.parse(d); if (k > last && s && typeof s === 'object') { last = k; them = { id: c.peer, s, at: Date.now() }; } } catch {} }); const bye = () => { if (c === line) line = them = null; }; c.on('close', bye); c.on('error', bye); };
    try {
      if (host) for (let i = 0; ; i++) { code = this.mine || Array.from({ length: 5 }, () => pickFrom([...LETTERS])).join(''); try { await up(id + code); this.mine = code; break; } catch (e) { peer.destroy(); this.mine = null; if (e.type !== 'unavailable-id' || i > 4) throw e; } }
      else await up();
      if (host) peer.on('connection', c => c.on('open', () => { if (line?.open) return c.close(); use(c); }));
      else await new Promise((ok, no) => { const c = peer.connect(id + code, { reliable: false, serialization: 'raw' }), t = setTimeout(() => no({ type: 'blocked' }), 20000); c.on('open', () => { clearTimeout(t); use(c); ok(); }); peer.on('error', e => { clearTimeout(t); no(e); }); });
    } catch (e) { over = true; peer?.destroy(); throw e; }
    return { code, far: id + code, set(o) { for (const k in o) o[k] === null ? delete mine[k] : mine[k] = o[k]; if (line?.open) try { line.send(JSON.stringify([++n, mine])); } catch {} }, peers: () => them ? [them] : [], me: () => peer.id, close() { over = true; setTimeout(() => peer.destroy(), 600); } };
  },
  async open() {
    if (this.t) return this.t; let room = null;
    if (window.claude?.use) room = await Promise.race([claude.use('room'), new Promise(r => setTimeout(r, 15000, null))]).catch(() => null);
    if (room) { let dead = false; room.onPeers(() => {}, () => { dead = true; this.t = null; }); for (let i = 0; i < 60 && !dead && !room.connected(); i++) await new Promise(r => setTimeout(r, 100)); if (dead || !room.connected()) return null; return this.t = { set: o => { room.presence(o).catch(() => {}); }, peers: () => room.peers().filter(p => p.kind === 'viewer' && !p.sameTab).map(p => ({ id: p.peer, s: p.presence, at: p.updatedAt })), me: () => room.peers().find(p => p.sameTab)?.peer }; }
    if (!/[?&]local/.test(location.search)) return null;
    const ch = new BroadcastChannel('emberthorn3d'), id = Math.random().toString(36).slice(2), P = {}, mine = {}; ch.onmessage = e => { P[e.data.id] = { id: e.data.id, s: e.data.s, at: Date.now() }; };
    return this.t = { set: o => { for (const k in o) o[k] === null ? delete mine[k] : mine[k] = o[k]; ch.postMessage({ id, s: JSON.parse(JSON.stringify(mine)) }); }, peers: () => Object.values(P).filter(p => Date.now() - p.at < 4000), me: () => id };
  },
};

const Net = {
  on: false, guest: false, mate: null, out: [], seq: 0, got: 0, dmgs: new Map(), next: 0,
  get host() { return this.on && !this.guest; },
  // ---- meeting
  async lobby() { this.stop(); return this.wait(await Wire.open()); },
  // by code: nothing for a new room, or the code of a friend's. The answer is the code; no answer: you went back meanwhile
  async code(c) { this.stop(); const k = this.try_ = {}; let t; try { t = await Wire.room(c); } catch (e) { if (k === this.try_) throw e; return; } if (k !== this.try_) return void t.close(); this.wait(t); if (c) this.join(t.far); else this.open(); return t.code; },
  wait(t) { this.t = t; if (!t) return false; this.role = 'idle'; this.say(); clearInterval(this.iv); this.iv = setInterval(() => this.meet(), 250); return true; },
  say() { this.t?.set({ game: 'emberthorn3d', role: this.role, of: this.of || null }); },
  open() { this.role = 'host'; this.of = null; this.say(); }, join(id) { this.miss = 0; this.role = 'guest'; this.of = id; this.say(); },
  others() { return this.t ? this.t.peers().filter(p => p.s?.game === 'emberthorn3d') : []; },
  meet() {
    if (!this.t || this.on) return; this.say(); const me = this.t.me(), all = this.others();
    if (this.role === 'host') { const g = all.find(p => p.s.role === 'guest' && p.s.of === me); if (g) return this.begin(g.id, false); }
    if (this.role === 'guest') { const h = all.find(p => p.id === this.of); if (this.t.code) { if (!h) { if (++this.miss > 40) return UI.rooms('The room is closed.'); } else this.miss = 0; } else if (!h || h.s.role !== 'host') { this.role = 'idle'; this.of = null; } if (h?.s.role === 'host' && h.s.of === me && h.s.run) return this.begin(h.id, true); }
    UI.lobby(all);
  },
  begin(id, guest) {
    clearInterval(this.iv); Object.assign(this, { on: true, guest, role: guest ? 'guest' : 'host', of: id, out: [], got: 0, seq: 0, next: 0, lastAt: Date.now(), quiet: false, moving: false, seen: null }); this.dmgs.clear();
    const old = this.rig, rig = this.rig = old || new Rig('knight', .62, ['low', 'up']); rig.mesh.material.color.set('#8fb4ff'); rig.U.uRim.value.set('#58a0ff').multiplyScalar(.6); rig.root.visible = false;
    this.mate = { mate: true, x: 0, z: 0, y: 0, vx: 0, vz: 0, tx: 0, tz: 0, face: 0, st: 'free', t: 0, hp: 1, max: 1, atk: .4, combo: 0, buff: 0, flash: 0, mvx: 0, mvz: 0, drink: 0, guard: 0, dcd: 0, inv: 0, rn: -1, here: false, door: -1, rev: 0, war: [], sig: '', main: null }; this.mate.own = { p: this.mate, cur: { x: 0, z: 0 }, rig, floats: new Map(), held: null, turn: null, cast: null, M: 1, aim: null };
    clearInterval(this.iv2); let last = Date.now(); this.iv2 = setInterval(() => { const now = Date.now(), gone = (now - last) / 1000; last = now; if (document.hidden && this.on) { for (let t = Math.min(gone, 1.2); t > 0 && !A.hush; t -= .03) A.step(.03); this.tick(1); } }, 250); // the game goes on when your window is hidden
    Sound.play('gate'); if (guest) Run.rn = -1; else { Run.home(); UI.show(null); UI.banner('The Hearth'); } UI.toast('Your friend is here. Walk to the same gate to begin.');
  },
  stop() { this.try_ = null; clearInterval(this.iv); clearInterval(this.iv2); if (this.t) this.t.set({ role: 'idle', of: null, run: null, me: null, mobs: null, war: null, ev: null, ack: null, c: null, n: null, t: null }); this.t?.close?.(); if (this.mate) A.mateOut(); this.on = this.guest = false; this.role = 'idle'; this.of = null; this.mate = null; this.t = null; this.out = []; this.dmgs.clear(); },
  // the friend is gone: you go on alone, and the monsters are yours now
  lost() {
    const was = this.guest, p = A.p; this.stop(); UI.toast('Your friend left. You go on alone.'); if (was) { for (const m of A.mobs) if (m.far) { m.far = false; m.psn = m.burn = m.psnD = m.burnD = 0; if (m.st !== 'dead' && m.st !== 'wind' && m.st !== 'leap') { m.st = 'rest'; m.t = 1; } } Run.queue = []; Run.wait = 1; }
    if (A.mode === 'end') return; if (p?.st === 'dead') A.later(.8, () => Run.fell()); if (Run.rn < 0) UI.home();
  },

  // ---- things that must arrive. ev: from the host to the guest; act: both ways
  ev(...a) { if (this.host) this.out.push([++this.seq, Run.rn, ...a]); }, act(...a) { if (this.on && !A.ghost) this.out.push([++this.seq, Run.rn, ...a]); },
  // damage for a monster of the host, added up until the next message
  hit(m, h) { const d = this.dmgs.get(m.id) || [m.id, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; d[1] += h.dmg || 0; d[2] += h.kx || 0; d[3] += h.kz || 0; d[4] = Math.max(d[4], h.burn || 0); d[5] += h.psn || 0; d[6] = Math.max(d[6], h.cap || 0); d[7] = Math.max(d[7], h.ice || 0); d[8] = Math.max(d[8], h.freeze || 0); d[9] = Math.max(d[9], h.stun || 0); d[10] = Math.max(d[10], h.toss || 0); d[11] |= (h.cut ? 1 : 0) | (h.jolt ? 2 : 0); this.dmgs.set(m.id, d); },

  // ---- 20 times a second
  tick(dt) {
    if (!this.on) return; this.read(); if (!this.on || (this.next -= dt) > 0) return; this.next = .05; const p = A.p, r = Run.r; if (!p) return;
    if (this.dmgs.size && this.out.length < 8) { this.out.push([++this.seq, Run.rn, 'd', [...this.dmgs.values()].slice(0, 30).map(d => d.map((v, i) => i ? r1(v) : v))]); this.dmgs.clear(); }
    const ev = [], s = { role: this.role, of: this.of, ack: this.got, t: this.beat = (this.beat || 0) + 1, ev, me: [Run.rn, r2(p.x), r2(p.z), r2(A.cur.x), r2(A.cur.z), r2(p.mvx), r2(p.mvz), Math.ceil(p.hp), Math.round(A.maxHp), p.st === 'dead' ? 1 : 0, p.door ?? -1, r2(p.rev || 0)], war: Pack.war.filter(i => Pack.isWeapon(i)).map(i => [W_KEYS.indexOf(i.k), i.evo ? 1 : 0, (i.fx.reach ? 1 : 0) | (i.fx.multi ? 2 : 0) | (i.fx.haste ? 4 : 0) | (i.fx.pierce ? 8 : 0) | (i === A.inHand() ? 16 : 0)]) };
    if (!this.guest) {
      s.run = r ? { rn: Run.rn, floor: r.floor, long: r.long ? 1 : 0, room: r.room, type: r.type, next: r.next, li: r.li, flip: r.flip ? 1 : 0, gates: (r.gates || []).map(d => [d.side === 'W' ? 1 : 0, d.i, d.j]), chest: r.chest || null } : { rn: Run.rn, hub: 1 }; s.c = ['chest', 'doors', 'won'].includes(Run.state) ? 1 : 0; s.n = Run.queue.reduce((n, q) => n + q.length, 0);
      s.mobs = A.mobs.filter(m => m.st !== 'dead' && !m.home).slice(0, 45).map(m => [m.id, M_KEYS.indexOf(m.k), r1(m.x), r1(m.z), Math.max(1, Math.round(m.hp / m.max * 1000)), M_ST.indexOf(m.st), (m.champ ? 1 : 0) | (m.rage ? 2 : 0) | (m.ice > 0 ? 4 : 0) | (m.psn > 0 ? 8 : 0) | (m.burn > 0 ? 16 : 0) | (m.mv ? 32 : 0), r1(angDiff(m.face, 0))]);
    }
    let size = JSON.stringify(s).length + 60; for (const e of this.out) { size += JSON.stringify(e).length + 1; if (size > 3900 && ev.length) break; ev.push(e); } this.t.set(s); // one message may hold 4 KiB
  },
  read() {
    const o = this.t.peers().find(p => p.id === this.of), now = Date.now(); if (o && o.s !== this.seen) { this.seen = o.s; this.lastAt = now; try { this.take(o.s); } catch (e) { console.error(e); } if (!this.on) return; }
    const gap = now - this.lastAt; this.quiet = gap > 1500; if ((!o && gap > 2500) || gap > 20000) this.lost();
  },
  // what the other side says is never trusted: numbers are checked, names must be known
  cleanRun(q) { const ok = k => SETS[k] || DOORS[k], int = (v, a, b) => clamp(num(v) | 0, a, b), xz = a => Array.isArray(a) ? [clamp(num(a[0]), -40, 40), clamp(num(a[1]), -40, 40)] : null; return { floor: int(q.floor, 0, FLOORS.length - 1), long: !!q.long, room: int(q.room, 1, 12), type: ok(q.type) ? q.type : 'fire', next: (Array.isArray(q.next) ? q.next : []).filter(ok).slice(0, 3), li: int(q.li, 0, LAYOUTS.length - 1), flip: !!q.flip, gates: (Array.isArray(q.gates) ? q.gates : []).slice(0, 3).map(g => ({ side: g[0] ? 'W' : 'N', i: int(g[1], 0, 30), j: int(g[2], 0, 30) })), chest: xz(q.chest) }; },
  take(s) {
    const q = this.mate; if (!s || s.of !== this.t.me() || (s.role !== 'host' && s.role !== 'guest')) return s?.role === 'idle' ? this.lost() : undefined; const R = s.run && typeof s.run === 'object' ? s.run : null, rn = num(R?.rn, -1);
    if (this.guest && R && rn !== Run.rn && !this.moving) { this.moving = true; UI.fade(() => { this.moving = false; if (!this.on) return; if (R.hub) Run.home(rn); else Run.follow(this.cleanRun(R), rn); UI.show(null); if (R.hub) UI.banner('The Hearth'); }); }
    this.out = this.out.filter(e => e[0] > num(s.ack)); const a = Array.isArray(s.me) ? s.me.map(v => num(v)) : null;
    const sig = JSON.stringify(s.war || []); if (sig !== q.sig && Array.isArray(s.war)) { q.sig = sig; q.main = null; const old = q.war; q.war = s.war.slice(0, 30).filter(i => W_KEYS[i[0]]).map(i => { const k = W_KEYS[i[0]], it = old.find(o => o.k === k && o.evo === !!i[1]) || makeItem(k, 1); it.evo = !!i[1]; it.fx = { reach: !!(i[2] & 1), multi: !!(i[2] & 2), haste: !!(i[2] & 4), pierce: !!(i[2] & 8) }; if (i[2] & 16) q.main = it; return it; }); if (q.here) A.asMate(() => A.arm()); }
    if (a) { q.rn = a[0]; if (q.rn === Run.rn && Run.rn >= 0) { q.tx = clamp(a[1], -40, 40); q.tz = clamp(a[2], -40, 40); q.own.cur.x = a[3]; q.own.cur.z = a[4]; q.mvx = clamp(a[5], -1, 1); q.mvz = clamp(a[6], -1, 1); q.hp = a[7]; q.max = a[8] || 1; q.door = a[10]; q.rev = a[11]; if (!q.here) A.mateIn(); if (!!a[9] !== (q.st === 'dead')) A.mateFell(!!a[9]); } else if (q.here) A.mateOut(); }
    for (const e of Array.isArray(s.ev) ? s.ev : []) if (e[0] > this.got) { this.got = e[0]; if (e[1] === Run.rn) this.play(e[2], e.slice(3)); if (!this.on) return; }
    if (this.guest && R && rn === Run.rn && !R.hub && Array.isArray(s.mobs)) { this.sync(s.mobs); Run.queue = num(s.n) > 0 ? [{ length: num(s.n) }] : []; if (s.c === 1 && Run.state === 'fight') { Run.r.chest = this.cleanRun(R).chest; Run.cleared(); } }
  },
  // the guest's picture of the monsters
  sync(list) {
    const seen = new Set(); for (const e of list) { const [id, k, x, z, hp, st, fl, face] = e.map(v => num(v)); seen.add(id); let m = A.mobs.find(o => o.id === id && !o.home); if (!m) { if (!M_KEYS[k] || k === M_KEYS.indexOf('dummy') || Run.state !== 'fight') continue; m = A.spawn(M_KEYS[k], clamp(x, -40, 40), clamp(z, -40, 40)); m.id = id; m.far = true; m.psnD = m.burnD = 0; if (m.d.boss) { A.boss = m; UI.boss(m); } } if (m.st === 'dead') continue;
      m.sx = x; m.sz = z; m.sf = face; m.net = M_ST[st] || 'move'; m.hp = m.max * clamp(hp, 1, 1000) / 1000; if (fl & 1 && !m.champ) A.champion(m); if (fl & 4) m.ice = Math.max(m.ice, .25); m.psn = fl & 8 ? 1 : 0; m.burn = fl & 16 ? 1 : 0; m.mv = !!(fl & 32); }
    for (const m of [...A.mobs]) if (m.far && m.st !== 'dead' && !seen.has(m.id)) { m.own = 'mate'; A.kill(m, m.face + Math.PI, {}); }
  },
  play(k, a) {
    const n = i => num(a[i]), mob = () => A.mobs.find(o => o.id === a[0] && !o.home && o.st !== 'dead');
    // from either side: what the friend's knight does. Shown here, without damage
    if (k === 'o') return A.asMate(() => { const p = A.p; if (p.st === 'dead') return; const mv = [p.mvx, p.mvz]; p.st = 'free'; p.dcd = 0; p.mvx = Math.sin(n(0)); p.mvz = Math.cos(n(0)); A.dodge(); [p.mvx, p.mvz] = mv; });
    if (k === 'c') { const w = W_KEYS[a[0]]; if (!w) return; const q = this.mate, it = q.war.find(i => i.k === w) || makeItem(w, 1); return A.asMate(() => { if (q.st === 'dead') return; q.st = 'free'; A.perform(it, skillOf(it), n(1), { x: clamp(n(2), -40, 40), z: clamp(n(3), -40, 40) }, n(4)); }); }
    if (k === 's') return A.asMate(() => A.raise(n(0), n(1))); if (k === 'b') return A.asMate(() => A.bolt(n(0), n(1), 1.3, 0, {})); if (k === 'n') return A.asMate(() => A.nova()); if (k === 'z') { A.slow = .6; return; }
    if (k === 'h' && !this.guest) { if (A.mode === 'end' || Run.state === 'over' || Run.state === 'won') UI.home(); return; }
    if (k === 'd' && !this.guest) { for (const d of Array.isArray(a[0]) ? a[0] : []) { const v = d.map(x => num(x)), m = A.mobs.find(o => o.id === v[0] && !o.home); if (!m || !A.live(m)) continue; m.own = 'mate'; m.flash = Math.max(m.flash, .6); A.land(m, { dmg: clamp(v[1], 0, 99999), kx: clamp(v[2], -16, 16), kz: clamp(v[3], -16, 16), burn: v[4], psn: v[5], cap: v[6], ice: Math.min(v[7], 4), freeze: Math.min(v[8], 5), stun: Math.min(v[9], 3), toss: Math.min(v[10], 9), cut: v[11] & 1, jolt: v[11] & 2 }); if (m.hp <= 0) A.kill(m, Math.atan2(v[2], v[3]), {}); } return; }
    // from the host: what the monsters do
    if (!this.guest) return; if (k === 'f') return A.fall(n(0), n(1), n(2), n(3)); if (k === 'w') return A.cross(clamp(n(0), -40, 40), clamp(n(1), -40, 40), n(2), n(3), clamp(n(4), 1, 12)); const m = mob(); if (!m) return;
    if (k === 'a') { m.x = n(1); m.z = n(2); A.cancel(m); A.attack(m, { a: n(3), far: a.length > 4, x: n(4), z: n(5) }); } if (k === 'g' && m.d.boss && B_KEYS[a[1]]) { m.x = n(4); m.z = n(5); A.cancel(m); A.bossCast(m, B_KEYS[a[1]], !!a[2], n(3)); } if (k === 'v') A.volley(m, n(1), clamp(n(2), 1, 20), n(3)); if (k === 'r') A.enrage(m);
    if (k === 'x') { A.cancel(m); m.y = 0; m.st = 'rest'; m.t = .2; m.rig.act('Hit_A', .4); } if (k === 'k') { m.own = a[2] ? 'mate' : 'me'; A.kill(m, n(1), { it: m.lastIt }); }
  },
};

// The friend's knight in your game: it moves, strikes and casts with the same code as yours, only its blows do nothing
Object.assign(A, {
  asMate(f) { const q = Net.mate; if (!q?.here) return; if (this.ghost) return f(); const o = q.own, keep = {}; for (const k in o) { keep[k] = this[k]; this[k] = o[k]; } this.ghost = true; try { f(); } finally { for (const k in o) { o[k] = this[k]; this[k] = keep[k]; } this.ghost = false; } },
  mateIn() { const q = Net.mate; q.here = true; Object.assign(q, { x: q.tx, z: q.tz, y: 0, vx: 0, vz: 0, st: 'free', lock: null, ok: null, dcd: 0 }); q.own.turn = null; q.own.rig.root.visible = true; this.asMate(() => { const r = this.rig; r.free(); r.pivot.rotation.set(0, 0, 0); r.pivot.position.y = .62 * .62 / .55; this.arm(); }); },
  mateOut() { const q = Net.mate; if (!q) return; q.here = false; q.door = -1; q.st = 'free'; if (q.own.turn) View.drop(q.own.turn.d); if (q.ring) View.drop(q.ring); q.ring = q.own.turn = null; q.own.rig.root.visible = false; for (const [, f] of q.own.floats) f.g.removeFromParent(); q.own.floats.clear(); for (const s of this.shots) if (s.ghost) s.dead = true; this.shots = this.shots.filter(s => !s.ghost || this.hide(s)); this.lobs = this.lobs.filter(s => !s.ghost || this.hide(s)); for (const a of this.allies) if (a.ghost) { a.rig.gone(); a.dead = true; } this.allies = this.allies.filter(a => !a.dead); },
  mateFell(yes) { const q = Net.mate; if (q.ring) View.drop(q.ring); q.ring = null; q.y = 0; if (yes) { q.st = 'dead'; q.ring = View.decal(6, { x: q.tx, z: q.tz, r: 1.8, c: '#8ab8ff', k: 1.3 }); q.ring.o.mode = 'keep'; if (A.mode !== 'end') UI.toast('Your friend fell. Stand beside them to raise them.'); } else q.st = 'free'; this.asMate(() => { const r = this.rig; r.pivot.rotation.x = 0; r.free(); if (yes) { r.act('Death_A', 1.1); r.L.low.hold = r.L.up.hold = 1e9; } }); },
  mateStep(dt) {
    const q = Net.mate, p = this.p; if (q.here) { this.asMate(() => { q.atk -= dt; q.slow = Math.max(0, (q.slow || 0) - dt); if (q.st !== 'dead') this.hero(dt); this.turning(); this.packStep(dt); }); const gap = hyp(q.tx - q.x, q.tz - q.z); if (gap > 6) { q.x = q.tx; q.z = q.tz; } else if (q.st === 'free' || q.st === 'dead' || q.st === 'cast') { const k = 1 - Math.exp(-dt * 11); q.x = lerp(q.x, q.tx, k); q.z = lerp(q.z, q.tz, k); } if (Net.host) { if (Net.mapOf !== MAP.flow) { Net.mapOf = MAP.flow; Net.map = Object.create(MAP); Net.map.flow = new Int16Array(MAP.flow.length); Net.map.q = new Int32Array(MAP.flow.length); Net.map.from = -1; } Net.map.flood(q.x, q.z); } }
    if (p.st !== 'dead' || Run.state !== 'fight') return; if (q.here && q.st === 'dead') { if ((p.lost = (p.lost || 0) + dt) > 1.6 && this.mode !== 'end') UI.end(false); return; } p.lost = 0; p.rev = q.here && hyp(q.x - p.x, q.z - p.z) < 1.8 ? p.rev + dt / COOP.raise : Math.max(0, p.rev - dt); if (p.rev >= 1) this.rise(.5);
  },
  rise(f) { const p = this.p, r = this.rig; Object.assign(p, { st: 'free', hp: Math.round(this.maxHp * f), inv: 1.5, rev: 0, lost: 0, y: 0, lock: null }); if (p.ring) View.drop(p.ring); p.ring = null; r.free(); r.pivot.rotation.x = 0; View.decal(3, { x: p.x, z: p.z, r: 4, c: '#ffd968', k: 1.6, life: .5, mode: 'run' }); View.burst(p.x, .3, p.z, '#ffd968', 24, 4, { up: 6, k: 2.2 }); Sound.play('holy'); },
  // the monsters go for whoever is closer, and do not change their mind at every step
  foeOf(m) { const p = this.p, q = Net.mate; if (!Net.host || !q.here) return p; if (q.st === 'dead') return m.foe = p; if (p.st === 'dead') return m.foe = q; const a = hyp(p.x - m.x, p.z - m.z) - (m.foe === p ? 1.2 : 0), b = hyp(q.x - m.x, q.z - m.z) - (m.foe === q ? 1.2 : 0); return m.foe = b < a ? q : p; },
  // a monster of the host, in the guest's game. True when there is nothing more to do for it
  follow(m, dt) {
    const k = 1 - Math.exp(-dt * 13), gap = hyp(m.sx - m.x, m.sz - m.z); if (m.st !== 'leap') { if (gap > 3.5) { m.x = m.sx; m.z = m.sz; } else { m.x = lerp(m.x, m.sx, k); m.z = lerp(m.z, m.sz, k); } } if (Math.random() < dt * 5) { if (m.burn) View.burst(m.x, .9, m.z, '#ff7a28', 2, .8, { up: 2.5, g: -1, k: 2 }); if (m.psn) View.burst(m.x, .9, m.z, '#8ae03a', 2, .8, { up: 1.5, g: -1, k: 1.4 }); }
    if (m.st === 'wind' || m.st === 'leap') return false; if (m.net !== 'wind' && m.net !== 'leap' && m.st !== m.net) { if (m.net === 'stun') m.rig.act('Hit_A', .45); m.st = m.net; } else if (m.st === 'spawn' && m.net !== 'spawn') m.st = 'move'; if (m.st === 'spawn') return true;
    m.face += angDiff(m.sf, m.face) * Math.min(1, dt * 12); m.rig.base(m.mv ? (m.d.keep || m.like === 'brute' || m.d.boss ? 'Walking_A' : m.d.run) : 'Idle_Combat', (m.ice > 0 ? .5 : 1) * (m.d.big ? 1 : 1.25)); return true;
  },
});
