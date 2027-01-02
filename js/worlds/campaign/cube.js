// The stencil is shared by placement, rune links, the backpack and the pinned view.
const CubeLayout = {
  rows:['..#.#..','.##.##.','.##.##.','#######','.##.##.','.##.##.','..#.#..'],
  shapes:{
    sword:['#','#','#','#','#','#'],
    mace:['###','.#.','.#.','.#.'],
    bow:['##','##'], pick:['##','#.','#.'],
    axe:['#','#'], staff:['#','#','#'],
  },
  shape(it,bag=it.bag){
    if(bag!=='war')return null;
    let rows=this.shapes[it.k];
    if(!rows)return null;
    for(let i=0;i<(it.turn||0);i++){
      const prev=rows;
      rows=Array.from(prev[0],(_,x)=>prev.map(row=>row[x]).reverse().join(''));
    }
    return rows;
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
  icon(it){
    return ICONS['cube_'+it.k] ? 'cube_'+it.k : Pack.icon(it);
  },
  inventoryIcon(it){
    const small=iconSVG(Pack.icon(it));
    if(this.icon(it)===Pack.icon(it))return small;
    return '<span class="stash-art">'+small+'</span><span class="cube-art">'+iconSVG(this.icon(it))+'</span>';
  },
  decorate(node,it,bag=it.bag){
    node.classList.toggle('pick-shape',bag==='war' && it.k==='pick');
    node.classList.toggle('hammer-shape',bag==='war' && it.k==='mace');
    const weapon=bag==='war' && this.shapes[it.k], turn=it.turn||0;
    node.classList.toggle('turned-weapon',!!weapon);
    node.style.setProperty('--angle',90*turn+'deg');
    node.dataset.turn=turn;
    if(weapon){
      const shape=this.shapes[it.k], ratio=shape.length/shape[0].length;
      const scale=.98;
      node.style.setProperty('--icon-w',100*scale/(turn%2?ratio:1)+'%');
      node.style.setProperty('--icon-h',100*scale*(turn%2?ratio:1)+'%');
    }
  },
  drag(e,it,button){
    if(e.button || e.isPrimary===false)return;
    const origin=button.closest('.bag'), bounds=button.getBoundingClientRect();
    const bags=['war','stash'].map(key=>({key,node:$('#'+key)}));
    const old=it.turn, directional=!!RuneLinks.shapes[it.k];
    let turn=old||0, last=e, dragging=false, target=null;
    // Keep the grabbed point under the cursor while turning an equipped item.
    let u=(e.clientX-bounds.left)/bounds.width, v=(e.clientY-bounds.top)/bounds.height;
    const render=ev=>{
      last=ev;
      if(!dragging && turn===(old||0) && hyp(ev.clientX-e.clientX,ev.clientY-e.clientY)<6)return;
      dragging=true;
      button.classList.add('drag','cube-drag');
      origin.style.zIndex=3;
      const x=ev.clientX,y=ev.clientY, base=origin.getBoundingClientRect();
      const dest=bags.find(({node})=>{
        const r=node.getBoundingClientRect();
        return x>=r.left && x<r.right && y>=r.top && y<r.bottom;
      });
      const bag=dest?.key||'war', rect=dest?.node.getBoundingClientRect()||$('#war').getBoundingClientRect();
      const unit=rect.width/BAGS[bag].w;
      target=null;
      // Pack.move tests swaps by identity. Restore orientation before returning to the event loop.
      it.turn=turn;
      try{
        const {w,h}=Pack.size(it,bag);
        const same=bag===it.bag;
        const gx=Math.round((x-rect.left)/unit-w*(same?u:.5));
        const gy=Math.round((y-rect.top)/unit-h*(same?v:.5));
        const hits=dest && Pack.hits(it,gx,gy,bag);
        if(hits && (!hits.length || Pack.move(it,gx,gy,bag,true)))target=[gx,gy,bag];
        this.decorate(button,it,bag);
        if(directional)button.querySelector('svg').style.transform='rotate('+turn*90+'deg)';
        button.classList.toggle('invalid-drop',!target);
        button.classList.toggle('swap-drop',!!target && hits.length>0);
        Object.assign(button.style,{
          left:((dest?rect.left+gx*unit:x-w*unit/2)-base.left)*100/base.width+'%',
          top:((dest?rect.top+gy*unit:y-h*unit/2)-base.top)*100/base.height+'%',
          width:w*unit*100/base.width+'%',height:h*unit*100/base.height+'%',
        });
      } finally {it.turn=old;}
    };
    const key=event=>{
      if(event.ctrlKey||event.metaKey||event.altKey)return;
      if(event.code==='Escape'||event.code==='KeyI')return finish(event);
      if(event.code.startsWith('Arrow'))event.stopImmediatePropagation();
      if(event.code!=='KeyR'||event.repeat)return;
      event.preventDefault();
      turn=(turn+1)%4;
      if(it.bag==='war')[u,v]=[1-v,u];
      render(last);
    };
    const finish=event=>{
      removeEventListener('keydown',key,true);
      removeEventListener('pointermove',render);
      removeEventListener('pointerup',finish);
      removeEventListener('pointercancel',finish);
      removeEventListener('blur',finish);
      origin.style.zIndex='';
      UI.sel=it;
      if(event.type==='pointerup' && dragging && target){
        it.turn=turn;
        if(!Pack.move(it,...target)){it.turn=old;Sound.play('no');}
        else Sound.play('urn');
      }
      UI.refresh();
    };
    addEventListener('keydown',key,true);
    addEventListener('pointermove',render);
    addEventListener('pointerup',finish);
    addEventListener('pointercancel',finish);
    addEventListener('blur',finish);
    e.preventDefault();
    button.focus();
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
