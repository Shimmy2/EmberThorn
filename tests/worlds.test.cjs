// Run with node --test. Load the production scripts in page order with graphics
// and DOM stubs. Real combat state, map generation, inventory and saves run here.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const vm = require('node:vm');
const read = file => readFileSync(resolve(__dirname,'..',file),'utf8');

function boot(search, storage = new Map()) {
  const elements = new Map();
  function element() {
    return {insertAdjacentHTML(){},setAttribute(k,v){this[k]=v;},blur(){},click(){this.onclick();},style:{setProperty(){}}, dataset:{}, children:[], classList:{toggle(){},add(){},remove(){}},
      set innerHTML(value){this.html=value;this.children=[];},get innerHTML(){return this.html;},
      append(...nodes){ this.children.push(...nodes); }, querySelector:element };
  }
  const document = {
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector,element());
      return elements.get(selector);
    },
    getElementById(id){return this.querySelector('#'+id);}, querySelectorAll:()=>[], createElement:element, addEventListener(){},
    fonts:{load:()=>new Promise(()=>{})},
  };
  const listeners = {};
  const ctx=vm.createContext({
    document, location:{search}, URLSearchParams, addEventListener(type,fn){ (listeners[type] ??= []).push(fn); }, removeEventListener(type,fn){ listeners[type]=(listeners[type]||[]).filter(f=>f!==fn); }, setInterval(){},
    setTimeout(){}, matchMedia:()=>({matches:false}), Phaser:{Scene:class {}},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    innerWidth:1200,innerHeight:800,
  });
  for (const [,file] of read('index.html').matchAll(/<script src="(js\/[^"]+)"/g)) {
    vm.runInContext(read(file),ctx,{filename:file});
  }
  vm.runInContext('ART["p-fire"] = ART["p-soul"] = ART.bars = ART["p-arrow"] = ART["p-frost"] = {ox:.5,oy:.5,s:1}', ctx);
  const api=vm.runInContext('({world,World,CampaignWorld,UI,Save,Meta,Pack,makeItem,Armory,Crossing,Highroad,Shore,Underworks,Belfry,Passages,Caches,Watches,CubeHUD,RuneLinks,CampaignWeapons,MAP_W,Sound})',ctx);
  const {world:w,UI}=api;
  function drawable() {
    const obj = new Proxy({}, {get:(target,key)=>target[key] ?? (()=>obj)});
    return obj;
  }
  Object.assign(w,{children:drawable(),tweens:drawable(),textures:{exists:()=>false},
    add:drawable(),mouse:{x:0,y:0},keys:{},cam:{},zoom:1,spr:drawable,bake(){},textStyle:{}});
  UI.toast=UI.banner=api.Sound.play=api.Sound.start=()=>{};
  UI.ready();
  return {...api,storage,emit:(type,event)=>listeners[type].forEach(fn=>fn(event)),find:s=>document.querySelector(s)};
}

function startBridge(w,find,pack){
  find('#play').onclick();
  Object.assign(w.p,w.area.chest);
  w.updatePrompt(true);
  assert.ok(pack.send(pack.find('sword'),'war'));
  Object.assign(w.p,w.area.exit);
  w.updatePrompt(true);
}

test('default World 1 still generates doors, saves, restores and advances to a boss',()=>{
  const {world:w,World,Save,Meta,Pack,makeItem,UI,storage}=boot('');
  assert.equal(w.constructor,World);
  assert.equal(Meta.KEY,'emberthorn-1');
  w.newRun();
  assert.equal(w.run.room,1);
  assert.equal(w.map.doors.length,3);
  assert.ok(w.ents.length);
  Pack.add(makeItem('bow'));
  UI.mode='play';
  assert.ok(Save.write());
  const seed=w.run.seed;
  UI.mode='title';
  assert.ok(Save.load());
  assert.equal(w.run.seed,seed);
  assert.equal(Pack.items[0].k,'bow');
  w.enter('boss');
  assert.ok(w.boss);
  UI.died();
  assert.equal(storage.has('emberthorn-run'),false);
});

test('World 2 supports a long route, a one-way unlock, a cache and a checkpoint across death and reload',()=>{
  const storage=new Map([['emberthorn-run','original'],['emberthorn-1','{}']]);
  const {world:w,CampaignWorld,Pack,UI,Save,Crossing,MAP_W,find}=boot('?world=2',storage);
  assert.equal(w.constructor,CampaignWorld);
  assert.equal(find('#together').hidden,true);
  startBridge(w,find,Pack);
  assert.equal(UI.mode,'play');
  w.run.checkpoint=0; w.respawn();
  const route=()=>w.flow[20*MAP_W+18];
  const long=route();
  assert.ok(long>30);
  for (const [,x,y] of Crossing.pockets.flat()) assert.ok(w.flow[Math.floor(y)*MAP_W+Math.floor(x)]>=0);
  function use(x,y) { Object.assign(w.p,{x,y}); w.keys.KeyF=true; w.step(.01); }
  use(13.5,20.5);
  assert.equal(w.run.shortcut,false);
  const rewards = Object.fromEntries(Crossing.chests.map(c=>[c.id,w.run.rewards[c.id][0]]));
  const choose=()=>{ assert.equal(UI.mode,'draft'); assert.ok(w.claim(w.opts[0])); };
  for (const c of Crossing.chests) assert.ok(c.pool.includes(rewards[c.id]));
  use(5.5,8.5); choose();
  assert.ok(Pack.find(rewards.west,'stash'));
  use(9.5,7.5);
  assert.equal(w.boss,null);
  use(10.5,7.5);
  assert.ok(w.boss);
  assert.equal(w.caches.has(Crossing.chests[1]),false);
  for (const d of Crossing.arena.doors) assert.ok(w.wallAt(d.x,d.y));
  assert.equal(w.flow[8*MAP_W+21],-1);
  const remaining=w.ents.length-1;
  w.kill(w.boss);
  assert.equal(w.ents.length,remaining);
  assert.equal(w.boss,null);
  for (const d of Crossing.arena.doors) assert.equal(w.wallAt(d.x,d.y),false);
  assert.equal(UI.mode,'end');
  assert.equal(Save.read().completed,true);
  find('#again').onclick();
  use(14.5,4.5); choose();
  assert.ok(Pack.find(rewards.treasure,'stash'));
  use(23.5,6.5); choose();
  assert.ok(Pack.find(rewards.east,'stash'));
  use(15.5,20.5);
  assert.equal(w.run.shortcut,true);
  use(7.5,20.5);
  assert.ok(route()>0 && route()<long);
  use(21.5,8.5);
  w.p.inv=0;
  w.hurt(999);
  assert.ok(w.p.dead>0);
  w.p.dead=.001;
  w.step(.01);
  assert.equal(w.p.hp,w.maxHp);
  assert.equal(w.p.x,21.5);
  assert.equal(w.gate,null);
  assert.equal(w.caches.size,0);
  assert.ok(Save.read());
  const next=boot('?world=2',storage);
  next.world.newRun();
  assert.ok(next.Save.load());
  assert.equal(next.world.run.checkpoint,1);
  assert.equal(next.world.gate,null);
  assert.equal(next.world.caches.size,0);
  for (const k of Object.values(rewards)) assert.ok(next.Pack.find(k));
  next.Meta.earn(5);
  assert.equal(storage.get('emberthorn-run'),'original');
  assert.equal(storage.get('emberthorn-1'),'{}');
});

test('campaign title preview and restarts cannot overwrite either saved game by accident',()=>{
  const storage=new Map();
  const first=boot('?world=2',storage);
  first.find('#play').onclick();
  first.world.run.checkpoint=1;
  assert.ok(first.Save.write());
  const saved=storage.get(first.Save.KEY);
  const title=boot('?world=2',storage);
  title.world.newRun(); // Phaser creates a paused background scene before Play
  assert.equal(title.Save.write(),false);
  title.find('#play').onclick();
  assert.equal(storage.get(title.Save.KEY),saved);
  assert.equal(title.UI.mode,'title');
  title.find('#cont').onclick();
  assert.equal(title.world.run.checkpoint,1);
  assert.equal(title.UI.mode,'play');
  const rogue=boot('?world=1',storage);
  rogue.world.newRun();
  rogue.UI.died();
  assert.equal(storage.get(title.Save.KEY),saved);
});

test('campaign hold fires ready weapons independently, release recharges, specials disabled',()=>{
  const {world:w,Pack,makeItem,emit,find}=boot('?world=2');
  startBridge(w,find,Pack);
  Pack.add(makeItem('orb'));
  w.cur=[w.p.x+1,w.p.y];
  w.ents=[];
  const shots=[], spells=[];
  w.fire=it=>shots.push(it.k);
  w.cast=slot=>spells.push(slot);
  const click={button:0,target:{closest:()=>false}};
  w.hero(.5);
  assert.deepEqual(shots,[]);
  Pack.find('orb').auto=.2;
  emit('mousedown',click);
  w.hero(.01);
  assert.deepEqual(shots,['sword']);
  emit('mouseup',click);
  w.hero(.05);
  emit('mousedown',click);
  w.hero(.01);
  assert.deepEqual(shots,['sword']);
  w.hero(.2);
  assert.deepEqual(shots,['sword','orb']);
  w.hero(.5);
  assert.deepEqual(shots,['sword','orb','sword']);
  assert.deepEqual(spells,[]);
  emit('mouseup',click);
  w.hero(3);
  assert.equal(shots.length,3);
  for(const code of ['KeyR','KeyQ','KeyE']){
    emit('keydown',{code});
    w.hero(.01);
  }
  emit('mousedown',{...click,button:2});
  w.hero(.01);
  assert.deepEqual(spells,[]);
  emit('mousedown',click);
  w.hero(.01);
  assert.deepEqual(shots.slice(3).sort(),['orb','sword']);
});

test('World 1 keeps proximity autofire and left-click spell',()=>{
  const {world:w,Pack,makeItem}=boot('');
  w.newRun();
  Pack.add(makeItem('bow'));
  w.cur=[w.p.x+1,w.p.y];
  w.ents=[{x:w.p.x+1,y:w.p.y,d:{r:.2}}];
  const actions=[];
  w.fire=it=>actions.push(it.k);
  w.cast=slot=>actions.push(slot);
  w.hero(.5);
  w.mouse.l=true;
  w.hero(.01);
  assert.deepEqual(actions,['bow','main']);
});

test('campaign death resets a sealed arena and patrols, kills never roll loot',()=>{
  const {world:w,find,Crossing,Pack}=boot('?world=2');
  startBridge(w,find,Pack);
  w.run.checkpoint=0; w.respawn();
  w.drop=()=>assert.fail('kill generated a drop');
  for (const e of [...w.ents]) { e.champ=true; w.kill(e); }
  assert.equal(Pack.items.length,1);
  Object.assign(w.p,{x:18.5,y:7.5});
  w.step(.01);
  const boss=w.boss;
  assert.ok(boss);
  w.walk(w.p,.3,0);
  assert.equal(w.p.x,18.5);
  w.p.inv=0;
  w.hurt(999);
  w.p.dead=.001;
  w.step(.01);
  assert.equal(w.p.x,Crossing.shrines[0].x);
  assert.equal(w.ents.length,Crossing.pockets.flat().length);
  assert.equal(w.boss,null);
  assert.equal(w.bars.length,0);
  Object.assign(w.p,{x:10.5,y:7.5});
  w.step(.01);
  assert.notEqual(w.boss,boss);
  assert.equal(w.boss.hp,w.boss.max);
  w.p.inv=30;
  for (let i=0;i<190 && !w.shots.some(s=>s.foe===w.boss);i++) w.step(.02);
  assert.ok(w.shots.some(s=>s.foe===w.boss));
  w.kill(w.boss);
  assert.equal(w.items.length,0);
});

test('all outdoor encounters, passages and randomized caches are reachable',()=>{
  const {world:w,Pack,Highroad,Shore,Underworks,Passages,Watches,Caches,MAP_W,find}=boot('?world=2');
  startBridge(w,find,Pack);
  assert.equal(w.area,Highroad);
  assert.equal(Caches.length,16);
  for(const area of [Highroad,Underworks,Shore]){
    w.travel(Watches.find(s=>s.area===area));
    for(const point of [...area.chests,...w.ents,...w.links,...area.shrines]){
      const {x,y}=point;
      assert.ok(w.flow[Math.floor(y)*MAP_W+Math.floor(x)]>=0,area.name+' '+x+','+y);
      assert.equal(w.blocked(x,y,.28),false);
    }
  }
  for(const {id,pool} of Caches){
    const offers=w.run.rewards[id];
    assert.equal(new Set(offers).size,3);
    assert.ok(offers.every(k=>pool.includes(k)));
  }
});

test('one choice persists, leaving a chest does not reroll, travel preserves kills until rest',()=>{
  const {world:w,find,UI,Save,Pack,Passages,Highroad,Shore,Underworks,Crossing}=boot('?world=2');
  startBridge(w,find,Pack);
  function use({x,y}){Object.assign(w.p,{x,y}); w.updatePrompt(true);}
  const c=Highroad.chests.find(c=>c.id==='pilgrim');
  const options=w.run.rewards[c.id].join();
  use(c);
  assert.equal(UI.mode,'draft');
  assert.equal(w.paused,true);
  find('#skip').onclick();
  assert.ok(w.caches.has(c));
  assert.ok(Save.load());
  use(c);
  assert.equal(w.opts.map(o=>o.k).join(),options);
  const old=w.opts;
  assert.ok(w.claim(old[1]));
  assert.equal(w.claim(old[2]),false);
  assert.ok(Pack.find(old[1].k));
  assert.ok(Save.load());
  assert.equal(w.caches.has(c),false);
  w.kill(w.ents[0]);
  const count=w.ents.length;
  w.p.hp=55;
  use(Passages[0]);
  assert.equal(w.area,Highroad);
  assert.match(w.prompt,/Locked/);
  use(Highroad.landing);
  assert.equal(w.run.planks,false);
  use(Passages[2]);
  assert.equal(w.area,Highroad);
  use(Highroad.winch);
  assert.equal(w.run.planks,true);
  use(Passages[2]);
  assert.equal(w.area,Underworks);
  assert.equal(w.p.hp,55);
  use(Passages[3]);
  assert.equal(w.ents.length,count);
  use(Passages[2]);
  use(Passages[6]);
  assert.equal(w.area,Shore);
  use(Shore.shrines[0]);
  assert.ok(Save.load());
  assert.equal(w.area,Shore);
  use(Passages[4]);
  use(Passages[8]);
  w.step(3);
  assert.equal(w.area,Crossing);
  assert.equal(w.run.crownOpen,false);
  use(Passages[1]);
  assert.equal(w.run.crownOpen,true);
  assert.equal(w.area,Crossing);
  assert.ok(Save.load());
  assert.equal(w.run.crownOpen,true);
  assert.equal(w.run.planks,true);
  use(Passages[4]);
  use(Passages[8]);
  w.step(3);
  use(Passages[1]);
  assert.equal(w.area,Highroad);
  assert.equal(w.ents.length,count+1);
  use(Passages[0]);
  assert.equal(w.area,Crossing);
});

test('campaign patrols gain double health and 30% speed with longer melee windups and stable stats on rest',()=>{
  const {world:w,Pack,World,find}=boot('?world=2');
  startBridge(w,find,Pack);
  const base=World.prototype.mob.call(w,'skel',5,48);
  for(let i=0;i<2;i++){
    const enemy=w.ents.find(e=>e.k==='skel' && e.patrol);
    assert.equal(enemy.max,2*(5*Math.round(base.max*1.1)));
    assert.equal(enemy.hp,enemy.max);
    assert.ok(Math.abs(enemy.dmg-base.dmg*1.3*1.25)<1e-8);
    assert.ok(Math.abs(enemy.d.spd-base.d.spd*1.1*.8*1.3)<1e-8);
    assert.ok(enemy.d.wind>base.d.wind);
    w.respawn();
  }
  w.run.checkpoint=0;
  w.respawn();
  Object.assign(w.p,{x:10.5,y:7.5});
  w.enterArena();
  assert.equal(w.boss.max,3575*2);
  assert.ok(Math.abs(w.boss.d.spd-1.7*.8*1.3)<1e-8);
  for(const k of ['craw','wraith']){
    const original=World.prototype.mob.call(w,k,8,8);
    const faster=w.mob(k,8,8);
    assert.ok(faster.d.lunge>original.d.lunge);
    assert.ok(faster.d.wind>original.d.wind);
  }
  assert.equal(w.boss.dmg,20*1.25);
});

test('campaign sight reaches eight tiles and covers bow range when attacking',()=>{
  const {world:w,Pack,find}=boot('?world=2');
  startBridge(w,find,Pack);
  const imp=w.ents[0]; // 8.49 tiles down the bridge
  w.think(imp,.01);
  assert.equal(imp.awake,false);
  w.mouse.l=true;
  w.think(imp,.01);
  assert.equal(imp.awake,true);
  w.mouse.l=false;
  w.think(imp,.01);
  assert.equal(imp.awake,true);
  w.respawn();
  const patrol=w.ents[0];
  Object.assign(w.p,{x:6.5,y:47.5});
  w.g[45][9]=1;
  w.think(patrol,.01);
  assert.equal(patrol.awake,false);
  w.g[45][9]=0;
  w.think(patrol,.01);
  assert.equal(patrol.awake,true);
});

test('campaign mostly uses solo guards, with mixed pairs and one gate trio',()=>{
  const {world:w,Pack,find,Highroad,Underworks,Shore,Crossing}=boot('?world=2');
  startBridge(w,find,Pack);
  const groups=[Highroad,Underworks,Shore,Crossing].flatMap(area=>Array.from(area.pockets));
  assert.ok(groups.filter(g=>g.length===1).length>groups.length/2);
  assert.equal(groups.filter(g=>g.length===3).length,1);
  assert.ok(groups.every(g=>g.length<=3));
  assert.ok(groups.filter(g=>g.length===2).every(g=>g.some(([k])=>['arch','cult'].includes(k)) &&
    g.some(([k])=>!['arch','cult'].includes(k))));
  const group=i=>w.ents.filter(e=>e.group===i);
  const awake=()=>w.ents.filter(e=>e.awake);
  const scan=()=>w.ents.forEach(e=>w.think(e,.01));
  scan();
  assert.equal(awake().length,0);
  w.mouse.l=true;
  scan();
  assert.equal(awake().length,1);
  assert.ok(group(0)[0].awake);
  // Even within four tiles of the next guard, proximity won't pull a second group.
  const next=group(1)[0], first=group(0)[0];
  Object.assign(w.p,{x:next.x,y:next.y-1});
  Object.assign(first,{x:w.p.x+2,y:w.p.y});
  w.think(next,.01);
  assert.equal(next.awake,false);
  w.kill(first);
  w.think(next,.01);
  assert.equal(next.awake,true);
  // A deliberate shot still alerts a different group, including its ranged guard.
  const pair=group(2);
  w.hit(pair[1],1,null);
  assert.equal(pair.length,2);
  assert.ok(pair.every(e=>e.awake));
});

test('a solo melee lunge catches backpedaling, misses a sidestep and can be parried',()=>{
  for(const mode of ['retreat','sidestep','parry','wall']){
    const {world:w,Pack,find}=boot('?world=2');
    startBridge(w,find,Pack);
    w.ents=[];
    for(const row of w.g)row.fill(0);
    Object.assign(w.p,{x:24,y:20,inv:0});
    const enemy=w.mob('skel',21,20);
    const hp=w.p.hp, dt=.02;
    w.cur=[enemy.x,enemy.y];
    w.think(enemy,dt);
    assert.equal(enemy.state,'wind',mode);
    if(mode==='wall')w.g[20][23]=1;
    let lockedAngle, parried=false;
    for(let i=0;i<80;i++){
      const locked=enemy.state==='lunge' || enemy.t<=.28;
      if(locked && lockedAngle===undefined)lockedAngle=enemy.ta;
      if(mode==='retreat')w.walk(w.p,4.3*.6*dt,0);
      if(mode==='sidestep' && locked)w.walk(w.p,0,4.3*.6*dt);
      if(mode==='parry' && !parried && enemy.state==='lunge'){
        w.parry();
        parried=true;
      }
      w.hero(dt);
      w.think(enemy,dt);
      if(enemy.state==='lunge' && locked)assert.equal(enemy.ta,lockedAngle);
      if(enemy.state==='rest')break;
    }
    assert.equal(w.p.hp<hp,mode==='retreat',mode);
    assert.equal(enemy.stagger>0,mode==='parry',mode);
    if(mode==='wall')assert.ok(enemy.x<23);
  }
});

test('campaign moves at 60% speed and offers five weapon classes while preserving legacy gear',()=>{
  const {world:w,find,CampaignWeapons,Caches,Pack,makeItem,Save}=boot('?world=2');
  startBridge(w,find,Pack);
  assert.deepEqual([...CampaignWeapons].sort(),['axe','bow','mace','staff','sword']);
  assert.ok(Caches.every(c=>c.boss ? c.tier===5 : c.tier<5));
  assert.deepEqual([...new Set(Caches.map(c=>c.tier))].sort(),[1,2,3,4,5]);
  const baseline=boot('').world;
  baseline.newRun();
  function distance(scene){
    const p=scene.p;
    scene.cur=[p.x+1,p.y];
    scene.keys.KeyD=true;
    const {x,y}=p;
    scene.hero(.05);
    return Math.hypot(p.x-x,p.y-y);
  }
  assert.ok(Math.abs(distance(w)/distance(baseline)-.6)<1e-8);
  Pack.add(makeItem('orb'));
  assert.ok(Save.write());
  assert.ok(Save.load());
  assert.ok(Pack.find('orb'));
});

test('equipped Ash Sword that cleaves toward the mouse',()=>{
  const {world:w,find,Pack}=boot('?world=2');
  startBridge(w,find,Pack);
  assert.equal(Pack.items.length,1);
  assert.equal(Pack.slots.main.k,'sword');
  const front=w.mob('skel',w.p.x+1.4,w.p.y);
  const behind=w.mob('skel',w.p.x-1.4,w.p.y);
  w.cur=[w.p.x+3,w.p.y];
  w.mouse.l=true;
  w.hero(.01);
  assert.ok(front.hp<front.max);
  assert.equal(behind.hp,behind.max);
  assert.equal(w.shots.length,0);
});

test('campaign sword gains reach and damage while World 1 keeps original stats',()=>{
  const {world:w,find,Pack}=boot('?world=2');
  startBridge(w,find,Pack);
  const blade=Pack.slots.main;
  assert.equal(Pack.dmg(blade),24);
  assert.equal(Pack.spec(blade).range,2.5);
  const close=w.mob('skel',w.p.x+2.7,w.p.y);
  const far=w.mob('skel',w.p.x+2.9,w.p.y);
  w.p.aim=0;
  w.fire(blade);
  assert.ok(close.hp<close.max);
  assert.equal(far.hp,far.max);
  blade.evo=true;
  assert.equal(Pack.spec(blade).range,3);
  const rogue=boot('');
  rogue.world.newRun();
  const sword=rogue.makeItem('sword');
  assert.equal(rogue.Pack.dmg(sword),16);
  assert.equal(rogue.Pack.spec(sword).range,2);
  sword.evo=true;
  assert.equal(rogue.Pack.spec(sword).range,2.4);
});

test('practice starts with six weapons and six runes and preserves the campaign save',()=>{
  const normal=boot('?world=2');
  normal.find('#play').onclick();
  assert.ok(normal.Save.write());
  const original=normal.storage.get(normal.Save.KEY);
  const {world:w,find,Pack,Save}=boot('?world=2&runes=1',normal.storage);
  find('#play').onclick();
  assert.equal(Pack.items.length,12);
  assert.equal(Pack.war.length,0);
  for(const key of ['sword','bow','staff','axe','mace','pick'])
    assert.equal(Pack.find(key,'stash').lv,1);
  for(const key of ['focusRune','twinRune','bendRune'])
    assert.equal(Pack.items.filter(it=>it.k===key && it.bag==='stash').length,2);
  assert.equal(w.starter,null);
  assert.ok(Pack.send(Pack.find('focusRune'),'war'));
  const start=w.area;
  Object.assign(w.p,start.exit);
  w.updatePrompt(true);
  assert.equal(w.area,start);
  assert.ok(Pack.send(Pack.find('bow'),'war'));
  w.updatePrompt(true);
  assert.notEqual(w.area,start);
  assert.ok(Save.write());
  assert.ok(Save.load());
  assert.equal(Pack.items.length,12);
  assert.ok(Pack.find('focusRune','war'));
  assert.ok(Pack.find('bow','war'));
  assert.equal(normal.storage.get(normal.Save.KEY),original);
});

test('older practice saves gain missing weapons without duplicating equipped gear',()=>{
  const {Pack,Save,find,storage}=boot('?world=2&runes=1');
  find('#play').onclick();
  assert.ok(Pack.send(Pack.find('sword'),'war'));
  assert.ok(Save.write());
  const data=Save.read();
  delete data.practiceWeapons;
  data.pack=data.pack.filter(it=>it.k==='sword'||it.bag==='stash'&&it.k.endsWith('Rune'));
  storage.set(Save.KEY,JSON.stringify(data));
  assert.ok(Save.load());
  assert.equal(Pack.items.length,12);
  assert.ok(Pack.find('sword','war'));
  assert.ok(Pack.find('staff','stash'));
});

test('armoury requires manual equipment and persists pickup and passage separately',()=>{
  const {world:w,find,Pack,Save,Armory,Highroad,MAP_W}=boot('?world=2');
  find('#play').onclick();
  const use=point=>{Object.assign(w.p,point);w.updatePrompt(true);};
  assert.equal(w.area,Armory);
  assert.equal(Pack.items.length,0);
  assert.equal(w.ents.length,0);
  for(const p of [Armory.chest,Armory.exit])assert.ok(w.flow[Math.floor(p.y)*MAP_W+Math.floor(p.x)]>0);
  use(Armory.exit);
  assert.equal(w.area,Armory);
  use(Armory.chest);
  assert.ok(Save.load());
  assert.equal(w.starter,null);
  assert.equal(Pack.slots.main,null);
  use(Armory.chest);
  assert.equal(Pack.items.length,1);
  use(Armory.exit);
  assert.equal(w.area,Armory);
  const sword=Pack.find('sword','stash');
  assert.ok(Pack.move(sword,2,1,'war'));
  assert.ok(Pack.send(sword,'stash'));
  use(Armory.exit);
  assert.equal(w.area,Armory);
  assert.ok(Pack.send(sword,'war'));
  use(Armory.exit);
  assert.ok(Save.load());
  assert.equal(w.area,Highroad);
  assert.equal(Pack.slots.main.k,'sword');
});

test('campaign chests store duplicate weapons without upgrading or equipping them',()=>{
  const {world:w,Pack,Save,find,Highroad}=boot('?world=2');
  startBridge(w,find,Pack);
  const c=Highroad.chests.find(c=>c.id==='pilgrim');
  w.run.rewards[c.id]=['sword','bow','axe'];
  Object.assign(w.p,c);
  w.updatePrompt(true);
  assert.ok(w.claim(w.opts[0]));
  assert.equal(Pack.slots.main.lv,1);
  assert.equal(Pack.war.length,1);
  assert.ok(Save.load());
  const copy=Pack.find('sword','stash');
  assert.ok(copy);
  assert.notEqual(copy,Pack.slots.main);
  assert.equal(Pack.war.length,1);
  assert.ok(Pack.send(copy,'war'));
  assert.equal(Pack.war.length,2);
});

test('full Stash keeps the chest available even when the Cube has room',()=>{
  const {world:w,Pack,makeItem,find,Highroad}=boot('?world=2');
  startBridge(w,find,Pack);
  for(let i=0;i<12;i++)assert.equal(Pack.add(makeItem('sword'),['stash']),'stash');
  const c=Highroad.chests.find(c=>c.id==='pilgrim');
  Object.assign(w.p,c);
  w.updatePrompt(true);
  const choice=w.opts[0];
  assert.equal(w.claim(choice),false);
  assert.ok(w.caches.has(c));
  assert.equal(w.run.opened.includes(c.id),false);
  assert.equal(Pack.war.length,1);
  for(let i=0;i<3;i++)Pack.remove(Pack.find('sword','stash'));
  assert.ok(w.claim(choice));
  assert.equal(Pack.war.length,1);
  assert.ok(Pack.find(choice.k,'stash'));
});

test('campaign weapons retain their class through all five tiers and mastery',()=>{
  const {Pack,makeItem}=boot('?world=2');
  const classes={bow:'shot',axe:'arc',mace:'arc',sword:'arc',staff:'lob'};
  for(const [k,kind] of Object.entries(classes)){
    const names=new Set();
    let damage=0;
    for(let lv=1;lv<=5;lv++){
      const it=makeItem(k,lv);
      names.add(Pack.name(it));
      assert.ok(Pack.name(it).toLowerCase().endsWith(k));
      assert.ok(Pack.dmg(it)>damage);
      damage=Pack.dmg(it);
      assert.equal(Pack.spec(it).kind,kind);
      it.evo=true;
      assert.equal(Pack.spec(it).kind,kind);
      assert.equal(Pack.icon(it),k);
      if(k==='bow')assert.equal(Pack.spec(it).shot,'p-arrow');
    }
    assert.equal(names.size,5);
  }
  const rogue=boot('');
  assert.equal(rogue.Pack.spec(rogue.makeItem('axe')).kind,'boomerang');
  const original=rogue.makeItem('bow',5);
  original.evo=true;
  assert.equal(rogue.Pack.spec(original).kind,'chain');
});

test('tiered bow cards match the stored item across a reload',()=>{
  const {world:w,Highroad,Pack,Save,find}=boot('?world=2');
  startBridge(w,find,Pack);
  const c=Highroad.chests.find(c=>c.id==='crown');
  w.run.rewards.crown=['bow','sword','axe'];
  Object.assign(w.p,c);
  w.updatePrompt(true);
  assert.match(find('#opts').children[0].innerHTML,/Hunting Bow/);
  assert.match(find('#opts').children[0].innerHTML,/Tier II/);
  assert.ok(w.claim(w.opts[0]));
  assert.ok(Save.load());
  const bow=Pack.find('bow','stash');
  assert.equal(bow.lv,2);
  assert.equal(Pack.name(bow),'Hunting Bow');
  assert.equal(Pack.slots.main.k,'sword');
});

test('campaign kills leave tiers fixed until the player swaps in a chest weapon',()=>{
  const {world:w,find,Pack,Highroad,Save}=boot('?world=2');
  startBridge(w,find,Pack);
  const old=Pack.slots.main;
  old.xp=15; // Legacy save, one point short of level two
  for(const enemy of [...w.ents]) w.kill(enemy);
  assert.equal(old.lv,1);
  assert.equal(old.xp,15);
  const c=Highroad.chests.find(c=>c.id==='crown');
  w.run.rewards[c.id]=['sword','bow','axe'];
  Object.assign(w.p,c);
  w.updatePrompt(true);
  assert.ok(w.claim(w.opts[0]));
  const upgrade=Pack.find('sword','stash');
  assert.equal(Pack.name(upgrade),'Iron Sword');
  assert.equal(Pack.slots.main,old);
  assert.ok(Pack.move(upgrade,old.gx,old.gy,'war'));
  assert.equal(Pack.slots.main,upgrade);
  assert.equal(old.bag,'stash');
  assert.ok(Save.write());
  assert.ok(Save.load());
  assert.equal(Pack.slots.main.lv,2);
  assert.equal(Pack.find('sword','stash').lv,1);
});

test('World 1 kills still give weapons XP and levels',()=>{
  const {world:w,Pack,makeItem}=boot('');
  w.newRun();
  const sword=makeItem('sword');
  sword.xp=15;
  Pack.add(sword);
  w.kill(w.mob('skel',w.p.x+1,w.p.y));
  assert.equal(sword.lv,2);
  assert.equal(sword.xp,16);
});

test('ready swords swing together then recharge independently',()=>{
  const {world:w,find,Pack,makeItem,UI}=boot('?world=2');
  startBridge(w,find,Pack);
  const a=Pack.slots.main, b=makeItem('sword');
  Pack.add(b);
  UI.refresh();
  assert.equal(find('#hotbar').children.length,2);
  assert.equal(find('#mana').hidden,true);
  assert.equal(find('#slots').hidden,true);
  assert.equal(a.auto,0);
  assert.equal(b.auto,0);
  const target=w.mob('brute',w.p.x+1.4,w.p.y);
  w.p.aim=0;
  w.cur=[target.x,target.y];
  w.mouse.l=true;
  w.hero(.01);
  const hp=target.hp;
  assert.ok(hp<target.max);
  assert.equal(a.swings,1);
  assert.equal(b.swings,1);
  assert.equal(a.auto,Pack.rate(a));
  assert.equal(b.auto,Pack.rate(a)*1.4);
  for(let i=0;i<65;i++) w.hero(.01);
  assert.ok(target.hp<hp);
  assert.equal(a.swings,2);
  assert.equal(b.swings,1);
  for(let i=0;i<24;i++) w.hero(.01);
  assert.equal(a.swings,2);
  assert.equal(b.swings,2);
});

test('maces and bows hit one foe, swords, axes and staffs hit groups',()=>{
  for(const key of ['mace','bow','sword','axe','staff']){
    const {world:w,find,Pack,makeItem}=boot('?world=2');
    startBridge(w,find,Pack);
    const it=makeItem(key);
    const x=w.p.x, y=w.p.y;
    const a=w.mob('brute',x+1.3,y), b=w.mob('brute',x+2.1,y+.15);
    w.p.aim=0; w.cur=[x+1.6,y];
    w.fire(it);
    for(let i=0;i<45;i++) w.fly(.01);
    assert.ok(a.hp<a.max,key);
    assert.equal(b.hp<b.max,['sword','axe','staff'].includes(key),key);
  }
});

test('rune directions follow actual edges, rotation, stash and reload',()=>{
  const {world:w,Pack,Save,Highroad,find,makeItem}=boot('?world=2');
  startBridge(w,find,Pack);
  const sword=Pack.slots.main;
  assert.ok(Pack.move(sword,2,0,'war'));
  const c=Highroad.chests.find(c=>c.id==='runeforge');
  Object.assign(w.p,c);
  w.updatePrompt(true);
  assert.ok(w.claim(w.opts.find(o=>o.k==='bendRune')));
  const r=Pack.find('bendRune','stash');
  assert.equal(sword.runePower,0);
  r.turn=3;
  assert.ok(Pack.move(r,1,2,'war'));
  const axe=makeItem('axe');
  Pack.add(axe,['stash']);
  Pack.move(axe,1,3,'war');
  assert.equal(sword.runePower,.7);
  assert.equal(axe.runePower,.7);
  r.turn=2;Pack.refresh();
  assert.equal(sword.runePower,.7);
  assert.equal(axe.runePower,0);
  assert.ok(Save.write());
  assert.ok(Save.load());
  const restored=Pack.find('bendRune');
  assert.equal(restored.turn,2);
  assert.equal(Pack.slots.main.runePower,.7);
  assert.ok(Pack.send(restored,'stash'));
  assert.equal(Pack.slots.main.runePower,0);
});

test('Twin Rune grants both swords independent charges on the same tick',()=>{
  const {world:w,Pack,find,makeItem}=boot('?world=2');
  startBridge(w,find,Pack);
  const a=Pack.slots.main, b=makeItem('sword'), r=makeItem('twinRune');
  assert.ok(Pack.move(a,2,0));
  Pack.add(r);Pack.add(b);
  Pack.move(r,3,3);Pack.move(b,4,0);
  assert.equal(a.runePower,.7);
  assert.equal(b.runePower,.7);
  w.p.aim=0;
  const e=w.mob('brute',w.p.x-1.6,w.p.y);
  w.cur=[w.p.x+2,w.p.y];
  w.fire(a);w.fire(b);w.fire(a);w.fire(b);
  w.hero(5.99);
  w.fire(a);
  assert.equal(e.hp,e.max);
  w.hero(.01);
  assert.equal(r.runeCharge,0);
  assert.equal(a.chargedRunes.length,1);
  assert.equal(b.chargedRunes.length,1);
  w.hero(10);
  assert.equal(r.runeCharge,4);
  assert.equal(e.hp,e.max);
  w.fire(a);
  const hp=e.hp;
  assert.ok(hp<e.max);
  assert.equal(r.runeCharge,4);
  assert.equal(b.chargedRunes.length,1);
  w.fire(a);
  assert.equal(e.hp,hp);
  w.fire(b);
  assert.ok(e.hp<hp);
  assert.equal(b.chargedRunes.length,0);
  w.hero(6);
  Pack.send(r,'stash');
  const end=e.hp;
  w.fire(a);w.fire(a);w.fire(a);
  assert.equal(e.hp,end);
});

test('Focus Rune triggers an area attack for every class, including delayed ranged impacts',()=>{
  for(const key of ['bow','staff','axe','mace','sword']){
    const {world:w,Pack,find,makeItem}=boot('?world=2');
    startBridge(w,find,Pack);
    Pack.reset();
    const r=makeItem('focusRune'), it=makeItem(key);
    Pack.add(r);Pack.add(it);
    if(key==='sword')Pack.move(r,1,3);
    if(key==='axe'||key==='bow')Pack.move(it,1,2);
    assert.equal(it.runePower,1);
    const x=w.p.x,y=w.p.y;
    w.p.aim=0; w.cur=[x+2,y];
    const victim=key==='bow'||key==='staff'?w.mob('brute',x+2,y+2.55):w.mob('brute',x-1.6,y);
    if(key==='bow')w.mob('brute',x+2,y);
    for(let i=0;i<3;i++){
      assert.equal(victim.hp,victim.max,key);
      w.hero(2);
      w.fire(it);
      for(let j=0;j<52;j++) w.fly(.01);
      for(const task of w.late.splice(0)) task.f();
    }
    assert.ok(victim.hp<victim.max,key);
  }
});

test('campaign duplicates scale per type in equip order across swaps and reloads',()=>{
  const {world:w,find,Pack,Save,makeItem}=boot('?world=2');
  startBridge(w,find,Pack);
  Pack.reset();
  const axes=[makeItem('axe')];
  Pack.add(axes[0]);
  for(let n=1;n<6;n++){
    const axe=makeItem('axe',n);
    Pack.add(axe,['stash']);
    axes.push(axe);
  }
  for(const s of axes.slice(1).reverse()) assert.ok(Pack.send(s,'war'));
  const order=[axes[0],...axes.slice(1).reverse()];
  const check=(items)=>{
    const base=Pack.rate(items[0]);
    [0,40,60,80,100,120].forEach((penalty,i)=>{
      assert.equal(Pack.cooldownPenalty(items[i]),penalty);
      assert.equal(Pack.rate(items[i]),base*(1+penalty/100));
    });
  };
  check(order);
  const staff=makeItem('staff');
  Pack.add(staff);
  assert.equal(Pack.cooldownPenalty(staff),0);
  assert.ok(Pack.send(order[0],'stash'));
  assert.equal(Pack.cooldownPenalty(order[1]),0);
  assert.ok(Pack.send(order[0],'war'));
  check([...order.slice(1),order[0]]);
  assert.ok(Save.write());
  assert.ok(Save.load());
  const restored=Pack.items.filter(it=>it.k==='axe');
  check(Array.from(restored).reverse());
  const rogue=boot('');
  rogue.world.newRun();
  const a=rogue.makeItem('sword'), b=rogue.makeItem('sword');
  rogue.Pack.add(a); rogue.Pack.add(b);
  assert.equal(rogue.Pack.rate(a),rogue.Pack.rate(b));
});

test('campaign HUD tracks each copy, updates both views, and remembers the pin',()=>{
  const {world:w,UI,CubeHUD,Pack,makeItem,find,emit,storage}=boot('?world=2');
  startBridge(w,find,Pack);
  const a=Pack.slots.main,b=makeItem('sword');
  Pack.add(b);
  Pack.add(makeItem('focusRune'));
  Pack.add(makeItem('bow'),['stash']);
  UI.refresh();
  assert.equal(find('#cube-preview').hidden,true);
  emit('keydown',{code:'KeyC'});
  assert.equal(find('#cube-preview').hidden,false);
  assert.equal(find('#hotbar').children.length,2);
  assert.equal(find('#cube-preview').children.length,3);
  assert.equal(CubeHUD.meters.length,5);
  a.auto=Pack.rate(a)*.5;
  b.auto=Pack.rate(b);
  CubeHUD.update();
  for(const meter of CubeHUD.meters)
    assert.equal(meter.last,meter.it===a ? 50 : 0);
  const rune=Pack.find('focusRune');
  rune.runeCharge=3;
  CubeHUD.update();
  assert.equal(CubeHUD.meters.find(m=>m.rune).last,50);
  rune.runeCharge=6;
  a.auto=b.auto=0;
  CubeHUD.update();
  for(const meter of CubeHUD.meters)assert.equal(meter.last,100);
  const reloaded=boot('?world=2',storage);
  assert.equal(reloaded.CubeHUD.pinned,true);
  assert.equal(reloaded.find('#cube-monitor').hidden,true);
  find('#pin-cube').click();
  assert.equal(find('#cube-preview').hidden,true);
  assert.equal(boot('?world=2',storage).CubeHUD.pinned,false);
});

test('rune timers persist independently and only equipped runes recharge',()=>{
  const {world:w,find,Pack,Save,makeItem,RuneLinks}=boot('?world=2');
  startBridge(w,find,Pack);
  const a=makeItem('focusRune'), b=makeItem('bendRune');
  Pack.add(a);Pack.add(b,['stash']);
  RuneLinks.tick(2.5);
  assert.equal(a.runeCharge,2.5);
  assert.equal(RuneLinks.percent(b),0);
  assert.ok(Pack.send(b,'war'));
  RuneLinks.tick(1);
  assert.ok(Save.write());
  assert.ok(Save.load());
  const restored=Pack.find('focusRune');
  assert.equal(restored.runeCharge,3.5);
  assert.equal(Pack.find('bendRune').runeCharge,1);
  Pack.send(restored,'stash');
  RuneLinks.tick(10);
  assert.equal(restored.runeCharge,3.5);
  assert.equal(Pack.find('bendRune').runeCharge,6);
});

test('Corner Rune charges both weapon types and saves the unspent charge and timer',()=>{
  const {world:w,Pack,Save,find,makeItem,RuneLinks,UI,CubeHUD}=boot('?world=2');
  startBridge(w,find,Pack);
  const sword=Pack.slots.main, staff=makeItem('staff'), rune=makeItem('bendRune');
  Pack.add(rune,['stash']);Pack.add(staff,['stash']);
  rune.turn=3;
  Pack.move(rune,1,2,'war');Pack.move(staff,1,3,'war');
  UI.refresh();
  RuneLinks.tick(6);
  CubeHUD.update();
  assert.ok(CubeHUD.meters.filter(m=>!m.inGrid).every(m=>m.charges===1));
  w.fire(sword);
  CubeHUD.update();
  assert.equal(CubeHUD.meters.find(m=>m.it===sword).charges,0);
  assert.equal(CubeHUD.meters.find(m=>m.it===staff).charges,1);
  RuneLinks.tick(2);
  assert.ok(Save.write());
  assert.ok(Save.load());
  assert.equal(Pack.find('sword').chargedRunes.length,0);
  assert.equal(Pack.find('bendRune').runeCharge,2);
  assert.equal(RuneLinks.consume(Pack.find('staff')),.7);
  assert.equal(RuneLinks.consume(Pack.find('staff')),0);
  RuneLinks.tick(4);
  assert.equal(Pack.find('sword').chargedRunes.length,1);
  assert.equal(Pack.find('staff').chargedRunes.length,1);
});

test('two linked runes power two successive attacks and survive reloading',()=>{
  const {world:w,Pack,Save,find,makeItem,RuneLinks,CubeHUD,UI}=boot('?world=2');
  startBridge(w,find,Pack);
  const sword=Pack.slots.main;
  const twin=makeItem('twinRune'), focus=makeItem('focusRune');
  Pack.add(twin,['stash']);Pack.add(focus,['stash']);
  Pack.move(twin,1,1,'war');
  focus.turn=0;
  Pack.move(focus,1,2,'war');
  RuneLinks.tick(6);
  assert.equal(sword.chargedRunes.length,2);
  assert.ok(Save.write());
  assert.ok(Save.load());
  const blade=Pack.slots.main;
  assert.equal(blade.chargedRunes.length,2);
  assert.equal(blade.chargedRunes[0].k,'focusRune');
  assert.equal(blade.chargedRunes[1].k,'twinRune');
  UI.refresh();
  const hud=CubeHUD.meters.find(m=>m.it===blade && !m.inGrid);
  w.p.aim=0;
  const e=w.mob('brute',w.p.x-1.6,w.p.y);
  for(const left of [1,0,0]){
    const before=e.hp, hadCharge=blade.chargedRunes.length>0;
    w.fire(blade);
    CubeHUD.update();
    assert.equal(hud.charges,left);
    assert.equal(e.hp<before,hadCharge);
  }
  RuneLinks.tick(6);
  assert.equal(blade.chargedRunes.length,2);
  Pack.send(Pack.find('focusRune'),'stash');
  assert.equal(RuneLinks.consume(blade),.7);
  assert.equal(RuneLinks.consume(blade),0);
});

test('each identical rune adds one charge slot even after multiple cycles',()=>{
  const {world:w,Pack,find,makeItem,RuneLinks}=boot('?world=2');
  startBridge(w,find,Pack);
  const sword=Pack.slots.main;
  assert.ok(Pack.move(sword,2,0));
  for(let i=0;i<3;i++){
    const r=makeItem('twinRune');
    Pack.add(r,['stash']);
    Pack.move(r,1,i+1,'war');
    RuneLinks.tick(6);
    RuneLinks.tick(6);
    assert.equal(sword.chargedRunes.length,i+1);
    assert.equal(new Set(sword.chargedRunes).size,sword.chargedRunes.length);
  }
});

test('eight runes around a sword survive reload and power eight successive attacks',()=>{
  const {world:w,Pack,Save,find,makeItem,RuneLinks,CubeHUD,UI}=boot('?world=2');
  startBridge(w,find,Pack);
  Pack.slots.main.turn=1;
  assert.ok(Pack.move(Pack.slots.main,1,3));
  for(const [x,y,turn] of [[1,2,1],[2,2,1],[4,2,1],[5,2,1],[1,4,3],[2,4,3],[4,4,3],[5,4,3]]){
    const r=makeItem('focusRune');
    r.turn=turn;
    Pack.add(r,['stash']);
    assert.ok(Pack.move(r,x,y,'war'));
  }
  RuneLinks.tick(6);
  assert.ok(Save.write());
  assert.ok(Save.load());
  UI.refresh();
  const blade=Pack.slots.main;
  assert.equal(blade.chargedRunes.length,8);
  const views=CubeHUD.meters.filter(m=>m.it===blade);
  assert.equal(views.length,2);
  CubeHUD.pinned=true;
  const e=w.mob('brute',w.p.x-1.6,w.p.y);
  w.p.aim=0;
  for(let n=8;n>=0;n--){
    CubeHUD.update();
    for(const meter of views){
      assert.equal(meter.diamonds.length,8);
      assert.equal(meter.charges,n);
    }
    const hp=e.hp;
    w.fire(blade);
    assert.equal(e.hp<hp,n>0);
  }
});

test('painted Cube only accepts its 27 cells and painted weapon shapes',()=>{
  const {Pack,makeItem}=boot('?world=2');
  Pack.reset();
  const r=makeItem('focusRune');
  const rows=Array.from({length:7},(_,y)=>Array.from({length:7},(_,x)=>
    Pack.hits(r,x,y,'war')?'#':'.').join(''));
  assert.deepEqual(rows,['..#.#..','.##.##.','.##.##.','#######','.##.##.','.##.##.','..#.#..']);
  for(const [key,x,y,w,h] of [['sword',2,0,1,5],['bow',1,1,2,2],['mace',1,3,3,3]]){
    Pack.reset();
    const item=makeItem(key);
    Pack.add(item,['stash']);
    assert.equal(Pack.move(item,0,0,'war'),false);
    assert.ok(Pack.move(item,x,y,'war'));
    assert.equal(Pack.size(item).w,w);
    assert.equal(Pack.size(item).h,h);
    let used=0;
    for(let i=0;i<7;i++)for(let j=0;j<7;j++)if(Pack.hits(r,i,j,'war')?.includes(item))used++;
    assert.equal(used,key==='bow'?4:5);
    assert.ok(Pack.send(item,'stash'));
  }
  const rogue=boot('');
  assert.equal(rogue.Pack.size(rogue.makeItem('sword')).h,3);
});

test('mace leaves room below the head and only links on filled edges',()=>{
  const {Pack,makeItem,RuneLinks}=boot('?world=2');
  Pack.reset();
  const mace=makeItem('mace'), rune=makeItem('focusRune');
  Pack.add(mace,['stash']);Pack.add(rune,['stash']);
  assert.ok(Pack.move(mace,1,3,'war'));
  assert.ok(Pack.move(rune,1,4,'war'));
  assert.equal(mace.bag,'war');
  assert.ok(Pack.touch(mace,rune));
  assert.ok(RuneLinks.connects(rune,mace));
  rune.turn=1;
  assert.equal(RuneLinks.connects(rune,mace),false);
  assert.equal(Pack.move(mace,1,2,'war'),false);
  assert.equal(mace.gy,3);
});

test('legacy saves repack invalid weapons without losing gear even with a full stash',()=>{
  const {Pack,Save,find,storage}=boot('?world=2');
  find('#play').onclick();
  assert.ok(Save.write());
  const data=Save.read();
  for(const bag of ['war','stash'])for(let gx=0;gx<6;gx++)
    data.pack.push({k:'sword',lv:1,gx,gy:0,bag});
  storage.set(Save.KEY,JSON.stringify(data));
  for(let n=0;n<2;n++){
    assert.ok(Save.load());
    assert.equal(Pack.items.length,12);
    assert.equal(Pack.war.length,4);
    for(const it of Pack.items)assert.equal(Pack.hits(it,it.gx,it.gy)?.length,0);
    assert.ok(Save.write());
  }
});

test('R during drag rotates all weapon and rune previews, only committing on a valid drop',()=>{
  const {Pack,UI,makeItem,find,emit,Save}=boot('?world=2');
  find('#play').onclick();
  const war=find('#war'), stash=find('#stash');
  war.getBoundingClientRect=()=>({left:0,top:0,right:350,bottom:350,width:350,height:350});
  stash.getBoundingClientRect=()=>({left:0,top:400,right:300,bottom:550,width:300,height:150});
  const drag=(it,x,y,turns,cancel=false)=>{
    const button=find('#drag-test');
    button.closest=()=>it.bag==='war'?war:stash;
    button.focus=()=>{};
    button.getBoundingClientRect=()=>({left:0,top:400,width:50,height:50});
    const old=it.turn;
    UI.grab({clientX:25,clientY:425,button:0,preventDefault(){}},it,button);
    emit('pointermove',{clientX:x,clientY:y});
    for(let i=0;i<turns;i++)emit('keydown',{code:'KeyR',preventDefault(){}});
    emit('keydown',{code:'KeyR',repeat:true});
    assert.equal(button.dataset.turn,((old||0)+turns)%4);
    assert.equal(it.turn,old);
    const type=cancel?'pointercancel':'pointerup';
    emit(type,{type});
  };
  for(const [key,x,y,w,h] of [
    ['sword',150,175,5,1],['mace',150,175,3,3],['axe',100,125,2,1],['staff',125,175,3,1],
    ['focusRune',125,125,1,1],['twinRune',125,125,1,1],['bendRune',125,125,1,1]
  ]){
    Pack.reset();
    const item=makeItem(key);
    Pack.add(item,['stash']);
    drag(item,x,y,1);
    assert.equal(item.bag,'war',key);
    assert.equal(item.turn,1);
    assert.equal(Pack.size(item).w,w);
    assert.equal(Pack.size(item).h,h);
    drag(item,x,y,1,true);
    assert.equal(item.turn,1);
    assert.ok(Save.write() && Save.load());
    assert.equal(Pack.find(key).turn,1);
  }
  Pack.reset();
  const bow=makeItem('bow');
  Pack.add(bow,['stash']);
  drag(bow,25,25,1);
  assert.equal(bow.bag,'stash');
  assert.equal(bow.turn||0,0);
  drag(bow,100,100,1);
  assert.equal(bow.bag,'war');
  assert.equal(bow.turn,1);
});

test('rotating a rune inside the Cube changes links on release and preserves them on cancellation',()=>{
  const {Pack,UI,makeItem,find,emit,RuneLinks}=boot('?world=2');
  find('#play').onclick();
  const war=find('#war');
  war.getBoundingClientRect=()=>({left:0,top:0,right:350,bottom:350,width:350,height:350});
  const sword=makeItem('sword'),r=makeItem('focusRune');
  Pack.add(sword);Pack.add(r);
  assert.ok(Pack.move(r,1,1));
  RuneLinks.tick(6);
  assert.equal(sword.chargedRunes.length,1);
  const b=find('#rune-button');
  b.closest=()=>war;b.focus=()=>{};
  b.getBoundingClientRect=()=>({left:50,top:50,width:50,height:50});
  for(const type of ['pointercancel','pointerup']){
    UI.grab({clientX:75,clientY:75,button:0,preventDefault(){}},r,b);
    emit('keydown',{code:'KeyR',preventDefault(){}});
    assert.equal(sword.chargedRunes.length,1);
    emit(type,{type});
    assert.equal(sword.chargedRunes.length,type==='pointercancel'?1:0);
  }
  assert.equal(r.turn,1);
  assert.equal(sword.linkedRunes.length,0);
});

test('practice war pick rotates through four L shapes and accepts a rune inside the elbow',()=>{
  const {world:w,find,Pack,Save,storage,RuneLinks,CampaignWeapons}=boot('?world=2&runes=1');
  find('#play').onclick();
  assert.ok(CampaignWeapons.has('pick'));
  const pick=Pack.find('pick','stash'), rune=Pack.find('focusRune','stash');
  for(const [turn,rows] of [['##','#.','#.'],['###','..#'],['.#','.#','##'],['#..','###']].entries()){
    pick.turn=turn;
    const [gx,gy]=[[1,1],[2,3],[1,1],[1,2]][turn];
    assert.ok(Pack.move(pick,gx,gy,'war'));
    for(const [y,row] of rows.entries())for(const [x,cell] of [...row].entries()){
      assert.equal((Pack.hits(rune,x+gx,y+gy,'war')||[]).includes(pick),cell==='#');
    }
    assert.ok(Pack.send(pick,'stash'));
  }
  pick.turn=0;
  assert.ok(Pack.move(pick,1,1,'war'));
  rune.turn=2;
  assert.ok(Pack.move(rune,2,2,'war'));
  assert.ok(RuneLinks.connects(rune,pick));
  RuneLinks.tick(6);
  assert.equal(pick.chargedRunes.length,1);
  const foe=w.mob('brute',w.p.x+1,w.p.y);
  w.p.aim=0;
  w.cur=[w.p.x+2,w.p.y];
  w.fire(pick);
  assert.ok(foe.hp<foe.max);
  assert.equal(pick.chargedRunes.length,0);
  assert.ok(Save.write() && Save.load());
  assert.equal(Pack.find('pick').linkedRunes.length,1);
  const data=Save.read();
  data.pack=data.pack.filter(it=>it.k!=='pick');
  data.practiceWeapons=true;
  storage.set(Save.KEY,JSON.stringify(data));
  assert.ok(Save.load());
  assert.ok(Pack.find('pick','stash'));
  assert.ok(Save.write() && Save.load());
  assert.equal(Pack.items.filter(it=>it.k==='pick').length,1);
  assert.equal(boot('?world=2').CampaignWeapons.has('pick'),false);
});

test('stash and Cube share every weapon silhouette and orientation across saves',()=>{
  const {Pack,find,Save,CampaignWeapons}=boot('?world=2&runes=1');
  find('#play').onclick();
  for(const key of CampaignWeapons){
    const item=Pack.find(key,'stash');
    assert.equal(Pack.hits(item,item.gx,item.gy).length,0);
    for(let turn=0;turn<4;turn++){
      const rotated={...item,turn};
      assert.deepEqual(Pack.size(rotated,'stash'),Pack.size(rotated,'war'));
    }
  }
  const blade=Pack.find('sword');
  assert.ok(Pack.send(blade,'war'));
  blade.turn=1;
  assert.ok(Pack.move(blade,0,3));
  assert.ok(Pack.send(blade,'stash'));
  assert.ok(Save.write() && Save.load());
  const restored=Pack.find('sword','stash');
  assert.equal(restored.turn,1);
  assert.equal(Pack.size(restored).w,5);
  assert.equal(Pack.size(restored).h,1);
});

test('compact stash saves repack without touching equipped items or rune charges',()=>{
  const {Pack,find,Save,storage,RuneLinks}=boot('?world=2&runes=1');
  find('#play').onclick();
  assert.ok(Pack.move(Pack.find('sword'),2,1,'war'));
  assert.ok(Pack.move(Pack.find('focusRune'),1,2,'war'));
  RuneLinks.tick(6);
  assert.ok(Save.write());
  const data=Save.read();
  const mace=data.pack.find(it=>it.k==='mace'), axe=data.pack.find(it=>it.k==='axe');
  Object.assign(mace,{gx:4,gy:0});
  Object.assign(axe,{gx:5,gy:0});
  storage.set(Save.KEY,JSON.stringify(data));
  assert.ok(Save.load());
  assert.equal(Pack.items.length,12);
  assert.equal(Pack.war.length,2);
  assert.equal(Pack.find('sword').gy,1);
  assert.equal(Pack.find('sword').chargedRunes.length,1);
  for(const item of Pack.items)assert.equal(Pack.hits(item,item.gx,item.gy)?.length,0);
});

test('walk both spans, lower the shortcut, descend and unlock the Crown Gate from the lift',()=>{
  const {world:w,find,Pack,Save,Highroad,Passages,MAP_W,emit,Crossing}=boot('?world=2');
  startBridge(w,find,Pack);
  const index=p=>Math.floor(p.y)*MAP_W+Math.floor(p.x);
  // Walk each tile in 0.1-unit steps with the same radius and collision checks as gameplay.
  function walkTo(point){
    w.findPaths();
    let i=index(point);
    const length=w.flow[i], route=[];
    assert.ok(length>=0,'reachable '+point.x+','+point.y);
    while(w.flow[i]>0){
      route.push(i);
      i=[i-1,i+1,i-MAP_W,i+MAP_W].find(n=>w.flow[n]===w.flow[i]-1);
    }
    for(const cell of route.reverse()){
      const x=cell%MAP_W+.5, y=Math.floor(cell/MAP_W)+.5;
      const dx=(x-w.p.x)/10, dy=(y-w.p.y)/10;
      for(let j=0;j<10;j++)w.walk(w.p,dx,dy);
      assert.ok(Math.hypot(w.p.x-x,w.p.y-y)<.001,'walk to '+x+','+y);
    }
    return length;
  }
  const use=point=>{walkTo(point);w.updatePrompt(true);};
  const long=w.flow[index(Highroad.winch)];
  assert.ok(long>110);
  assert.ok(w.map.rubble.every(([x,y])=>w.wallAt(x+.5,y+.5)));
  // Removing the upper crossing must disconnect the two spans.
  for(const [x,y] of w.map.timber)w.g[y][x]=1;
  w.findPaths();
  assert.equal(w.flow[index(Highroad.winch)],-1);
  w.respawn();
  use(Passages[0]);
  assert.equal(w.area,Highroad);
  walkTo(Highroad.winch);
  emit('keydown',{code:'KeyF'});
  emit('keyup',{code:'KeyF'});
  w.step(.01);
  assert.ok(w.run.planks);
  assert.doesNotMatch(w.prompt,/Lower the planks/);
  assert.ok(Save.load());
  assert.ok(walkTo(Highroad.winch)<long/3);
  use(Passages[2]);
  use(Passages[6]);
  use(Passages[4]);
  use(Passages[8]);
  w.step(3);
  assert.equal(w.area,Crossing);
  use(Passages[1]);
  assert.ok(w.run.crownOpen);
  use(Passages[1]);
  assert.equal(w.area,Highroad);
  assert.equal(w.map.gateOpen,true);
  use(Passages[0]);
  walkTo({x:10.5,y:7.5});
  w.enterArena();
  assert.ok(w.boss);
});

test('Crownspan zoom restores underground and holes block movement',()=>{
  const {world:w,Pack,find,Highroad,Underworks,Watches}=boot('?world=2');
  const normal=w.zoom;
  startBridge(w,find,Pack);
  assert.equal(w.zoom,normal*.83);
  assert.equal(Highroad.breaches.length,9);
  assert.ok(w.map.holes.length>100);
  for(const [x,y] of w.map.holes) assert.ok(w.blocked(x+.5,y+.5,.28));
  w.respawn();
  assert.equal(w.zoom,normal*.83);
  w.travel(Watches.find(p=>p.area===Underworks));
  assert.equal(w.zoom,normal);
});

test('the Spire lift crosses horizontally in both directions and leaves the gate locked',()=>{
  const {world:w,find,Pack,Passages,Belfry,Shore,Crossing}=boot('?world=2');
  startBridge(w,find,Pack);
  w.travel(Passages[4]);
  w.updatePrompt(true);
  assert.equal(w.area,Belfry);
  w.updatePrompt(true);
  assert.equal(w.area,Shore);
  w.travel(Passages[8]);
  w.updatePrompt(true);
  w.step(1.5);
  assert.equal(w.p.x+w.p.y,25);
  assert.equal(w.p.x-w.p.y,10);
  w.step(1.5);
  assert.equal(w.area,Crossing);
  w.updatePrompt(true);
  w.step(1.5);
  assert.equal(w.p.x+w.p.y,25);
  w.step(1.5);
  assert.equal(w.area,Belfry);
  assert.equal(w.p.x,Passages[8].x);
  assert.equal(w.ride,null);
  assert.equal(w.run.crownOpen,false);
});

test('right click parries simultaneous hits once per attacker and staggers for three seconds',()=>{
  const {world:w,Pack,find,emit}=boot('?world=2');
  startBridge(w,find,Pack);
  const a=w.ents[0], b=w.ents[1], hp=w.p.hp;
  w.cur=[w.p.x+1,w.p.y];
  w.p.inv=0;
  const click={button:2,target:{closest:()=>false}};
  emit('mousedown',{...click,button:0});
  assert.equal(w.mouse.l,true);
  assert.equal(w.shieldTime,0);
  emit('mouseup',{...click,button:0});
  emit('mousedown',click);
  assert.equal(w.mouse.l,false);
  w.hero(.34);
  w.hurt(20,a);
  w.hurt(20,b);
  assert.equal(w.p.hp,hp);
  assert.equal(a.stagger,3);
  assert.equal(b.stagger,3);
  w.think(a,.5);
  w.hurt(20,a);
  assert.equal(a.stagger,2.5);
  const before=a.hp;
  w.dot(a,5);
  assert.equal(a.hp,before-10);
  w.hero(.04);
  emit('mousedown',click);
  assert.ok(w.shieldTime<=0);
  w.hurt(10,w.ents[2]);
  assert.ok(w.p.hp<hp);
  w.think(a,2.6);
  w.dot(a,5);
  assert.equal(a.hp,before-15);
  w.hero(.6);
  emit('mousedown',click);
  assert.ok(w.shieldTime>0);
});

test('boss stagger takes three distinct parries, resets on whiff or damage and wears off',()=>{
  const {world:w,find}=boot('?world=2');
  find('#play').onclick();
  w.run.checkpoint=0;
  w.respawn();
  Object.assign(w.p,{x:10.5,y:7.5,inv:0});
  w.enterArena();
  const b=w.boss;
  w.cur=[11,7];
  const deflect=()=>{
    w.parry();
    for(let i=0;i<5;i++)w.hurt(10,b);
    w.hero(.9);
  };
  deflect();
  assert.equal(b.breakCount,1);
  w.parry();w.hero(.9);
  assert.equal(b.breakCount,0);
  deflect();
  w.hurt(10,b);
  assert.equal(b.breakCount,0);
  w.hero(.9);
  deflect();deflect();
  assert.equal(b.breakCount,2);
  assert.ok(!b.stagger);
  deflect();
  assert.equal(b.stagger,5);
  const before=b.hp;
  w.dot(b,10);
  assert.equal(b.hp,before-20);
  w.think(b,5);
  assert.equal(b.stagger,0);
  assert.equal(b.breakCount,0);
});
