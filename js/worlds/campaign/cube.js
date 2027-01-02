// The stencil is shared by placement, rune links, the backpack and the pinned view.
const CubeLayout = {
  rows:['..#.#..','.##.##.','.##.##.','#######','.##.##.','.##.##.','..#.#..'],
  shapes:{
    sword:['#','#','#','#','#','#'],
    mace:['###','.#.','.#.','.#.'],
    bow:['##','##','##'],
  },
  shape(it,bag=it.bag){
    if(bag!=='war')return null;
    return it.k==='sword' && it.turn ? ['######'] : this.shapes[it.k];
  },
  contains(it,x,y){
    x-=it.gx; y-=it.gy;
    const shape=this.shape(it);
    if(shape)return shape[y]?.[x]==='#';
    const {w,h}=Pack.size(it);
    return x>=0 && x<w && y>=0 && y<h;
  },
  cells(it,gx,gy,bag){
    const shape=this.shape(it,bag), {w,h}=Pack.size(it,bag), cells=[];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(!shape || shape[y][x]==='#')cells.push([gx+x,gy+y]);
    }
    return cells;
  },
  hits(it,gx,gy,bag=it.bag){
    const cells=CubeLayout.cells(it,gx,gy,bag), B=BAGS[bag];
    if(cells.some(([x,y])=>bag==='war' ? CubeLayout.rows[y]?.[x]!=='#' :
        x<0 || y<0 || x>=B.w || y>=B.h))return null;
    return this.items.filter(o=>o!==it && o.bag===bag &&
      cells.some(([x,y])=>CubeLayout.contains(o,x,y)));
  },
  touch(a,b){
    return a.bag===b.bag && CubeLayout.cells(a,a.gx,a.gy,a.bag).some(([x,y])=>
      [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>CubeLayout.contains(b,x+dx,y+dy)));
  },
  // Existing saves keep their item order because charge sources refer to indices.
  restore(){
    const items=Pack.items, pending=items.filter(it=>it.bag==='war');
    for(const it of items)if(it.bag==='stash')BAGS.stash.w=Math.max(BAGS.stash.w,it.gx+Pack.size(it).w);
    if(pending.every(it=>Pack.hits(it,it.gx,it.gy)?.length===0))return;
    for(const it of pending)it.bag=null;
    pending.sort((a,b)=>Number(Pack.isWeapon(b))-Number(Pack.isWeapon(a)));
    for(const it of pending){
      let bag='war', pos=Pack.hits(it,it.gx,it.gy,bag)?.length===0 ? [it.gx,it.gy] : Pack.free(it,bag);
      if(!pos){
        bag='stash';
        pos=Pack.free(it,bag);
        if(!pos){
          pos=[BAGS.stash.w,0];
          BAGS.stash.w+=Pack.size(it,bag).w;
        }
      }
      [it.gx,it.gy]=pos; it.bag=bag;
    }
  },
  decorate(node,it,bag=it.bag){
    node.classList.toggle('hammer-shape',bag==='war' && it.k==='mace');
    node.classList.toggle('side-blade',bag==='war' && it.k==='sword' && !!it.turn);
  },
  init(){
    const cells=this.rows.flatMap((row,y)=>[...row].map((c,x)=>c==='#' ?
      '<rect x="'+(x*50+1)+'" y="'+(y*50+1)+'" width="48" height="48" rx="4" fill="#282333" stroke="#bc945c" stroke-width="1.5"/>' : '')).join('');
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 350 350">'+cells+'</svg>';
    for(const id of ['#war','#cube-preview']){
      const node=$(id);
      node.classList.add('shaped-cube');
      node.style.backgroundImage='url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
    }
  },
};
if(campaignMode){
  Object.assign(BAGS.war,{w:7,h:7});
  Pack.size=(it,bag=it.bag)=>{
    const shape=CubeLayout.shape(it,bag);
    return shape ? {w:shape[0].length,h:shape.length} : ICONS[it.k];
  };
  Pack.hits=CubeLayout.hits;
  Pack.touch=CubeLayout.touch;
}
