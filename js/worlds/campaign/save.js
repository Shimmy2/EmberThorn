// A checkpoint save holds progression, never a live roguelite room snapshot.
const runePractice = campaignMode && new URLSearchParams(location.search).get('runes') === '1';
// Two columns of runes, five weapons and room for swaps.
if (runePractice) BAGS.stash.w = 8;
const CampaignSave = {
  KEY: runePractice ? 'emberthorn-rune-practice-1' : 'emberthorn-campaign-1',
  read() {
    try {
      const data = JSON.parse(localStorage.getItem(this.KEY));
      if (data?.version !== 1 || !Number.isInteger(data.checkpoint) ||
          !Watches[data.checkpoint] || !Array.isArray(data.pack) ||
          !data.pack.every(i => i && (Object.hasOwn(WEAPONS,i.k) || Object.hasOwn(RELICS,i.k)) &&
            Object.hasOwn(BAGS,i.bag) && Number.isInteger(i.gx) && Number.isInteger(i.gy) &&
            Number.isInteger(i.lv) && i.lv >= 1 && i.lv <= MAX_LV)) return null;
      return data;
    } catch { return null; }
  },
  write() {
    const w = UI.w;
    if (!w?.run || !['play','pack','pause'].includes(UI.mode)) return false;
    const { checkpoint, shortcut, kills, time, embers } = w.run;
    const data = {
      version: 1, checkpoint, shortcut, kills, time, embers,
      practiceWeapons: runePractice || undefined,
      opened:w.run.opened, stairs:w.run.stairs, rewards: w.run.rewards,
      pack: Pack.items.map(({k,lv,xp,evo,gx,gy,bag,turn,runeCharge,chargedRunes,copyRank}) => ({
        k,lv,xp,evo,gx,gy,bag,turn,runeCharge,copyRank,
        sources:chargedRunes?.map(r=>Pack.items.indexOf(r)),
      })),
      slots: Object.fromEntries(SLOTS.map(([k]) => [k, Pack.items.indexOf(Pack.slots[k])])),
    };
    try { localStorage.setItem(this.KEY, JSON.stringify(data)); return true; }
    catch { return false; }
  },
  load() {
    const data = this.read();
    if (!data) return false;
    const w = UI.w;
    Pack.reset();
    Pack.items = data.pack.map(item => Object.assign(makeItem(item.k, item.lv), item));
    const oldWidth=BAGS.stash.w;
    CubeLayout.restore();
    if(BAGS.stash.w!==oldWidth){
      const stash=$('#stash'), cells=stash.querySelector('.cells');
      stash.style.aspectRatio=BAGS.stash.w+'/'+BAGS.stash.h;
      cells.style.gridTemplateColumns='repeat('+BAGS.stash.w+',1fr)';
      for(let i=oldWidth;i<BAGS.stash.w;i++)for(let y=0;y<BAGS.stash.h;y++)cells.append(el('i'));
    }
    for (const [key] of SLOTS) Pack.slots[key] = Pack.items[data.slots?.[key]] || null;
    Pack.settle();
    Pack.items.forEach((it,i)=>{
      if(!Pack.isWeapon(it))return;
      const saved=data.pack[i];
      if(Array.isArray(saved.sources)){
        it.chargedRunes=it.linkedRunes.filter(r=>saved.sources.includes(Pack.items.indexOf(r)));
      } else if(saved.storedPower){
        // Old saves held a single power value without the source identity.
        const match=it.linkedRunes.find(r=>RuneLinks.shapes[r.k].power===saved.storedPower);
        if(match)it.chargedRunes=[match];
      }
    });
    if (runePractice && !data.practiceWeapons) w.addPracticeWeapons();
    w.run = w.initialState();
    for (const key of ['checkpoint','shortcut','stairs','kills','time','embers']) {
      if (typeof data[key] === typeof w.run[key]) w.run[key] = data[key];
    }
    for (const {id,pool} of Caches) {
      if (Array.isArray(data.opened) ? data.opened.includes(id) : data[id]===true) w.run.opened.push(id);
      const choices=data.rewards?.[id];
      if(Array.isArray(choices) && choices.length===3 && new Set(choices).size===3 &&
          choices.every(k=>pool.includes(k))) w.run.rewards[id]=choices;
    }
    w.respawn();
    return true;
  },
};
