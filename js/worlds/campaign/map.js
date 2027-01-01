// First exploration test. Tile coordinates stay inside the shared 30 x 30 grid.
// The gate at the south bridge opens only from the far (east) bank.
const Crossing = {
  name: 'The Ashen Crossing',
  shrines: [
    { name: 'West Watch', x: 7.5, y: 20.5 },
    { name: 'East Watch', x: 21.5, y: 8.5 },
  ],
  gate: { x: 14.5, y: 20.5 },
  treasure: { x: 13.5, y: 4.5, item: 'orb' },
  enemies: [
    ['skel', 7.5, 14.5], ['imp', 6.5, 8.5], ['skel', 11.5, 7.5],
    ['arch', 16.5, 6.5], ['skel', 22.5, 14.5], ['brute', 19.5, 20.5],
  ],
};

function buildCrossing(run) {
  const g = Array.from({length: MAP_H}, () => Array(MAP_W).fill(T.WALL));
  function floor(x, y, w, h) {
    for (let j = y; j < y + h; j++) g[j].fill(T.FLOOR, x, x + w);
  }
  floor(4, 17, 7, 7);   // west watch
  floor(6, 9, 3, 9);    // stairs
  floor(4, 5, 7, 6);
  floor(11, 6, 8, 3);   // north gallery
  floor(12, 3, 4, 3);   // cache
  floor(18, 4, 7, 7);   // east watch
  floor(20, 11, 4, 7);
  floor(18, 17, 7, 7);
  floor(11, 20, 7, 1);  // return bridge
  const props = [];
  function prop(k, x, y) {
    g[y][x] = T.PROP;
    props.push({ k, x: x + .5, y: y + .5 });
  }
  for (const s of Crossing.shrines) prop('brazier', Math.floor(s.x) - 1, Math.floor(s.y) - 1);
  for (const [x,y] of [[5,6],[9,9],[19,5],[23,9],[5,22],[23,22]]) prop('pillar', x, y);
  prop('crystals', 14, 3);
  if (!run.shortcut) g[Math.floor(Crossing.gate.y)][Math.floor(Crossing.gate.x)] = T.PROP;
  return {
    g, props, n: Crossing.name, start: Crossing.shrines[run.checkpoint],
    F: { n: Crossing.name, tint: 0xe9efff, deco: 5, vines: .18 },
    ox: 4, oy: 3, w: 21, h: 21, doors: [], urns: [],
    decor: [[7,16],[7,11],[11,7],[17,7],[21,12],[21,17],[12,20],[16,20]]
      .map(([x,y]) => ({ k:'candle', x:x+.5, y:y+.5 })),
  };
}
