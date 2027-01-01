// The saved run. It lives in this browser, and holds the room as it was: you, your items, the enemies and the chest.
// The game saves by itself in every room and when you leave. Death ends the run, so it also removes the save.
const Save = campaignMode ? CampaignSave : {
  KEY: 'emberthorn-run',
  read() { try { const d = JSON.parse(localStorage.getItem(this.KEY)); return d && d.v === 1 && FLOORS[d.run.floor] && d.pack.some(i => WEAPONS[i.k]) ? d : null; } catch { return null; } },
  clear() { try { localStorage.removeItem(this.KEY); } catch {} },
  // runs with a friend belong to two browsers, so they are not saved
  can() { const w = UI.w; return !!w?.run && !w.run.coop && !w.won && w.p.dead <= 0 && ['play', 'pack', 'draft', 'pause'].includes(UI.mode) && Pack.war.concat(Pack.items).some(i => Pack.isWeapon(i)); },
  write() {
    if (!this.can()) return false; const w = UI.w, p = w.p, at = i => Pack.items.indexOf(i), item = i => ({ k: i.k, lv: i.lv, xp: i.xp, evo: i.evo }), q = v => Math.round(v * 100) / 100;
    const d = { v: 1, run: w.run, p: [q(p.x), q(p.y), p.hp, p.mana], pack: Pack.items.map(i => ({ ...item(i), gx: i.gx, gy: i.gy, bag: i.bag })), slots: Object.fromEntries(SLOTS.map(([k]) => [k, at(Pack.slots[k])])),
      ents: w.ents.map(e => [e.k, q(e.x), q(e.y), e.hp / e.max, e.champ ? 1 : 0]), waves: w.waves, ground: w.items.map(o => ({ x: q(o.x), y: q(o.y), it: o.heart ? null : item(o.it) })),
      cleared: w.cleared, chest: w.chest && { x: w.chest.x, y: w.chest.y, done: !!w.chest.done }, opts: w.opts && w.opts.map(o => ({ ...o, own: o.own ? at(o.own) : undefined, it: o.it ? at(o.it) : undefined })) };
    try { localStorage.setItem(this.KEY, JSON.stringify(d)); return true; } catch { return false; }
  },
  load() {
    const d = this.read(); if (!d) return false; const w = UI.w, make = o => Object.assign(makeItem(o.k, o.lv), { xp: o.xp, evo: !!o.evo }), known = k => WEAPONS[k] || RELICS[k];
    Pack.reset(); const all = d.pack.map(o => known(o.k) ? Object.assign(make(o), { gx: o.gx, gy: o.gy, bag: o.bag }) : null); Pack.items = all.filter(Boolean); for (const [k] of SLOTS) Pack.slots[k] = all[d.slots[k]] || null; Pack.settle();
    w.run = d.run; w.won = false; w.p = { hp: d.p[2], mana: d.p[3] }; w.enter(d.run.type, true);
    const p = w.p; if (!w.blocked(d.p[0], d.p[1], p.r)) { p.x = d.p[0]; p.y = d.p[1]; } p.inv = 2; [w.cam.x, w.cam.y] = iso(p.x, p.y); w.findPaths();
    w.ents.forEach(e => e.s.destroy()); w.ents = []; w.boss = null; w.waves = d.waves.map(a => a.filter(k => MOBS[k]));
    for (const [k, x, y, f, champ] of d.ents) if (MOBS[k] && !w.cell(x, y)) { const e = w.mob(k, x, y); if (champ) w.champion(e); e.hp = Math.max(1, e.max * f); if (e.d.boss) { w.boss = e; e.awake = true; e.rage = f < .5; e.state = 'rest'; e.t = 1.8; } }
    UI.boss(w.boss);
    for (const o of d.ground) if (!o.it || known(o.it.k)) { const g = w.drop(o.it ? o.it.k : 'heart', o.x, o.y, o.it && make(o.it)); g.x = o.x; g.y = o.y; g.hold = false; w.place(g); }
    if (d.cleared) { w.cleared = true; w.placeChest(w.blocked(d.chest.x, d.chest.y, .2) ? w.map.chest : d.chest); w.opts = d.opts && d.opts.map(o => ({ ...o, own: all[o.own], it: all[o.it] })).filter(o => o.act || known(o.k)); if (d.chest.done || !w.opts?.length) w.openDoors(true); }
    else if (!w.ents.some(e => !e.d.urn) && !w.waves.length) w.later(.5, () => w.clearRoom());
    return true;
  },
};
addEventListener('pagehide', () => Save.write()); document.addEventListener('visibilitychange', () => { if (document.hidden) Save.write(); }); setInterval(() => { if (UI.mode === 'play') Save.write(); }, 10000);
