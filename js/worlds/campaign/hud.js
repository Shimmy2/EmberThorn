// Read-only views of the same item objects used by combat. Rebuild only when
// the loadout changes, then animate the existing layers while the game runs.
const CubeHUD = {
  key:'emberthorn-campaign-pin-cube',
  meters:[],
  colors:{sword:'#ffbf58',axe:'#63def9',staff:'#ff804d',bow:'#94e08a',mace:'#d5abff',pick:'#63e4ca'},
  init(){
    this.panel=$('#cube-monitor');
    this.grid=$('#cube-preview');
    this.button=$('#pin-cube');
    this.bar=$('#hotbar');
    try { this.pinned=localStorage.getItem(this.key)==='1'; } catch { this.pinned=false; }
    this.button.onclick=()=>{
      if(UI.mode!=='play')return;
      this.pinned=!this.pinned;
      try { localStorage.setItem(this.key,this.pinned?'1':'0'); } catch {}
      this.visibility();
      this.button.blur();
    };
    addEventListener('keydown',e=>{
      if(e.code==='KeyC' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && UI.mode==='play')
        this.button.click();
    });
    this.visibility();
  },
  visibility(){
    this.panel.hidden=UI.mode!=='play';
    this.grid.hidden=!this.pinned;
    this.button.setAttribute('aria-pressed',String(this.pinned));
    this.button.innerHTML=(this.pinned?'Unpin Cube':'Pin Cube')+' <kbd>C</kbd>';
  },
  tile(it,parent,inGrid){
    const weapon=Pack.isWeapon(it),d=Pack.def(it), timed=weapon || d.directional;
    const icon=iconSVG(inGrid ? CubeLayout.icon(it) : Pack.icon(it));
    const box=el('span','cube-meter'+(timed?'':' passive'),'<i class="idle-icon">'+icon+'</i>');
    if(inGrid){
      CubeLayout.decorate(box,it);
      const size=Pack.size(it);
      box.style.gridColumn=(it.gx+1)+' / span '+size.w;
      box.style.gridRow=(it.gy+1)+' / span '+size.h;
    }
    const color=this.colors[it.k] || RuneLinks.shapes[it.k]?.color || GLOW[d.set];
    box.style.setProperty('--charge',color);
    box.setAttribute('aria-label',Pack.name(it)+(it.copyRank>1?' · copy '+it.copyRank:''));
    if(timed){
      const fill=el('i','charged-icon',icon);
      box.append(fill);
      const diamonds=[];
      if(it.linkedRunes?.length){
        const row=el('span','charge-diamonds');
        for(const rune of it.linkedRunes){
          const diamond=el('span','charge-diamond');
          row.append(diamond);
          diamonds.push(diamond);
        }
        box.append(row);
      }
      if(d.directional){
        const rotation='rotate('+(it.turn||0)*90+'deg)';
        box.querySelector('svg').style.transform=rotation;
        fill.querySelector('svg').style.transform=rotation;
        box.classList.add('rune-meter');
      }
      this.meters.push({it,box,fill,diamonds,inGrid,rune:!!d.directional,last:-1});
    }
    parent.append(box);
  },
  rebuild(){
    this.meters=[];
    this.bar.innerHTML=this.grid.innerHTML='';
    const items=Pack.war.sort((a,b)=>a.gy-b.gy || a.gx-b.gx);
    for(const it of items){
      if(Pack.isWeapon(it))this.tile(it,this.bar,false);
      this.tile(it,this.grid,true);
    }
    this.update();
  },
  update(){
    if(this.panel.hidden!==(UI.mode!=='play'))this.visibility();
    if(UI.mode!=='play')return;
    for(const meter of this.meters){
      const {it,box,fill,inGrid}=meter;
      if(inGrid && !this.pinned)continue;
      const percent=meter.rune ? RuneLinks.percent(it) : it.auto<=0 ? 100 :
        Math.floor(100*clamp(1-it.auto/(it.attackDuration || Pack.rate(it)),0,1));
      const charges=it.chargedRunes?.length || 0;
      if(meter.charges!==charges){
        meter.charges=charges;
        meter.diamonds.forEach((diamond,i)=>diamond.classList.toggle('lit',i<charges));
      }
      if(percent===meter.last)continue;
      meter.last=percent;
      fill.style.clipPath='inset('+(100-percent)+'% 0 0 0)';
      box.classList.toggle('charged',percent===100);
    }
  },
};
