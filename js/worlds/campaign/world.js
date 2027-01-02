const CAMPAIGN_PARRY_WINDOW = .36;
const STAGGER_DURATION = { enemy: 3, boss: 5 };
const CAMPAIGN_LUNGES = {
  skel: { reach: 3.1, wind: .74, speed: 14, duration: .44 },
  imp: { reach: 2.8, wind: .68, speed: 14, duration: .42 },
  craw: { reach: 3.25, wind: .64, speed: 16, duration: .4 },
  wraith: { reach: 3.4, wind: .74, speed: 15, duration: .44 },
  brute: { reach: 2.8, wind: .92, speed: 12, duration: .5 },
};
const LUNGE_AIM_LOCK = .28;

// Campaign-specific rules. World 1 still instantiates World directly.
class CampaignWorld extends World {
  get enemySpeedScale() { return 1.04; }
  get moveSpeedScale() { return .6; }

  fit(){
    super.fit();
    this.baseZoom=this.zoom;
    this.frameBridge();
  }

  frameBridge(){
    this.baseZoom ??= this.zoom;
    this.zoom=this.baseZoom*(this.area===Highroad ? .83 : 1);
  }

  bake(m) {
    this.below=this.water=this.spire=this.mist=this.car=null;
    for(const key of ['water','quays','span','spire','mist','car']) if(this.textures.exists(key))this.textures.remove(key);
    if(!m.area) return super.bake(m);
    paintVista(this,m);
  }

  drawDark(t,dt,x,y,z) {
    super.drawDark(t,dt,x,y,z);
    if(this.water) {
      this.dark.style.opacity=this.below ? '.28' : '.46';
      const sky=this.area===Highroad||this.area===Belfry;
      this.water.x=-3300+this.cam.x*(sky ? .76 : .55)+(this.calm?0:Math.sin(t*.6)*5);
      this.water.y=-800+(sky?(this.cam.y-1296)*.76:0);
      if(this.below){
        const s=this.below.scaleX;
        this.below.x=-2040*s+this.cam.x*(1-s);
        this.below.y=(1-s)*this.cam.y+(sky?370:130);
        if(this.spire){
          this.spire.x=this.below.x+3720*s-240*this.spire.scaleX;
          this.spire.y=this.below.y+1392*s-1120*this.spire.scaleY;
        }
        this.mist.x=-2400+this.cam.x*.48+(this.calm?0:Math.sin(t*.075)*95);
        this.mist.y=-1300+this.cam.y*.52;
      }
    } else this.dark.style.opacity='';
  }

  initialState() {
    return { floor: 0, depth: 0, seed: 20270101, coop: false, hp: 0, time: 0,
      kills: 0, embers: 0, checkpoint: Watches.findIndex(s=>s.area===Armory), planks:false, crownOpen:false, completed:false, opened:[], shortcut: false, treasure: false, west: false, east: false,
      rewards: Object.fromEntries(Caches.map(c => {
        const pool=[...c.pool], choices=[];
        while(choices.length<3) choices.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
        return [c.id,choices];
      })) };
  }

  addPracticeWeapons(keys=CampaignWeapons) {
    for (const key of keys) {
      if (!Pack.find(key)) Pack.add(makeItem(key), ['stash']);
    }
  }

  armoryEquipped() {
    return runePractice ? Pack.war.some(Pack.isWeapon) : !!Pack.find('sword','war');
  }

  newRun() {
    this.run = this.initialState();
    Pack.reset();
    if (runePractice) {
      for (let copy=0; copy<2; copy++) {
        for (const key of Object.keys(RuneLinks.shapes)) Pack.add(makeItem(key), ['stash']);
      }
      this.addPracticeWeapons();
    }
    this.respawn();
  }

  respawn() {
    this.defeated = new Set();
    this.arenaCleared = false;
    this.travel(Watches[this.run.checkpoint],true);
  }

  travel(at,rest=false) {
    this.ride=null;
    this.shieldTime=this.shieldCd=0;
    this.deflected=null;
    this.area=at.area;
    this.frameBridge();
    this.pending=null;
    this.run.depth=this.area===Shore ? 2 : this.area===Crossing ? 1 : 0;
    this.won = false;
    this.keys = {};
    this.castQ = null;
    this.mouse.l = false;
    if(rest) this.p = { hp: this.maxHp, mana: PLAYER.mana };
    this.mountRoom(r=>{
      if(this.area===Armory) return buildArmory(at);
      if(this.area===Crossing) return {...buildCrossing(r),start:at};
      return openMap(this.area,at,r);
    });
    this.starter=this.area===Armory && !Pack.find('sword') ? this.marker('chest',Armory.chest) : null;
    this.area.pockets.forEach((group,index)=>{
      group.forEach(([k,x,y],i)=>{
        const key=this.area.name+'-'+index+'-'+i;
        if(this.defeated.has(key)) return;
        const e=this.mob(k,x+.5,y+.5);
        e.patrol=key;
        e.group=index;
      });
    });
    this.links=Passages.filter(l=>l.area===this.area);
    for(const l of this.links){
      let key=l===Descent[1] || l===Steps[1] ? 'ascent':'descent';
      if(l===SpireDoor[0])key='ascent';
      if(Lift.includes(l))key=l===Lift[0]?'hoist':'hoistDown';
      if(CrownGate.includes(l))key=this.run.crownOpen?'crystals':l===CrownGate[1]?'capstan':'portcullis';
      const marker=this.marker(key,l);
      if(CrownGate.includes(l))this.crownMarker=marker;
    }
    this.winch=null;
    if(this.area===Highroad){
      if(!this.run.planks)this.winch=this.marker('capstan',Highroad.winch);
      for(const [x,y] of this.map.timber)this.board(x,y);
      for(const [x,y] of this.map.rubble){
        const [px,py]=iso(x+.5,y+.5);
        this.spr('fallen',px,py,.74+((x*7+y)%5)*.09).setDepth(py);
      }
    }
    this.gate = this.area!==Crossing || this.run.shortcut ? null : this.marker('bars', Crossing.gate);
    this.bars = [];
    this.caches = new Map();
    for (const c of this.area.chests) {
      if ((!c.boss || this.arenaCleared) && !this.run.opened.includes(c.id)) this.caches.set(c, this.marker('chest', c));
    }
    this.prompt = '';
    $('#died').hidden = true;
    $('#place').textContent = this.area.name;
    UI.boss(null);
    UI.refresh();
    this.updatePrompt();
  }

  mob(k,x,y) {
    const e=super.mob(k,x,y);
    if (!e.d.boss && !e.d.urn) {
      // Apply after region scaling. Preserve attack tells and the shared World 1 definitions.
      e.d={...e.d, spd:e.d.spd*1.1*this.enemySpeedScale};
      const lunge=CAMPAIGN_LUNGES[k];
      if(lunge){
        e.campaignLunge=lunge;
        e.d.reach=lunge.reach;
        e.d.wind=lunge.wind;
        e.d.lunge=lunge.speed;
        e.d.slam=undefined;
      }
      e.hp=e.max=10*Math.round(e.max*1.1);
      e.dmg*=1.625;
    }
    return e;
  }

  board(x,y){
    const [px,py]=iso(x+.5,y+.5);
    this.spr('planking',px,py).setDepth(-90000+py);
  }

  marker(key, at) {
    const [x,y] = iso(at.x,at.y);
    this.glow(at.x,at.y,125);
    return this.spr(key,x,y,.8).setDepth(y);
  }

  // Exploration never needs a wave clear or last-enemy arrow.
  clearRoom() {}
  pointer(g,px,py) {
    for(const e of this.ents){
      if(e.gone || e.d.urn || !this.onScreen(e))continue;
      const x=e.px, y=e.py, top=y-(e.d.boss?164:65+e.d.r*60);
      if(e.stagger>0){
        const pct=e.stagger/(e.d.boss?STAGGER_DURATION.boss:STAGGER_DURATION.enemy);
        e.in.rotation=.3*e.dir;
        g.fillStyle(0x171221,.9).fillRect(x-25,top-5,50,10);
        g.fillStyle(0xffcd62,1).fillRect(x-23,top-3,46*pct,6);
        for(const dx of [-13,0,13]){
          g.fillTriangle(x+dx-5,top-15,x+dx+5,top-15,x+dx,top-9);
          g.fillTriangle(x+dx-5,top-15,x+dx+5,top-15,x+dx,top-21);
        }
        continue;
      }
      if(e.state==='lunge' && e.campaignLunge){
        e.in.rotation=e.dir*.42;
        if(e.a)e.a.rotation=e.dir*.28;
        continue;
      }
      if(e.state!=='wind' || e.freeze>0)continue;
      const f=clamp(1-e.t/e.d.wind,0,1);
      const ready=e.t<=(e.campaignLunge?LUNGE_AIM_LOCK:.2);
      const color=ready?0xfff2ae:0xff613e;
      // Lift the weapon as the enemy plants its feet, then hold the pose until release.
      const raise=Math.min(1,f*2.7);
      e.in.rotation=e.dir*(e.campaignLunge?-.31*raise:-.34*f+.18*Math.pow(f,8));
      if(e.campaignLunge && e.a)e.a.rotation=-1.24*raise*e.dir;
      const r=ready?14:11;
      g.fillStyle(0x1a0e15,.95).fillCircle(x,top,r+3);
      g.lineStyle(3,color,1).beginPath().arc(x,top,r,-Math.PI/2,Math.PI*(2*f-.5),false).strokePath();
      g.fillStyle(color,1).fillRect(x-2,top-7,4,9).fillCircle(x,top+6,2);
      const floor=this.gfx0;
      if(e.campaignLunge || e.d.shoot){
        const lunge=e.campaignLunge;
        const a=lunge||e.d.line?e.ta:Math.atan2(this.p.y-e.y,this.p.x-e.x);
        const dx=Math.cos(a), dy=Math.sin(a);
        let length=lunge?lunge.speed*lunge.duration:e.d.reach;
        if(lunge){
          for(let d=.25;d<length;d+=.25){
            if(this.blocked(e.x+dx*d,e.y+dy*d,Math.min(e.d.r,.45))){
              length=d-.25;
              break;
            }
          }
        }
        const [u,v]=iso(e.x+length*dx,e.y+length*dy);
        floor.lineStyle(12,color,.18).lineBetween(x,y,u,v);
        floor.lineStyle(3,color,.9).lineBetween(x,y,x+(u-x)*f,y+(v-y)*f);
        if(lunge){
          const angle=Math.atan2(v-y,u-x);
          const edgeX=Math.cos(angle)*15, edgeY=Math.sin(angle)*15;
          floor.fillStyle(color,.84).fillTriangle(u,v,u-edgeX+edgeY*.54,v-edgeY-edgeX*.54,
            u-edgeX-edgeY*.54,v-edgeY+edgeX*.54);
        }
      }else if(!e.d.boss){
        const w=(e.d.slam||e.d.reach+.35)*96*Math.SQRT2;
        floor.fillStyle(color,.06+.1*f).fillEllipse(x,y,w,w/2);
        floor.lineStyle(2,color,.74).strokeEllipse(x,y,w,w/2);
      }
    }
    const p=this.p;
    if(!(this.shieldTime>0) || p.dead>0)return;
    const a=scrAng(p.aim), x=px+Math.cos(a)*31, y=py-39+Math.sin(a)*16;
    g.fillStyle(0x76eaff,.18).fillEllipse(px,py-35,115,126);
    g.lineStyle(3,0xb7faff,.95).strokeEllipse(px,py-35,115,126);
    const face=[{x:x-23,y:y-21},{x,y:y-28},{x:x+23,y:y-21},{x:x+19,y:y+9},{x,y:y+30},{x:x-19,y:y+9}];
    g.fillStyle(0x164264,.97).fillPoints(face,true);
    g.lineStyle(4,0xffd485,1).strokePoints(face,true);
    g.lineStyle(3,0xbdffff,1).lineBetween(x,y-20,x,y+21).lineBetween(x-15,y-7,x+15,y-7);
    g.fillStyle(0xffffff,1).fillCircle(x,y-7,5);
  }

  sealArena(locked) {
    for (const bar of this.bars) bar.destroy();
    this.bars = [];
    for (const door of Crossing.arena.doors) {
      this.g[Math.floor(door.y)][Math.floor(door.x)] = locked ? T.PROP : T.FLOOR;
      if (locked) this.bars.push(this.marker('bars', door));
    }
    this.findPaths();
  }

  enterArena() {
    const a = Crossing.arena, p = this.p;
    if (this.boss || this.arenaCleared || p.x < a.left+p.r || p.x > a.right-p.r ||
        p.y < a.top || p.y >= a.bottom) return;
    this.sealArena(true);
    const b = this.boss = this.mob('bishop', 14.5, 7.5);
    // Keep the fight inside the gallery. The original blink and summons use the whole map.
    b.d = {...b.d, spd:b.d.spd*this.enemySpeedScale, moves:['fan','ring','rain']};
    b.hp = b.max = 7150;
    b.dmg = 25;
    b.awake = true;
    b.state = 'rest';
    b.t = 1.5;
    UI.boss(b);
    UI.banner(b.d.n);
    Sound.play('roar');
  }

  campaignKill(e) {
    if(e.patrol) this.defeated.add(e.patrol);
    if (e !== this.boss) return;
    this.boss = null;
    for (const shot of this.shots) if (shot.foe === e) {
      shot.life = 0;
      shot.dmg = 0;
    }
    this.arenaCleared = true;
    this.sealArena(false);
    this.shake(10);
    UI.boss(null);
    this.run.completed=true;
    this.won=true;
    this.persist();
    UI.banner('The Bishop has fallen');
    UI.victory();
    for (const c of Crossing.chests) {
      if (c.boss && !this.run.opened.includes(c.id)) this.caches.set(c, this.marker('chest', c));
    }
  }

  // Keep patrols out of the doorway even when chasing the player.
  walk(e, dx, dy) {
    const a = Crossing.arena;
    if (this.area===Crossing && e.d && !e.d.boss && Math.abs(e.y - a.doors[0].y) < 1 &&
        e.x+dx > a.left-1-e.d.r && e.x+dx < a.right+1+e.d.r) dx = 0;
    super.walk(e, dx, dy);
  }

  wakeNear(e) {
    // Shared hit handling also calls this for long-range and lethal hits.
    e.awake=true;
    if(e.group===undefined) return;
    for(const ally of this.ents) if(ally.group===e.group) ally.awake=true;
  }

  parry(){
    const p=this.p;
    if(!p || p.dead>0 || this.paused || this.ride || p.dashT>0 || this.shieldCd>0)return;
    this.shieldTime=CAMPAIGN_PARRY_WINDOW;
    this.shieldCd=.85;
    this.deflected=new Set();
    this.ring(p.x,p.y,.85,0x92efff,CAMPAIGN_PARRY_WINDOW);
  }

  hurt(amt,src){
    const p=this.p;
    if(p.dead>0 || this.cleared || src?.stagger>0)return;
    if(this.shieldTime>0){
      if(!src || src.gone || this.deflected.has(src))return;
      this.deflected.add(src);
      Sound.play('block');
      this.burst(p.x,p.y,0x96edff,14);
      this.shake(3);
      if(src.d.boss){
        src.breakCount=(src.breakCount||0)+1;
        if(src.breakCount<3){
          this.say(p.x,p.y,'Parry '+src.breakCount+'/3','#9ef5ff',.6,112);
          return;
        }
        src.breakCount=0;
      }
      src.stagger=src.d.boss?STAGGER_DURATION.boss:STAGGER_DURATION.enemy;
      src.state='rest';
      src.t=.25;
      src.moving=false;
      this.say(src.x,src.y,'Stagger · ×2','#ffda7e',.85,src.d.boss?180:115);
      return;
    }
    const before=p.hp;
    super.hurt(amt,src);
    if(src?.d.boss && p.hp<before)src.breakCount=0;
  }

  hit(e,amt,it,o){
    super.hit(e,e.stagger>0?amt*2:amt,it,o);
  }

  dot(e,amt){
    super.dot(e,e.stagger>0?amt*2:amt);
  }

  send(e,o){
    if(!(e.stagger>0))super.send(e,o);
  }

  boomAll(x,y,r,dmg,e,...args){
    if(!(e.stagger>0))super.boomAll(x,y,r,dmg,e,...args);
  }

  hero(dt) {
    this.shieldCd=Math.max(0,this.shieldCd-dt);
    if(this.shieldTime>0 && (this.shieldTime-=dt)<=0){
      if(this.boss && !this.deflected.has(this.boss))this.boss.breakCount=0;
      this.deflected=null;
    }
    RuneLinks.tick(dt);
    super.hero(dt);
  }

  fire(it) {
    it.attackDuration=it.auto || Pack.rate(it);
    const power=RuneLinks.consume(it);
    const damage=power ? Pack.dmg(it)*power : 0;
    const firstShot=this.shots.length, firstLob=this.lobs.length;
    super.fire(it);
    if(!power) return;
    if(it.k==='bow'){
      // Bind the effect to this arrow, even if the Cube changes in flight.
      const arrow=this.shots[firstShot];
      if(arrow)arrow.onImpact=()=>RuneLinks.burst(this,it,arrow.x,arrow.y,damage);
    } else if(it.k==='staff'){
      const lob=this.lobs[firstLob];
      if(!lob)return;
      const land=lob.land;
      lob.land=()=>{
        land();
        this.later(.18,()=>RuneLinks.burst(this,it,lob.x,lob.y,damage));
      };
    } else RuneLinks.burst(this,it,this.p.x,this.p.y,damage);
  }

  aimLine(e, speed){
    if(!e.campaignLunge)super.aimLine(e,speed);
  }

  strike(e, distance){
    const lunge=e.campaignLunge;
    if(!lunge)return super.strike(e,distance);
    e.state='lunge';
    e.t=lunge.duration;
    e.lungeRemaining=lunge.speed*lunge.duration;
    e.bit=false;
    Sound.play('dash');
  }

  lungeStep(e, dt){
    const lunge=e.campaignLunge;
    if(!lunge)return super.lungeStep(e,dt);
    const p=this.p, hitRadius=e.d.r+.55, wallRadius=Math.min(e.d.r,.45);
    let remaining=Math.min(e.lungeRemaining,lunge.speed*dt);
    while(remaining>1e-6){
      if(hyp(p.x-e.x,p.y-e.y)<hitRadius && this.sees(e,p)){
        e.bit=true;
        this.hurt(e.dmg,e);
        break;
      }
      const step=Math.min(remaining,.18);
      const dx=Math.cos(e.ta)*step, dy=Math.sin(e.ta)*step;
      if(this.blocked(e.x+dx,e.y+dy,wallRadius)){
        e.lungeRemaining=0;
        break;
      }
      const beforeX=e.x, beforeY=e.y;
      this.walk(e,dx,dy);
      if(e.x===beforeX && e.y===beforeY){
        e.lungeRemaining=0;
        break;
      }
      remaining-=step;
      e.lungeRemaining-=step;
    }
    if(!e.bit && hyp(p.x-e.x,p.y-e.y)<hitRadius && this.sees(e,p)){
      e.bit=true;
      this.hurt(e.dmg,e);
    }
    if(e.state==='lunge' && (e.bit || e.t<=0 || e.lungeRemaining<1e-6)){
      e.state='rest';
      e.t=e.d.rest;
    }
  }

  think(e, dt) {
    if(e.stagger>0){
      e.stagger=Math.max(0,e.stagger-dt);
      e.flash=Math.max(0,e.flash-dt);
      e.moving=false;
      return;
    }
    if (!e.awake && !e.d.urn) {
      // Attacking gives away your position just beyond the bow's range.
      const sight = this.mouse.l ? 10 : 8;
      const distance=hyp(e.x-this.p.x,e.y-this.p.y);
      if (distance > sight || !this.sees(e,this.p)) return;
      // Proximity pulls one group at a time. Hitting a separate guard can still wake it.
      if(e.group!==undefined && this.ents.some(other=>{
        if(!other.awake || other.gone || other.group===undefined || other.group===e.group)return false;
        const range=hyp(other.x-this.p.x,other.y-this.p.y);
        return range<5 || (range<13 && this.sees(other,this.p));
      }))return;
      this.wakeNear(e);
    }
    if(e.campaignLunge && e.state==='wind' && e.t>LUNGE_AIM_LOCK && !(e.freeze>0)){
      e.ta=Math.atan2(this.p.y-e.y,this.p.x-e.x);
    }
    super.think(e,dt);
  }

  updateRide(dt){
    const r=this.ride;
    if(r.t===0){
      this.prompt=r.back?'Returning to the Spire':'Crossing to the city';
      $('#goal').textContent=this.prompt;
    }
    r.t=Math.min(1,r.t+dt/3);
    const f=(1-Math.cos(Math.PI*r.t))/2;
    const d=10*(r.back?1-f:f);
    this.p.x=Lift[0].x+d;
    this.p.y=Lift[0].y-d;
    this.p.moving=false;
    if(this.car)this.car.x=d*96-114;
    if(r.t===1){
      this.ride=null;
      this.keys={};
      if(!r.back)this.travel(Lift[1]);
      this.updatePrompt();
      this.persist();
    }
  }

  step(dt) {
    if(this.ride)return this.updateRide(dt);
    super.step(dt);
    if (this.p.dead > 0 || UI.mode==='end') return;
    if(this.area===Crossing) this.enterArena();
    const use = this.keys.KeyF;
    this.keys.KeyF = false;
    this.updatePrompt(use);
  }

  updatePrompt(use = false) {
    if(this.ride)return;
    const p = this.p, r = this.run;
    const near = at => hyp(at.x-p.x,at.y-p.y) < 1.65;
    if(this.area===Armory) return this.armoryPrompt(use,near);
    const shrine = Watches.findIndex(s=>s.area===this.area && near(s));
    const link=this.links.find(near);
    const chest = [...this.caches.keys()].find(near);
    let hint = r.shortcut ? 'Bridge open · Return to West Watch' :
      'Follow the candles north to the gallery';
    if(this.area===Highroad){
      const along=p.x-p.y, across=p.x+p.y;
      if(r.crownOpen)hint='Crown Gate open · Head right to the Bishop';
      else if(across<47)hint=r.planks?'Descend the stairs at the left end of the far span':
        along>-24?'Follow the far span left to the winch':'Lower the planks · Stairs at the broken end';
      else if(along>23)hint=along>32?'Gate barred · Go left to the timber walk':'Cross the wooden walk to the far span';
      else hint=r.planks?'Use the wooden shortcut to reach the stairs':'Follow the near span right to the Crown Gate';
    }
    else if(this.area===Underworks)hint='Follow the hanging walk right to the swamp stairs';
    else if(this.area===Shore)hint='Enter the tall clock tower east of Abbey Steps';
    else if(this.area===Belfry)hint='Climb the switchbacks to the city cable lift';
    else if(!r.crownOpen && p.y>13)hint='Raise the Crown Gate at the brass wheel';
    else if (this.boss) hint = 'Doors sealed · Defeat the Bone Bishop';
    else if (!this.arenaCleared && Crossing.arena.doors.some(near)) hint = 'Boss arena · Entering seals both doors';
    else if (this.arenaCleared && !r.opened.includes('treasure')) hint = 'Claim the chest at the north end of the gallery';
    else if (this.arenaCleared && !r.shortcut) hint = 'Head east, then south to open the bridge';
    if(this.area===Highroad && !r.planks && near(Highroad.winch)){
      hint='F · Lower the wooden shortcut';
      if(use){
        r.planks=true;
        this.winch.destroy();
        this.winch=null;
        const boards=layPlanks(this.g,Highroad.lower);
        this.map.timber.push(...boards);
        for(const [x,y] of boards)this.board(x,y);
        this.findPaths();
        this.shake(5);
        UI.banner('Shortcut lowered');
        this.persist();
        return this.updatePrompt();
      }
    } else if(this.area===Highroad && !r.planks && near(Highroad.landing)){
      hint='Missing span · Lower it from the opposite bank';
    } else if (shrine >= 0) {
      hint = 'F · Rest at ' + Watches[shrine].name + ' · Enemies return';
      if (use) {
        r.checkpoint = shrine;
        this.respawn();
        UI.banner(Watches[shrine].name);
        this.persist();
        return;
      }
    } else if(link) {
      const barred=CrownGate.includes(link) && !r.crownOpen;
      const needsBridge=link===Descent[0] && !r.planks;
      if(barred){
        hint=link===CrownGate[0]?'Locked from inside · Cross the upper wooden walk':'F · Raise the Crown Gate';
        if(use && link===CrownGate[1]){
          r.crownOpen=true;
          this.crownMarker.destroy();
          this.crownMarker=this.marker('crystals',link);
          UI.banner('Crown Gate opened');
          this.shake(9);
          this.persist();
          return this.updatePrompt();
        }
      } else if(needsBridge)hint='Lower the wooden bridge at the nearby winch first';
      else hint='F · '+link.label;
      if(use && !barred && !needsBridge){
        if(Lift.includes(link)){
          const back=link===Lift[1];
          if(back)this.travel(Lift[0]);
          this.ride={back,t:0};
          this.mouse.l=false;
          this.updateRide(0);
          UI.banner(back?'Bellwater Spire':'Crown Gate · City side');
          return;
        }
        this.travel(link.to);
        UI.banner(this.area.name);
        this.persist();
        return;
      }
    } else if (this.gate && near(Crossing.gate)) {
      const farSide = p.x > Crossing.gate.x;
      hint = farSide ? 'F · Raise the bridge gate' : 'Barred from the east bank';
      if (use && farSide) {
        r.shortcut = true;
        this.gate.destroy();
        this.gate = null;
        this.g[Math.floor(Crossing.gate.y)][Math.floor(Crossing.gate.x)] = T.FLOOR;
        this.findPaths();
        UI.banner('Shortcut opened');
        this.persist();
      }
    } else if (chest) {
      hint = chest.id==='runeforge' ? 'F · Choose a rune' : 'F · Open chest';
      if (use) {
        this.pending=chest;
        this.opts=r.rewards[chest.id].map(k=>({k,lv:WEAPONS[k] ? chest.tier : 1}));
        Sound.play('chest');
        UI.draft();
      }
    } else if (this.area===Crossing && r.shortcut && p.x < 14 && p.y > 17) hint = 'Shortcut unlocked · Explore the gallery';
    if (hint !== this.prompt) {
      this.prompt = hint;
      $('#goal').textContent = hint;
    }
  }

  armoryPrompt(use,near) {
    const door=this.map.doors[0];
    const equipped=this.armoryEquipped();
    let hint;
    if(this.starter){
      hint=near(Armory.chest) ? 'F · Take the Ash Sword' :
        near(Armory.exit) ? 'Locked · Find the chest below' : 'Follow the candles ↑ to the weapon chest';
      if(use && near(Armory.chest)){
        const sword=makeItem('sword');
        sword.auto=0;
        if(!this.stashReward(sword)) return;
        this.starter.destroy();
        this.starter=null;
        Sound.play('chest');
        this.persist();
        return this.updatePrompt();
      }
    } else if(!equipped){
      hint=runePractice ? 'I · Move any weapon from Stash to Cube' : 'I · Move the Ash Sword from Stash to Cube';
    } else {
      hint=near(Armory.exit) ? 'F · Open the door to the Crownspan' : 'Weapon equipped · Follow the candles ↑ to the door';
      if(use && near(Armory.exit)){
        this.run.checkpoint=Watches.findIndex(s=>s.area===Highroad);
        this.respawn();
        this.persist();
        UI.banner(this.area.name);
        return;
      }
    }
    if(this.prompt!==hint){
      this.prompt=hint;
      $('#goal').textContent=hint;
      door.s.setVisible(equipped);
      door.b.setVisible(!equipped);
    }
  }

  stashReward(item) {
    // Even duplicates are separate items. Only the player can put them in the Cube.
    if(!Pack.add(item,['stash'])) return false;
    UI.sel=item;
    UI.toast(Pack.name(item)+' in Stash · Press I to equip',Pack.icon(item));
    return true;
  }

  claim(o) {
    const chest=this.pending;
    if(!chest || !this.opts.includes(o) || !this.stashReward(makeItem(o.k,o.lv))) return false;
    Sound.play('pick');
    this.run.opened.push(chest.id);
    this.caches.get(chest).destroy();
    this.caches.delete(chest);
    this.pending=this.opts=null;
    UI.resume();
    this.persist();
    this.updatePrompt();
    return true;
  }

  persist() {
    if (!Save.write()) UI.toast('Checkpoint could not be saved in this browser.');
  }

  configureMenu() {
    $('#switch-world').textContent = 'World 1 · Roguelite';
    $('#mode-description').textContent = 'World 2 · Find your first weapon in the Old Armoury. Press F to interact and I to open the Cube.';
    $('#aim-help').textContent = 'Hold left click to fire Cube weapons · Right click to parry';
    $('#spell-keys').textContent = 'Cube';
    $('#spell-help').textContent = 'Each equipped weapon attacks independently. Copies stack.';
    $('#mana').hidden=$('#slots').hidden=true;
    $('#hotbar').classList.add('campaign-weapons');
    $('#cube-title').insertAdjacentHTML?.('afterend','<small class="rotation-hint"><kbd>R</kbd> Rotate while dragging</small>');
    CubeLayout.init();
    CubeHUD.init();
    $('#mid').insertAdjacentHTML('beforeend','<div id="shield-meter"><i></i><span>Right click · Parry</span></div>');
    $('#boss').insertAdjacentHTML('beforeend','<div id="stagger-meter"><i></i><span></span></div>');
    this.shieldFill=$('#shield-meter i');
    this.breakFill=$('#stagger-meter i');
    this.breakLabel=$('#stagger-meter span');
    $('#openpack').innerHTML='Cube <kbd>I</kbd>';
    $('#cube-title').textContent='Cube';
    $('#tabs [data-t=evo]').textContent='Weapons';
    $('#inventory-help').textContent='Open inventory · C pins the live Cube';
    $('#together').hidden = true;
    $('#hearthB').hidden = true;
    $('#restart').textContent = 'Return to checkpoint';
    $('#restart').onclick = () => { this.respawn(); UI.resume(); this.persist(); };
    const leave = el('button', 'btn big', 'Save and return to title');
    leave.onclick = () => {
      if (!Save.write()) { $('#savet').textContent = 'Save failed. Still paused.'; return; }
      UI.mode = 'title';
      UI.title();
      UI.show('title');
    };
    $('#pause .row').append(leave);
    $('#play').onclick = () => {
      if (Save.read() && !UI.sure) {
        UI.sure = true;
        $('#play').textContent = 'Replace campaign save?';
        return;
      }
      Sound.start();
      this.newRun();
      UI.resume();
      this.persist();
      UI.banner(this.area.name);
    };
  }
}

const CampaignUI = {
  frame(w){
    BaseUI.frame.call(this,w);
    CubeHUD.update();
    if(w.shieldFill){
      w.shieldFill.style.transform='scaleX('+(1-(w.shieldCd||0)/.85)+')';
      w.shieldFill.style.background=w.shieldTime>0?'#2194ae':'#275067';
    }
    const b=w.boss;
    if(b && w.breakFill){
      const progress=b.stagger>0?b.stagger/STAGGER_DURATION.boss:(b.breakCount||0)/3;
      w.breakFill.style.transform='scaleX('+progress+')';
      const text=b.stagger>0?'Staggered · ×2 damage':'Parry '+(b.breakCount||0)+' / 3';
      if(w.breakLabel.textContent!==text)w.breakLabel.textContent=text;
    }
  },
  resume(){
    $('#toasts').hidden=false;
    BaseUI.resume.call(this);
  },
  refresh(){
    BaseUI.refresh.call(this);
    CubeHUD.rebuild();
    if(this.mode==='pack'){
      const training=this.w.area===Armory && Pack.find('sword');
      $('#cube-title').textContent=training && !this.w.armoryEquipped() ? (runePractice ? 'Cube · Drag weapon here' : 'Cube · Drag sword here') :
        training ? 'Cube · Equipped' : 'Cube';
    }
  },
  pack(open){
    $('#toasts').hidden=open;
    BaseUI.pack.call(this,open);
    if(!open){
      this.w.persist();
      this.w.updatePrompt();
    }
  },
  draft() {
    const w=this.w;
    $('#banner').classList.remove('on');
    this.first=false;
    $('#toasts').hidden=true;
    this.mode='draft';
    w.paused=true;
    w.keys={};
    w.mouse.l=false;
    $('#dt').textContent=w.pending.id==='runeforge'?'Choose a rune':w.pending.boss?'Spoils of the Bishop':'Choose one treasure';
    $('#ds').textContent='Choose one for your Stash · 1, 2 or 3';
    const box=$('#opts');
    box.innerHTML='';
    for(const o of w.opts) box.append(this.card(o));
    $('#reroll').hidden=$('#dpack').hidden=true;
    const skip=$('#skip');
    skip.hidden=false;
    skip.textContent='Leave unopened';
    skip.onclick=()=>{w.pending=w.opts=null; this.resume();};
    this.show('draft');
  },
  title() {
    const save = Save.read();
    this.sure = false;
    $('#play').textContent = save ? 'New campaign' : 'Enter World 2';
    $('#play').classList.toggle('hot', !save);
    $('#cont').hidden = $('#contt').hidden = !save;
    if (save) $('#contt').textContent = (save.completed?'Bishop defeated · ':'Checkpoint · ') + Watches[save.checkpoint].name;
  },
  victory(){
    const w=this.w;
    w.paused=true; w.keys={}; w.mouse.l=false;
    this.mode='end';
    $('#endt').textContent='The Crownspan is yours';
    $('#stats').textContent='Bone Bishop defeated · '+w.run.kills+' slain · '+Math.floor(w.run.time/60)+' min';
    $('#again').textContent='Explore the gallery';
    $('#again').onclick=()=>this.resume();
    $('#hearth2').hidden=false;
    $('#hearth2').textContent='Return to title';
    $('#hearth2').onclick=()=>{this.mode='title';this.title();this.show('title');};
    this.show('end');
  },
  died() {
    this.w.persist();
    $('#died').textContent = 'Returning to ' + Watches[this.w.run.checkpoint].name;
    $('#died').hidden = false;
  },
  end() {
    this.w.respawn();
    this.w.persist();
  },
};
