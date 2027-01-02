// How a monster falls apart: start (once), step (every moment), pose (moves the model), T (seconds until it is gone)
const LIMB = { hips: 'spine', chest: 'head', head: 0, upperarml: 'lowerarml', upperarmr: 'lowerarmr', lowerarml: 'handl', lowerarmr: 'handr', upperlegl: 'lowerlegl', upperlegr: 'lowerlegr', lowerlegl: 'footl', lowerlegr: 'footr', handslotr: 0 };
const Death = {
  T: 2.1,
  // puts a model back in one piece, before it is used again
  clean(r) { if (r.loose) { r.loose = false; r.mesh.geometry = r.ink.geometry = r.whole; for (const b of r.mesh.skeleton.bones) b.matrixWorldAutoUpdate = true; } },
  // the skeleton comes apart: bones fly with the blow, bounce, roll and come to rest
    start(m, a) {
      const r = m.rig, B = r.mesh.skeleton.bones, by = {}; r.root.updateMatrixWorld(true); for (const b of B) by[b.name] = b; r.loose = true; r.whole = r.mesh.geometry; r.mesh.geometry = r.ink.geometry = View.loose(r.whole); const P = m.parts = {}, pos = b => V3().setFromMatrixPosition(b.matrixWorld), k = m.d.big ? .7 : 1;
      for (const n in LIMB) { const b = by[n]; if (!b) continue; const c = pos(b), e = by[LIMB[n]], ax = e ? pos(e).sub(c) : null; if (e) c.addScaledVector(ax, .5); else if (n === 'head') c.y += .15; const out = V3(c.x - m.x, 0, c.z - m.z), s = rand(3, 6.5) * k; P[n] = { c, v: V3(Math.sin(a) * s + out.x * 5 + rand(-1.3, 1.3), rand(2, 4.6) * k + (n === 'head' ? 2 : 0), Math.cos(a) * s + out.z * 5 + rand(-1.3, 1.3)), q: new T.Quaternion(), w: V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(13 * k), ax: ax?.normalize(), inv: new T.Matrix4().makeTranslation(-c.x, -c.y, -c.z), end: rand(1.45, 1.75), h: n === 'head' ? .17 : n === 'chest' || n === 'hips' ? .15 : .07 }; }
      m.bound = B.map(b => { let q = b; while (q && !P[q.name]) q = q.parent; b.matrixWorldAutoUpdate = false; return [b, P[q?.name] || P.hips, b.matrixWorld.clone()]; });
      View.burst(m.x, .8, m.z, '#b8b0a4', 8, 3, { smoke: 1, up: 2, size: .35, k: .55, al: .5, life: .5 });
    },
    step(m, dt) { const Q = this._q ||= new T.Quaternion(), A = this._a ||= V3(), H = this._h ||= V3(); for (const n in m.parts) { const p = m.parts[n]; p.v.y -= 19 * dt; const nx = p.c.x + p.v.x * dt, nz = p.c.z + p.v.z * dt; if (MAP.wall(nx, p.c.z)) p.v.x *= -.4; else p.c.x = nx; if (MAP.wall(p.c.x, nz)) p.v.z *= -.4; else p.c.z = nz; p.c.y += p.v.y * dt; const s = p.w.length(); if (s > .01) p.q.premultiply(Q.setFromAxisAngle(A.copy(p.w).divideScalar(s), s * dt)); if (p.c.y < p.h) { p.c.y = p.h; p.v.y = p.v.y < -1.2 ? p.v.y * -.38 : 0; const f = Math.exp(-9 * dt); p.v.x *= f; p.v.z *= f; p.w.multiplyScalar(Math.exp(-11 * dt)); if (p.ax) { A.copy(p.ax).applyQuaternion(p.q); H.set(A.x, 0, A.z); if (H.lengthSq() > .001) { Q.setFromUnitVectors(A, H.normalize()); p.q.premultiply(new T.Quaternion().slerp(Q, 1 - Math.exp(-16 * dt))); } } } } },
    pose(m) { const M = this._m ||= new T.Matrix4(), S = this._s ||= V3(); for (const n in m.parts) { const p = m.parts[n], k = clamp(1 - (m.t - p.end) / .3, .001, 1); p.M = (p.M || new T.Matrix4()).compose(p.c, p.q, S.setScalar(k)).multiply(p.inv); } for (const [b, p, m0] of m.bound) b.matrixWorld.multiplyMatrices(p.M, m0); },
};
