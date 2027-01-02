// Most sounds are made on the fly; the ones named in js/takes.js are recordings.
const Sound = {
  ctx: null, out: null, muted: false, last: {}, takes: {}, was: {},
  gap: { hurt: .3, fire: .12, zap: .1, roar: .5, big: .12 }, // seconds before the same sound may play again, .05 for the rest
  start() {
    if (this.ctx) return this.ctx.resume();
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.ctx = new A(); this.out = c.createGain(); this.out.gain.value = .5; this.out.connect(c.destination);
    const n = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // a short stone room for the softer sounds
    const ir = c.createBuffer(2, c.sampleRate * .9 | 0, c.sampleRate); for (let k = 0; k < 2; k++) { const b = ir.getChannelData(k); let y = 0; for (let i = 0; i < b.length; i++) { y += ((Math.random() * 2 - 1) - y) * .35; b[i] = y * (1 - i / b.length) ** 4; } } const cv = c.createConvolver(), wet = c.createGain(); cv.buffer = ir; wet.gain.value = .35; this.room = c.createGain(); this.room.connect(this.out); this.room.connect(cv).connect(wet).connect(this.out);
    // the recordings of js/takes.js
    for (const k in TAKES) TAKES[k].forEach(([d, v], i) => { const s = atob(d), u = new Uint8Array(s.length); for (let q = 0; q < u.length; q++) u[q] = s.charCodeAt(q); c.decodeAudioData(u.buffer, b => { (this.takes[k] ||= [])[i] = [b, v]; }, () => {}); });
  },
  toggle() { this.muted = !this.muted; if (this.out) this.out.gain.value = this.muted ? 0 : .5; return this.muted; },
  tone(f0, f1, t, v, type = 'sine', at = 0) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), s = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), s + t); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0001, s + t); o.connect(g).connect(this.out); o.start(s); o.stop(s + t); },
  hiss(f0, f1, t, v, q = 1) { const c = this.ctx, b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), s = c.currentTime; b.buffer = this.noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, s); f.frequency.exponentialRampToValueAtTime(f1, s + t); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0001, s + t); b.connect(f).connect(g).connect(this.out); b.start(s, Math.random() * .5); b.stop(s + t); },
  // building blocks for sounds that feel like things: body (a dull knock), air (cloth, leather, a blade leaving its sheath), ring (metal)
  env(s, a, t, v) { const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v, s + a); g.gain.exponentialRampToValueAtTime(.0001, s + t); g.connect(this.room); return g; },
  body(f, t, v, at = 0) { const c = this.ctx, s = c.currentTime + at, o = c.createOscillator(); o.frequency.setValueAtTime(f * 1.8, s); o.frequency.exponentialRampToValueAtTime(f, s + .035); o.connect(this.env(s, .004, t, v)); o.start(s); o.stop(s + t); },
  air(f0, f1, a, t, v, q = 1, at = 0) { const c = this.ctx, s = c.currentTime + at, b = c.createBufferSource(), f = c.createBiquadFilter(); b.buffer = this.noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, s); f.frequency.exponentialRampToValueAtTime(f1, s + t); b.connect(f).connect(this.env(s, a, t, v)); b.start(s, Math.random() * .4); b.stop(s + t); },
  ring(f, t, v, at = 0) { const c = this.ctx, s = c.currentTime + at; [[1, 1, 1], [2.76, .6, .6], [5.4, .35, .35], [8.9, .2, .2]].forEach(([m, l, d]) => { const o = c.createOscillator(); o.frequency.value = f * m * (1 + (Math.random() - .5) * .01); o.connect(this.env(s, .003, t * d, v * l)); o.start(s); o.stop(s + t * d); }); },
  // taking a weapon in hand, by what it is made of
  equip(k) {
    const p = .96 + Math.random() * .08, m = { sword: 'blade', briar: 'blade', dagger: 'blade', axe: 'blade', scythe: 'blade', maul: 'heavy', mace: 'heavy', shield: 'heavy', crossbow: 'wood', bow: 'wood', staff: 'wood', spear: 'wood', wheel: 'wood' }[k];
    this.air(650 * p, 320, .012, .11, .5, .8); // leather
    if (m === 'blade') { this.body(120 * p, .14, .4); this.air(2600 * p, 6200, .07, .2, .2, 1.6, .03); this.ring(1180 * p, .5, .016, .13); }
    else if (m === 'heavy') { this.body(62 * p, .3, .5, .02); this.body(150 * p, .08, .35, .02); this.ring(390 * p, .4, .025, .03); }
    else if (m === 'wood') { this.body(210 * p, .07, .45); this.body(140 * p, .12, .5, .07); this.air(900 * p, 500, .003, .05, .5, 4, .07); }
    else { this.body(105 * p, .18, .45); this.air(500 * p, 1900, .09, .32, .22, 1.2, .03); }
  },
  // a monster falls: a deep knock, the crunch, loose bones, and a breath as it turns to ash. Quieter when many fall together
  shatter(big) {
    const now = this.ctx.currentTime; this.crowd = Math.max(0, (this.crowd || 0) - (now - (this.fell || 0)) * 5) + 1; this.fell = now; const v = .75 / Math.sqrt(this.crowd), p = (big ? .62 : 1) * (.88 + Math.random() * .24);
    this.body(74 * p, big ? .34 : .2, .75 * v); this.air(1500 * p, 380 * p, .002, .11, 1.1 * v, .8); this.air(3200 * p, 1600, .001, .035, .6 * v, 1.2);
    for (let i = 0, n = big ? 7 : 4; i < n; i++) { const at = .035 + i * .032 + Math.random() * .03, f = (700 + Math.random() * 1300) * p; this.air(f, f * .8, .001, .045, 1.3 * v * (1 - i / n * .7), 7, at); }
    this.air(500 * p, 2400, .1, .42, .13 * v, 1, .05);
  },
  // a recording, never the same take twice in a row, a little higher or lower each time
  take(n) {
    const l = (this.takes[n] || []).filter(Boolean); if (!l.length) return; let i = Math.random() * l.length | 0; if (l.length > 1 && i === this.was[n]) i = (i + 1) % l.length; this.was[n] = i;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = l[i][0]; s.playbackRate.value = .95 + Math.random() * .1; g.gain.value = l[i][1]; s.connect(g).connect(this.out); s.start();
  },
  play(n, k) {
    if (n === 'die' && k) n = 'big';
    if (!this.ctx || this.muted) return; const now = this.ctx.currentTime, id = A.ghost ? n + '~' : n; if (now - (this.last[id] || -1) < (this.gap[n] || .05)) return; this.last[id] = now; if (A.ghost) { const out = this.out, room = this.room; if (!this.soft) { const g = this.soft = this.ctx.createGain(); g.gain.value = .4; g.connect(out); const h = this.soft2 = this.ctx.createGain(); h.gain.value = .4; h.connect(room); } this.out = this.soft; this.room = this.soft2; try { this.voice(n, k); } finally { this.out = out; this.room = room; } } else this.voice(n, k);
  },
  voice(n, k) {
    if (TAKES[n]) return this.take(n);
    const t = (...a) => this.tone(...a), h = (...a) => this.hiss(...a);
    ({
      swing: () => h(900, 2600, .14, .25), shoot: () => { h(2500, 900, .1, .2); t(320, 160, .08, .08, 'triangle'); }, 
      die: () => this.shatter(), block: () => { t(900, 500, .2, .2, 'triangle'); t(1370, 900, .25, .1); },
      frost: () => { h(6000, 2500, .4, .18, 4); t(1900, 900, .35, .08); }, poison: () => { t(140, 320, .2, .15); h(800, 400, .35, .2); }, soul: () => { t(260, 520, .4, .12, 'triangle'); t(390, 780, .45, .08, 'sine', .05); },
      holy: () => { this.body(65, .4, .26); this.air(300, 1500, .25, .8, .13, .8); this.ring(290, 1, .012, .05); }, pick: () => this.equip(k), heart: () => t(420, 620, .14, .12), level: () => { this.body(88, .22, .3); this.air(600, 2400, .1, .34, .13, .9); this.ring(430, .7, .012, .04); }, 
      evolve: () => { this.air(250, 3000, .5, .75, .3, .9); this.body(52, .7, .7, .5); this.air(1800, 300, .005, .4, .45, .8, .5); this.ring(350, 1.1, .03, .5); }, chest: () => { this.body(150, .09, .45); this.body(95, .16, .5, .09); this.air(800, 480, .004, .06, .5, 4, .09); this.air(350, 1300, .15, .5, .14, .9, .12); }, ember: () => { h(150, 900, 1, .6); t(65, 130, 1, .3, 'sawtooth'); },
      slam: () => { t(110, 28, .5, .7); h(250, 60, .45, .7); }, heavy: () => { t(95, 24, .7, .9); h(1200, 50, .6, .8); t(50, 22, .8, .6, 'triangle', .02); }, veil: () => { h(300, 2600, .26, .3, 2); t(180, 420, .24, .07, 'triangle'); }, perfect: () => { [784, 1175, 1568].forEach((f, i) => t(f, f, .5, .1, 'sine', i * .03)); h(4000, 300, .5, .16, 3); }, warn: () => t(300, 240, .14, .05, 'triangle'), ready: () => t(880, 880, .12, .05, 'sine'), gate: () => { this.body(58, .22, .3); this.air(260, 150, .05, .3, .22, .8); }, enter: () => { this.body(70, .16, .17); this.air(420, 220, .04, .22, .08, .7); }, dash: () => h(500, 1800, .18, .22), urn: () => h(2200, 600, .18, .35),
    })[n]?.();
  },
};
