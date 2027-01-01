// Campaign-specific rules. World 1 still instantiates World directly.
class CampaignWorld extends World {
  initialState() {
    return { floor: 0, depth: 0, seed: 20270101, coop: false, hp: 0, time: 0,
      kills: 0, embers: 0, checkpoint: 0, shortcut: false, treasure: false, west: false, east: false,
      rewards: Object.fromEntries(Crossing.chests.map(c => [c.id, pickFrom(c.pool)])) };
  }

  newRun() {
    this.run = this.initialState();
    Pack.reset();
    Pack.add(makeItem('bow'));
    Pack.find('bow').auto = 0;
    this.respawn();
  }

  respawn() {
    this.won = false;
    this.keys = {};
    this.castQ = null;
    this.mouse.l = false;
    this.p = { hp: this.maxHp, mana: PLAYER.mana };
    this.mountRoom(buildCrossing);
    for (const [k,x,y] of Crossing.enemies) this.mob(k,x,y);
    this.gate = this.run.shortcut ? null : this.marker('bars', Crossing.gate);
    this.arenaCleared = false;
    this.bars = [];
    this.caches = new Map();
    for (const c of Crossing.chests) {
      if (!c.boss && !this.run[c.id]) this.caches.set(c, this.marker('chest', c));
    }
    this.prompt = '';
    $('#died').hidden = true;
    $('#place').textContent = Crossing.name;
    UI.boss(null);
    UI.refresh();
    this.updatePrompt();
  }

  marker(key, at) {
    const [x,y] = iso(at.x,at.y);
    this.glow(at.x,at.y,125);
    return this.spr(key,x,y,.8).setDepth(y);
  }

  // Exploration never needs a wave clear, reward draft or last-enemy arrow.
  clearRoom() {}
  pointer() {}

  sealArena(locked) {
    for (const bar of this.bars) bar.destroy();
    this.bars = [];
    for (const door of Crossing.arena.doors) {
      this.g[Math.floor(door.y)][Math.floor(door.x)] = locked ? T.PROP : T.FLOOR;
      if (locked) this.bars.push(this.marker('bars', door));
    }
    this.findPaths();
  }

  enterArena() {
    const a = Crossing.arena, p = this.p;
    if (this.boss || this.arenaCleared || p.x < a.left+p.r || p.x > a.right-p.r ||
        p.y < a.top || p.y >= a.bottom) return;
    this.sealArena(true);
    const b = this.boss = this.mob('bishop', 14.5, 7.5);
    // Keep the fight inside the gallery. The original blink and summons use the whole map.
    b.d = {...b.d, moves:['fan','ring','rain']};
    b.hp = b.max = 650;
    b.dmg = 16;
    b.awake = true;
    b.state = 'rest';
    b.t = 1.5;
    UI.boss(b);
    UI.banner(b.d.n);
    Sound.play('roar');
  }

  campaignKill(e) {
    if (e !== this.boss) return;
    this.boss = null;
    for (const shot of this.shots) if (shot.foe === e) {
      shot.life = 0;
      shot.dmg = 0;
    }
    this.arenaCleared = true;
    this.sealArena(false);
    this.shake(10);
    UI.boss(null);
    UI.banner('Gallery unsealed');
    for (const c of Crossing.chests) {
      if (c.boss && !this.run[c.id]) this.caches.set(c, this.marker('chest', c));
    }
  }

  // Keep patrols out of the doorway even when chasing the player.
  walk(e, dx, dy) {
    const a = Crossing.arena;
    if (e.d && !e.d.boss && Math.abs(e.y - a.doors[0].y) < 1 &&
        e.x+dx > a.left-1-e.d.r && e.x+dx < a.right+1+e.d.r) dx = 0;
    super.walk(e, dx, dy);
  }

  think(e, dt) {
    if (!e.awake && !e.d.urn && !e.flash &&
        (hyp(e.x-this.p.x,e.y-this.p.y) > 5 || !this.sees(e,this.p))) return;
    super.think(e,dt);
  }

  step(dt) {
    super.step(dt);
    if (this.p.dead > 0) return;
    this.enterArena();
    const use = this.keys.KeyF;
    this.keys.KeyF = false;
    this.updatePrompt(use);
  }

  updatePrompt(use = false) {
    const p = this.p, r = this.run;
    const near = at => hyp(at.x-p.x,at.y-p.y) < 1.65;
    const shrine = Crossing.shrines.findIndex(near);
    const chest = [...this.caches.keys()].find(near);
    let hint = r.shortcut ? 'Bridge open · Return to West Watch' :
      'Follow the candles north to the gallery';
    if (this.boss) hint = 'Doors sealed · Defeat the Bone Bishop';
    else if (!this.arenaCleared && Crossing.arena.doors.some(near)) hint = 'Boss arena · Entering seals both doors';
    else if (this.arenaCleared && !r.treasure) hint = 'Claim the chest at the north end of the gallery';
    else if (this.arenaCleared && !r.shortcut) hint = 'Head east, then south to open the bridge';
    if (shrine >= 0) {
      hint = 'F · Rest at ' + Crossing.shrines[shrine].name + ' · Enemies return';
      if (use) {
        r.checkpoint = shrine;
        this.respawn();
        UI.banner(Crossing.shrines[shrine].name);
        this.persist();
        return;
      }
    } else if (this.gate && near(Crossing.gate)) {
      const farSide = p.x > Crossing.gate.x;
      hint = farSide ? 'F · Raise the bridge gate' : 'Barred from the east bank';
      if (use && farSide) {
        r.shortcut = true;
        this.gate.destroy();
        this.gate = null;
        this.g[Math.floor(Crossing.gate.y)][Math.floor(Crossing.gate.x)] = T.FLOOR;
        this.findPaths();
        UI.banner('Shortcut opened');
        this.persist();
      }
    } else if (chest) {
      hint = 'F · Open chest';
      if (use && this.take({it:makeItem(r.rewards[chest.id])})) {
        r[chest.id] = true;
        this.caches.get(chest).destroy();
        this.caches.delete(chest);
        Sound.play('chest');
        this.persist();
      }
    } else if (r.shortcut && p.x < 14 && p.y > 17) hint = 'Shortcut unlocked · Explore the gallery';
    if (hint !== this.prompt) {
      this.prompt = hint;
      $('#goal').textContent = hint;
    }
  }

  persist() {
    if (!Save.write()) UI.toast('Checkpoint could not be saved in this browser.');
  }

  configureMenu() {
    $('#switch-world').textContent = 'World 1 · Roguelite';
    $('#mode-description').textContent = 'World 2 · The Ashen Crossing. Find the far side of the barred bridge. Press F near braziers, gates and chests.';
    $('#aim-help').textContent = 'Aim and hold left click to fire your Warpack';
    $('#spell-keys').textContent = 'R, right click, Q, E';
    $('#together').hidden = true;
    $('#hearthB').hidden = true;
    $('#restart').textContent = 'Return to checkpoint';
    $('#restart').onclick = () => { this.respawn(); UI.resume(); this.persist(); };
    const leave = el('button', 'btn big', 'Save and return to title');
    leave.onclick = () => {
      if (!Save.write()) { $('#savet').textContent = 'Save failed. Still paused.'; return; }
      UI.mode = 'title';
      UI.title();
      UI.show('title');
    };
    $('#pause .row').append(leave);
    $('#play').onclick = () => {
      if (Save.read() && !UI.sure) {
        UI.sure = true;
        $('#play').textContent = 'Replace campaign save?';
        return;
      }
      Sound.start();
      this.newRun();
      UI.resume();
      this.persist();
      UI.banner(Crossing.name);
    };
  }
}

const CampaignUI = {
  title() {
    const save = Save.read();
    this.sure = false;
    $('#play').textContent = save ? 'New campaign' : 'Enter World 2';
    $('#play').classList.toggle('hot', !save);
    $('#cont').hidden = $('#contt').hidden = !save;
    if (save) $('#contt').textContent = 'Checkpoint · ' + Crossing.shrines[save.checkpoint].name;
  },
  died() {
    this.w.persist();
    $('#died').textContent = 'Returning to ' + Crossing.shrines[this.w.run.checkpoint].name;
    $('#died').hidden = false;
  },
  end() {
    this.w.respawn();
    this.w.persist();
  },
};
