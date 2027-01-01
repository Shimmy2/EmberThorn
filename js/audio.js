// All sounds are made on the fly, there are no audio files.
const Sound = {
  ctx: null, out: null, muted: false, last: {},
  start() {
    if (this.ctx) return this.ctx.resume();
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.ctx = new A(); this.out = c.createGain(); this.out.gain.value = .5; this.out.connect(c.destination);
    const n = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // low crypt drone
    for (const [f, v] of [[55, .05], [55.6, .05], [82.5, .025], [110.4, .012]]) { const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.value = v; l.frequency.value = .05 + Math.random() * .08; lg.gain.value = v * .6; l.connect(lg).connect(g.gain); o.connect(g).connect(this.out); o.start(); l.start(); }
  },
  toggle() { this.muted = !this.muted; if (this.out) this.out.gain.value = this.muted ? 0 : .5; return this.muted; },
  tone(f0, f1, t, v, type = 'sine', at = 0) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), s = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), s + t); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0001, s + t); o.connect(g).connect(this.out); o.start(s); o.stop(s + t); },
  hiss(f0, f1, t, v, q = 1) { const c = this.ctx, b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), s = c.currentTime; b.buffer = this.noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, s); f.frequency.exponentialRampToValueAtTime(f1, s + t); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0001, s + t); b.connect(f).connect(g).connect(this.out); b.start(s, Math.random() * .5); b.stop(s + t); },
  play(n) {
    if (!this.ctx || this.muted) return; const now = this.ctx.currentTime; if (now - (this.last[n] || -1) < .05) return; this.last[n] = now;
    const t = (...a) => this.tone(...a), h = (...a) => this.hiss(...a);
    ({
      swing: () => h(900, 2600, .14, .25), shoot: () => { h(2500, 900, .1, .2); t(320, 160, .08, .08, 'triangle'); }, hit: () => { h(500, 180, .1, .4); t(160, 70, .09, .2, 'square'); },
      die: () => { h(1400, 200, .25, .3); t(220, 60, .22, .14, 'sawtooth'); }, hurt: () => { t(190, 80, .2, .35, 'sawtooth'); h(400, 150, .15, .3); }, block: () => { t(900, 500, .2, .2, 'triangle'); t(1370, 900, .25, .1); },
      zap: () => { h(5000, 800, .16, .3, 3); t(1200, 100, .14, .1, 'sawtooth'); }, fire: () => h(300, 1400, .4, .5), frost: () => { h(6000, 2500, .4, .18, 4); t(1900, 900, .35, .08); }, poison: () => { t(140, 320, .2, .15); h(800, 400, .35, .2); }, soul: () => { t(260, 520, .4, .12, 'triangle'); t(390, 780, .45, .08, 'sine', .05); },
      holy: () => [523, 659, 784].forEach((f, i) => t(f, f, .6, .09, 'sine', i * .05)), pick: () => { t(520, 780, .1, .16, 'triangle'); t(780, 1170, .16, .14, 'triangle', .07); }, heart: () => t(420, 620, .14, .12), level: () => [392, 523, 659].forEach((f, i) => t(f, f, .22, .12, 'triangle', i * .07)),
      evolve: () => { h(200, 4000, 1, .35); [262, 330, 392, 523, 659, 784].forEach((f, i) => t(f, f, .8, .12, 'triangle', i * .09)); }, chest: () => { h(300, 120, .3, .35); [440, 554, 659].forEach((f, i) => t(f, f, .3, .1, 'triangle', .15 + i * .07)); }, ember: () => { h(150, 900, 1, .6); t(65, 130, 1, .3, 'sawtooth'); },
      slam: () => { t(110, 28, .5, .7); h(250, 60, .45, .7); }, gate: () => { h(180, 90, 1.1, .7); t(70, 40, 1, .3, 'square'); }, roar: () => { t(95, 45, 1.1, .5, 'sawtooth'); h(350, 120, 1, .5); }, dash: () => h(500, 1800, .18, .22), no: () => t(140, 110, .12, .15, 'square'), urn: () => h(2200, 600, .18, .35),
    })[n]?.();
  },
};
