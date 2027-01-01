// First exploration test. Tile coordinates stay inside the shared 30 x 30 grid.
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
    { id:'west', x:5.5, y:8.5, pool:['orb','wand','staff','spear','dagger'] },
    { id:'treasure', x:14.5, y:4.5, pool:['tome','crossbow','scythe','horn','lantern'], boss:true },
    { id:'east', x:23.5, y:6.5, pool:['feather','moon','rune','skull'] },
  ],
  enemies: [
    ['skel', 7.5, 14.5], ['imp', 6.5, 8.5], ['skel', 8.5, 6.5],
    ['arch', 23.5, 11.5], ['skel', 22.5, 14.5], ['brute', 23.5, 17.5],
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
  shrines:[{name:'Pilgrim’s Rest',x:5.5,y:48.5},{name:'Chain Tower',x:26.5,y:25.5}],
  chests:[
    {id:'pilgrim',x:8.5,y:45.5,pool:['staff','wand','axe','spear','orb','dagger']},
    {id:'balcony',x:14.5,y:34.5,pool:['moon','skull','feather','rune','bell']},
    {id:'chain',x:29.5,y:27.5,pool:['shield','whip','scepter','tome','maul']},
    {id:'sentry',x:40.5,y:10.5,pool:['ring','heartthorn','skull','moon','rune']},
    {id:'crown',x:46.5,y:10.5,pool:['crossbow','mace','wheel','horn','briar']},
  ],
  enemies:[
    ['imp',11.5,42.5],['skel',13.5,41.5],['arch',15.5,35.5],['imp',17.5,36.5],
    ['craw',18.5,37.5],['brute',21.5,32.5],['arch',22.5,30.5],['skel',23.5,32.5],
    ['craw',31.5,23.5],['craw',32.5,22.5],['cult',34.5,18.5],['arch',36.5,18.5],
    ['wraith',38.5,16.5],['skel',40.5,13.5],['skel',40.5,14.5],['brute',44.5,9.5],
    ['cult',45.5,7.5],['arch',46.5,8.5],
  ],
};
const Shore = {
  name:'Lake of Bells',
  shrines:[{name:'Sunken Quay',x:25.5,y:34.5},{name:'Abbey Steps',x:43.5,y:13.5}],
  chests:[
    {id:'quay',x:29.5,y:37.5,pool:['dagger','orb','briar','sword','flask']},
    {id:'ferry',x:9.5,y:45.5,pool:['shield','lantern','maul','wand','wheel']},
    {id:'bells',x:6.5,y:30.5,pool:['moon','bell','ring','heartthorn','feather']},
    {id:'crypt',x:13.5,y:12.5,pool:['horn','staff','tome','scythe','crossbow']},
    {id:'cloister',x:30.5,y:8.5,pool:['rune','moon','bell','skull','feather']},
    {id:'reef',x:45.5,y:39.5,pool:['scepter','tome','flask','briar','whip']},
    {id:'spire',x:47.5,y:24.5,pool:['heartthorn','skull','ring','feather','rune']},
  ],
  enemies:[
    ['craw',19,37],['craw',17,39],['arch',15,40],['brute',10,42],['skel',8,44],
    ['imp',10,35],['imp',11,33],['cult',8,31],['wraith',10,29],['skel',9,23],
    ['arch',10,20],['brute',13,17],['arch',16,13],['cult',13,14],['skel',19,15],
    ['craw',23,15],['craw',24,16],['wraith',28,13],['cult',30,11],['arch',32,10],
    ['brute',37,12],['skel',39,13],['imp',44,19],['imp',45,21],['arch',47,23],
    ['cult',43,25],['wraith',45,29],['brute',45,36],['arch',43,39],['skel',46,38],
    ['craw',36,36],['craw',37,37],['arch',34,35],
  ],
};
const Regions = {bridge:Highroad, shore:Shore, crossing:Crossing};
const Watches = [Crossing,Highroad,Shore].flatMap(area=>area.shrines.map(s=>({...s,area})));
const Caches = Object.values(Regions).flatMap(a=>a.chests);
function passage(a,x,y,b,u,v,forward,back) {
  const first={area:a,x,y,label:forward}, last={area:b,x:u,y:v,label:back};
  first.to=last; last.to=first;
  return [first,last];
}
const Passages = [
  ...passage(Highroad,48.5,5.5,Crossing,5.5,19.5,'Enter the Crown Gate','Return to the Crownspan'),
  ...passage(Highroad,25.5,30.5,Shore,26.5,37.5,'Descend to the Lake of Bells','Ride up to the Crownspan'),
  ...passage(Shore,46.5,11.5,Crossing,23.5,19.5,'Climb to East Watch','Descend to the abbey'),
];

function openMap(area,start) {
  const g=Array.from({length:MAP_H},()=>Array(MAP_W).fill(T.WALL));
  const rect=(x,y,w,h)=>{for(let j=y;j<y+h;j++)g[j].fill(T.FLOOR,x,x+w);};
  const props=[], decor=[];
  if(area===Highroad){
    for(let x=3;x<=50;x++) for(let y=3;y<=50;y++)
      if(Math.abs(x+y-53)<=3) g[y][x]=T.FLOOR;
    for(const box of [[3,44,7,7],[13,33,6,8],[23,23,9,10],[37,9,6,8],[44,3,7,9]]) rect(...box);
    for(let i=7;i<=45;i+=4)for(const d of [-3,3])decor.push({k:'candle',x:i+.5,y:53.5-i+d});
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
  return {g,start,n:area.name,area,props,decor,doors:[],urns:[],ox:2,oy:2,w:50,h:50,F:{n:area.name,tint:0xd6e8fa}};
}
