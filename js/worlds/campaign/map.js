// The inner ward beyond the Crown Gate.
// The gate at the south bridge opens only from the far (east) bank.
const Crossing = {
  name: 'The Ashen Crossing',
  shrines: [
    { name: 'West Watch', x: 7.5, y: 20.5 },
    { name: 'East Watch', x: 21.5, y: 8.5 },
  ],
  gate: { x: 14.5, y: 20.5 },
  arena: { left: 10, right: 19, top: 3, bottom: 13, doors: [{x:9.5,y:7.5},{x:19.5,y:7.5}] },
  chests: [
    { id:'west', x:5.5, y:8.5, tier:3, pool:["mace","axe","bow","sword","staff"] },
    { id:'treasure', x:14.5, y:4.5, tier:5, pool:["sword","axe","mace","staff","bow"], boss:true },
    { id:'east', x:23.5, y:6.5, tier:1, pool:["feather","moon","rune","bell"] },
  ],
  pockets: [
    // Watch defenders stay on their respective sides of the boss arena.
    [['skel',7,11],['imp',6,10],['arch',8,7]],
    [['brute',22,17],['arch',20,16],['arch',23,16]],
  ],
};

function buildCrossing(run) {
  const g = Array.from({length: MAP_H}, () => Array(MAP_W).fill(T.WALL));
  function floor(x, y, w, h) {
    for (let j = y; j < y + h; j++) g[j].fill(T.FLOOR, x, x + w);
  }
  floor(4, 17, 7, 7);   // west watch
  floor(6, 9, 3, 9);    // stairs
  floor(4, 5, 5, 6);
  const a = Crossing.arena;
  floor(a.left, a.top, a.right-a.left, a.bottom-a.top);
  for (const door of a.doors) floor(Math.floor(door.x), Math.floor(door.y), 1, 1);
  floor(20, 4, 5, 7);   // east watch
  floor(20, 11, 4, 7);
  floor(18, 17, 7, 7);
  floor(11, 20, 7, 1);  // return bridge
  const props = [];
  function prop(k, x, y) {
    g[y][x] = T.PROP;
    props.push({ k, x: x + .5, y: y + .5 });
  }
  for (const s of Crossing.shrines) prop('brazier', Math.floor(s.x) - 1, Math.floor(s.y) + (s.x > 15 ? 1 : -1));
  for (const [x,y] of [[5,6],[4,9],[20,5],[23,9],[5,22],[23,22]]) prop('pillar', x, y);
  prop('crystals', 14, 3);
  if (!run.shortcut) g[Math.floor(Crossing.gate.y)][Math.floor(Crossing.gate.x)] = T.PROP;
  return {
    g, props, n: Crossing.name, start: Crossing.shrines[run.checkpoint],
    F: { n: Crossing.name, tint: 0xe9efff, deco: 5, vines: .18 },
    ox: 4, oy: 3, w: 21, h: 21, doors: [], urns: [],
    decor: [[7,16],[7,11],[9,7],[19,7],[21,12],[21,17],[12,20],[16,20]]
      .map(([x,y]) => ({ k:'candle', x:x+.5, y:y+.5 })),
  };
}

// The original watch indices are kept for saves from before the bridge.
const Highroad = {
  name:'The Crownspan',
  // x-y runs along each span, x+y across it. The player starts on the near deck.
  winch:{x:5.5,y:34.5}, landing:{x:12.5,y:41.5},
  upper:30, lower:-29,
  nearEdge:93, farEdge:10,
  // Along the span, across it, then the two radii in projected tile units.
  breaches:[
    [-36,63,4,5],[-21,69,6,6],[-7,60,4,5],[6,71,6,6],[23,63,5,6],[33,73,3,4],
    [-17,30,4,5],[1,24,5,5],[18,30,4,5],
  ],
  shrines:[{name:'Pilgrim’s Rest',x:5.5,y:48.5},{name:'Chain Tower',x:26.5,y:25.5}],
  chests:[
    {id:'runeforge',x:4.5,y:46.5,tier:1,pool:['focusRune','twinRune','bendRune']},
    {id:'pilgrim',x:8.5,y:45.5,tier:1, pool:["bow","sword","mace","axe"]},
    {id:'balcony',x:17.5,y:37.5,tier:1, pool:["rune","feather","moon","bell"]},
    {id:'chain',x:29.5,y:26.5,tier:1, pool:["staff","axe","mace","bow"]},
    {id:'sentry',x:24.5,y:15.5,tier:1, pool:['moon','bell','feather','rune','twinRune','bendRune']},
    {id:'crown',x:35.5,y:5.5,tier:2, pool:["bow","sword","staff","axe","mace"]},
  ],
  pockets: [
    // Rush the bow, then screen a ranged pair, then pin the player behind a golem.
    [['imp',11,42],['skel',13,42],['arch',13,39]],
    [['skel',19,34],['craw',18,36],['imp',20,35],['cult',20,32],['arch',22,32]],
    [['brute',33,20],['arch',34,17],['arch',36,19]],
    [['wraith',42,12],['skel',43,11],['brute',44,10],['cult',44,8],['arch',45,9]],
    [['craw',31,8],['arch',29,9],['skel',30,10]],
    [['brute',22,17],['arch',20,18],['imp',19,21]],
    [['imp',12,26],['skel',13,27],['arch',10,28],['cult',11,29]],
    // Flank patrols on the outer lanes.
    [['skel',33,46],['imp',34,45],['arch',35,47]],
    [['brute',48,33],['skel',51,32],['arch',49,31]],
    [['craw',9,20],['wraith',10,18],['arch',12,19]],
    [['imp',18,10],['skel',20,8],['arch',18,7]],
  ],
};
const Underworks = {
  name:'The Hanging Walk',
  shrines:[{name:'Trestle Fire',x:10.5,y:39.5}],
  chests:[],
  pockets:[
    [['skel',17,33],['arch',17,31],['imp',19,32]],
    [['brute',27,28],['wraith',26,27],['arch',29,27]],
    [['skel',36,19],['arch',35,17],['cult',38,18]],
  ],
};
const Shore = {
  name:'Bellwater Swamp',
  shrines:[{name:'Sunken Quay',x:25.5,y:34.5},{name:'Abbey Steps',x:43.5,y:13.5}],
  chests:[
    {id:'quay',x:29.5,y:37.5,tier:2, pool:["bow","sword","staff","mace"]},
    {id:'ferry',x:9.5,y:45.5,tier:2, pool:["axe","sword","bow","mace"]},
    {id:'bells',x:6.5,y:30.5,tier:1, pool:['moon','bell','rune','feather','focusRune','bendRune']},
    {id:'crypt',x:13.5,y:12.5,tier:4, pool:["staff","mace","axe","sword","bow"]},
    {id:'cloister',x:30.5,y:8.5,tier:1, pool:["rune","moon","bell","feather"]},
    {id:'reef',x:45.5,y:39.5,tier:3, pool:["staff","sword","bow","axe"]},
    {id:'spire',x:47.5,y:24.5,tier:1, pool:["moon","bell","feather","rune"]},
  ],
  pockets: [
    // Quay, ferry, west tower, crypt, cloister, abbey, reef and east causeway.
    [['craw',16,37],['craw',15,39],['arch',14,41]],
    [['brute',10,41],['arch',7,43],['arch',10,45]],
    [['imp',10,32],['imp',11,31],['wraith',9,30],['cult',7,28],['arch',11,27]],
    [['brute',11,17],['skel',12,16],['arch',10,14],['cult',14,14]],
    [['craw',26,15],['craw',28,16],['wraith',29,13],['cult',30,11],['arch',32,10]],
    [['imp',44,22],['imp',45,23],['arch',47,25],['cult',43,25]],
    [['brute',45,36],['arch',43,39],['arch',46,38]],
    [['craw',35,35],['skel',36,37],['arch',38,35]],
  ],
};
// A quiet approach before the first patrol. Append its checkpoint so older saves
// still resolve to the same watch.
const Armory={
  name:'The Old Armoury', shrines:[{name:'The Old Armoury',x:19.5,y:19.5}],
  chest:{x:13.5,y:13.5}, exit:{x:5.5,y:4.5}, pockets:[], chests:[],
};
function buildArmory(start){
  const g=Array.from({length:MAP_H},()=>Array(MAP_W).fill(T.WALL));
  for(let i=6;i<=19;i++){
    const r=i===13 || i===6 ? 3 : 2;
    for(let y=Math.max(4,i-r);y<=i+r;y++)g[y].fill(T.FLOOR,i-r,i+r+1);
  }
  const props=[];
  for(const i of [6,10,13,16,19]) for(const side of [-1,1]){
    const x=i+2*side,y=i-2*side;
    g[y][x]=T.PROP;
    props.push({k:i===10 || i===16?'pillar':'brazier',x:x+.5,y:y+.5});
  }
  const door={x:5,y:3,fx:Armory.exit.x,fy:Armory.exit.y,type:'fire',side:'L'};
  return {g,start,props,n:Armory.name,F:{n:Armory.name,tint:0xe9efff,deco:5,vines:.18},
    ox:3,oy:4,w:19,h:18,doors:[door],urns:[],
    decor:[8,11,15,18].flatMap(i=>[-1,1].map(s=>({k:'candle',x:i+s+.5,y:i-s+.5})))};
}
const Belfry={
  name:'The Bellwater Spire',shrines:[],chests:[],pockets:[],
  // Switchbacks, from the flooded threshold to the cable station.
  landings:[[40,40],[30,40],[30,25],[20,25],[20,12],[12,12]],
};
const Regions = {bridge:Highroad, shore:Shore, crossing:Crossing, under:Underworks};
const Watches = [Crossing,Highroad,Shore,Armory,Underworks].flatMap(area=>area.shrines.map(s=>({...s,area})));
const Caches = Object.values(Regions).flatMap(a=>a.chests);
const CampaignWeapons = new Set(Caches.flatMap(c=>c.pool).filter(k=>WEAPONS[k]));
function passage(a,x,y,b,u,v,forward,back) {
  const first={area:a,x,y,label:forward}, last={area:b,x:u,y:v,label:back};
  first.to=last; last.to=first;
  return [first,last];
}
const CrownGate=passage(Highroad,45.5,8.5,Crossing,5.5,19.5,'Enter the Crown Gate','Return to the Crownspan');
const Descent=passage(Highroad,3.5,37.5,Underworks,6.5,42.5,'Descend to the Hanging Walk','Climb to the west span');
const SpireDoor=passage(Shore,46.5,11.5,Belfry,40.5,40.5,'Enter the Bellwater Spire','Return to Bellwater');
const Lift=passage(Belfry,12.5,12.5,Crossing,6.5,16.5,'Ride the cable lift into the city','Ride back to the Bellwater Spire');
const Steps=passage(Underworks,42.5,15.5,Shore,26.5,37.5,'Descend into Bellwater','Climb to the Hanging Walk');
const Passages=[...CrownGate,...Descent,...SpireDoor,...Steps,...Lift];

// A three-tile-wide zigzag in grid space makes a straight wooden walkway on screen.
function layPlanks(g,d){
  const cells=[];
  for(let y=2;y<MAP_H-2;y++)for(let x=2;x<MAP_W-2;x++){
    if(x+y>=42 && x+y<=50 && Math.abs(x-y-d)<=1){
      g[y][x]=T.FLOOR;
      cells.push([x,y]);
    }
  }
  return cells;
}

function openMap(area,start,run={}) {
  const g=Array.from({length:MAP_H},()=>Array(MAP_W).fill(T.WALL));
  const rect=(x,y,w,h)=>{for(let j=y;j<y+h;j++)g[j].fill(T.FLOOR,x,x+w);};
  const props=[], decor=[], rubble=[], timber=[], holes=[];
  if(area===Highroad){
    for(let x=2;x<MAP_W-2;x++)for(let y=2;y<MAP_H-2;y++){
      const d=x-y, s=x+y;
      if((s>=49 && s<=Highroad.nearEdge && d>=-46 && d<=38) ||
         (s>=Highroad.farEdge && s<=41 && d>=-35 && d<=34))g[y][x]=T.FLOOR;
    }
    rect(3,44,7,7);
    rect(2,33,6,6);
    rect(23,23,9,10);
    rect(42,6,6,6);
    // Broken deck tiles are voids in the same grid used by walking and enemy pathfinding.
    for(const [along,across,rx,ry] of Highroad.breaches){
      for(let y=2;y<MAP_H-2;y++)for(let x=2;x<MAP_W-2;x++){
        if(g[y][x]!==T.FLOOR)continue;
        const u=(x-y-along)/rx, v=(x+y-across)/ry;
        if(u*u+v*v>1+Math.sin(7*x+3*y)*.14)continue;
        g[y][x]=T.WALL;
        holes.push([x,y]);
      }
    }
    // Leave room between the cave-ins for both the central route and the flanks.
    for(const [x,y,side] of [[15,36,-1],[22,33,1],[31,20,-1],[38,17,1],
      [30,11,1],[26,11,-1],[18,23,1],[13,24,-1],[9,32,1],
      [20,49,1],[27,35,-1],[31,44,1],[37,25,-1],[48,25,1],[47,16,-1],
      [27,59,1],[37,47,-1],[47,41,1],[56,28,-1],[8,17,-1],[15,17,1],[22,13,-1]]){
      for(const [dx,dy] of [[0,0],[side,0],[0,side],[-1,1],[1,-1],[-side,0],[-side,-side]]){
        const u=x+dx,v=y+dy;
        if(g[v][u]!==T.FLOOR)continue;
        g[v][u]=T.PROP;
        rubble.push([u,v]);
      }
    }
    for(const [x,y] of [[23,65],[34,54],[43,45],[54,36],[61,28],[7,15],[15,6],[21,4]]){
      if(g[y][x]===T.FLOOR){
        g[y][x]=T.PROP;
        props.push({k:'brazier',x:x+.5,y:y+.5});
      }
    }
    for(const d of [Highroad.upper,...(run.planks?[Highroad.lower]:[])])
      timber.push(...layPlanks(g,d));
    for(const [x,y] of [[8,48],[17,39],[25,25],[32,24],[39,12],[43,10],[35,4],[32,5],[25,16],[17,20],[8,30],[3,36]])
      decor.push({k:'candle',x:x+.5,y:y+.5});
  } else if(area===Underworks){
    // Three suspended maintenance platforms and two opposite doglegs.
    for(const box of [[5,37,8,8],[10,35,6,4],[13,30,8,8],[20,31,7,3],[24,24,8,9],
      [29,21,5,5],[31,16,9,8],[37,14,8,5]])rect(...box);
    for(const [x,y] of [[6,40],[12,37],[16,35],[20,31],[24,33],[29,25],[32,22],[36,20],[41,16]])
      decor.push({k:'candle',x:x+.5,y:y+.5});
    for(const [x,y] of [[8,42],[14,32],[19,36],[26,30],[30,26],[34,21],[38,17],[43,17]]){
      props.push({k:'pillar',x:x+.5,y:y+.5});g[y][x]=T.PROP;
    }
  } else if(area===Belfry){
    let [a,b]=Belfry.landings[0];
    for(const [x,y] of Belfry.landings){
      rect(x-1,y-1,a-x+3,b-y+3);
      rect(x-2,y-2,5,5);
      decor.push({k:'candle',x:x+2.5,y:y+2.5});
      a=x;b=y;
    }
  } else {
    // Two loops around the water. A narrow, broken pier leads to the bell tower.
    for(const box of [[22,32,10,8],[14,36,9,4],[12,37,5,7],[6,39,9,9],
      [9,30,4,10],[5,26,10,8],[8,16,4,11],[9,10,10,10],[18,13,10,4],
      [26,7,8,11],[33,10,10,4],[41,8,8,9],[43,16,4,8],[41,21,9,7],
      [43,27,4,9],[40,33,9,9],[31,34,10,5],[28,19,4,14],[25,24,10,5],[28,17,4,3]])rect(...box);
    for(const [x,y] of [[7,41],[13,46],[6,28],[13,27],[11,11],[17,18],[27,8],[32,16],
      [42,9],[47,15],[42,22],[48,26],[41,34],[47,40],[26,25],[33,27],[23,39]]){
      props.push({k:'pillar',x:x+.5,y:y+.5});g[y][x]=T.PROP;
    }
    for(const [x,y] of [[16,36],[11,38],[9,25],[21,13],[36,10],[46,18],[43,30],[37,34],[28,22],[31,30]])
      decor.push({k:'candle',x:x+.5,y:y+.5});
  }
  for(const s of area.shrines)props.push({k:'brazier',x:s.x-1.5,y:s.y});
  return {g,start,n:area.name,area,props,decor,rubble,timber,holes,gateOpen:run.crownOpen,doors:[],urns:[],ox:2,oy:2,w:area===Highroad?MAP_W-4:50,h:area===Highroad?MAP_H-4:50,F:{n:area.name,tint:0xd6e8fa}};
}

if(runePractice) CampaignWeapons.add('pick');
