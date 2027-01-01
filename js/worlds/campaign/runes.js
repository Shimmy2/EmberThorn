// Directions run clockwise from the right. A rune occupies one cell.
const RuneLinks = {
  seconds:6,
  capacity:2,
  shapes:{
    focusRune:{name:'Focus Rune',sides:[0],power:1,color:'#ffc06a'},
    twinRune:{name:'Twin Rune',sides:[0,2],power:.7,color:'#78e5ff'},
    bendRune:{name:'Corner Rune',sides:[1,2],power:.7,color:'#d6a5ff'},
  },
  effects:{sword:'Whirlwind',axe:'Cyclone',mace:'Shockwave',bow:'Explosive arrow',staff:'Aftershock'},
  directions(it){
    return this.shapes[it.k].sides.map(n=>(n+(it.turn||0))%4);
  },
  arrows(it){return this.directions(it).map(n=>'→↓←↑'[n]).join(' ');},
  connects(r,w){
    if(!this.shapes[r.k] || !Pack.isWeapon(w) || r.bag!=='war' || w.bag!=='war') return false;
    const size=Pack.size(w);
    return this.directions(r).some(n=>{
      const x=r.gx+[1,0,-1,0][n],y=r.gy+[0,1,0,-1][n];
      return x>=w.gx && x<w.gx+size.w && y>=w.gy && y<w.gy+size.h;
    });
  },
  update(){
    const runes=Pack.war.filter(i=>this.shapes[i.k]);
    for(const it of Pack.items){
      if(!Pack.isWeapon(it))continue;
      it.linkedRunes=runes.filter(r=>this.connects(r,it))
        .sort((a,b)=>this.shapes[b.k].power-this.shapes[a.k].power);
      it.runePower=this.shapes[it.linkedRunes[0]?.k]?.power || 0;
      // Keep charges only while their source rune still points here.
      it.chargedRunes=it.linkedRunes.filter(r=>it.chargedRunes?.includes(r)).slice(0,this.capacity);
    }
  },
  tick(dt){
    for(const r of Pack.items){
      if(r.bag!=='war' || !this.shapes[r.k])continue;
      const charge=(r.runeCharge||0)+dt;
      if(charge<this.seconds-1e-9){ r.runeCharge=charge; continue; }
      // Distribute before any weapon fires, including simultaneous duplicates.
      const linked=Pack.war.filter(w=>w.linkedRunes?.includes(r));
      if(!linked.length){ r.runeCharge=this.seconds; continue; }
      for(const w of linked){
        // One slot per source, strongest first, even for two identical runes.
        w.chargedRunes=w.linkedRunes.filter(source=>source===r || w.chargedRunes.includes(source))
          .slice(0,this.capacity);
      }
      r.runeCharge=Math.max(0,charge-this.seconds)%this.seconds;
    }
  },
  percent(r){
    return Math.floor(100*clamp((r.runeCharge||0)/this.seconds,0,1));
  },
  consume(it){
    const source=it.chargedRunes?.shift();
    return source ? this.shapes[source.k].power : 0;
  },
  status(it){
    const count=it.chargedRunes.length, max=Math.min(this.capacity,it.linkedRunes.length);
    const power=it.chargedRunes.map(r=>Math.round(this.shapes[r.k].power*100)+'%').join(' → ');
    return (this.effects[it.k]||'Burst')+' · '+count+'/'+max+' charged · '+(power || this.seconds+'s recharge');
  },
  description(it){
    const shape=this.shapes[it.k];
    return 'Every '+this.seconds+'s, each linked weapon gains one charge for '+Math.round(shape.power*100)+'% extra area damage on its next attack.';
  },
  detail(it){
    const weapons=Pack.war.filter(w=>this.connects(it,w));
    const links=weapons.map(w=>Pack.name(w)+' · '+(this.effects[w.k]||'Burst'));
    return '<h3>'+Pack.name(it)+'</h3><p class="mu rune-description">'+this.arrows(it)+' · '+this.description(it)+'</p><p>'+
      (links.join('<br>') || 'Place beside a weapon in the Cube. Rotate to aim the arrows.')+'</p>';
  },
  burst(world,it,x,y,damage){
    const spin=it.k==='sword'||it.k==='axe';
    const radius=spin?3.2:it.k==='staff'?2.8:2.4;
    const color=spin?0xffd57a:0x84e7ff;
    if(spin){
      world.arc(x,y,world.p.aim,Math.PI,.5,radius,color,.34);
      world.arc(x,y,world.p.aim+Math.PI,Math.PI,1.3,radius*.85,0xfff1cf,.32);
    }
    world.ring(x,y,radius,color,.38);
    world.burst(x,y,color,16,15,160);
    for(const e of world.ents.slice()){
      if(hyp(e.x-x,e.y-y)<radius+e.d.r && world.sees({x,y},e))
        world.hit(e,damage,it,{x,y,kb:2,col:color});
    }
    Sound.play(spin?'swing':'slam');
  },
};
if(campaignMode){
  RELICS.rune.n_='Fire Ember';
  for(const [k,s] of Object.entries(RuneLinks.shapes)){
    RELICS[k]={n_:s.name,set:'storm',directional:true};
    ICONS[k]={w:1,h:1,L:[
      ['M50 6 L85 22 92 65 67 92 32 92 8 65 15 22 Z','#1a2636',s.color,4],
      ['M50 19 L74 33 74 61 50 80 26 61 26 33 Z','#283546','#08111c',4],
      ['M50 28 L65 48 50 68 35 48 Z',s.color,'#101827',3],
      ...s.sides.map(n=>['M72 33 L102 50 72 67 80 50 Z',s.color,'#0c101b',4,'transform="rotate('+n*90+' 50 50)"']),
    ]};
  }
}
