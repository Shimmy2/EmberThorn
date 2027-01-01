// A checkpoint save holds progression, never a live roguelite room snapshot.
const CampaignSave = {
  KEY: 'emberthorn-campaign-1',
  read() {
    try {
      const data = JSON.parse(localStorage.getItem(this.KEY));
      if (data?.version !== 1 || !Number.isInteger(data.checkpoint) ||
          !Crossing.shrines[data.checkpoint] || !Array.isArray(data.pack) ||
          !data.pack.every(i => i && (Object.hasOwn(WEAPONS,i.k) || Object.hasOwn(RELICS,i.k)) &&
            Object.hasOwn(BAGS,i.bag) && Number.isInteger(i.gx) && Number.isInteger(i.gy) &&
            Number.isInteger(i.lv) && i.lv >= 1 && i.lv <= MAX_LV)) return null;
      return data;
    } catch { return null; }
  },
  write() {
    const w = UI.w;
    if (!w?.run || !['play','pack','pause'].includes(UI.mode)) return false;
    const { checkpoint, shortcut, treasure, kills, time, embers } = w.run;
    const data = {
      version: 1, checkpoint, shortcut, treasure, kills, time, embers,
      pack: Pack.items.map(({k,lv,xp,evo,gx,gy,bag}) => ({k,lv,xp,evo,gx,gy,bag})),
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
    for (const [key] of SLOTS) Pack.slots[key] = Pack.items[data.slots?.[key]] || null;
    Pack.settle();
    w.run = w.initialState();
    for (const key of ['checkpoint','shortcut','treasure','kills','time','embers']) {
      if (typeof data[key] === typeof w.run[key]) w.run[key] = data[key];
    }
    w.respawn();
    return true;
  },
};
