import * as T from '../../vendor/three-r187-pegs.js';
import {ringRadius,beamAngle,ventAt,vents,zoneAt,gemAt,slab,caps,belt,COLORS} from './ring.js?v=2';
const TAU=2*Math.PI;
const palettes=[
 ['#332151','#eb795a','#222849','#ffb439','#55e8da'],
 ['#102752','#40acdd','#31557f','#8ff7ff','#c89afa'],
 ['#361339','#ff563c','#52274e','#ff7733','#ffdc70'],
 ['#2d6359','#ffe387','#925431','#ffb443','#ffe680'],
 ['#20105c','#ba45fd','#241b58','#ff49cd','#3cfff6'],
 ['#364397','#ffabd4','#714dba','#ff8bba','#92f8ff']
];
export function ringView(renderer,s,me,reduced,preview=false){
 const world=new T.Scene(),cam=new T.PerspectiveCamera(48,1,.1,140);
 const [sky,haze,floor,edge,accent]=palettes[s.map];
 const textures=[],materials=new Map(),geos=new Map();
 const geometry=(k,build)=>{if(!geos.has(k))geos.set(k,build());return geos.get(k);};
 function mesh(parent,g,c,x=0,y=0,z=0,lit=false){
  const k=c+':'+lit;
  if(!materials.has(k))materials.set(k,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.35,metalness:.06}));
  const m=new T.Mesh(g,materials.get(k));m.position.set(x,y,z);parent.add(m);return m;
 }
 const box=(p,c,x,y,z,w,h,d,l=false)=>{
  const m=mesh(p,geometry('cube',()=>new T.RoundedBoxGeometry(1,1,1,1,.055)),c,x,y,z,l);m.scale.set(w,h,d);return m;
 };
 const ball=(p,c,x,y,z,w,h=w,d=w,l=false)=>{
  const m=mesh(p,geometry('ball',()=>new T.SphereGeometry(1,16,10)),c,x,y,z,l);m.scale.set(w,h,d);return m;
 };
 function disc(p,r,y,c,h=.08,l=false){
  const m=mesh(p,geometry('disc',()=>new T.CylinderGeometry(1,1,1,72)),c,0,y,0,l);m.scale.set(r,h,r);return m;
 }
 function halo(p,r,y,c,w=.04){
  const m=mesh(p,geometry([r,w].join(),()=>new T.RingGeometry(r-w,r,72)),c,0,y,0,true);m.rotation.x=-Math.PI/2;return m;
 }
 const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;};
 // Sunset skyline, luminous ice spires, and a pool of flowing lava.
 // Distant layers are drawn once per round into a single texture.
 const bg=document.createElement('canvas');bg.width=768;bg.height=1024;
 const ctx=bg.getContext('2d'),grad=ctx.createLinearGradient(0,0,0,1024);
 grad.addColorStop(0,sky);grad.addColorStop(.27,haze);grad.addColorStop(.49,sky);grad.addColorStop(1,'#080d24');
 ctx.fillStyle=grad;ctx.fillRect(0,0,768,1024);
 let n=374+s.map;
 const rand=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
 const light=ctx.createRadialGradient(565,205,25,565,205,180);
 light.addColorStop(0,accent+'8b');light.addColorStop(1,edge+'00');
 ctx.fillStyle=light;ctx.fillRect(0,0,768,400);
 ctx.fillStyle=s.map===1?'#e9fcff':'#ffe8a8';
 ctx.beginPath();ctx.arc(565,205,43,0,TAU);ctx.fill();
 for(let i=0;i<140;i++){
  ctx.fillStyle=i%2?edge:accent;ctx.globalAlpha=rand()*.8;
  ctx.fillRect(rand()*768,rand()*900,2,rand()*4);
 }
 for(let layer=0;layer<3;layer++){
  ctx.globalAlpha=.38+layer*.18;
  for(let x=-40;x<830;){
   const w=30+rand()*70,y=185+layer*63+rand()*85;
   ctx.fillStyle=sky;
   if(s.map===0||s.map===4){
    ctx.fillRect(x,y,w,550-y);
    ctx.fillRect(x+w*.42,y-24,4,27);
    ctx.fillStyle=edge;
    for(let j=0;j<5;j++)for(let i=5;i<w-7;i+=13)if(rand()>.5)ctx.fillRect(x+i,y+9+j*13,6,4);
   }else if(s.map===3||s.map===5){
    ctx.fillStyle=(s.map===5?['#ffebe7','#ed8dde','#6552ba']:['#fff0a0','#65b88a','#31816b'])[layer];
    ctx.beginPath();ctx.roundRect(x-20,y,w+38,410,[w*.55]);ctx.fill();
    ctx.fillStyle='#fff7d689';ctx.beginPath();ctx.ellipse(x+6,y+25,6,15,.6,0,TAU);ctx.fill();
   }else{
    ctx.beginPath();ctx.moveTo(x-180,y+190);ctx.lineTo(x,y);ctx.lineTo(x+190,y+190);ctx.fill();
    ctx.fillStyle=s.map===1?'#9de5fc':'#f77447';
    ctx.beginPath();ctx.moveTo(x-36,y+38);ctx.lineTo(x,y);ctx.lineTo(x+42,y+42);ctx.lineTo(x+6,y+25);ctx.fill();
   }
   x+=w*.95;
  }
 }
 ctx.globalAlpha=1;
 // Parallax-style distant lights and cloud banks, baked once into the backdrop.
 for(let j=0;j<55;j++){
  const x=rand()*768,y=rand()*1024,r=4+rand()*45;
  ctx.fillStyle=j%2?accent:edge;ctx.globalAlpha=.045+rand()*.105;
  ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
 }
 ctx.globalAlpha=.28;ctx.fillStyle='#fff6ef';
 for(let j=0;j<6;j++){
  const x=rand()*768,y=60+rand()*135;
  ctx.beginPath();
  for(let i=0;i<4;i++){ctx.moveTo(x+i*20+26,y);ctx.ellipse(x+i*20,y,26,[6,13,10,4][i],0,0,TAU);}
  ctx.fill();
 }
 ctx.globalAlpha=1;
 const tex=new T.CanvasTexture(bg);tex.colorSpace=T.SRGBColorSpace;textures.push(tex);world.background=tex;
 world.add(new T.HemisphereLight('#fff7ee','#929bff',2.05));
 const sun=new T.DirectionalLight('#fff3d8',2.55);sun.position.set(-4,9,6);world.add(sun);
 const rim=new T.DirectionalLight(accent,2);rim.position.set(4,6,-7);world.add(rim);
 for(let i=0;i<35&&!preview;i++){
  const a=i/35*TAU,r=9+2*Math.sin(i*17),h=4+3*Math.cos(i*22.74),x=r*Math.sin(a),z=r*Math.cos(a);
  const cluster=group(world,x,-12,z);cluster.rotation.y=a;
  if(s.map===3||s.map===5){
   const color=(s.map===3?['#4fb675','#a3d55a','#278d74']:['#fc7fb5','#7c62ec','#61c8f1'])[i%3];
   ball(cluster,color,0,h-1,0,1.54,2.8,1.54);
   ball(cluster,'#fff5bb',-.35,h+1.45,.1,.34,.22,.26,true);
  }else if(s.map===1){
   const ice=mesh(cluster,geometry('spike',()=>new T.CylinderGeometry(.06,1,1,5)),i%2?floor:haze,0,h/2);
   ice.scale.y=h+5;ice.rotation.z=Math.sin(i)*.36;
  }else{
   box(cluster,i%3?floor:sky,0,0,0,1.85,h*2,2.1);
   box(cluster,edge,0,h,0,1.6,.12,1.85,true);
   if(!s.map)for(let n=0;n<3;n++)box(cluster,n%2?accent:edge,-.51+.5*n,h+.01,0,.24,.1,1.4,true);
   else disc(cluster,.29,h+.4,sky,1.1);
  }
 }
 // Batch the stationary skyline. Animated figures remain independently articulated.
 world.updateMatrixWorld(true);
 const batches=new Map();
 for(const pillar of world.children.filter(g=>g.isGroup)){
  for(const m of pillar.children){
   const key=m.geometry.uuid+m.material.uuid;
   if(!batches.has(key))batches.set(key,[]);
   batches.get(key).push(m);
  }
  world.remove(pillar);
 }
 const instances=[];
 for(const batch of batches.values()){
  const set=new T.InstancedMesh(batch[0].geometry,batch[0].material,batch.length);
  batch.forEach((m,i)=>set.setMatrixAt(i,m.matrixWorld));
  instances.push(set);world.add(set);
 }
 const deck=group(world),square=s.map===3||s.map===4;
 const tiles=[],arrows=[];
 if(square){
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
   const tile=group(deck,i*1.92,0,j*1.92);tiles.push(tile);
   box(tile,sky,0,-.48,0,1.91,.86,1.91);
   box(tile,edge,0,-.31,0,1.93,.11,1.93,true);
   box(tile,s.map===3?((i+j)%2?'#fcb346':'#ffd467'):((i+j)%2?'#494184':'#393674'),0,-.13,0,1.89,.3,1.89);
   if(s.map===3){
    const badge=disc(tile,.65,.028,'#d58528',.02);
    disc(tile,.57,.043,'#ffbe42',.02);
    const warning=box(tile,'#ff3939',0,.065,0,1.83,.04,1.83,true);
    tiles[tiles.length-1]={tile,warning,badge};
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
 shine.addColorStop(0,['#327fa2','#b2edff','#ac4555','#ffd467','#393674','#b989ef'][s.map]);
 shine.addColorStop(1,s.map===1?'#4b9ed4':floor);g.fillStyle=shine;g.fillRect(0,0,768,768);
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
  const port=group(world,x,.04,z);
  disc(port,.86,0,'#1d1124');halo(port,.89,.06,edge,.12);
  for(let i=-2;i<=2;i++)box(port,floor,i*.29,.066,0,.13,.07,i===0?1.5:1.17);
  const warning=halo(port,1.18,.11,'#fff199',.14);
  const flare=disc(port,.78,.15,'#ff732a',1,true);
  return {port,warning,flare};
 }):[];
 if(s.map===5)for(const [x,z] of caps){
  const cap=group(world,x,0,z);
  disc(cap,.43,.24,'#fff4dc',.45);
  ball(cap,'#ff4179',0,.52,0,.62,.36,.62);
  halo(cap,.67,.1,accent,.12);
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
 const jelly=geometry('jelly',()=>{
  const profile=[[0,0],[.36,.01],[.54,.05],[.63,.15],[.66,.3],[.637,.48],[.57,.72],[.51,.86],[.41,.99],[.27,1.075],[.15,1.117],[0,1.13]];
  const geo=new T.LatheGeometry(profile.map(pt=>new T.Vector2(...pt)),24);
  const coords=geo.getAttribute('position'),colors=[];
  for(let i=0;i<coords.count;i++){
   const v=coords.getY(i);
   colors.push(.55+.61*v,.36+.8*v,.63+.58*v);
  }
  geo.setAttribute('color',new T.BufferAttribute(new Float32Array(colors),3));
  return geo;
 });
 const fighters=s.roster.map((p,i)=>{
  const skin=p.skin??i,c=COLORS[skin],mine=p.id===me;
  const root=group(world,p.x,0,p.z),rig=group(root,0,.075),body=group(rig);
  const shadow=disc(root,.6,.085,'#211c49',.01,true);
  if(mine){halo(root,.85,.1,'#fffa95',.11);halo(root,.72,.105,'#ffffff',.04);}
  if(!materials.has('gel'+skin))materials.set('gel'+skin,new T.MeshStandardMaterial({color:c,roughness:.23,vertexColors:true}));
  body.add(new T.Mesh(jelly,materials.get('gel'+skin)));
  // Candy highlights on the skin and tiny bubbles along the side.
  ball(body,'#fffefa',-.23,1.007,.242,.132,.05,.068,true).rotation.z=.45;
  ball(body,'#fffefa',-.39,.91,.2,.045,.04,.05,true);
  const face=group(body,0,.6,0),hands=[],feet=[],eyes=[];
  face.rotation.x=preview?-.16:-.51;
  const dark='#1e1343';
  for(const d of [-1,1]){
   const eye=group(face,d*.218,.012,.553);eyes.push(eye);
   ball(eye,dark,0,0,0,.094,.143,.072,true);
   ball(eye,'#fffcff',-.019,.054,.064,.035,.042,.024,true);
   ball(face,'#ff85a9',d*.366,-.108,.48,.095,.043,.038,true);
   const hand=group(rig,d*.57,.34,.13);hands.push(hand);
   ball(hand,c,d*.055,.025,.106,.197,.18,.22);
   ball(hand,'#fffeee',0,.137,.215,.055,.031,.034,true);
   const foot=ball(rig,c,d*.295,.076,.217,.25,.132,.27);feet.push(foot);
   if(skin===0){ // axolotl fins
    for(let j=0;j<3;j++)ball(body,'#2eb4ee',d*(.54+.054*j),.83-.105*j,-.11,.184,.074,.091).rotation.z=d*(.7-j*.53);
   }
   if(skin===1)mesh(body,geometry('horn',()=>new T.CylinderGeometry(.015,.143,.38,9)),'#ffe3ae',d*.31,1.1,-.1).rotation.z=-d*.46;
   if(skin===2||skin===4){
    const ear=group(body,d*.306,.952,-.12);ear.rotation.z=-d*.36;
    const h=skin===4?.39:.23;
    ball(ear,c,0,.14,0,.156,h,.117);
    ball(ear,'#ffafcd',0,.156,.074,.094,h*.72,.061);
   }
   if(skin===3){
    ball(body,'#fff9cd',d*.53,.68,-.27,.294,.15,.12).rotation.z=.63*d;
    ball(body,dark,d*.2,1.22,0,.074,.072,.073);
    box(body,dark,d*.17,1.1,0,.03,.23,.03).rotation.z=-d*.28;
   }
   if(skin===5)ball(body,'#37b839',d*.134,1.207,0,.24,.068,.104).rotation.z=d*.45;
   if(skin===6){
    ball(body,'#142453',d*.554,.6,0,.169,.236,.22);
    ball(body,'#47edff',d*.66,.6,0,.098,.173,.16,true);
   }
   if(skin===7)ball(body,'#dcd8ff',d*.41,.878,-.07,.219,.233,.2);
  }
  const mouth=group(face,0,-.113,.615);
  for(const d of [-1,1])ball(mouth,dark,.041*d,0,0,.057,.026,.026,true).rotation.z=d*.52;
  if(skin===6)for(let i=-2;i<=2;i++)ball(body,'#192367',i*.18,1.105-i*i*.029,-.07,.135,.082,.085);
  if(skin===7)for(let i=-1;i<=1;i++)ball(body,'#ffffff',i*.21,1.135-Math.abs(i)*.06,0,.19,.16,.19);
  if(skin===1||skin===5)for(let i=-1;i<=1;i++)ball(body,skin===1?'#ffae26':'#caffa3',i*.18,.88,-.32,.12,.24,.13);
  const aim=mine?group(root):null;
  if(aim){
   for(const d of [-1,1])box(aim,'#fffeb9',d*.135,.16,1.62,.115,.048,.46,true).rotation.y=-d*.66;
   for(let j=0;j<3;j++)box(aim,'#ffb237',0,.16,.94+.16*j,.09,.048,.105,true);
  }
  const arrow=mine?mesh(root,geometry('arrow',()=>new T.CylinderGeometry(.17,0,.29,4)),'#fff88e',0,1.99,0,true):null;
  return {root,aim,body,face,rig,eyes,mouth,hands,feet,shadow,arrow,lastY:0,lastHit:0,lastFalls:0,lastScore:0,land:0};
 });
 // Reusable splashes. No object creation or GPU uploads of new shapes per impact.
 const drops=Array.from({length:preview?0:36},(_,i)=>{
  const m=ball(world,['#ffef83','#fdfffe',accent][i%3],0,0,0,.1,.1,.1,true);
  m.visible=false;return {m,life:0};
 });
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
 function draw(state,dt){
  const aspect=innerWidth/innerHeight;
  if(cam.aspect!==aspect||!cam.position.y){
   cam.aspect=aspect;
   cam.fov=2*Math.atan(Math.max((square?6.56:6.04)/aspect,7.3)/19)*180/Math.PI;
   cam.position.set(0,15.8,11.5);cam.lookAt(0,0,0);cam.updateProjectionMatrix();
  }
  if(preview==='pick'){
   const slot=document.getElementById('slimeWindow').getBoundingClientRect();
   const pixels=Math.max(24,Math.min(slot.height/2.06,slot.width/3.5));
   cam.fov=2*Math.atan(innerHeight/(2*6.6*pixels))*180/Math.PI;
   cam.position.set(0,2.37,6.42);cam.lookAt(0,.76,0);
   cam.setViewOffset(innerWidth,innerHeight,innerWidth/2-slot.x-slot.width/2,innerHeight/2-slot.y-slot.height/2,innerWidth,innerHeight);
   deck.scale.setScalar(.35);arm.visible=false;target.visible=false;
  }else if(preview){
   const banner=document.querySelector('.tw-lobby-cover').getBoundingClientRect();
   const menu=document.querySelector('.tw-lobby-foot').getBoundingClientRect();
   const wide=aspect>1&&innerHeight<=650;
   const room=wide?innerHeight-banner.bottom:menu.top-banner.bottom;
   const focus=wide?banner.left+banner.width/2:innerWidth/2;
   const visibleWidth=wide?banner.width:Math.min(innerWidth,600);
   const pixels=Math.max(18,Math.min(room/2.2,visibleWidth/5.4));
   cam.fov=2*Math.atan(innerHeight/(2*7.2*pixels))*180/Math.PI;
   cam.position.set(0,3.4,10);cam.lookAt(0,.88,3.2);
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
  if(s.goal){
   const [x,z]=s.goal===1?zoneAt(state):gemAt(state);
   target.position.set(x,0,z);target.rotation.y=t*2.8;
   if(s.goal===2)target.children[2].position.y=.76+Math.sin(t*5)*.14;
  }
  fighters.forEach((f,i)=>{
   const {root,body,eyes,mouth,rig,hands,feet,shadow,arrow}=f;
   const p=state.roster[i],fall=p.out?t-p.out:0;
   const respawn=(p.falls||0)>f.lastFalls;
   if(respawn)pop(root.position.x,.36,root.position.z,11);
   if(p.hit>f.lastHit||p.score>f.lastScore&&s.goal===2)pop(p.x,p.y+.6,p.z,9);
   if(p.dash&&!reduced)pop(p.x,.2+p.y,p.z,2);
   if(f.lastY>.02&&!p.y&&!p.out){f.land=.23;pop(p.x,.15,p.z,5);}
   f.lastY=p.y;f.lastFalls=p.falls||0;f.lastHit=p.hit;f.lastScore=p.score;
   f.land=Math.max(0,f.land-dt);
   root.visible=fall<.5;
   const lerp=respawn?1:1-Math.exp(-31*dt);
   root.position.x+=(p.x-root.position.x)*lerp;root.position.z+=(p.z-root.position.z)*lerp;
   const walk=Math.min(1,Math.hypot(p.vx,p.vz)/4),cycle=Math.sin(t*14+i)*walk;
   const pulse=reduced?0:Math.sin(5*t+i)*.038+Math.abs(cycle)*.09;
   const squash=reduced?1:Math.max(.57,1+pulse+Math.min(.22,Math.abs(p.vy)*.041)-f.land*1.57-(p.hit?.15:0));
   body.scale.set(1/Math.sqrt(squash),squash,1/Math.sqrt(squash));
   rig.position.y=.075+p.y+Math.abs(cycle)*.115-fall*fall*21;
   // Keep faces visible from above. Look and reach towards the current target.
   rig.rotation.y=preview?p.angle*.65:Math.sin(p.angle)*.65;
   rig.rotation.x=p.stun?-.27:p.dash?.31:0;
   rig.rotation.z=fall*7+(p.hit?Math.sin(p.hit*16)*.37:cycle*.065)-Math.max(-.24,Math.min(.24,p.vx*.043));
   for(const eye of eyes)eye.scale.y=p.stun?.17:!reduced&&(t+i*.76)%3.9>3.78?.085:1;
   mouth.scale.y=p.stun||p.y>.24?2.45:1;
   shadow.visible=!p.out;shadow.scale.x=shadow.scale.z=Math.max(.21,.594-p.y*.094);
   if(f.aim){f.aim.rotation.y=p.angle;f.aim.visible=!!p.hold&&!p.out;}
   if(arrow){arrow.visible=!p.out;arrow.position.y=2.02+p.y+(reduced?0:Math.sin(5*t)*.09);}
   for(let j=0;j<2;j++){
    const d=j?1:-1,reach=p.hold?.61:p.punch?.84:0;
    hands[j].position.set(d*(.58-reach*.32),.34+(p.hold?.38:p.stun||p.y>.28?.32:d*cycle*.08),.13+reach);
    feet[j].position.z=.217+d*cycle*.16;
   }
  });
  if(state.done&&!celebrated){
   celebrated=true;
   for(const x of [-3.3,3.3])pop(x,1.5,-1.35,16);
  }
  for(const d of drops)if(d.life>0){
   d.life-=dt;d.m.visible=d.life>0;d.m.scale.setScalar(Math.max(.01,d.life*.31));
   d.vy-=14*dt;d.m.position.x+=d.vx*dt;d.m.position.z+=d.vz*dt;d.m.position.y+=d.vy*dt;
  }
  world.updateMatrixWorld(true);
  for(const update of updates)update();
  renderer.render(world,cam);
 }
 return {draw,dispose(){for(const item of [...geos.values(),...materials.values(),...textures,...instances])item.dispose();world.clear();}};
}
