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
    return {style:{}, dataset:{}, children:[], classList:{toggle(){},add(){},remove(){}},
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
    document, location:{search}, URLSearchParams, addEventListener(type,fn){ (listeners[type] ??= []).push(fn); }, setInterval(){},
    setTimeout(){}, matchMedia:()=>({matches:false}), Phaser:{Scene:class {}},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    innerWidth:1200,innerHeight:800,
  });
  for (const [,file] of read('index.html').matchAll(/<script src="(js\/[^"]+)"/g)) {
    vm.runInContext(read(file),ctx,{filename:file});
  }
  vm.runInContext('ART.bars = ART["p-arrow"] = ART["p-frost"] = {ox:.5,oy:.5,s:1}', ctx);
  const api=vm.runInContext('({world,World,CampaignWorld,UI,Save,Meta,Pack,makeItem,Crossing,MAP_W,Sound})',ctx);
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
  find('#play').onclick();
  assert.equal(UI.mode,'play');
  const route=()=>w.flow[20*MAP_W+18];
  const long=route();
  assert.ok(long>30);
  for (const [,x,y] of Crossing.enemies) assert.ok(w.flow[Math.floor(y)*MAP_W+Math.floor(x)]>=0);
  function use(x,y) { Object.assign(w.p,{x,y}); w.keys.KeyF=true; w.step(.01); }
  use(13.5,20.5);
  assert.equal(w.run.shortcut,false);
  use(13.5,4.5);
  assert.ok(Pack.find('orb'));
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
  assert.equal(w.galleryChest,null);
  assert.ok(Save.read());
  const next=boot('?world=2',storage);
  next.world.newRun();
  assert.ok(next.Save.load());
  assert.equal(next.world.run.checkpoint,1);
  assert.equal(next.world.gate,null);
  assert.equal(next.world.galleryChest,null);
  assert.ok(next.Pack.find('orb'));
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

test('campaign hold fires ready weapons independently, release recharges, R casts',()=>{
  const {world:w,Pack,makeItem,emit,find}=boot('?world=2');
  find('#play').onclick();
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
  assert.deepEqual(shots,['bow']);
  emit('mouseup',click);
  w.hero(.05);
  emit('mousedown',click);
  w.hero(.01);
  assert.deepEqual(shots,['bow']);
  w.hero(.2);
  assert.deepEqual(shots,['bow','orb']);
  w.hero(.5);
  assert.deepEqual(shots,['bow','orb','bow']);
  assert.deepEqual(spells,[]);
  emit('mouseup',click);
  w.hero(3);
  assert.equal(shots.length,3);
  emit('keydown',{code:'KeyR'});
  w.hero(.01);
  assert.deepEqual(spells,['main']);
  emit('mousedown',click);
  w.hero(.01);
  assert.deepEqual(shots.slice(3).sort(),['bow','orb']);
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
