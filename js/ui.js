// Everything drawn over the world: health, spells, the Warpack and Stash, choices, messages.
const $ = s => document.querySelector(s);
const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const heartSVG = '<svg aria-hidden="true" viewBox="-20 -20 40 40"><path d="M0 15 C-26 -4 -14 -20 0 -8 C14 -20 26 -4 0 15 Z" fill="#d8332a" stroke="#ffb0a0" stroke-width="2"/></svg>';
const iconOf = k => k === 'heart' ? heartSVG : iconSVG(k);
const setDot = s => `<i class="dot" style="background:${GLOW[s]}"></i>`;
const rangeText = s => s.range < 2.6 ? 'Close' : s.range < 5.5 ? 'Medium' : 'Far';
const BaseUI = {
  sel: null, mode: 'title', w: null, tab: 'sets', told: new WeakSet(),
  init(world) {
    this.w = world; this.H = { hp: $('#hp i'), hpt: $('#hp b'), mn: $('#mana i'), mnt: $('#mana b'), dash: $('#dash i'), boss: $('#boss i'), slots: [] };
    if(!campaignMode) SLOTS.forEach(([k, key]) => { const b = el('div', 'slot', `<span class="key">${key}</span><i class="ic"></i><i class="cd"></i><b class="left"></b>`); $('#hotbar').append(b); b.dataset.s = k; this.H.slots.push({ k, b, cd: b.children[2], left: b.children[3] }); });
    for (const bag in BAGS) { const g = $('#' + bag); g.style.aspectRatio = `${BAGS[bag].w}/${BAGS[bag].h}`; g.querySelector('.cells').style.gridTemplateColumns = `repeat(${BAGS[bag].w},1fr)`; for (let i = 0; i < BAGS[bag].w * BAGS[bag].h; i++) g.querySelector('.cells').append(el('i')); }
    addEventListener('mousemove', e => { world.mouse.x = e.clientX; world.mouse.y = e.clientY; });
    addEventListener('mousedown', e => {
      if (this.mode !== 'play' || e.target.closest('button,.panel')) return;
      if (e.button === 0) world.mouse.l = true;
      if (e.button === 2) {
        if (campaignMode) world.parry();
        else world.castQ = 'rmb';
      }
    });
    addEventListener('mouseup', e => { if (e.button === 0) world.mouse.l = false; }); addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('blur', () => { world.keys = {}; world.mouse.l = false; if (this.mode === 'play' && !Net.on) this.pause(); });
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (c === 'KeyM') return this.toast(Sound.toggle() ? 'Sound off' : 'Sound on');
      if (this.mode === 'play') { if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(c)) e.preventDefault(); if (e.repeat) return; if (c === 'KeyI' || c === 'Tab') return this.pack(true); if (c === 'Escape') return this.pause(); if (!campaignMode && c === 'KeyQ') world.castQ = 'q'; if (!campaignMode && c === 'KeyE') world.castQ = 'e'; world.keys[c] = true; }
      else if (this.mode === 'pack') { if (c === 'KeyI' || c === 'Escape') { e.preventDefault(); return this.pack(false); } const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[c]; if (d && this.sel) { e.preventDefault(); this.tryMove(this.sel, this.sel.gx + d[0], this.sel.gy + d[1], this.sel.bag); } }
      else if (this.mode === 'draft' && c === 'KeyI' && world.chest) { this.mode = 'play'; this.pack(true); } else if (this.mode === 'draft' && /^Digit[123]$/.test(c)) $('#opts').children[c[5] - 1]?.click(); else if (this.mode === 'pause' && c === 'Escape') this.resume();
    });
    addEventListener('keyup', e => {
      // CampaignWorld consumes F once per step, including taps between frames.
      if(campaignMode && e.code==='KeyF')return;
      world.keys[e.code] = false;
    });
    $('#play').onclick = () => { if (Save.read() && !this.sure) { this.sure = true; $('#play').textContent = 'Replace the saved run?'; return; } this.sure = false; Sound.start(); this.w.newRun(); this.begin(); };
    $('#cont').onclick = () => { Sound.start(); if (Save.load()) { this.first = false; this.resume(); this.refresh(); this.toast('Welcome back'); } else this.title(); };
    $('#save').onclick = () => { $('#savet').textContent = Save.write() ? 'Saved. You can close the game, and choose Continue next time.' : this.w.run.coop ? 'A run with a friend cannot be saved.' : 'Your browser did not let the game save.'; }; $('#hearthB').onclick = () => this.hearth('title'); $('#hearth2').onclick = () => this.hearth('end'); $('#hback').onclick = () => { this.show(this.from); };
    $('#together').onclick = async () => { Sound.start(); this.show('lobby'); this.mode = 'lobby'; $('#lt').textContent = 'Looking for your friend...'; $('#lb').innerHTML = ''; if (!await Net.lobby()) $('#lt').textContent = 'Co-op works on the online page, for people who are signed in to Claude and invited to it by email.'; }; $('#lback').onclick = () => { Net.stop(); this.mode = 'title'; this.title(); this.show('title'); };
    $('#resume').onclick = () => this.resume(); $('#restart').onclick = $('#again').onclick = () => { if (Net.guest) return; world.newRun(); this.begin(); }; $('#close').onclick = () => this.pack(false); $('#openpack').onclick = () => this.pack(true); $('#reroll').onclick = () => this.reroll(); $('#skip').onclick = () => { world.skip(); this.resume(); }; $('#dpack').onclick = () => { this.mode = 'play'; this.pack(true); };
    document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { this.tab = b.dataset.t; this.refresh(); });
  },
  ready() { $('#play').disabled = false; this.title(); this.embers(); },
  title() { const d = Save.read(); this.sure = false; $('#cont').hidden = !d; $('#play').classList.toggle('hot', !d); $('#play').textContent = d ? 'New run' : 'Enter the crypt'; $('#contt').hidden = !d; if (d) $('#contt').textContent = `Your saved run: ${FLOORS[d.run.floor].n}, ${d.run.type === 'boss' ? 'the boss' : 'room ' + d.run.room}`; },
  embers() { document.querySelectorAll('.embers').forEach(e => e.textContent = Meta.d.embers); },
  show(id) { document.querySelectorAll('.screen').forEach(s => s.hidden = s.id !== id); },
  pause() { $('#savet').textContent = ''; $('#save').hidden = this.w.run.coop; this.mode = 'pause'; this.w.paused = true; this.w.keys = {}; this.show('pause'); Save.write(); }, resume() { this.mode = 'play'; this.w.paused = false; this.w.mouse.l = false; this.show(null); document.activeElement?.blur(); },

  lobby(all) { if (this.mode !== 'lobby') return; const hosts = all.filter(p => p.s.role === 'host' && !p.s.of), key = Net.role + hosts.map(h => h.id).join() + all.length; if (key === this.lk) return; this.lk = key; const B = $('#lb'); B.innerHTML = ''; const add = (t, f, c) => { const b = el('button', 'btn big ' + c, t); b.onclick = f; B.append(b); };
    if (Net.role === 'guest') $('#lt').textContent = 'Joining...'; else if (Net.role === 'host') $('#lt').textContent = 'Waiting for your friend. They open this same page and press Play together.'; else if (hosts.length) { $('#lt').textContent = 'Your friend is waiting for you.'; add('Join them', () => { Net.join(hosts[0].id); this.lk = ''; }, 'hot'); } else { $('#lt').textContent = all.length ? 'Someone else is here too. One of you starts the game.' : 'Nobody is waiting yet. Start a game, then your friend joins it.'; add('Start a game', () => { Net.open(); this.lk = ''; }, 'hot'); } },
  // ---- a run
  begin() { // the first choice: one weapon out of three
    const w = this.w, sets = Object.keys(SETS).sort(() => Math.random() - .5).slice(0, 3), lv = 1 + Meta.rank('forge'); w.opts = sets.map(s => ({ k: pickFrom(Object.keys(WEAPONS).filter(k => WEAPONS[k].set === s)), lv })); this.first = true; this.draft(); },
  room(r, m) { $('#place').textContent = r.type === 'boss' ? 'The boss of this floor' : m.n; $('#goal').textContent = `${m.F.n}, room ${Math.min(r.room, ROOMS_PER_FLOOR + 1)} of ${ROOMS_PER_FLOOR + 1}`; $('#pips').innerHTML = Array.from({ length: ROOMS_PER_FLOOR + 1 }, (_, i) => `<i class="${i < r.room - 1 ? 'on' : i === r.room - 1 ? 'now' : ''}${i === ROOMS_PER_FLOOR ? ' boss' : ''}"></i>`).join(''); this.boss(this.w.boss); this.banner(r.room === 1 ? m.F.n : r.type === 'boss' ? MOBS[m.F.boss].n : m.n); $('#died').hidden = true; this.refresh(); },
  banner(t) { const b = $('#banner'); b.textContent = t; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); },
  cleared(pay) { this.embers(); this.banner('Room cleared'); this.toast(`${pay} embers earned`); },
  fade(f) { const v = $('#fade'); v.classList.add('on'); this.w.paused = true; setTimeout(() => { f(); if (this.mode === 'play') this.w.paused = false; v.classList.remove('on'); }, 260); },
  toast(t, icon) { if (this.mode === 'pack') return; const e = el('div', 'toast', (icon ? iconSVG(icon) : '') + `<span>${t}</span>`); $('#toasts').append(e); while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove(); setTimeout(() => e.remove(), 4200); },
  flash(id, c) { const v = $(id); v.classList.remove(c); void v.offsetWidth; v.classList.add(c); }, hurt() { this.flash('#vig', 'hit'); }, noMana() { this.flash('#mana', 'no'); }, died() { if (!this.w.run.coop) Save.clear(); $('#died').textContent = Net.on ? 'You are down. Your friend can lift you up.' : 'You fell'; $('#died').classList.toggle('two', Net.on); $('#died').hidden = false; }, boss(b) { this.b = b; $('#boss').hidden = !b; if (b) $('#boss div').textContent = b.d.n; },
  got(it, bag) { const s = SLOTS.find(([k]) => Pack.slots[k] === it); this.toast(`<b>${Pack.name(it)}</b> ${bag === 'stash' ? 'went to your Stash' : Pack.isWeapon(it) ? (s ? 'joins the ' + BAGS.war.n + ', its spell is on ' + s[1] : 'joins the ' + BAGS.war.n) : 'joins the ' + BAGS.war.n + '. Place it beside a weapon.'}`, Pack.icon(it)); this.afterXp([]); this.refresh(); },
  afterXp(up) { for (const w of Pack.items) if (Pack.isWeapon(w) && !w.evo) { const d = WEAPONS[w.k]; if (Pack.ready(w)) { if (!this.told.has(w)) { this.told.add(w); this.toast(`<b>${d.n_}</b> can evolve. Press I.`, d.evo); } } else if (up.includes(w) && w.lv === MAX_LV) this.toast(`<b>${d.n_}</b> is at its peak. A ${RELICS[SETS[d.set].relic].n_} beside it will evolve it.`, w.k); } this.refresh(); },
  end(win) { if (!this.w.run.coop) Save.clear(); const r = this.w.run, ev = Pack.items.filter(i => i.evo).map(i => Pack.name(i)); this.mode = 'end'; this.w.paused = true; Meta.d.runs++; Meta.d.best = Math.max(Meta.d.best, r.depth + 1); Meta.save(); this.embers(); $('#again').textContent = Net.guest ? 'Your friend starts the next run' : 'New run'; $('#again').disabled = Net.guest; $('#endt').textContent = win ? 'Ashmaw has fallen' : Net.on ? 'You both fell' : 'You fell'; $('#stats').textContent = `${win ? 'All three floors cleared' : `You reached room ${r.room} of ${FLOORS[r.floor].n}`} in ${Math.floor(r.time / 60)} min ${Math.round(r.time % 60)} s. ${r.kills} enemies slain, ${r.embers} embers earned.${ev.length ? ' Evolved: ' + ev.join(', ') + '.' : ''}`; this.show('end'); },
  hearth(from) { if (from) this.from = from; const L = $('#ups'); L.innerHTML = ''; for (const k in UPGRADES) { const [n, d, max] = UPGRADES[k], r = Meta.rank(k), c = Meta.cost(k), b = el('button', 'up', `<b>${n}</b><span>${d}</span><span class="rk">${Array.from({ length: max }, (_, i) => `<i class="${i < r ? 'on' : ''}"></i>`).join('')}</span><em>${r >= max ? 'Complete' : c + ' embers'}</em>`); b.disabled = r >= max || Meta.d.embers < c; b.onclick = () => { if (Meta.buy(k)) { Sound.play('level'); if (this.from === 'title') this.w.newRun(); this.embers(); this.hearth(); } }; L.append(b); } this.show('hearth'); },

  // ---- choosing one of three
  draft() {
    const w = this.w, r = w.run; this.mode = 'draft'; w.paused = true; w.keys = {}; w.mouse.l = false; $('#dt').textContent = this.first ? 'Choose your first weapon' : r.type === 'boss' ? 'Spoils of the boss' : doorInfo(r.type).n; $('#ds').textContent = this.first ? 'Weapons attack by themselves, towards your mouse. Move, aim, and cast their spells.' : 'Take one.';
    const O = $('#opts'); O.innerHTML = ''; w.opts.forEach(o => O.append(this.card(o))); $('#reroll').hidden = this.first || r.rerolls < 1 || !!w.opts[0]?.act; $('#reroll').textContent = `Reroll (${r.rerolls} left)`; $('#skip').hidden = $('#dpack').hidden = !!this.first; this.show('draft');
  },
  card(o) {
    const d = WEAPONS[o.k] || RELICS[o.k], b = el('button', 'card'); let n, icon, body = '', tag = '', c = 'holy';
    if (o.act && o.act !== 'anvil') { n = o.n; icon = o.icon; body = `<p>${o.d}</p>`; c = 'blood'; }
    else if (o.act === 'anvil') { n = Pack.name(o.it); icon = Pack.icon(o.it); c = d.set; body = `<p>Level ${o.it.lv} becomes level ${Math.min(MAX_LV, o.it.lv + 2)}.</p>`; }
    else if (d?.directional) {
      n=d.n_; icon=o.k; c=d.set; tag=RuneLinks.arrows(o)+' · Rotatable';
      body='<p>'+RuneLinks.description(o)+'</p><p class="mu">All classes · Sword triggers Whirlwind</p>';
    }
    else if (RELICS[o.k]) { const S = SETS[d.set]; n = d.n_; icon = o.k; c = d.set; tag = 'Relic'; body = `<p>A weapon touching it ${FX[d.aura]}.</p><p class="mu">Evolves a ${campaignMode ? 'tier V' : 'level 5'} weapon of the ${S.n}.</p>`; }
    else { n = campaignMode ? Pack.name(o) : d.n_; icon = o.k; c = d.set; tag = `${rangeText(d)} range`; body = o.own ? `<p>You own this. Level ${o.own.lv} becomes level ${Math.min(MAX_LV, Math.max(o.own.lv + 1, o.lv))}.</p>` : `<p>${d.t}</p><p class="mu">${campaignMode ? d.role || rangeText(d) : 'Spell: '+d.sp[1]}</p>`; const bonds = BONDS.filter(x => (x[1] === o.k && Pack.find(x[3])) || (x[3] === o.k && Pack.find(x[1]))); if (bonds.length && !o.own) body += `<p class="bond">Bonds with your ${bonds.map(x => (WEAPONS[x[1] === o.k ? x[3] : x[1]]).n_).join(' and ')}</p>`; }
    if(campaignMode && WEAPONS[o.k]){
      const damage=Math.round(d.dmg*(1+.25*(o.lv-1)));
      tag=`Tier ${tierLabel(o.lv)} · ${damage} base damage`;
    }
    const set = d && !o.act && !d.directional ? `<div class="cs">${setDot(d.set)}${SETS[d.set].n}, ${Pack.sets[d.set] || 0} in your ${BAGS.war.n}</div>` : ''; b.style.setProperty('--c', d?.directional ? RuneLinks.shapes[o.k].color : GLOW[c]); b.innerHTML = `<span class="ci">${iconOf(icon)}</span><h3>${n}</h3>${!campaignMode && o.lv > 1 && !o.own ? `<div class="tag">Level ${o.lv}${tag && ', ' + tag.toLowerCase()}</div>` : tag && `<div class="tag">${tag}</div>`}${body}${set}`;
    b.onclick = () => { if (this.first) { const it = makeItem(o.k, o.lv); Pack.add(it); this.first = false; this.w.opts = null; Sound.play('pick'); this.resume(); this.refresh(); return this.banner(this.w.map.F.n); } if (this.w.claim(o)) this.resume(); else { $('#ds').textContent = campaignMode ? 'No space in your Stash. Leave the chest unopened and press I to make room, or choose another item.' : 'No room for it. Open your pack and melt something down, or take something else.'; Sound.play('no'); } this.refresh(); }; return b;
  },
  reroll() { const w = this.w; if (w.run.rerolls < 1) return; w.run.rerolls--; const keep = w.run.type; if (SETS[keep] || keep === 'boss') w.run.type = 'elite'; w.opts = w.rewards(); w.run.type = keep; Sound.play('pick'); this.draft(); },

  // ---- Warpack and Stash
  pack(open) { const w = this.w; this.mode = open ? 'pack' : 'play'; w.paused = open; w.keys = {}; w.mouse.l = false; this.show(open ? 'pack' : null); if (open) { if (!Pack.items.includes(this.sel)) this.sel = Pack.slots.main || Pack.items[0] || null; this.refresh(); } else { document.activeElement?.blur(); this.afterXp([]); if (w.chest && !w.chest.done && hyp(w.chest.x - w.p.x, w.chest.y - w.p.y) < 1.15) this.draft(); } },
  tryMove(it, x, y, bag) { const ok = Pack.move(it, x, y, bag); Sound.play(ok ? 'urn' : 'no'); this.refresh(); if (!ok) this.toast('No room for what lies there. Melt something down first.'); },
  refresh() {
    for (const s of this.H.slots) { const it = Pack.slots[s.k], key = it ? Pack.icon(it) : ''; if (s.b.dataset.i !== key) { s.b.dataset.i = key; s.b.querySelector('.ic').innerHTML = key && iconSVG(key); } } $('#setbar').innerHTML = Object.keys(SETS).filter(s => Pack.sets[s] > 1).map(s => `<span>${setDot(s)}${SETS[s].n} ${Math.min(4, Pack.sets[s])}</span>`).join('');
    $('#openpack').classList.toggle('ready', Pack.items.some(w => Pack.ready(w))); if (this.mode !== 'pack') return; const lit = new Set(); for (const w of Pack.items) if (Pack.ready(w)) { lit.add(w); lit.add(Pack.relicFor(w)); } const sel = this.sel, kin = it => sel && it !== sel && it.bag === 'war' && Pack.def(it).set === Pack.def(sel).set;
    for (const bag in BAGS) { const B = BAGS[bag], box = $(`#${bag} .placed`); box.innerHTML = ''; for (const it of Pack.items.filter(i => i.bag === bag)) { const s = Pack.size(it), w = Pack.isWeapon(it), d = Pack.def(it), sl = !campaignMode && SLOTS.find(([k]) => Pack.slots[k] === it), b = el('button', `item${it === sel ? ' sel' : ''}${lit.has(it) || it.evo ? ' hot' : ''}${kin(it) ? ' kin' : ''}`, iconSVG(campaignMode ? CubeLayout.icon(it) : Pack.icon(it)) + (w ? `<em>${it.evo ? 'Evo' : campaignMode ? tierLabel(it.lv) : it.lv}</em>` : '') + (sl ? `<u>${sl[1]}</u>` : '')); b.style.cssText = `left:${it.gx / B.w * 100}%;top:${it.gy / B.h * 100}%;width:${s.w / B.w * 100}%;height:${s.h / B.h * 100}%;--c:${GLOW[d.set]}`; if(d.directional){
        b.querySelector('svg').style.transform='rotate('+(it.turn||0)*90+'deg)';
        b.classList.add('rune-tile');
        if(it.bag==='war'){
          const charge=RuneLinks.percent(it);
          b.style.background='linear-gradient(to top, color-mix(in srgb,var(--c) 50%,#101523) '+charge+'%, #101523 '+charge+'%)';
          b.classList.toggle('rune-ready',charge===100);
        }
        b.style.setProperty('--c',RuneLinks.shapes[it.k].color);
      }
      if(campaignMode && sel && (RuneLinks.connects(sel,it) || RuneLinks.connects(it,sel))) b.classList.add('rune-linked');
      if(campaignMode)CubeLayout.decorate(b,it);
      b.setAttribute('aria-label', Pack.name(it)); b.onpointerdown = e => this.grab(e, it, b); b.onclick = () => { if (this.sel !== it) { this.sel = it; this.refresh(); } }; box.append(b); } }
    const slots = $('#slots'); slots.innerHTML = ''; if(!campaignMode) SLOTS.forEach(([k, key]) => { const it = Pack.slots[k], b = el('button', 'pslot', `<span class="ic">${it ? iconSVG(Pack.icon(it)) : ''}</span><span><b>${key}</b><br>${it ? WEAPONS[it.k].sp[1] : 'Empty'}</span>`); b.dataset.slot = k; b.onclick = () => { if (this.sel && Pack.isWeapon(this.sel) && Pack.assign(this.sel, k)) { Sound.play('pick'); this.refresh(); } }; slots.append(b); }); this.detail(); this.lists();
  },
  detail() {
    const it = Pack.items.includes(this.sel) ? this.sel : null, D = $('#detail'); if (!it) { D.innerHTML = '<p>Pick an item to see what it does.</p>'; return; } const d = Pack.def(it), w = Pack.isWeapon(it), S = SETS[d.set], s = w && Pack.spec(it), fx = w ? Object.keys(it.fx).map(f => FX[f]) : [];
    D.innerHTML = d.directional ? RuneLinks.detail(it) : `<h3 style="color:${GLOW[d.set]}">${Pack.name(it)}</h3><p class="mu">${setDot(d.set)}${S.n}${w ? `. ${it.evo ? 'Evolved' : `${campaignMode ? 'Tier '+tierLabel(it.lv) : 'Level '+it.lv}${campaignMode ? '' : it.lv < MAX_LV ? `, ${LV_XP[it.lv] - it.xp} kills to the next` : ', at its peak'}`}` : ', relic'}</p>` + (w ? `<div class="nums"><span><b>${Math.round(Pack.dmg(it))}</b> damage</span><span><b>${s.range.toFixed(1)}</b> range</span><span>${campaignMode ? '<b>'+Pack.rate(it).toFixed(2)+'s</b> cooldown' : '<b>'+(1 / Pack.rate(it)).toFixed(1)+'</b> per second'}</span></div><p>${it.evo ? d.et : d.t}${fx.length ? ` It ${fx.length > 1 ? fx.slice(0, -1).join(', ') + ' and ' + fx[fx.length - 1] : fx[0]}.` : ''}${it.kin ? ` ${it.kin * 10}% more damage from its own set beside it.` : ''}</p>${campaignMode ? '<p><b>'+(d.role || rangeText(d))+'</b> · '+(Pack.cooldownPenalty(it) ? 'Copy '+it.copyRank+' · +'+Pack.cooldownPenalty(it)+'% cooldown' : 'Each copy attacks separately.')+'</p>' : `<p><b>${d.sp[1]}</b>, ${d.mana} mana. ${d.sp[2]}</p>`}` : `<p>A weapon touching it ${FX[d.aura]}. It evolves a ${campaignMode ? 'tier V' : 'level 5'} weapon of its set.</p>`);
    if(w && it.runePower) D.append(el('p','bond',RuneLinks.status(it)));
    const row = el('div', 'row2'); D.append(row); const add = (t, f, c = '') => { const b = el('button', 'btn small ' + c, t); b.onclick = f; row.append(b); }; if (Pack.ready(it)) add(`Evolve into ${d.en}`, () => { if (Pack.evolve(it)) { Sound.play('evolve'); const W = this.w; W.later(.05, () => { W.ring(W.p.x, W.p.y, 4, hex(d.set), .9); W.flashLight(W.p.x, W.p.y, 500, d.set, 1); W.burst(W.p.x, W.p.y, 0xffd070, 40, 30, 280); }); this.refresh(); } }, 'hot');
    if(campaignMode && w && CubeLayout.shapes[it.k]){
      const shape=CubeLayout.shape(it);
      D.append(el('p','mu','Cube footprint · '+(it.k==='mace'?'T shape · ':it.k==='pick'?'L shape · ':'')+shape[0].length+' × '+shape.length));
      add('Rotate ↻',()=>{
        const old=it.turn;
        it.turn=((old||0)+1)%4;
        const pos=Pack.hits(it,it.gx,it.gy)?.length===0 ? [it.gx,it.gy] : Pack.free(it,it.bag);
        if(!pos){it.turn=old;return this.toast('No space for that orientation.');}
        Pack.move(it,...pos);
        this.refresh();
      });
    }
    if(d.directional) add('Rotate ↻',()=>{
      it.turn=((it.turn||0)+1)%4;
      Pack.refresh();
      Sound.play('pick');
      this.refresh();
    },'hot');
    const other = it.bag === 'war' ? 'stash' : 'war'; add(`Move to ${BAGS[other].n}`, () => { Sound.play(Pack.send(it, other) ? 'urn' : 'no'); this.refresh(); }); if (campaignMode && this.w.area===Armory) return;
    const val = it.evo ? 12 : w ? 2 + it.lv : 3; add(`Melt for ${val} embers`, () => {
      if (campaignMode && w && !Pack.items.some(other => other !== it && Pack.isWeapon(other))) {
        return this.toast('Keep at least one weapon in the campaign.');
      }
      Pack.remove(it); this.sel = null; Meta.earn(val); this.w.run.embers += val; Sound.play('fire'); this.embers(); this.refresh(); });
  },
  lists() {
    document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === this.tab)); const L = $('#list'), name = k => WEAPONS[k].n_;
    const available = k => !campaignMode || CampaignWeapons.has(k) || !!Pack.find(k);
    if (this.tab === 'sets') L.innerHTML = `<p class="mu">Count the different weapons and relics of one set in your ${BAGS.war.n}.</p>` + Object.keys(SETS).sort((a, b) => (Pack.sets[b] || 0) - (Pack.sets[a] || 0)).map(s => { const n = Pack.sets[s] || 0; return `<div class="set${n ? '' : ' off'}"><b style="color:${GLOW[s]}">${SETS[s].n} ${n}/4</b>${SETS[s].b.map((t, i) => `<div class="${n >= i + 2 ? 'on' : ''}"><i>${i + 2}</i>${t}</div>`).join('')}</div>`; }).join('');
    if (this.tab === 'bonds') { const own = k => !!Pack.find(k), rank = b => (Pack.bonds[b[0]] ? 0 : own(b[1]) && own(b[3]) ? 1 : own(b[1]) || own(b[3]) ? 2 : 3); L.innerHTML = `<p class="mu">Two weapons side by side in the ${BAGS.war.n}. Any two of the same set also gain 10% damage.</p>` + BONDS.filter(b=>available(b[1]) && available(b[3])).sort((a, b) => rank(a) - rank(b)).map(b => `<div class="bd r${rank(b)}"><span class="pair">${iconSVG(b[1])}${iconSVG(b[3])}</span><span><b>${b[0]}</b>${rank(b) === 0 ? ' (active)' : ''}<br>${name(b[1])} ${FX[b[2]]}. ${name(b[3])} ${FX[b[4]]}.</span></div>`).join(''); }
    if (this.tab === 'evo') L.innerHTML = `<p class="mu">${campaignMode ? 'Find higher tiers in chests. Drag a new weapon from the Stash onto the old one to swap. At tier V, use the matching relic to make a masterwork.' : 'A level 5 weapon evolves when the relic of its set touches it. The relic is used up.'}</p>` + Object.keys(WEAPONS).filter(available).sort((a, b) => !!Pack.find(b) - !!Pack.find(a)).map(k => { const d = WEAPONS[k], w = Pack.find(k); return `<div class="bd ${w ? (w.evo ? 'r0' : 'r1') : 'r3'}"><span class="pair">${iconSVG(k)}${iconSVG(SETS[d.set].relic)}</span><span><b>${d.en}</b>${w ? (w.evo ? ' (evolved)' : `, level ${w.lv} of ${MAX_LV}`) : ''}<br>${campaignMode && WeaponLines[k] ? WeaponLines[k].join(' → ') : d.n_} + ${RELICS[SETS[d.set].relic].n_}. ${d.et}</span></div>`; }).join('');
  },
  grab(e, it, b) { // drag an item to any free cell of either bag, or onto a spell slot
    if(campaignMode && (CubeLayout.shapes[it.k] || RuneLinks.shapes[it.k]))return CubeLayout.drag(e,it,b);
    if (e.button) return; const x0 = e.clientX, y0 = e.clientY, r = b.getBoundingClientRect(); let drag = false, at = null; const ghosts = {}; for (const k in BAGS) ghosts[k] = $(`#${k} .ghost`);
    const pos = ev => { const cx = r.left + r.width / 2 + ev.clientX - x0, cy = r.top + r.height / 2 + ev.clientY - y0; for (const k in BAGS) { const G = $('#' + k).getBoundingClientRect(), c = G.width / BAGS[k].w, s = Pack.size(it,k); if (cx > G.left && cx < G.right && cy > G.top && cy < G.bottom) return [Math.round((cx - G.left) / c - s.w / 2), Math.round((cy - G.top) / c - s.h / 2), k]; } return null; };
    const mv = ev => { if (!drag && hyp(ev.clientX - x0, ev.clientY - y0) < 6) return; if (!drag) { drag = true; b.classList.add('drag'); b.closest('.bag').style.zIndex = 3; } b.style.transform = `translate(${ev.clientX - x0}px,${ev.clientY - y0}px)`; at = pos(ev); for (const k in ghosts) ghosts[k].hidden = true; if (!at) return; const [x, y, k] = at, h = Pack.hits(it, x, y, k), g = ghosts[k], B = BAGS[k], s = Pack.size(it,k); if (!h) { at = null; return; } g.hidden = false; g.className = 'ghost' + (!h.length ? '' : Pack.move(it, x, y, k, true) ? ' swap' : ' bad'); if(campaignMode)CubeLayout.decorate(g,it,k); g.style.cssText = `left:${x / B.w * 100}%;top:${y / B.h * 100}%;width:${s.w / B.w * 100}%;height:${s.h / B.h * 100}%`; };
    const up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); for (const k in ghosts) ghosts[k].hidden = true; b.closest('.bag').style.zIndex = ''; this.sel = it; if (drag) { b.hidden = true; const t = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.pslot'); if (t && Pack.isWeapon(it)) Sound.play(Pack.assign(it, t.dataset.slot) ? 'pick' : 'no'); else if (at) return this.tryMove(it, ...at); } this.refresh(); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); e.preventDefault(); b.focus();
  },
  set(o, key, v, f) { if (o[key] !== v) { o[key] = v; f(v); } }, // touch the page only when something changed
  frame(w) {
    const p = w.p, H = this.H, c = this.c ??= {}, S = (k, v, f) => this.set(c, k, v, f); S('nt', Net.on ? (Net.quiet ? 'Waiting for your friend to come back' : Net.mate.dead > 0 && p.dead <= 0 ? 'Your friend is down. Stand beside them.' : '') : '', v => { $('#net').textContent = v; $('#net').hidden = !v; }); S('hp', Math.round(clamp(p.hp / w.maxHp, 0, 1) * 100) / 100, v => H.hp.style.transform = `scaleY(${v})`); S('hpt', Math.ceil(p.hp), v => H.hpt.textContent = v); S('mn', Math.round(p.mana) / 100, v => H.mn.style.transform = `scaleY(${v})`); S('mnt', Math.floor(p.mana), v => H.mnt.textContent = v); S('dash', Math.round((1 - p.dashCd / PLAYER.dash) * 20) / 20, v => H.dash.style.transform = `scaleX(${v})`); if (this.b) S('boss', Math.round(clamp(this.b.hp / this.b.max, 0, 1) * 200) / 200, v => H.boss.style.transform = `scaleX(${v})`);
    for (const s of H.slots) { const it = Pack.slots[s.k], d = it && WEAPONS[it.k], k = it ? it.cd / d.cd : 0; S('c' + s.k, Math.round(clamp(k, 0, 1) * 30) / 30, v => s.cd.style.transform = `scaleY(${v})`); S('l' + s.k, k > 0 ? Math.ceil(it.cd) : '', v => s.left.textContent = v); S('d' + s.k, !!it && p.mana < d.mana, v => s.b.classList.toggle('dry', v)); }
  },
};
const UI = campaignMode ? Object.assign(Object.create(BaseUI), CampaignUI) : BaseUI;
const world = campaignMode ? new CampaignWorld() : new World();
UI.init(world);
if (campaignMode) world.configureMenu();
document.getElementById('switch-world').onclick = () => {
  const url = new URL(location.href);
  if (campaignMode) url.searchParams.delete('world');
  else url.searchParams.set('world', '2');
  location.assign(url.href);
};
document.fonts.load('20px Metamorphous').catch(() => {}).finally(() => { window.game = new Phaser.Game({ type: Phaser.AUTO, parent: 'game', backgroundColor: '#06070b', width: innerWidth, height: innerHeight, scale: { mode: Phaser.Scale.NONE }, render: { antialias: true, powerPreference: 'high-performance' }, audio: { noAudio: true }, input: { mouse: false, touch: false, keyboard: false }, banner: false, scene: world }); });
world.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
