import {fighterKit} from './fighters.js?v=5';
import * as T from '../../vendor/three-r187-pegs.js';
import {onDeck,gameType,fieldScale,padAt,available,golden,coreAt,ringRadius,gelZone,beamAngle,ventAt,vents,zoneAt,gemAt,slab,caps,belt,COLORS,gale,bridgeX} from './ring.js?v=7';
const TAU=2*Math.PI;
const palettes=[
 ['#101c2d','#dc8054','#263f50','#f0a64b','#74cad0'],
 ['#091529','#588fae','#638094','#9edbe5','#88bcc8'],
 ['#1d1720','#c64e2c','#443239','#f86835','#f5b259'],
 ['#151f33','#647a87','#444a57','#de9637','#a6b7bf'],
 ['#101826','#3d5c79','#242f3e','#dc6137','#a6ccd4'],
 ['#181e24','#856145','#3f494c','#faab45','#a9b5b3'],
 ['#0a2238','#ac6346','#3c4a52','#ed8431','#a6dce1'],
 ['#131d29','#5e686e','#3c494d','#dea755','#86b8c8']
];
export function ringView(renderer,s,me,reduced,preview=false){
 const size=fieldScale(s);
 const world=new T.Scene(),cam=new T.PerspectiveCamera(48,1,.1,140);
 const [sky,haze,floor,edge,accent]=palettes[s.map];
 const textures=[],materials=new Map(),geos=new Map();
 const geometry=(k,build)=>{if(!geos.has(k))geos.set(k,build());return geos.get(k);};
 function mesh(parent,g,c,x=0,y=0,z=0,lit=false){
  const k=c+':'+lit;
  if(!materials.has(k))materials.set(k,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.35,metalness:.06}));
  const m=new T.Mesh(g,materials.get(k));m.position.set(x,y,z);parent.add(m);return m;
 }
 // Straight edges on the deck need only 12 triangles. Keep rounded props on the fighters.
 function panel(){
  const g=new T.BufferGeometry(),points=[],index=[];
  for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
   const k=points.length/3;
   for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const pos=[0,0,0];pos[axis]=sign*.5;pos[(axis+1)%3]=a*sign*.5;pos[(axis+2)%3]=b*.5;
    points.push(...pos);
   }
   index.push(k,k+1,k+2,k,k+2,k+3);
  }
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(points),3));
  g.setIndex(index);g.computeVertexNormals();return g;
 }
 let buildingDeck=true;
 const box=(p,c,x,y,z,w,h,d,l=false)=>{
  const m=mesh(p,buildingDeck?geometry('panel',panel):geometry('cube',()=>new T.RoundedBoxGeometry(1,1,1,1,.19)),c,x,y,z,l);m.scale.set(w,h,d);return m;
 };
 const ball=(p,c,x,y,z,w,h=w,d=w,l=false)=>{
  const m=mesh(p,geometry('ball',()=>new T.SphereGeometry(1,20,14)),c,x,y,z,l);m.scale.set(w,h,d);return m;
 };
 function disc(p,r,y,c,h=.08,l=false){
  const m=mesh(p,geometry('disc',()=>new T.CylinderGeometry(1,1,1,72)),c,0,y,0,l);m.scale.set(r,h,r);return m;
 }
 function halo(p,r,y,c,w=.04){
  const m=mesh(p,geometry([r,w].join(),()=>new T.RingGeometry(r-w,r,72)),c,0,y,0,true);m.rotation.x=-Math.PI/2;return m;
 }
 const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;};
 // Distant skyline, aerial haze, floodlights and gantry cranes in a single texture.
 const bg=document.createElement('canvas');bg.width=896;bg.height=1350;
 const ctx=bg.getContext('2d'),grad=ctx.createLinearGradient(0,0,0,1350);
 grad.addColorStop(0,'#08121e');grad.addColorStop(.24,haze);grad.addColorStop(.46,sky);grad.addColorStop(1,'#060b11');
 ctx.fillStyle=grad;ctx.fillRect(0,0,896,1350);
 let n=374+s.map;
 const rand=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
 const light=ctx.createRadialGradient(627,286,0,627,286,310);
 light.addColorStop(0,'#ffe5b7ce');light.addColorStop(.27,edge+'45');light.addColorStop(1,edge+'00');
 ctx.fillStyle=light;ctx.fillRect(0,0,896,600);
 for(let i=0;i<90;i++){
  ctx.globalAlpha=.055*rand();ctx.fillStyle='#c2e0f1';ctx.fillRect(rand()*896,rand()*428,50+rand()*620,rand()*7);
 }
 for(let layer=0;layer<4;layer++){
  ctx.globalAlpha=.33+layer*.17;
  for(let x=-28;x<902;){
   const w=18+rand()*74,y=232+layer*77+rand()*121;
   ctx.fillStyle=sky;ctx.fillRect(x,y,w,1380-y);ctx.fillRect(x+w*.4,y-16,w*.4,16);
   if(rand()>.53){
    ctx.fillRect(x+w*.5,y-61,3,61);ctx.fillStyle='#ff4938';ctx.fillRect(x+w*.5,y-62,4,5);
   }
   for(let j=0;j<17;j++)for(let i=6;i<w-7;i+=9)if(rand()>.64){
    ctx.fillStyle=rand()>.7?'#ffbe79':'#7291a5';ctx.fillRect(x+i,y+9+j*10,4,3);
   }
   x+=w+3;
  }
 }
 function crane(x,y,k){
  ctx.save();ctx.translate(x,y);ctx.scale(k,Math.abs(k));ctx.strokeStyle='#101c27';ctx.lineWidth=5;ctx.beginPath();
  for(let i=0;i<12;i++){
   ctx.moveTo(0,i*25);ctx.lineTo(21,25*i+25);ctx.lineTo(0,i*25+25);ctx.lineTo(21,i*25);
  }
  for(let j=-3;j<10;j++){
   ctx.moveTo(j*23,0);ctx.lineTo(j*23+11,-15);ctx.lineTo(j*23+23,0);ctx.lineTo(j*23,0);
  }
  ctx.moveTo(-69,-15);ctx.lineTo(12,-67);ctx.lineTo(219,-15);ctx.stroke();
  ctx.fillStyle='#10202b';ctx.fillRect(-69,1,39,25);ctx.fillRect(0,0,39,32);
  ctx.fillStyle='#ffd495';ctx.fillRect(20,6,15,12);
  ctx.fillStyle='#12202d';ctx.fillRect(168,0,2,90);ctx.fillRect(158,90,22,9);
  ctx.restore();
 }
 if(s.map!==6){crane(84,241,1.06);crane(770,347,-.85);}
 ctx.globalAlpha=1;
 for(let j=0;j<3400;j++){
  ctx.fillStyle=rand()>.5?'#fff2d015':'#00000015';ctx.fillRect(rand()*896,rand()*1350,1,1);
 }
 // Gel Lab: cinematic industrial interior, warm light against teal steel.
 if(s.jelly||preview){
  const wh=ctx.createLinearGradient(0,0,896,1350);
  wh.addColorStop(0,'#07131c');wh.addColorStop(.48,'#142c3c');wh.addColorStop(1,'#080f18');
  ctx.fillStyle=wh;ctx.fillRect(0,0,896,1350);
  for(let i=0;i<8;i++){
   const x=-46+i*143,w=105;
   ctx.fillStyle='#07121c';ctx.fillRect(x,67,w,950);
   ctx.fillStyle='#1d4356';ctx.fillRect(x+8,160,w-16,370);
   for(let j=0;j<4;j++)for(let k=0;k<2;k++){
    const u=x+11+k*41,v=166+j*89;
    const l=ctx.createLinearGradient(u,v,u+37,v+82);l.addColorStop(0,'#29536a');l.addColorStop(1,'#102a3a');
    ctx.fillStyle=l;ctx.fillRect(u,v,36,82);
   }
   ctx.fillStyle='#080f17';ctx.fillRect(x+101,0,19,1130);
   ctx.fillStyle='#385264';ctx.fillRect(x+101,0,3,1000);
  }
  ctx.fillStyle='#14242c';ctx.fillRect(0,530,896,16);ctx.fillRect(0,620,896,14);
  for(let x=-45;x<950;x+=90){ctx.fillStyle='#172a35';ctx.fillRect(x,533,7,103);}
  for(const [x,y] of [[127,215],[750,334]]){
   const light=ctx.createRadialGradient(x,y,4,x,y,235);
   light.addColorStop(0,'#ffd398c0');light.addColorStop(.12,'#f7ad4360');light.addColorStop(1,'#e78d1600');
   ctx.fillStyle=light;ctx.fillRect(x-235,y-235,470,470);
   ctx.fillStyle='#ffc879';ctx.beginPath();ctx.ellipse(x,y,26,9,0,0,TAU);ctx.fill();
   ctx.fillStyle='#323632';ctx.fillRect(x-30,y-10,60,6);
  }
  for(let i=0;i<1800;i++){ctx.fillStyle=rand()>.5?'#c4eaeb09':'#00000019';ctx.fillRect(rand()*896,rand()*1350,2,1);}
  const g=ctx.createRadialGradient(448,520,130,448,520,780);g.addColorStop(0,'#0000');g.addColorStop(1,'#000b');
  ctx.fillStyle=g;ctx.fillRect(0,0,896,1350);
 }
 const tex=new T.CanvasTexture(bg);tex.colorSpace=T.SRGBColorSpace;textures.push(tex);world.background=tex;
 world.add(new T.HemisphereLight('#d8ecff','#463949',1.15));
 const sun=new T.DirectionalLight('#ffe3c6',2.05);sun.position.set(-4,9,6);world.add(sun);
 const rim=new T.DirectionalLight(accent,2.35);rim.position.set(4,6,-7);world.add(rim);
 const deck=group(world),square=[3,4,6,7].includes(s.map);
 const instances=[],tiles=[],arrows=[];
 const motors=[],ties=[],gusts=[],bridge=group(deck);
 // Steel gantries, signal strobes and a safety stripe on each exposed lip.
 const ink='#111922',metal='#485561',brass='#cb8733';
 function stripes(parent,x,y,z,count,dx){
  for(let i=0;i<count;i++)box(parent,i%2?ink:brass,x+i*dx,y,z,dx*.97,.029,.185).rotation.y=.25;
 }
 if(!preview&&s.map!==7&&s.map!==6){
  for(let i=0;i<15;i++){
   const a=i/15*TAU,r=8+rand()*4,h=1.5+rand()*4.2;
   const tower=group(world,Math.sin(a)*r,-10,Math.cos(a)*r);
   tower.rotation.y=i*.86;
   box(tower,ink,0,0,0,2.7,h*2,2.5);
   box(tower,metal,0,h,0,2.77,.12,2.54);
   for(let j=-1;j<=1;j++)box(tower,rand()>.5?accent:edge,j*.68,h-1.25,1.255,.42,.128,.08,true);
   box(tower,ink,.46,h+.35,0,1.1,.68,1.39);
   box(tower,'#ff4933',.93,h+.71,.54,.1,.12,.12,true);
  }
 }
 if(s.map===7){
  // Two moving freight cars and a sliding service bridge.
  for(const d of [-1,1]){
   const car=group(deck,0,0,d*2.535);
   box(car,d<0?'#974633':'#345b69',0,-.9,0,10,1.77,3.57);
   box(car,metal,0,-.109,0,10.02,.206,3.54);
   for(let j=-8;j<=8;j++){
    box(car,ink,j*.553,.004,0,.041,.023,3.22);
    box(car,ink,j*.553,-.92,1.79,.05,1.56,.05);
   }
   for(const sign of [-1,1]){
    stripes(car,-4.75,.026,1.62*sign,24,.414);
    box(car,ink,sign*4.9,-.68,1.8,.15,1.4,.09);
    box(car,'#ff5736',sign*4.86,-.21,1.85,.17,.21,.13,true);
    box(car,ink,0,-2.01,sign*1.09,72,.16,.13);
   }
   for(let j=0;j<18;j++)ties.push(box(car,'#544338',0,-2.27,0,.37,.17,3.5));
  }
  box(bridge,brass,0,-.046,0,1.96,.103,1.58);
  for(let j=-3;j<=3;j++)box(bridge,ink,0,.014,j*.188,1.73,.018,.057);
  for(const d of [-1,1])box(bridge,'#fce3af',d*.93,.025,0,.053,.045,1.56,true);
 }else if(s.map===6){
  box(deck,'#35424c',0,-.55,0,9.6,1.1,7.9);
  for(let j=-4;j<=4;j++)box(deck,j%2?'#50606a':'#47545e',j*1.05,0,0,1.01,.07,7.62);
  for(const d of [-1,1]){
   stripes(deck,-4.44,.046,d*3.75,24,.387);
   for(const j of [-1,1]){
    const arm=group(deck,d*4.98,-.76,j*2.47);
    box(arm,metal,0,0,0,2.36,.37,.66);disc(arm,1.22,.1,ink,.18);
    halo(arm,1.285,.24,brass,.115);
    const rotor=group(arm,0,.245,0);
    for(let k=0;k<5;k++){
     const spoke=group(rotor);spoke.rotation.y=TAU*k/5;
     box(spoke,'#738696',0,0,.57,.19,.042,.91);
    }
    disc(rotor,.177,.015,metal,.128);motors.push(rotor);
   }
  }
  halo(deck,2.08,.054,'#d7d1ba',.104);
  for(const d of [-1,1])box(deck,'#c8c4ae',d*.67,.053,0,.234,.019,2.21);
  box(deck,'#c8c4ae',0,.053,0,1.38,.02,.24);
  for(let k=0;k<14;k++)gusts.push(box(world,'#bce6ff',0,.2+(k%4)*.18,(k-6.5)*.54,.72,.014,.029,true));
 }else if(square){
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
   const tile=group(deck,i*1.92,0,j*1.92);tiles.push(tile);
   box(tile,sky,0,-.48,0,1.91,.86,1.91);
   box(tile,edge,0,-.31,0,1.93,.11,1.93,true);
   box(tile,s.map===3?((i+j)%2?'#606c74':'#454f59'):((i+j)%2?'#4a525b':'#353e46'),0,-.13,0,1.89,.3,1.89);
   if(s.map===3){
    for(const d of [-1,1])for(const e of [-1,1])box(tile,ink,d*.74,.031,e*.74,.1,.034,.1);
    box(tile,brass,0,.031,0,.728,.022,.057);
    const warning=box(tile,'#ff3939',0,.065,0,1.83,.04,1.83,true);
    tiles[tiles.length-1]={tile,warning};
   }else if(j){
    const tip=group(tile,0,.042,0);arrows.push({tip,j});
    for(const d of [-1,1])box(tip,j>0?accent:edge,0,0,d*.29,.17,.04,.82,true).rotation.y=-d*.73;
   }else box(tile,accent,0,.05,0,1.5,.04,.08,true);
  }
 }else{

 disc(deck,5.12,-.56,'#101831',1.03);disc(deck,5.19,-.34,edge,.12,true);
 disc(deck,5.2,-.15,floor,.3);disc(deck,4.82,.005,s.map===1?'#568ebb':floor,.015);
 halo(deck,5.18,.02,edge,.13);halo(deck,4.8,.024,'#101529',.23);
 halo(deck,4.46,.023,accent);halo(deck,2.9,.023,accent,.025);
 halo(deck,1.08,.027,edge,.035);halo(deck,.84,.025,accent,.085);
 for(let i=0;i<36;i++){
  const a=group(deck);a.rotation.y=i/36*TAU;
  const mark=box(a,i%3?edge:'#f7eee2',0,.028,4.92,.4,.022,.21,true);mark.rotation.y=.34;
  if(i%3===0){box(a,'#141931',0,.027,3.7,.045,.015,1.47);box(a,accent,0,.032,4.22,.15,.015,.18,true);}
 }
 // Inlaid enamel, with a beveled edge, dashed markings and a centre rosette.
 const paint=document.createElement('canvas');paint.width=paint.height=768;
 const g=paint.getContext('2d'),shine=g.createRadialGradient(265,200,28,384,384,420);
 shine.addColorStop(0,['#526471','#93aab5','#693a31','#515862','#44485b','#787875'][s.map]);
 shine.addColorStop(1,s.map===1?'#4b9ed4':floor);g.fillStyle=shine;g.fillRect(0,0,768,768);
 for(let i=0;i<5600;i++){
  g.fillStyle=rand()>.5?'#c6e8fa22':'#00000035';
  g.fillRect(rand()*768,rand()*768,1+rand()*3,.8+rand()*1.9);
 }
 g.translate(384,384);g.strokeStyle='#ffffff25';g.lineWidth=2;
 for(let i=0;i<24;i++){
  g.rotate(TAU/24);g.beginPath();g.moveTo(0,100);g.lineTo(0,382);g.stroke();
  g.fillStyle=i%2?'#fff4e755':'#ffffff28';g.fillRect(-4,346,8,22);
 }
 for(let r of [86,99,246,338,380]){
  g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();
 }
 g.setLineDash([12,12]);g.lineWidth=4;g.strokeStyle='#ffffff52';
 g.beginPath();g.arc(0,0,298,0,TAU);g.stroke();
 const matTex=new T.CanvasTexture(paint);matTex.colorSpace=T.SRGBColorSpace;textures.push(matTex);
 const mat=new T.MeshBasicMaterial({map:matTex});materials.set('enamel',mat);
 const top=new T.Mesh(geometry('enamel',()=>new T.CircleGeometry(4.58,80)),mat);
 top.rotation.x=-Math.PI/2;top.position.y=.035;deck.add(top);
 }
 // Brushed industrial steel on the square platform's horizontal plates.
 // Keep the hazard colours and collision geometry unchanged.
 if(square){
  const grain=document.createElement('canvas');grain.width=grain.height=256;
  const c=grain.getContext('2d'),v=c.createLinearGradient(0,0,256,256);
  v.addColorStop(0,'#90a6af');v.addColorStop(.44,'#435763');v.addColorStop(.83,'#253c4b');v.addColorStop(1,'#47616a');
  c.fillStyle=v;c.fillRect(0,0,256,256);
  for(let i=0;i<5200;i++){
   c.fillStyle=rand()>.5?'#d8f1f119':'#08121926';
   c.fillRect(rand()*256,rand()*256,2+rand()*18,1);
  }
  c.strokeStyle='#dee8e643';c.lineWidth=2;c.strokeRect(6,6,244,244);
  c.strokeStyle='#0c1a24b5';c.strokeRect(10,10,236,236);
  for(const x of [18,238])for(const y of [18,238]){
   c.fillStyle='#071720';c.beginPath();c.arc(x,y,5,0,TAU);c.fill();
   c.fillStyle='#8ea3af';c.beginPath();c.arc(x-1,y-1,2,0,TAU);c.fill();
  }
  const tx=new T.CanvasTexture(grain);tx.colorSpace=T.SRGBColorSpace;textures.push(tx);
  const steel=new T.MeshStandardMaterial({map:tx,color:'#e1eded',roughness:.51,metalness:.26});
  materials.set('gel-steel-floor',steel);
  const plate=geometry('gel-steel-plane',()=>new T.PlaneGeometry(1,1));
  const addPlate=(g,x,z,w,h,y)=>{const m=new T.Mesh(plate,steel);m.position.set(x,y,z);m.rotation.x=-Math.PI/2;m.scale.set(w,h,1);g.add(m);};
  if(s.map===3||s.map===4)for(const entry of tiles)addPlate(entry.tile||entry,0,0,1.83,1.83,.034);
  if(s.map===6)for(let j=-4;j<=4;j++)addPlate(deck,j*1.05,0,1.00,7.58,.043);
 }
 const arm=group(deck);
 if(!s.map){
  disc(arm,.39,.24,'#141931',.55);disc(arm,.26,.54,accent,.07,true);
  box(arm,edge,0,.28,2.6,.28,.33,5.1);box(arm,'#fff6a3',0,.47,2.62,.12,.025,4.92,true);
  for(let i=1;i<=6;i++)box(arm,'#ff4952',0,.28,.73*i,.31,.36,.28);
 }
 if(s.map===1)for(let i=0;i<6;i++){
  const ray=group(deck);ray.rotation.y=i*TAU/6;
  box(ray,edge,0,.04,1.93,.07,.02,3.7,true);
  for(const d of [-1,1])box(ray,edge,d*.36,.04,2.6,.08,.02,1.1,true).rotation.y=d*.72;
 }
 const ports=s.map===2?vents.map(([x,z])=>{
  const port=group(world,x*size,.04,z*size);
  disc(port,.86,0,'#1d1124');halo(port,.89,.06,edge,.12);
  for(let i=-2;i<=2;i++)box(port,floor,i*.29,.066,0,.13,.07,i===0?1.5:1.17);
  const warning=halo(port,1.18,.11,'#fff199',.14);
  const flare=disc(port,.78,.15,'#ff732a',1,true);
  return {port,warning,flare};
 }):[];
 if(s.map===5)for(const [x,z] of caps){
  const cap=group(world,x*size,0,z*size);
  disc(cap,.43,.24,ink,.45);
  disc(cap,.6,.52,brass,.36);disc(cap,.49,.71,metal,.05);
  halo(cap,.67,.1,edge,.12);
  for(let i=0;i<5;i++)ball(cap,'#fffce0',.39*Math.sin(i*TAU/5),.8,.39*Math.cos(i*TAU/5),.094,.052,.094,true);
 }
 const target=group(world);
 if(s.goal===1){
  halo(target,1.49,.122,'#382469',.35);
  halo(target,1.43,.138,'#19fff3',.17);
  halo(target,1.24,.145,'#fff8c6',.059);
  for(let i=0;i<10;i++)ball(target,'#ffffb4',1.36*Math.sin(i*TAU/10),.2,1.36*Math.cos(i*TAU/10),.063,.085,.063,true);
 }
 if(s.goal===2){
  halo(target,.78,.101,'#211c49',.27);
  halo(target,.71,.126,'#ffffae',.105);
  const jewel=group(target,0,.85,0);
  mesh(jewel,geometry('brilliant',()=>new T.CylinderGeometry(.45,0,.83,6)),'#16ffd8',0,0,0);
  mesh(jewel,geometry('table',()=>new T.CylinderGeometry(.185,.45,.24,6)),'#60ffee',0,.53,0,true);
  for(const d of [-1,1])box(jewel,'#fffec9',d*.51,.28*d,.03,.13,.19,.13,true).rotation.z=.67;
 }
 const energy=s.jelly&&[0,6].includes(gameType(s))?group(world):null;
 if(energy){
  ball(energy,'#ff9412',0,0,0,.311,.311,.311,true);
  ball(energy,'#fff486',0,.072,.063,.26,.26,.26,true);
  for(const d of [-1,1]){
   const arc=group(energy);arc.rotation.x=d*.77;
   halo(arc,.436,0,'#ffdd62',.046);
  }
 }
 // Distinct visual objectives: charge dock and a timed safety pulse.
 const specialZone=s.event===6||s.event===7?group(world):null;
 if(specialZone){
  const radius=s.event===7?2.1:1.2;
  halo(specialZone,radius,.145,'#fff6a6',.14);
  halo(specialZone,radius+.19,.151,s.event===6?'#4bf3ed':'#7dff85',.056);
  const interior=disc(specialZone,radius*.91,.108,s.event===6?'#1a727d':'#236b43',.03,true);
  interior.material=interior.material.clone();materials.set(interior.uuid,interior.material);interior.material.transparent=true;interior.material.opacity=.55;interior.material.depthWrite=false;
  if(s.event===6){
   for(let j=0;j<3;j++){
    const r=group(specialZone);r.rotation.y=j*TAU/3;
    box(r,'#6bffdf',0,.44,radius*.91,.10,.78,.10,true);
    ball(r,'#efffc9',0,.91,radius*.91,.13);
   }
  }
 }
 // Round-specific targets. All floor markers use the same coordinates as the server.
 const routes=[],guide=s.event===4?group(world):null;
 if(guide){
  for(const d of [-1,1])box(guide,'#fff698',d*.133,0,1.52,.139,.086,.51,true).rotation.y=-d*.67;
  box(guide,'#ffe876',0,0,1.07,.139,.078,.51,true);
 }
 // Changing marker colours can't be batched into constant-colour meshes.
 function tintMesh(m){
  m.material=m.material.clone();materials.set(m.uuid,m.material);return m;
 }
 if(s.pads)for(let i=0;i<s.pads.length;i++){
  const [x,z]=padAt(s,i),base=group(world,x,.132,z);
  const line=tintMesh(halo(base,1.075,0,'#d4effc',.077));
  halo(base,1.159,-.018,'#1a2338',.18);
  const centre=group(base);
  if(s.event===3){
   const stain=tintMesh(disc(centre,.978,0,'#4a5767',.026,true));
   const splats=[];
   for(let j=0;j<7;j++){
    const a=j*TAU/7;
    const m=mesh(centre,geometry('blot',()=>new T.SphereGeometry(1,7,4)),'#566478',Math.sin(a)*.78,.015,Math.cos(a)*.78,true);
    m.material=stain.material;m.scale.set(.19+.096*(j%3),.05,.28);
    splats.push(m);
   }
   routes.push({base,line,stain,splats});
  }else if(s.event===4){
   const ring=halo(centre,1.08,1.12,'#a5fff0',.126);
   ring.rotation.x=-.63;ring.material.side=T.DoubleSide;
   const rim=halo(centre,1.21,1.12,'#fff9b0',.053);
   rim.rotation.x=-.63;rim.material.side=T.DoubleSide;
   for(const d of [-1,1])box(centre,'#4cefc9',d*1.07,.45,0,.108,.89,.11,true);
   routes.push({base,line,centre});
  }else{
   const crystal=tintMesh(mesh(centre,geometry('prism',()=>new T.CylinderGeometry(.4,.01,.73,5)),'#7bf7ff',0,0,0));
   const facet=tintMesh(mesh(centre,geometry('facet',()=>new T.CylinderGeometry(.168,.399,.255,5)),'#93feff',0,.49,0,true));
   box(centre,'#fffbee',.14,.172,.329,.068,.246,.055,true).rotation.z=-.21;
   routes.push({base,line,centre,crystal,facet});
  }
 }
 buildingDeck=false;
 const kit=fighterKit({T,group,box,ball,mesh,geometry,colors:COLORS});
 const fighters=s.roster.map((p,i)=>{
  const skin=p.skin??i,mine=p.id===me;
  const root=group(world,p.x,0,p.z),parts=kit.suit(root,skin,preview||mine);
  const shadow=disc(root,.54,.081,'#101820',.01,true);
  if(mine){halo(root,1.182,.159,'#ffbb21',.121);halo(root,1.216,.163,'#fff3cf',.036);}
  const aim=mine?group(root):null;
  if(aim){
   for(const d of [-1,1])box(aim,'#fffeb9',d*.135,.16,1.62,.115,.048,.46,true).rotation.y=-d*.66;
   for(let j=0;j<3;j++)box(aim,'#ffb237',0,.16,.94+.16*j,.09,.048,.105,true);
  }
  const arrow=mine?mesh(root,geometry('arrow',()=>new T.CylinderGeometry(.264,0,.41,4)),'#ffed55',0,1.99,-.65,true):null;
  const pulse=s.jelly?halo(root,1,.112,COLORS[skin],.081):null;
  if(pulse)pulse.visible=false;
  const guard=s.tide?halo(root,.94,.116,'#b5faff',.055):null;
  const skillAura=s.gelPhysics?halo(root,1.36,.19,COLORS[skin],.12):null;
  if(skillAura)skillAura.visible=false;
  const skillArt=s.gelPhysics&&!preview&&!reduced?group(root):null;
  const skillBits=[];
  if(skillArt){
   // Ten distinct silhouettes: fists, embers, bubble, droplets,
   // hazard stars, thorns, hook, snow shards, sticky orbs and magnets.
   for(let j=0;j<6;j++){
    let bit;
    if(skin===0)bit=box(skillArt,'#e4ff6c',0,0,0,.22,.20,.29,true);
    else if(skin===1)bit=mesh(skillArt,geometry('ember',()=>new T.CylinderGeometry(.02,.16,.40,7)),'#ffad50',0,0,0,true);
    else if(skin===2)bit=ball(skillArt,'#b2fffa',0,0,0,.15,.15,.15,true);
    else if(skin===3)bit=ball(skillArt,'#ffd16b',0,0,0,.17,.08,.23,true);
    else if(skin===4)bit=box(skillArt,'#ffb1fa',0,0,0,.24,.15,.24,true);
    else if(skin===5)bit=mesh(skillArt,geometry('thorn',()=>new T.CylinderGeometry(0,.10,.41,6)),'#dcff84',0,0,0,true);
    else if(skin===6)bit=mesh(skillArt,geometry('hookFx',()=>new T.TorusGeometry(.15,.04,6,14)),'#ffcd6b',0,0,0,true);
    else if(skin===7)bit=mesh(skillArt,geometry('iceShard',()=>new T.CylinderGeometry(0,.116,.43,5)),'#c9f8ff',0,0,0,true);
    else if(skin===8)bit=ball(skillArt,'#ff8edb',0,0,0,.19,.19,.23,true);
    else bit=mesh(skillArt,geometry('magnetFx',()=>new T.TorusGeometry(.15,.053,6,12)),'#bdefff',0,0,0,true);
    skillBits.push({m:bit,base:bit.scale.clone()});
   }
   skillArt.visible=false;
  }
  const flecks=preview||reduced?[]:Array.from({length:6},(_,j)=>{
   const m=mesh(world,geometry('splatter',()=>new T.SphereGeometry(1,7,5)),COLORS[skin],0,0,0,true);
   m.visible=false;return {m,life:0,index:j};
  });
  const trail=preview||reduced?[]:Array.from({length:5},()=>{
   const m=mesh(world,geometry('smear',()=>new T.CircleGeometry(1,12)),COLORS[skin],0,0,0,true);
   m.rotation.x=-Math.PI/2;m.visible=false;return {m,life:0};
  });
  return {root,aim,pulse,flecks,trail,guard,skillAura,skillArt,skillBits,stamp:-2,phase:0,...parts,shadow,arrow,lastY:0,lastHit:0,lastFalls:0,lastScore:0,land:0};
 });
 // Reusable splashes. No object creation or GPU uploads of new shapes per impact.
 const drops=Array.from({length:preview?0:48},(_,i)=>{
  const m=box(world,['#ffb54d','#fcf3cf','#fc7833'][i%3],0,0,0,.09,.09,.09,true);
  m.visible=false;return {m,life:0};
 });
 const impactWaves=preview||reduced?[]:Array.from({length:12},()=>{
  const m=mesh(world,geometry('gelShock',()=>new T.RingGeometry(.77,1,48)),'#fcffce',0,.14,0,true);
  m.rotation.x=-Math.PI/2;m.visible=false;
  // Separate opacity and colour per ring, bounded pool.
  m.material=m.material.clone();m.material.transparent=true;m.material.depthWrite=false;
  m.material.side=T.DoubleSide;materials.set(m.uuid,m.material);
  return {m,life:0};
 });
 let waveCursor=0;
 function shock(p,color,heavy){
  if(!impactWaves.length)return;
  const f=impactWaves[waveCursor++%impactWaves.length];
  f.m.position.set(p.x,.16,p.z);f.m.material.color.set(color);
  f.m.scale.setScalar(.45);f.life=.52;f.heavy=heavy;f.m.visible=true;
 }
 let cursor=0,celebrated=false;
 function pop(x,y,z,n){
  if(!drops.length||reduced)return;
  for(let i=0;i<n;i++){
   const a=i/n*TAU+cursor*.02,d=drops[cursor++%drops.length];
   d.m.position.set(x,y,z);d.m.visible=true;d.life=.37;
   d.vx=Math.sin(a)*3.5;d.vz=Math.cos(a)*3.5;d.vy=2.4+i%4;
  }
 }
 // Group repeated geometry into one draw call per material, including moving limbs.
 const moving=new Map();
 world.traverse(m=>{
  if(!m.isMesh||m.isInstancedMesh)return;
  const key=m.geometry.uuid+m.material.uuid;
  if(!moving.has(key))moving.set(key,[]);
  moving.get(key).push(m);
 });
 const updates=[];
 for(const batch of moving.values()){
  if(batch.length<3)continue;
  const set=new T.InstancedMesh(batch[0].geometry,batch[0].material,batch.length);
  set.frustumCulled=false;
  instances.push(set);world.add(set);
  for(const m of batch)m.layers.disable(0);
  updates.push(()=>{
   let count=0;
   for(const m of batch){
    let node=m;
    while(node&&node.visible)node=node.parent;
    if(!node)set.setMatrixAt(count++,m.matrixWorld);
   }
   set.count=count;set.instanceMatrix.needsUpdate=true;
  });
 }
 let focusX=0,focusZ=0,half=6.16,camReady=false,gelFit=1;
 const bound=new T.Vector3();
 function draw(state,dt){
  const aspect=innerWidth/innerHeight;
  if(cam.aspect!==aspect||!cam.position.y){
   cam.aspect=aspect;
   cam.fov=2*Math.atan(Math.max((square?6.56:6.04)/aspect,7.3)/19)*180/Math.PI;
   cam.position.set(0,15.8,11.5);cam.lookAt(0,0,0);cam.updateProjectionMatrix();
  }
  if(!preview){
   const active=state.roster.filter(p=>!p.out);
   if(active.length){
    const xs=active.map(p=>p.x),zs=active.map(p=>p.z);
    const left=Math.min(...xs),right=Math.max(...xs),near=Math.max(...zs),far=Math.min(...zs);
    const x=(right+left)/2,z=(far+near)/2;
    const width=Math.max(3.45,(right-left)*.63+1.55,((near-far)*.43+2.45)*aspect);
    const span=state.pads?Math.max(8.67,aspect*7.14):Math.max(4.16,aspect*4.5);
    const fit=state.tide?Math.max(span,(right-left)*.615+1.85,((near-far)*.48+2.33)*aspect):width;
    const tx=state.pads?Math.max(-.62,Math.min(.62,x)):x;
    const tz=state.pads?Math.max(-1,Math.min(1,z)):z;
    const alpha=!camReady||reduced?1:1-Math.exp(-dt*4.6);
    focusX+=(tx-focusX)*alpha;focusZ+=(tz-focusZ)*alpha;
    const wanted=state.tide?Math.min(fit,Math.max(11,aspect*9.9)):Math.min(Math.max(width,aspect*4.1),Math.max(6.7,aspect*6.1));
    half+=(wanted-half)*(wanted>half?Math.min(1,alpha*2):alpha);
    camReady=true;
   }
   const wide=aspect>1.25;
   if(state.tide){
    // Pull back to limit perspective distortion on the expanded deck.
    cam.fov=2*Math.atan(half/aspect/30)*180/Math.PI;
    cam.position.set(focusX,wide?23.4:24.7,focusZ+(wide?19.6:18.1));
   }else{
    cam.fov=2*Math.atan(half/aspect/19.9)*180/Math.PI;
   cam.position.set(focusX,wide?12.4:13.2,focusZ+(wide?15.6:14.95));
   }
   // Keep jumping and respawning fighters in the playable safe area,
   // not underneath the HUD or touch controls. Only apply to new gel rounds.
   const highest=active.length?Math.max(...active.map(p=>Math.max(0,p.y))):0;
   cam.lookAt(focusX,state.gelPhysics?1.32+Math.min(3.8,highest)*.43:wide?1.17:.68,focusZ);
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
   if(state.gelPhysics&&active.length){
    const base=cam.fov,side=wide?.70:.87,top=wide?.58:.52,bottom=wide?.67:.53;
    let ratio=1;
    for(const p of active)for(const dx of [-1.18,1.18])for(const y of [Math.max(0,p.y),Math.max(0,p.y)+2.75]){
     bound.set(p.x+dx,y,p.z).project(cam);
     ratio=Math.max(ratio,Math.abs(bound.x)/side,bound.y/top,-bound.y/bottom);
    }
    ratio=Math.min(2.4,ratio*1.02);
    // Zoom-out immediately, zoom back in gently to prevent camera jumps.
    gelFit=ratio>gelFit?ratio:gelFit+(ratio-gelFit)*(reduced?1:1-Math.exp(-dt*2.2));
    cam.fov=Math.min(105,2*Math.atan(Math.tan(base*Math.PI/360)*gelFit)*180/Math.PI);
    cam.updateProjectionMatrix();
   }
  }
  if(preview==='pick'){
   const slot=document.getElementById('slimeWindow').getBoundingClientRect();
   const tall=[1,3,4,5,7,9].includes(state.roster[0].skin);
   const pixels=Math.max(18,Math.min(slot.height/(tall?3.20:2.94),slot.width/3.27));
   cam.fov=2*Math.atan(innerHeight/(2*6.6*pixels))*180/Math.PI;
   cam.position.set(0,2.15,6.42);cam.lookAt(0,tall?1.37:1.19,0);
   cam.setViewOffset(innerWidth,innerHeight,innerWidth/2-slot.x-slot.width/2,innerHeight/2-slot.y-slot.height/2,innerWidth,innerHeight);
   deck.scale.setScalar(.35);arm.visible=false;target.visible=false;
  }else if(preview){
   const banner=document.querySelector('.tw-lobby-cover').getBoundingClientRect();
   const menu=document.querySelector('.tw-lobby-foot').getBoundingClientRect();
   const wide=aspect>1&&innerHeight<=650;
   const room=wide?innerHeight-banner.bottom:menu.top-banner.bottom;
   const focus=wide?banner.left+banner.width/2:innerWidth/2;
   const visibleWidth=wide?banner.width:Math.min(innerWidth,600);
   const pixels=Math.max(18,Math.min(room/2.95,visibleWidth/4.42));
   cam.fov=2*Math.atan(innerHeight/(2*7.2*pixels))*180/Math.PI;
   cam.position.set(0,3.4,10);cam.lookAt(0,1.32,3.2);
   cam.setViewOffset(innerWidth,innerHeight,innerWidth/2-focus,innerHeight/2-banner.bottom-room/2,innerWidth,innerHeight);
   arm.visible=false;
  }
  const t=state.t,scale=ringRadius(state)/5.2;
  if(preview!=='pick')deck.scale.set(scale,1,scale);arm.rotation.y=beamAngle(t);
  const hazard=ventAt(state);
  ports.forEach(({port,warning,flare},i)=>{
   port.visible=Math.hypot(port.position.x,port.position.z)<ringRadius(state);
   warning.visible=i===hazard.index&&hazard.phase>.32;
   warning.scale.setScalar(.68+hazard.phase*.32);
   flare.visible=i===hazard.index&&hazard.phase>.82;
   flare.scale.y=1.5+Math.sin(t*22)*.3;
  });
  if(s.map===3)tiles.forEach(({tile,warning},i)=>{
   const phase=slab(t,i);warning.visible=phase===1;tile.visible=phase!==2;
   tile.position.y=phase===1&&!reduced?.055*Math.sin(32*t):0;
  });
  for(const {tip,j} of arrows){
   const dir=belt(t,j*1.92);tip.rotation.y=dir>0?0:Math.PI;
   tip.position.x=reduced?0:dir*((t*1.5%1)-.5)*.8;
  }
  if(s.map===7){
   bridge.position.x=bridgeX(t);
   ties.forEach((m,i)=>{m.position.x=(i%18)*1.25-11.25-(reduced?0:(t*13)%1.25);});
  }
  if(s.map===6){
   motors.forEach((rotor,i)=>{rotor.rotation.y=(i%2?1:-1)*t*(reduced?1:10);});
   const wind=gale(t);
   gusts.forEach((line,i)=>{line.visible=!!wind;line.position.x=(reduced?0:Math.sign(wind))*((t*9+i*3.7)%10-5);});
  }
  if(s.goal){
   const [x,z]=s.goal===1?zoneAt(state):gemAt(state);
   target.position.set(x,0,z);target.rotation.y=t*2.8;
   if(s.goal===2)target.children[2].position.y=.76+Math.sin(t*5)*.14;
  }
  if(specialZone){
   const [x,z]=gelZone(state);specialZone.position.set(x,0,z);
   specialZone.rotation.y=reduced?0:t*.75;
   if(state.event===7){
    const urgent=(state.pulseTick%270)>210;
    specialZone.scale.setScalar(urgent&&!reduced?1+.045*Math.sin(t*17):1);
   }
   if(specialZone.userData.seq!==state.bankSeq){if(specialZone.userData.seq!==undefined)pop(x,.35,z,15);specialZone.userData.seq=state.bankSeq;}
  }
  if(routes.length){
   const player=state.roster.find(p=>p.id===me)||state.roster[0];
   if(guide){
    const [x,z]=padAt(state,player.gate);
    guide.position.set(player.x,.19,player.z);
    guide.rotation.y=Math.atan2(x-player.x,z-player.z);
   }
   routes.forEach((r,j)=>{
    const pad=state.pads[j];
    r.base.visible=available(state,j);
    if(state.event===3){
     const color=pad<0?'#425364':COLORS[state.roster[pad].ink];
     r.line.material.color.set(pad<0?'#bed3db':'#fff4bd');
     r.stain.material.color.set(color);
     for(const m of r.splats)m.visible=pad>=0;
    }else if(state.event===4){
     const next=player.gate===j;
     r.centre.visible=next;r.line.material.color.set(next?'#aaffde':'#758594');
     r.line.scale.setScalar(next?1:.6);
     r.centre.scale.setScalar(reduced?1:1+Math.sin(t*6)*.065);
    }else{
     r.base.visible&&=pad<=state.tick;
     const hot=golden(state,j);
     r.centre.position.y=.79+(reduced?0:.13*Math.sin(t*4+j));
     r.centre.rotation.y=reduced?0:t*2.2;
     r.centre.scale.setScalar(hot?1.39:1);
     r.crystal.material.color.set(hot?'#ff9900':'#00abec');
     r.facet.material.color.set(hot?'#ffdd48':'#83faff');
     r.line.material.color.set(hot?'#ffde6b':'#6afbf9');
    }
   });
  }
  fighters.forEach((f,i)=>{
   const {root,shadow,arrow}=f;
   const p=state.roster[i],fall=p.out?t-p.out:0;
   const respawn=(p.falls||0)>f.lastFalls;
   if(respawn)pop(root.position.x,.36,root.position.z,11);
   if(p.hit>f.lastHit||p.score>f.lastScore&&s.goal===2)pop(p.x,p.y+.6,p.z,9);
   if(f.guard)f.guard.visible=p.guard>0||p.skillShield>0;
   if(f.skillAura){
    f.skillAura.visible=!!(p.skillFx||p.skillShield);
    f.skillAura.scale.setScalar(p.skillShield?1.15:1.02+(.72-(p.skillFx||0))*1.2);
    if((p.skillSeq||0)>(f.skillSeq||0)){shock(p,COLORS[p.skin],true);pop(p.x,p.y+.52,p.z,12);}
    f.skillSeq=p.skillSeq||0;
   }
   if(f.skillArt){
    const phase=1-(p.skillFx||0)/.72;
    f.skillArt.visible=p.skillFx>0||p.skillShield>0;
    f.skillArt.rotation.y=p.angle+(p.skillShield?t*2.5:phase*1.4);
    f.skillBits.forEach(({m,base},j)=>{
     const a=j*TAU/6;
     const radius=p.skin===6?Math.max(.25,2.7*phase):p.skin===9?2.5*(1-phase)+.55:.50+2.05*phase;
     m.position.set(Math.sin(a)*radius,(p.y||0)+.38+.76*Math.sin(Math.PI*phase)+(p.skin===4?.65:0),Math.cos(a)*radius);
     m.rotation.set(a+phase,j+phase*5,a);
     m.scale.copy(base).multiplyScalar(p.skillShield?.85:Math.max(.05,1-phase*.7));
    });
   }
   if(f.trail.length){
    const heavy=(p.impactSeq||0)>(f.impactSeq||0)&&p.impactForce>.57;
    const strike=(p.impactSeq||0)>(f.impactSeq||0);
    const landing=(p.wave||0)>(f.prevWave||0);
    if(strike||landing)shock(p,landing?'#ffce75':COLORS[p.skin],heavy||landing);
    f.impactSeq=p.impactSeq||0;
    const burst=strike||p.hit>f.lastHit||landing||p.dash&&!f.wasDash||f.lastY>.02&&!p.y;
    f.wasDash=!!p.dash;f.prevWave=p.wave||0;
    if(burst)for(const drop of f.flecks){
     const a=drop.index*TAU/6+t;
     drop.life=heavy?.64:.5;drop.m.position.set(p.x,.66+p.y,p.z);
     drop.vx=Math.sin(a)*(heavy?5.2:3.75);drop.vz=Math.cos(a)*(heavy?5.2:3.75);drop.vy=2.4+drop.index*.63;
    }
    for(const drop of f.flecks)if(drop.life>0){
     drop.life-=dt;const m=drop.m;
     drop.vy-=16*dt;m.position.x+=dt*drop.vx;m.position.z+=dt*drop.vz;m.position.y+=dt*drop.vy;
     m.visible=drop.life>0&&m.position.y>.065;
     m.scale.set(.34,.5,.34).multiplyScalar(Math.max(.001,drop.life));
    }
    if(!p.out&&p.y<.13&&p.y>=0&&t-f.stamp>.086&&Math.hypot(p.vx,p.vz)>2.22){
     const patch=f.trail[f.phase++%f.trail.length];patch.life=.45;f.stamp=t;
     patch.m.position.set(p.x,.088+i*.001,p.z);
    }
    for(const patch of f.trail)if(patch.life>0){
     patch.life-=dt;patch.m.visible=patch.life>0&&onDeck(state,patch.m.position.x,patch.m.position.z);
     patch.m.scale.setScalar(Math.max(.001,patch.life*1.29));
    }
   }
   if(f.lastY>.02&&!p.y&&!p.out){f.land=.23;pop(p.x,.15,p.z,5);}
   f.lastY=p.y;f.lastFalls=p.falls||0;f.lastHit=p.hit;f.lastScore=p.score;
   f.land=Math.max(0,f.land-dt);
   root.visible=fall<.5;
   const lerp=respawn?1:1-Math.exp(-31*dt);
   root.position.x+=(p.x-root.position.x)*lerp;root.position.z+=(p.z-root.position.z)*lerp;
   const carried=p.stun>0&&state.roster.some(v=>v.hold===p.id);
   kit.pose(f,p,t,dt,i,carried,preview,reduced,fall,p.hold&&state.roster.find(q=>q.id===p.hold));
   if(f.pulse){
    f.pulse.visible=!!p.wave;
    if(p.wave)f.pulse.scale.setScalar(reduced?2.55:2.55-4.6*p.wave);
   }
   shadow.visible=!p.out&&!p.hang;shadow.scale.x=shadow.scale.z=Math.max(.16,.56-p.y*.14);
   if(f.aim){f.aim.rotation.y=p.angle;f.aim.visible=!!p.hold&&!p.out;}
   if(arrow){arrow.visible=!p.out;arrow.position.y=(state.carrier===p.id?3.55:2.99)+p.y+(reduced?0:Math.sin(5*t)*.07);}
  });
  if(energy){
   const [x,z]=coreAt(state),owner=state.roster.find(p=>p.id===state.carrier);
   energy.scale.setScalar(owner?1:Math.max(.08,1-state.lock*2));
   energy.position.set(x,(owner?owner.y+2.72:1)+Math.sin(t*5)*.102,z);
   energy.rotation.y=t*2.6;
   if(energy.userData.owner!==state.carrier)pop(x,energy.position.y,z,12);
   energy.userData.owner=state.carrier;
  }
  if(state.done&&!celebrated){
   celebrated=true;
   for(const x of [-3.3,3.3])pop(x,1.5,-1.35,16);
  }
  for(const d of drops)if(d.life>0){
   d.life-=dt;d.m.visible=d.life>0;d.m.scale.set(.035,.036,Math.max(.01,d.life*.65));d.m.rotation.y=Math.atan2(d.vx,d.vz);
   d.vy-=14*dt;d.m.position.x+=d.vx*dt;d.m.position.z+=d.vz*dt;d.m.position.y+=d.vy*dt;
  }
  for(const f of impactWaves)if(f.life>0){
   f.life=Math.max(0,f.life-dt);const q=1-f.life/.52;
   f.m.visible=f.life>0;f.m.scale.setScalar(.45+q*(f.heavy?2.9:1.8));
   f.m.material.opacity=(1-q)*(f.heavy?.92:.65);
  }
  world.updateMatrixWorld(true);
  for(const update of updates)update();
  renderer.render(world,cam);
 }
 return {draw,dispose(){for(const item of [...geos.values(),...materials.values(),...textures,...instances])item.dispose();world.clear();}};
}
