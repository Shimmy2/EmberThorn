// Outdoor layers share the same coordinates as the walkable maps. The shore
// moves more slowly than the deck to preserve depth as the camera travels.
function paintVista(w,m) {
  const high=m.area===Highroad, climb=m.area===Belfry, suspended=high||climb||m.area===Underworks, random=rng(428), layers=[];
  function layer(name,width,height,x,y,depth,scale=1){
    const c=document.createElement('canvas');
    c.width=width;c.height=height;
    const q=c.getContext('2d');
    layers.push(()=>{
      w.textures.addCanvas(name,c);
      const sprite=w.add.image(x,y,name).setOrigin(0).setDepth(depth).setScale(scale);
      if(name==='quays' && suspended) w.below=sprite;
      // The spire rises between the decks. Reuse its texture above the distant stonework.
      if(high && name==='spire'){
        w.crown=w.add.image(x,y,name).setOrigin(0).setDepth(1010).setVisible(false);
      }
      if(['water','mist','spire','car'].includes(name)) w[name]=sprite;
    });
    return q;
  }
  function poly(q,color,...points){
    q.fillStyle=color;q.beginPath();
    for(let i=0;i<points.length;i+=2)q.lineTo(points[i],points[i+1]);
    q.closePath();q.fill();
  }
  function grad(q,y1,y2,...colors){
    const g=q.createLinearGradient(0,y1,0,y2);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function light(q,x,y,r){
    const g=q.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#ffecac');g.addColorStop(.12,'#ffab40bb');g.addColorStop(1,'#e9651000');
    q.fillStyle=g;q.fillRect(x-r,y-r,2*r,2*r);
  }
  function stamp(q,key,x,y,s=1){
    const i=w.textures.get(key).getSourceImage(),a=ART[key],W=i.width*s/a.s,H=i.height*s/a.s;
    q.drawImage(i,x-W*a.ox,y-H*a.oy,W,H);
  }
  const sea=layer('water',2200,1400,-3300,-800,-100005,3);
  sea.fillStyle=grad(sea,250,1150,'#112631','#325751','#173e3f','#102c34');
  sea.fillRect(0,0,2200,1400);
  for(let i=0;i<23000;i++){
    const x=random()*2200,y=random()*1400;
    sea.fillStyle=i%3?'#05192d24':'#8de7df29';
    sea.fillRect(x,y,random()*14+.4,random()*.7+.25);
  }
  for(let j=0;j<90;j++){
    const x=random()*2200,y=random()*1400;
    sea.strokeStyle='#94e5f32b';sea.lineWidth=.5;
    for(let i=0;i<3;i++){sea.beginPath();sea.ellipse(x,y,7+i*6,1+i*1.4,0,.1,2.9);sea.stroke();}
  }
  // Islands of duckweed, reed beds and half-drowned timber below both decks.
  for(let i=0;i<460;i++){
    const x=random()*2200,y=random()*1400;
    for(let j=0;j<20;j++){
      const u=x+(random()-.5)*68,v=y+(random()-.5)*19;
      sea.fillStyle=j%3?'#79873367':'#b8b96070';
      sea.beginPath();sea.ellipse(u,v,random()*4+.6,1.1,0,0,Math.PI*2);sea.fill();
      if(j<5)poly(sea,'#172e29',u,v,u+random()*8-4,v-random()*15,u+1,v);
    }
    if(i%6===0){
      poly(sea,'#11262b',x-6,y,x,y-24,x-5,y-37,x+2,y-31,x+5,y-46,x+4,y-22,x+13,y-29,x+4,y-16,x+5,y);
      sea.fillStyle='#84964d';sea.fillRect(x-8,y,19,1);
    }
  }
  const shore=suspended?openMap(Shore,Shore.shrines[0]):m;
  const scale=high||climb ? .32 : suspended ? .59 : 1;
  const q=layer('quays',4080,2600,-2040*scale,suspended?1296-1296*scale+130:0,-100004,scale);
  q.translate(2040,0);
  function ground(ctx,map,deck){
    const tiles=[];
    map.g.forEach((row,y)=>row.forEach((v,x)=>{
      if(v!==T.WALL)tiles.push(iso(x+.5,y+.5));
    }));
    tiles.sort((a,b)=>a[1]-b[1]);
    for(const [x,y] of tiles){
      const h=deck?(high?39:58):25;
      if(!deck)poly(ctx,'#74c5c484',x-57,y+h,x,y+h-30,x+57,y+h,x,y+h+30);
      poly(ctx,'#12212a',x-48,y,x+48,y,x+48,y+h,x,y+h+24,x-48,y+h);
      poly(ctx,'#283341',x-48,y,x,y+24,x,y+h+23,x-48,y+h-1);
      for(let i=12;i<h;i+=14)poly(ctx,'#0e1925',x-48,y+i,x,y+i+24,x+48,y+i,x,y+i+27);
    }
    for(const [x,y] of tiles){
      stamp(ctx,'floor'+Math.floor(random()*6),x,y);
      if(!deck)poly(ctx,'#54754e52',x-48,y,x,y-24,x+48,y,x,y+24);
    }
  }

  // Stone watch spires, stepped buttresses, warm lancet windows and reflections.
  function tower(c,x,y,width,height){
    c.save();c.translate(x,y);
    const u=width;
    for(let i=0;i<55;i++){
      c.fillStyle=i%5?'#07142045':'#ffc45c65';
      c.fillRect((random()-.6)*u,i*3+5,random()*u*.55,1.8);
    }
    c.fillStyle=grad(c,-height,0,'#516579','#253549','#0f2030');
    c.fillRect(-u/2,-height,u,height);
    c.fillStyle='#06122070';c.fillRect(0,-height,u/2,height);
    for(let i=0;i<height;i+=14){
      c.fillStyle='#07152977';c.fillRect(-u/2,-i,u,2);
      c.fillRect(i%28?-u*.25:u*.2,-i,2,14);
    }
    for(const d of [-1,1]){
      const a=d*u*.4;
      c.fillStyle='#384961';c.fillRect(a-u*.07,-height,u*.14,height);
      poly(c,'#141e33',a-u*.11,-height,a,-height-u*.65,a+u*.11,-height);
      for(let i=40;i<height-10;i+=76){
        c.fillStyle='#100f1c';c.fillRect(a*.54-5,-i-16,10,35);
        c.fillStyle='#ffbf65';c.fillRect(a*.54-2,-i-12,4,27);light(c,a*.54,-i,21);
      }
    }
    poly(c,'#111f32',-u*.56,-height,0,-height-u*1.45,u*.56,-height);
    poly(c,'#3b5163',-u*.56,-height,0,-height-u*1.45,-u*.08,-height);
    c.restore();
  }
  // A single landmark shared between the distant vista and the swamp doorway.
  function spire(c){
    c.save();
    tower(c,0,0,296,676);
    for(const side of [-1,1]){
      tower(c,side*152,-6,82,536);
      tower(c,side*107,-493,72,246);
    }
    for(const h of [55,193,331,469,674]){
      c.fillStyle='#182436';c.fillRect(-163,-h,326,16);
      c.fillStyle='#9a7951';c.fillRect(-163,-h,326,3);
      for(let x=-144;x<150;x+=24){
        poly(c,'#253446',x-6,-h+16,x+6,-h+16,x,-h+36);
      }
    }
    // Illuminated astronomical dial, with a matching station above it.
    c.save();c.translate(0,-579);
    light(c,0,0,178);
    for(const [r,color] of [[97,'#101d2e'],[89,'#b2884a'],[83,'#302831'],[68,'#ffb854'],[64,'#452e2c']]){
      c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
    }
    for(let i=0;i<24;i++){
      c.rotate(Math.PI/12);
      c.fillStyle='#ffdc92';c.fillRect(-2,-80,4,i%2?7:13);
      if(i%3===0)poly(c,'#e69e48',-4,-23,0,-58,4,-23,0,-9);
    }
    light(c,0,0,42);
    c.restore();
    for(const x of [-46,0,46]){
      poly(c,'#081522',x-14,-37,x-14,-107,x,-129,x+14,-107,x+14,-37);
      c.fillStyle='#ffc574';c.fillRect(x-4,-109,8,66);light(c,x,-65,56);
    }
    c.restore();
  }
  if(m.area===Shore){
    q.save();q.translate(1680,1350);q.scale(1.48,1.48);spire(q);q.restore();
  }
  ground(q,shore,false);
  for(const [x,y,r,h] of [[-1440,840,115,300],[-1170,870,74,175],[-790,1130,96,185],
    [-330,820,110,280],[0,900,60,162],[540,660,102,260],[890,880,146,340],[996,917,71,190],
    [1430,1050,124,345],[540,1520,92,190],[-600,1700,96,235]]){
    // Only silhouette towers against open water, keeping the deck readable.
    let clear=true;
    for(let py=y-h-r*1.4;py<=y+24;py+=14) for(let px=x-r*.6;px<=x+r*.6;px+=14){
      const [u,v]=unIso(px,py);
      if(shore.g[Math.floor(v)]?.[Math.floor(u)]===T.FLOOR) clear=false;
    }
    if(clear)tower(q,x,y,r,h);
  }
  if(suspended){
    for(const p of shore.props)stamp(q,p.k,...iso(p.x,p.y));
    for(const p of [...shore.decor,...shore.props]){
      const [x,y]=iso(p.x,p.y);if(p.k!=='pillar')light(q,x,y-10,52);
    }
    stamp(q,'ascent',...iso(SpireDoor[0].x,SpireDoor[0].y));
    for(const shrine of Shore.shrines)light(q,...iso(shrine.x,shrine.y),100);
    q.globalCompositeOperation='source-atop';
    q.fillStyle='#456e7848';q.fillRect(-2040,0,4080,2600);
    if(!climb){
      const c=layer('spire',2440,1140,0,0,-100003.8);
      c.translate(240,1120);
      for(const h of [-692,-684,-656]){
        c.strokeStyle='#162435';c.lineWidth=4;c.beginPath();c.moveTo(0,h);c.lineTo(2200,h);c.stroke();
      }
      for(let x=208;x<2200;x+=320){
        c.fillStyle='#1b2b38';c.fillRect(x,-695,7,43);
        light(c,x+3,-651,19);
      }
      c.fillStyle='#142332';c.fillRect(357,-680,86,112);
      c.fillStyle='#aa7541';c.fillRect(349,-577,102,7);
      for(let x=370;x<445;x+=24){c.fillStyle='#ffcc78';c.fillRect(x,-641,12,43);}
      spire(c);
      c.fillStyle=grad(c,-780,0,'#54849812','#64919240','#61959bb0');
      c.globalCompositeOperation='source-atop';c.fillRect(-240,-1120,2440,1140);
    }
    const fog=layer('mist',1200,900,-2400,-1300,-100003.5,4);
    fog.fillStyle=high?'#6d9fac44':climb?'#87abb877':'#7aa6b125';fog.fillRect(0,0,1200,900);
    const wind=rng(378);
    for(let i=0;i<300;i++){
      fog.save();fog.translate(wind()*1200,wind()*900);
      fog.scale(48+wind()*104,6+wind()*24);
      const veil=fog.createRadialGradient(0,0,0,0,0,1);
      veil.addColorStop(0,'#d0edf32b');veil.addColorStop(1,'#a4ced800');
      fog.fillStyle=veil;fog.fillRect(-1,-1,2,2);fog.restore();
    }
    const top=high||climb?100:330;
    const b=layer('span',3840,high?2220:climb?1900:1200,-2400,top,-100003,1.25);
    b.scale(.8,.8);b.translate(2400,-top);
    if(climb){
      // A stair wraps around the shaft. Each landing reverses direction.
      b.fillStyle=grad(b,350,2100,'#1c2938','#324559','#597483');
      b.fillRect(-525,400,910,1840);
      for(let x=-520;x<380;x+=110){
        b.fillStyle='#192737';b.fillRect(x,400,22,1790);
        for(let y=500;y<2150;y+=208){
          poly(b,'#102233',x+43,y,x+43,y-80,x+60,y-104,x+77,y-80,x+77,y);
          b.fillStyle='#e99c55';b.fillRect(x+55,y-80,10,75);light(b,x+60,y-36,60);
        }
      }
      for(const y of [424,434,592,606]){
        b.fillStyle='#192031';b.fillRect(0,y,1660,7);
        b.fillStyle='#ad8452';b.fillRect(0,y,1660,2);
      }
      for(let x=360;x<1680;x+=368){
        b.fillStyle='#15212e';b.fillRect(x,407,20,950);
        b.fillStyle='#977347';b.fillRect(x+5,407,4,950);
        light(b,x+9,411,39);
      }
      tower(b,1350,1250,246,687);
      ground(b,m,true);
      for(let i=1;i<Belfry.landings.length;i++){
        const [x,y]=Belfry.landings[i], [a,d]=Belfry.landings[i-1];
        const [px,py]=iso(x+.5,y+.5), dir=x===a?-1:1;
        b.save();b.translate(px,py);b.scale(dir,1);
        for(let j=4;j<2*(a+d-x-y)-3;j++){
          const u=j*24,v=j*12;
          poly(b,'#141c2b',u-68,v+34,u+68,v-34,u+68,v-27,u-68,v+41);
          poly(b,'#98764b',u-68,v+34,u+68,v-34,u+68,v-32,u-68,v+36);
        }
        b.restore();
      }
      const car=layer('car',228,270,-114,396,598);
      for(const x of [30,190]){
        car.fillStyle='#101922';car.fillRect(x,25,9,188);
        car.fillStyle='#bd874c';car.fillRect(x,28,2,183);
        light(car,x,55,26);
      }
      car.fillStyle='#182331';car.fillRect(15,21,198,21);
      car.fillStyle='#f0b968';car.fillRect(15,23,198,4);
      poly(car,'#161e2e',0,208,114,156,228,208,228,224,114,268,0,224);
      poly(car,'#ab7840',0,208,114,156,228,208,114,254);
      poly(car,'#483832',12,208,114,161,216,208,114,249);
    } else if(!high){
      // Low stone service walkways bolted into the piers, with the swamp still visible.
      for(let x=-1890;x<=1890;x+=540){
        b.fillStyle=grad(b,520,1850,'#2d3747','#111e2a','#142733');
        b.fillRect(x-82,420,164,1510);
        for(let i=0;i<43;i++){
          b.fillStyle='#75839645';b.fillRect(x-82,440+i*34,164,3);
          b.fillStyle='#080d1b66';b.fillRect(x+(i%2?34:-32),440+i*34,5,34);
        }
        b.fillStyle='#070e1f';b.fillRect(x-32,680,64,1010);
        b.fillStyle='#886840';b.fillRect(x-3,690,6,940);
        light(b,x,1000,90);
      }
      ground(b,m,true);
    } else {
    // The opposite causeway has its own supports well above the waterline.
    b.save();
    b.translate(0,68);
    for(let x=-1590;x<1640;x+=480){
      b.fillStyle=grad(b,950,1560,'#3b4454','#101d2c','#193041');
      b.beginPath();b.moveTo(x,940);b.lineTo(x+480,940);b.lineTo(x+480,1510);
      b.lineTo(x+444,1510);b.lineTo(x+444,1220);
      b.bezierCurveTo(x+444,990,x+36,990,x+36,1220);
      b.lineTo(x+36,1510);b.lineTo(x,1510);b.fill();
      b.fillStyle='#172030';b.fillRect(x-32,970,64,416);
      b.fillStyle='#965137';b.fillRect(x-10,991,20,114);
      light(b,x,1030,48);
    }
    b.restore();
    // Align the arches with the outer lip of the wider road.
    const lip=(Highroad.nearEdge+1)*TH/2;
    b.save();
    b.translate(0,lip-1320);
    // Masonry arch openings leave the lower walkways visible between piers.
    for(let x=-2160;x<2160;x+=540){
      b.fillStyle=grad(b,1360,1825,'#101722','#162234','#254559');
      b.beginPath();b.moveTo(x,1320);b.lineTo(x+540,1320);b.lineTo(x+540,1825);
      b.lineTo(x+494,1825);b.quadraticCurveTo(x+494,1460,x+270,1444);
      b.quadraticCurveTo(x+46,1460,x+46,1825);b.lineTo(x,1825);b.fill();
      b.strokeStyle='#53616d';b.lineWidth=7;b.stroke();
      for(let i=0;i<16;i++){
        b.fillStyle=i%2?'#20283a':'#2a3545';b.fillRect(x-48,1410+i*26,96,24);
      }
      b.fillStyle='#0a1326';b.fillRect(x-17,1435,34,296);
      b.fillStyle='#b98146';b.fillRect(x-2,1435,4,146);
      light(b,x,1475,56);
    }
    b.restore();
    // The arch is taller than the viewport, with its threshold behind the deck.
    const gx=1790,gy=1270;
    b.save();b.translate(gx,gy);b.transform(1,.48,0,1,0,0);
    b.fillStyle=grad(b,0,520,'#111a2b','#223950','#234357');
    b.fillRect(-411,-20,822,550);
    for(let i=0;i<16;i++){
      b.fillStyle='#0c15285e';b.fillRect(-411,30*i,822,3);
      b.fillRect(234,30*i,45,30);
    }
    b.fillStyle='#080e1a';b.fillRect(-240,-900,520,910);
    if(!m.gateOpen){
    for(let i=-9;i<=9;i++){
      b.fillStyle='#263448';b.fillRect(i*22,-780,11,788);
      b.fillStyle='#ab7443';b.fillRect(i*22,-780,2,785);
    }
    for(let i=0;i<8;i++){
      b.fillStyle='#151a27';b.fillRect(-220,-i*96-10,440,20);
      for(let j=-9;j<=9;j++){b.fillStyle='#aa7541';b.fillRect(j*22+3,-i*96-3,6,6);}
    }
    } else {
      b.fillStyle=grad(b,-270,0,'#0c1826','#735235','#ffc772');
      b.fillRect(-190,-270,380,270);
      light(b,0,-66,170);
    }
    for(const sign of [-1,1]){
      tower(b,sign*306,20,210,890);
      b.fillStyle='#6b2532';b.fillRect(sign*252-32,-760,64,544);
      poly(b,'#6b2532',sign*252-32,-216,sign*252+32,-216,sign*252,-148);
      b.strokeStyle='#d5a25e';b.lineWidth=4;
      b.strokeRect(sign*252-27,-586,54,352);
      b.fillStyle='#daa754';b.fillRect(sign*252-3,-512,6,236);
      light(b,sign*196,-93,110);
    }
    b.restore();
    // Cut through the supports too. Otherwise the gaps would show solid masonry.
    b.save();
    b.globalCompositeOperation='destination-out';
    for(const [u,v] of m.holes){
      const [x,y]=iso(u+.5,v+.5);
      poly(b,'#000',x-51,y,x,y-26,x+51,y,x,y+26);
    }
    b.restore();
    ground(b,m,true);
    // Broken tile edges and short cracks make the boundary legible in combat.
    for(const [u,v] of m.holes){
      const [x,y]=iso(u+.5,v+.5);
      for(const [du,dv,sx,sy] of [[1,0,1,1],[0,1,-1,1],[-1,0,-1,-1],[0,-1,1,-1]]){
        if(m.g[v+dv][u+du]===T.WALL)continue;
        b.save();b.translate(x,y);b.scale(sx,sy);
        b.strokeStyle='#161522';b.lineWidth=5;
        b.beginPath();b.moveTo(48,0);b.lineTo(0,24);b.stroke();
        b.strokeStyle=sy===1?'#ad9272':'#675c5c';b.lineWidth=2;
        b.beginPath();b.moveTo(47,2);b.lineTo(4,24);b.stroke();
        const n=10+random()*24;
        poly(b,'#312e3a',n,24-n/2,n+9,19-n/2,n+16,31-n/2);
        b.strokeStyle='#161522';b.lineWidth=2;
        b.beginPath();b.moveTo(n,24-n/2);b.lineTo(n+13,32-n/2);
        b.lineTo(n+11,37-n/2);b.lineTo(n+21,42-n/2);b.stroke();b.restore();
      }
    }
    // Chain swags along the far edge and pennants on the supporting piers.
    for(let x=-1870;x<1220;x+=540){
      for(let j=0;j<=48;j++){
        const f=j/48;
        b.strokeStyle=j%2?'#141c2c':'#3e4351';
        b.lineWidth=3;b.beginPath();
        b.ellipse(x+540*f,1136+Math.sin(f*Math.PI)*55,7,j%2?3:5,.32*Math.cos(f*Math.PI),0,Math.PI*2);
        b.stroke();
      }
    }
    b.save();b.translate(0,lip-1320);
    for(let x=-1620;x<=1620;x+=540){
      poly(b,'#772437',x-24,1428,x+24,1428,x+24,1558,x,1590,x-24,1558);
      poly(b,'#d59d57',x,1450,x+14,1482,x,1539,x-14,1482);
      poly(b,'#561c2d',x,1462,x+8,1482,x,1518,x-8,1482);
    }
    b.restore();
    for(let x=-1870;x<1700;x+=540){
      for(const d of [-1,1]){
        const y=d===1?lip+10:1195;
        stamp(b,'pillar',x,y,d===1?.49:.86);light(b,x,y-63,38);
      }
    }
    }
  }
  for(const make of layers)make();
}
