// Campaign-specific rules. World 1 still instantiates World directly.
class CampaignWorld extends World {
  initialState() {
    return { floor: 0, depth: 0, seed: 20270101, coop: false, hp: 0, time: 0,
      kills: 0, embers: 0, checkpoint: 0, shortcut: false, treasure: false };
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
    this.galleryChest = this.run.treasure ? null : this.marker('chest', Crossing.treasure);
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

  think(e, dt) {
    if (!e.awake && !e.d.urn && !e.flash &&
        (hyp(e.x-this.p.x,e.y-this.p.y) > 5 || !this.sees(e,this.p))) return;
    super.think(e,dt);
  }

  step(dt) {
    super.step(dt);
    if (this.p.dead > 0) return;
    const use = this.keys.KeyF;
    this.keys.KeyF = false;
    this.updatePrompt(use);
  }

  updatePrompt(use = false) {
    const p = this.p, r = this.run;
    const near = at => hyp(at.x-p.x,at.y-p.y) < 1.65;
    const shrine = Crossing.shrines.findIndex(near);
    let hint = r.shortcut ? 'Bridge open · Return to West Watch' :
      'Follow the candles north to East Watch';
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
    } else if (this.galleryChest && near(Crossing.treasure)) {
      hint = 'F · Open the gallery chest';
      if (use && this.take({it:makeItem(Crossing.treasure.item)})) {
        r.treasure = true;
        this.galleryChest.destroy();
        this.galleryChest = null;
        this.persist();
      }
    } else if (r.shortcut && p.x < 14) hint = 'Shortcut unlocked · Explore the gallery';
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
