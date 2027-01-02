// Every weapon, relic, set and bond in the game. Change numbers here to rebalance.
//
// The weapon in your hand attacks towards the mouse. The others float beside you and attack by themselves, at SHARE of their power.
//   kind   arc: sweeps in front | line: stabs in a straight line | shot: projectiles | lob: thrown at the cursor
//          boomerang: flies out and back | spikes: thorns along the ground | strike: hits from above near the cursor | chain: lightning between enemies | beam
//   range  in tiles, dmg: base damage, rate: seconds between attacks, e: what changes once evolved
const SETS = {
  fire: { n: 'Embersworn', relic: 'rune', b: ['Weapons deal 15% more damage', 'Slain enemies explode', 'Every weapon burns'] },
  ice: { n: 'Frostbound', relic: 'moon', b: ['Hits have a 25% chance to slow', 'Slowed and frozen enemies take 30% more damage', 'Every 7 seconds, nearby enemies freeze'] },
  storm: { n: 'Stormcallers', relic: 'feather', b: ['Weapons attack 12% faster', 'Every 2.5 seconds, lightning strikes near the cursor', 'You move and attack 15% faster'] },
  soul: { n: 'Gravetouched', relic: 'skull', b: ['Heal a little with every hit', 'Slain enemies have a 20% chance to rise for you', 'Your thralls hit twice as hard and last longer'] },
  holy: { n: 'Dawnguard', relic: 'bell', b: ['40 more maximum health', 'Block a hit every 8 seconds', 'Blocks burst with light, and you recover 2 health a second'] },
  venom: { n: 'Venomkin', relic: 'ring', b: ['Hits have a 30% chance to poison', 'Poison deals double damage', 'Poisoned enemies burst into clouds when they die'] },
  thorn: { n: 'Thornwardens', relic: 'heartthorn', b: ['Enemies that strike you are hurt by thorns', 'Hits have a 12% chance to raise a thorn', 'Every weapon crits twice as often'] },
};
const W_ = (set, kind, range, dmg, rate, o) => ({ set, kind, range, dmg, rate, mana: 25, cd: 6, half: 1, n: 1, spread: .16, pierce: 0, spd: 12, kb: 1, hold: [50, 150, .44], ...o });
const WEAPONS = {
  // Embersworn
  sword: W_('fire', 'arc', 2, 16, .62, { n_: 'Ash Sword', half: 1.15, kb: 3, hold: [50, 245, .44], t: 'Cleaves enemies in front of you.', sp: ['whirl', 'Whirl', 'Spin and strike everything around you.', { r: 2.6, m: .9 }],
    en: 'Hellbrand', evo: 'hellbrand', et: 'Every third swing sends out a wave of fire.', e: { range: 2.4, wave: 3 } }),
  axe: W_('fire', 'boomerang', 5, 15, 1.15, { n_: 'Cinder Axe', spd: 10, pierce: 9, hold: [50, 150, .5], t: 'Flies out and comes back, cutting both ways.', sp: ['axes', 'Axe Storm', 'Throw eight axes in every direction.', { n: 8, m: 1 }],
    en: 'Sunderflame', evo: 'axe2', et: 'Throws three axes at once.', e: { n: 3, spread: .4 } }),
  staff: W_('fire', 'lob', 7, 22, 1.5, { n_: 'Ember Staff', r: 1.3, hold: [50, 200, .42], t: 'Throws a fireball that explodes at the cursor.', sp: ['meteor', 'Meteor', 'A huge blast at the cursor.', { r: 2.7, m: 3 }],
    en: 'Starfall', evo: 'staff2', et: 'Throws three fireballs that explode wider.', e: { n: 3, r: 1.6 } }),
  // Frostbound
  orb: W_('ice', 'shot', 6, 12, 1, { n_: 'Frost Orb', shot: 'p-frost', spd: 9, burst: 1.3, own: 'slow', hold: [50, 50, .44], t: 'Throws frost that bursts and slows.', sp: ['nova', 'Frost Nova', 'Freeze enemies near the cursor.', { at: 1, r: 2.6, m: 1.7, freeze: 2 }],
    en: 'Winter’s Eye', evo: 'winter', et: 'Frost bursts wider and freezes for a moment.', e: { burst: 1.9, freeze: .8 } }),
  spear: W_('ice', 'line', 3.3, 17, .8, { n_: 'Icicle Spear', wide: .4, kb: 2, hold: [50, 200, .42], t: 'Thrusts far, through everyone in line.', sp: ['fan', 'Ice Lances', 'Seven lances fly out and pierce.', { n: 7, shot: 'p-frost', m: 1.1, pierce: 5, sp: .15 }],
    en: 'Glacier’s Reach', evo: 'spear2', et: 'Three thrusts at once.', e: { n: 3, spread: .38, range: 3.8 } }),
  maul: W_('ice', 'arc', 2.2, 34, 1.5, { n_: 'Glacier Maul', half: 1.3, kb: 7, own: 'slow', hold: [165, 165, .42], t: 'Slow, crushing swings that slow enemies.', sp: ['nova', 'Permafrost', 'Freeze everything around you.', { r: 3.4, m: 1.1, freeze: 2.4 }],
    en: 'Avalanche', evo: 'maul2', et: 'Each swing shakes the ground all around you.', e: { ring: [1, 3, .6] } }),
  // Stormcallers
  bow: W_('storm', 'shot', 9, 14, .75, { n_: 'Hunter’s Bow', shot: 'p-arrow', spd: 16, kb: 2, hold: [50, 150, .4], aimed: 1, t: 'Shoots far and fast.', sp: ['fan', 'Volley', 'Loose a fan of nine arrows.', { n: 9, shot: 'p-arrow', m: 1.15, pierce: 1, sp: .11 }],
    en: 'Stormcaller', evo: 'stormcaller', et: 'Lightning jumps between five enemies.', e: { kind: 'chain', jumps: 5 } }),
  whip: W_('storm', 'arc', 3.1, 13, .8, { n_: 'Storm Whip', half: .55, kb: 1, hold: [45, 160, .5], t: 'A long, narrow lash.', sp: ['overload', 'Overload', 'Lightning jumps between ten enemies.', { n: 10, m: 1.8 }],
    en: 'Tempest Lash', evo: 'whip2', et: 'Each lash also throws lightning.', e: { range: 3.5, chain: 3 } }),
  tome: W_('storm', 'strike', 8, 20, 1.3, { n_: 'Thunder Tome', r: .9, hold: [100, 50, .34], t: 'Lightning falls on an enemy near the cursor.', sp: ['tempest', 'Tempest', 'Ten bolts strike around the cursor.', { n: 10, m: .9 }],
    en: 'Codex of Thunder', evo: 'tome2', et: 'Three bolts fall at once.', e: { n: 3 } }),
  // Gravetouched
  wand: W_('soul', 'shot', 7.5, 12, .7, { n_: 'Bone Wand', shot: 'p-bone', pierce: 2, hold: [50, 150, .46], t: 'Fires bone shards that pierce.', sp: ['fan', 'Bone Nova', 'Shards burst out in every direction.', { n: 16, shot: 'p-bone', m: 1.2, pierce: 4, sp: Math.PI / 8 }],
    en: 'Lich Scepter', evo: 'lich', et: 'Enemies it kills rise and fight for you.', e: { shot: 'p-soul', pierce: 4, raise: 1 } }),
  scythe: W_('soul', 'arc', 2.7, 24, 1.3, { n_: 'Grave Scythe', half: 1.5, kb: 2, hold: [105, 105, .42], t: 'A wide, slow reaping arc.', sp: ['whirl', 'Harvest', 'Reap all around you and heal from it.', { r: 3.2, m: 1, leech: .1 }],
    en: 'Reaper', evo: 'scythe2', et: 'Strikes all around you and heals you.', e: { half: 3.1, own: 'leech' } }),
  lantern: W_('soul', 'shot', 7, 9, .9, { n_: 'Soul Lantern', shot: 'p-soul', n: 2, spread: .5, spd: 7, seek: 1, hold: [50, 10, .46], t: 'Releases wisps that seek enemies.', sp: ['raise', 'Raise Dead', 'Three thralls climb out at the cursor.', { n: 3 }],
    en: 'Beacon of the Lost', evo: 'lantern2', et: 'Releases five wisps that pierce.', e: { n: 5, pierce: 2 } }),
  // Dawnguard
  shield: W_('holy', 'arc', 1.8, 15, 1.1, { n_: 'Iron Shield', half: .8, kb: 8, mana: 30, cd: 10, hold: [100, 100, .3], t: 'Bashes enemies back, and blocks a hit every 6 seconds.', sp: ['guard', 'Guard', 'Block every hit for 3 seconds.', { t: 3 }],
    en: 'Bulwark of Dawn', evo: 'bulwark', et: 'Each block rings out a circle of holy light.', e: { ring: [3, 2.6, .8] } }),
  mace: W_('holy', 'arc', 2, 19, .95, { n_: 'Dawn Mace', half: 1, kb: 5, ring: [3, 2.2, .7], hold: [50, 165, .46], t: 'Every third blow rings out a circle of light.', sp: ['nova', 'Daybreak', 'Holy light burns enemies and heals you.', { r: 3.8, m: 1.7, heal: 25 }],
    en: 'Morningstar', evo: 'mace2', et: 'Every blow rings out, and wider.', e: { ring: [1, 2.8, .8] } }),
  scepter: W_('holy', 'beam', 7, 18, 1.2, { n_: 'Sun Scepter', wide: .35, hold: [50, 140, .46], t: 'A ray of light through everything in line.', sp: ['rays', 'Sunburst', 'Ten rays in every direction.', { n: 10, m: 1.3 }],
    en: 'Zenith', evo: 'scepter2', et: 'Three rays at once.', e: { n: 3, spread: .3 } }),
  // Venomkin
  dagger: W_('venom', 'line', 1.8, 9, .34, { n_: 'Venom Dagger', wide: .5, own: 'poison', hold: [50, 160, .44], t: 'Very quick stabs that poison.', sp: ['nest', 'Nest', 'Eight serpents hunt your enemies.', { n: 8, m: 1.4 }],
    en: 'Hydra Fang', evo: 'hydra', et: 'Each stab also releases serpents.', e: { snakes: 2 } }),
  crossbow: W_('venom', 'shot', 7.5, 9, 1.1, { n_: 'Serpent Crossbow', shot: 'p-fang', n: 3, spread: .17, spd: 15, own: 'poison', hold: [100, 110, .36], aimed: 1, t: 'Three poisoned bolts at a time.', sp: ['fan', 'Fangburst', 'Eighteen bolts in every direction.', { n: 18, shot: 'p-fang', m: 1.2, pierce: 2, sp: Math.PI / 9 }],
    en: 'Basilisk Ballista', evo: 'crossbow2', et: 'Five heavy bolts that pierce.', e: { n: 5, pierce: 3 } }),
  flask: W_('venom', 'lob', 6, 8, 2, { n_: 'Plague Flask', r: 1.3, cloud: 2.6, own: 'poison', hold: [50, 20, .44], t: 'Shatters at the cursor and leaves a poison cloud.', sp: ['cloud', 'Miasma', 'A great poison cloud lingers at the cursor.', { r: 2.8, t: 5, m: .9 }],
    en: 'Pestilence', evo: 'flask2', et: 'Two flasks, and the clouds are larger.', e: { n: 2, r: 1.8 } }),
  // Thornwardens
  briar: W_('thorn', 'arc', 2.1, 15, .66, { n_: 'Briar Blade', half: 1, kb: 2, own: 'crit', hold: [50, 245, .44], t: 'Quick, barbed cuts that crit often.', sp: ['whirl', 'Thorn Dance', 'Spin through everyone around you.', { r: 2.8, m: .9 }],
    en: 'EmberThorn', evo: 'briar2', et: 'Every second cut raises a line of burning thorns.', e: { range: 2.4, spikes: 2, own: 'burn' } }),
  horn: W_('thorn', 'spikes', 5, 19, 1.35, { n_: 'Bramble Horn', r: .6, hold: [30, 40, .36], t: 'Thorns burst from the ground in a line.', sp: ['thicket', 'Thicket', 'Thorns erupt in every direction.', { n: 8, m: 1.1 }],
    en: 'Call of the Wood', evo: 'horn2', et: 'Three lines of thorns at once.', e: { n: 3, spread: .42 } }),
  wheel: W_('thorn', 'boomerang', 5.5, 14, 1.2, { n_: 'Bramble Wheel', spd: 9, pierce: 9, kb: 2, hold: [100, 100, .4], t: 'Rolls out and back, tearing at everyone on the way.', sp: ['axes', 'Wild Roses', 'Send eight wheels in every direction.', { n: 8, m: 1 }],
    en: 'Crown of Roses', evo: 'wheel2', et: 'Two wheels at once, rolling further.', e: { n: 2, spread: .5, range: 6.5 } }),
};
// A relic helps every weapon that touches it, and evolves a level 5 weapon of its own set.
const RELICS = {
  rune: { n_: 'Fire Rune', set: 'fire', aura: 'burn' }, moon: { n_: 'Moon Shard', set: 'ice', aura: 'slow' }, feather: { n_: 'Storm Feather', set: 'storm', aura: 'haste' },
  skull: { n_: 'Grave Skull', set: 'soul', aura: 'leech' }, bell: { n_: 'Saint’s Bell', set: 'holy', aura: 'might' }, ring: { n_: 'Serpent Ring', set: 'venom', aura: 'poison' }, heartthorn: { n_: 'Thorn Heart', set: 'thorn', aura: 'crit' },
};
const FX = { burn: 'burns', slow: 'slows', poison: 'poisons', haste: 'attacks 20% faster', might: 'deals 25% more damage', leech: 'heals you', push: 'pushes back', pierce: 'pierces further', multi: 'attacks with one more', reach: 'reaches 25% further', crit: 'crits twice as often' };
// Bonds: two weapons side by side in the Warpack. What each of the two gains.
const BONDS = [
  ['Envenomed Edge', 'sword', 'poison', 'dagger', 'burn'], ['Vanguard', 'sword', 'push', 'shield', 'haste'], ['Heavy Hands', 'axe', 'might', 'maul', 'might'], ['Hunter’s Kit', 'axe', 'multi', 'crossbow', 'pierce'],
  ['Wildfire', 'staff', 'poison', 'flask', 'burn'], ['Sunfire', 'staff', 'might', 'scepter', 'burn'], ['Frozen Arrows', 'bow', 'slow', 'orb', 'reach'], ['Twin Strings', 'bow', 'haste', 'crossbow', 'haste'],
  ['Frostbone', 'wand', 'slow', 'orb', 'multi'], ['Bone Ward', 'wand', 'pierce', 'shield', 'reach'], ['Long Reach', 'spear', 'reach', 'whip', 'reach'], ['Phalanx', 'spear', 'push', 'shield', 'might'],
  ['Shatterstorm', 'maul', 'crit', 'tome', 'slow'], ['High Magic', 'tome', 'haste', 'scepter', 'haste'], ['Forbidden Lore', 'tome', 'multi', 'lantern', 'multi'], ['Dusk and Dawn', 'scythe', 'crit', 'mace', 'leech'],
  ['Silent Harvest', 'scythe', 'haste', 'dagger', 'crit'], ['Last Rites', 'lantern', 'might', 'mace', 'might'], ['Ember and Thorn', 'sword', 'crit', 'briar', 'burn'], ['Overgrown', 'horn', 'poison', 'flask', 'reach'], ['Wild Hunt', 'horn', 'haste', 'bow', 'crit'], ['Rose Window', 'wheel', 'might', 'scythe', 'reach'], ['Live Wire', 'whip', 'crit', 'flask', 'haste'],
];
const POWER = 1.6; // every weapon's damage is multiplied by this
const SHARE = .5; // weapons that are not in your hand attack at this share of their power
const MAX_LV = 5, LV_XP = [0, 15, 42, 82, 135]; // kills a weapon needs for levels 1 to 5
const BAGS = { war: { n: 'Warpack', w: 6, h: 5 }, stash: { n: 'Stash', w: 6, h: 3 } }; // only the Warpack fights
const SLOTS = [['main', 'LMB'], ['rmb', 'RMB'], ['q', 'Q'], ['e', 'E']];

const Pack = {
  items: [], slots: {}, sets: {}, bonds: {},
  reset() { this.items = []; this.slots = { main: null, rmb: null, q: null, e: null }; this.refresh(); },
  def: it => WEAPONS[it.k] || RELICS[it.k],
  isWeapon: it => !!WEAPONS[it.k],
  icon: it => it.evo ? WEAPONS[it.k].evo : it.k,
  name(it) { return it.evo ? WEAPONS[it.k].en : this.def(it).n_; },
  size: it => ICONS[it.k],
  get war() { return this.items.filter(i => i.bag === 'war'); },
  // items that overlap the cells it would take; null when it does not fit inside the bag
  hits(it, gx, gy, bag = it.bag) { const { w, h } = this.size(it), B = BAGS[bag]; if (gx < 0 || gy < 0 || gx + w > B.w || gy + h > B.h) return null; return this.items.filter(o => o !== it && o.bag === bag && gx < o.gx + this.size(o).w && gx + w > o.gx && gy < o.gy + this.size(o).h && gy + h > o.gy); },
  free(it, bag) { const B = BAGS[bag]; for (let x = 0; x < B.w; x++) for (let y = 0; y < B.h; y++) { const h = this.hits(it, x, y, bag); if (h && !h.length) return [x, y]; } return null; },
  add(it) { for (const bag of ['war', 'stash']) { const p = this.free(it, bag); if (p) { [it.gx, it.gy] = p; it.bag = bag; this.items.push(it); this.settle(); return bag; } } return null; },
  remove(it) { this.items = this.items.filter(o => o !== it); this.settle(); },
  // moves to a cell. Whatever lies there makes room: it goes where the item came from, else elsewhere in its bag, else to the other bag.
  // With test set, nothing moves and the answer only says whether it would work.
  move(it, gx, gy, bag = it.bag, test) {
    const h = this.hits(it, gx, gy, bag); if (!h) return false; const all = [it, ...h], old = all.map(o => [o.gx, o.gy, o.bag]), set = (o, [x, y, b]) => { o.gx = x; o.gy = y; o.bag = b; }, area = o => this.size(o).w * this.size(o).h;
    h.forEach(o => { o.bag = null; }); set(it, [gx, gy, bag]);
    const ok = h.slice().sort((a, b) => area(b) - area(a)).every(o => { const was = old[0]; if (this.hits(o, ...was)?.length === 0) { set(o, was); return true; } for (const b of [bag, bag === 'war' ? 'stash' : 'war']) { const q = this.free(o, b); if (q) { set(o, [...q, b]); return true; } } return false; });
    if (!ok || test) all.forEach((o, n) => set(o, old[n])); if (ok && !test) this.settle(); return ok;
  },
  send(it, bag) { const p = this.free(it, bag); return !!p && this.move(it, p[0], p[1], bag); },
  // spells belong to weapons in the Warpack; empty slots fill up by themselves
  settle() { for (const k in this.slots) { const i = this.slots[k]; if (i && (i.bag !== 'war' || !this.items.includes(i))) this.slots[k] = null; } for (const it of this.war) if (this.isWeapon(it) && !Object.values(this.slots).includes(it)) { const s = SLOTS.find(([k]) => !this.slots[k]); if (s) this.slots[s[0]] = it; } this.refresh(); },
  assign(it, slot) { if (it.bag !== 'war') return false; const old = Object.keys(this.slots).find(k => this.slots[k] === it), other = this.slots[slot]; if (old) this.slots[old] = other; this.slots[slot] = it; return true; },
  touch(a, b) { if (a.bag !== b.bag) return false; const A = this.size(a), B = this.size(b), dx = Math.max(a.gx, b.gx) - Math.min(a.gx + A.w, b.gx + B.w), dy = Math.max(a.gy, b.gy) - Math.min(a.gy + A.h, b.gy + B.h); return (dx === 0 && dy < 0) || (dy === 0 && dx < 0); },
  find(k, bag) { return this.items.find(i => i.k === k && (!bag || i.bag === bag)); },
  has(set, n) { return (this.sets[set] || 0) >= n; }, // is this set bonus on?
  relicFor(w) { return this.war.find(r => r.k === SETS[this.def(w).set].relic && this.touch(w, r)); },
  ready(w) { return this.isWeapon(w) && !w.evo && w.lv >= MAX_LV && w.bag === 'war' && !!this.relicFor(w); },
  evolve(w) { if (!this.ready(w)) return false; const r = this.relicFor(w); w.evo = true; this.remove(r); return true; },
  refresh() { // works out what every weapon gains from its neighbours and sets
    const war = this.war, seen = {}; this.sets = {}; for (const i of war) { const s = this.def(i).set; if (!seen[i.k]) { seen[i.k] = 1; this.sets[s] = (this.sets[s] || 0) + 1; } }
    for (const w of this.items) if (this.isWeapon(w)) { const d = WEAPONS[w.k]; w.fx = {}; w.kin = 0; if (d.own) w.fx[d.own] = true; if (w.evo) { w.fx[RELICS[SETS[d.set].relic].aura] = true; if (d.e.own) w.fx[d.e.own] = true; } if (w.bag !== 'war') continue; if (this.has('fire', 4)) w.fx.burn = true; for (const o of war) if (o !== w && this.touch(w, o)) { if (RELICS[o.k]) w.fx[RELICS[o.k].aura] = true; else if (WEAPONS[o.k].set === d.set) w.kin++; } }
    this.bonds = {}; for (const [n, a, fa, b, fb] of BONDS) { const A = this.find(a, 'war'), B = this.find(b, 'war'); if (A && B && this.touch(A, B)) { this.bonds[n] = true; A.fx[fa] = true; B.fx[fb] = true; } }
  },
  spec(it) { const d = WEAPONS[it.k], s = it.evo ? { ...d, ...d.e } : { ...d }; if (it.fx.reach) s.range *= 1.25; if (it.fx.pierce) s.pierce += 3; if (it.fx.multi) { s.n++; s.half = Math.min(3.1, s.half * 1.3); } return s; },
  dmg(it) { return WEAPONS[it.k].dmg * POWER * (1 + .25 * (it.lv - 1)) * (it.evo ? 1.5 : 1) * (it.fx.might ? 1.25 : 1) * (1 + .1 * it.kin) * (this.has('fire', 2) ? 1.15 : 1) * (1 + .06 * Meta.rank('might')); },
  rate(it) { return WEAPONS[it.k].rate * (it.fx.haste ? .8 : 1) / (1 + (this.has('storm', 2) ? .12 : 0) + (this.has('storm', 4) ? .15 : 0)); },
  gain(n) { const up = []; for (const w of this.war) if (this.isWeapon(w) && w.lv < MAX_LV) { w.xp += n; while (w.lv < MAX_LV && w.xp >= LV_XP[w.lv]) { w.lv++; if (!up.includes(w)) up.push(w); } } return up; },
  raise(it, n) { it.lv = Math.min(MAX_LV, it.lv + n); it.xp = Math.max(it.xp, LV_XP[it.lv - 1]); },
};
function makeItem(k, lv = 1) { lv = Math.min(MAX_LV, lv); return { k, lv, xp: LV_XP[lv - 1], evo: false, gx: 0, gy: 0, bag: 'war', cd: 0, auto: Math.random() * .4, fx: {}, kin: 0, swings: 0, sw: 0 }; }

// What stays with you between runs
const UPGRADES = { vigor: ['Vigor', '15 more maximum health', 5, 20], might: ['Might', '6% more damage', 5, 25], swift: ['Swiftness', '4% more speed', 3, 25], mend: ['Mending', 'Heal 6 more after each room', 4, 20], fate: ['Fate', 'One more reroll in each run', 3, 30], forge: ['Old Steel', 'Weapons you find are one level higher', 2, 60] };
const Meta = {
  // floors: how many are open. armory: weapons bought for good. keep: the item saved from the last run. all: every gate open, for testing
  d: { embers: 0, ranks: {}, runs: 0, wins: 0, best: 0, floors: 1, armory: [], keep: null, all: false }, KEY: 'emberthorn3d-1',
  load() { try { Object.assign(this.d, JSON.parse(localStorage.getItem(this.KEY) || '{}')); } catch {} const d = this.d; this.rescue(); if (d.wins && d.floors < 2) d.floors = 2; if (!Array.isArray(d.armory)) d.armory = []; if (d.keep && !(WEAPONS[d.keep.k] || RELICS[d.keep.k])) d.keep = null; },
  // one version (2027-01-02) kept its progress under the wrong name: put both together
  rescue() { try { const o = JSON.parse(localStorage.getItem('undefined')), d = this.d; if (!o || !o.ranks || !('embers' in o)) return; d.embers += +o.embers || 0; for (const k in o.ranks) d.ranks[k] = Math.max(d.ranks[k] || 0, o.ranks[k]); d.runs += o.runs || 0; d.wins += o.wins || 0; d.best = Math.max(d.best, o.best || 0); d.floors = Math.max(d.floors || 1, o.floors || 1); d.armory = [...new Set([...(d.armory || []), ...(o.armory || [])])]; d.keep = o.keep || d.keep; d.start = o.start || d.start; d.all = !!(d.all || o.all); this.save(); localStorage.removeItem('undefined'); } catch {} },
  owns(k) { return STARTERS.includes(k) || this.d.armory.includes(k); }, opens(floor, long) { return long || this.d.all || floor < this.d.floors; }, save() { try { localStorage.setItem(this.KEY, JSON.stringify(this.d)); } catch {} },
  rank(k) { return this.d.ranks[k] || 0; }, cost(k) { return UPGRADES[k][3] * (this.rank(k) + 1); },
  earn(n) { this.d.embers += n; this.save(); },
  buy(k) { const c = this.cost(k); if (this.rank(k) >= UPGRADES[k][2] || this.d.embers < c) return false; this.d.embers -= c; this.d.ranks[k] = this.rank(k) + 1; this.save(); return true; },
};
Meta.load();
