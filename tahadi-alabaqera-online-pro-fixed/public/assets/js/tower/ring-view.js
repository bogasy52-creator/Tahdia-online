import * as T from '../../vendor/three-r187-pegs.js';
import {ringRadius,beamAngle,ventAt,vents} from './ring.js?v=1';
const TAU=2*Math.PI;
const palettes=[
 ['#332151','#eb795a','#222849','#ffb439','#55e8da'],
 ['#102752','#40acdd','#31557f','#8ff7ff','#c89afa'],
 ['#260d34','#e14b30','#442242','#ff8432','#ffdc70']
];
const suits=['#12cfe2','#ff6755','#b680ff','#ffb41d','#81de55','#fa77bc','#4684ff','#daefef'];
export function ringView(renderer,s,me,reduced,preview=false){
 const world=new T.Scene(),cam=new T.PerspectiveCamera(48,1,.1,140);
 const [sky,haze,floor,edge,accent]=palettes[s.map];
 const textures=[],materials=new Map(),geos=new Map();
 const geometry=(k,build)=>{if(!geos.has(k))geos.set(k,build());return geos.get(k);};
 function mesh(parent,g,c,x=0,y=0,z=0,lit=false){
  const k=c+':'+lit;
  if(!materials.has(k))materials.set(k,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.48,metalness:.12}));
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
   if(s.map===0){
    ctx.fillRect(x,y,w,550-y);
    ctx.fillRect(x+w*.42,y-24,4,27);
    ctx.fillStyle=edge;
    for(let j=0;j<5;j++)for(let i=5;i<w-7;i+=13)if(rand()>.5)ctx.fillRect(x+i,y+9+j*13,6,4);
   }else{
    ctx.beginPath();ctx.moveTo(x-180,y+190);ctx.lineTo(x,y);ctx.lineTo(x+190,y+190);ctx.fill();
    ctx.fillStyle=s.map===1?'#9de5fc':'#f77447';
    ctx.beginPath();ctx.moveTo(x-36,y+38);ctx.lineTo(x,y);ctx.lineTo(x+42,y+42);ctx.lineTo(x+6,y+25);ctx.fill();
   }
   x+=w*.95;
  }
 }
 ctx.globalAlpha=1;
 const tex=new T.CanvasTexture(bg);tex.colorSpace=T.SRGBColorSpace;textures.push(tex);world.background=tex;
 world.add(new T.HemisphereLight('#fff7ee','#929bff',2.05));
 const sun=new T.DirectionalLight('#fff3d8',2.55);sun.position.set(-4,9,6);world.add(sun);
 const rim=new T.DirectionalLight(accent,2);rim.position.set(4,6,-7);world.add(rim);
 for(let i=0;i<35;i++){
  const a=i/35*TAU,r=9+2*Math.sin(i*17),h=4+3*Math.cos(i*22.74),x=r*Math.sin(a),z=r*Math.cos(a);
  const cluster=group(world,x,-12,z);cluster.rotation.y=a;
  if(s.map===1){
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
 const deck=group(world);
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
 const fighters=s.roster.map((p,i)=>{
  const root=group(world,p.x,0,p.z),rig=group(root),c=suits[i],mine=p.id===me;
  const shadow=disc(root,.5,.075,'#101325',.012,true);
  if(mine)halo(root,.73,.09,'#ffffab',.12);
  // Small padded fighters with distinct helmet silhouettes and articulated limbs.
  ball(rig,c,0,.64,0,.45,.5,.36);
  ball(rig,'#18223c',0,.45,0,.44,.19,.35);
  box(rig,'#ffd268',0,.47,.36,.2,.15,.05,true);
  const head=group(rig,0,1.23,0);
  ball(head,c,0,0,0,.54,.5,.5);
  ball(head,'#0c1832',0,.01,.24,.48,.35,.34);
  ball(head,'#2a4064',0,.15,.38,.35,.13,.18);
  const limbs=[];
  for(const d of [-1,1]){
   ball(head,'#ecffff',.16*d,.047,.559,.055,.112,.042,true);
   ball(head,'#12223d',d*.49,0,0,.1,.2,.21);
   if(i%3===0)ball(head,c,d*.31,.39,0,.16,.18,.16);
   if(i%3===1)box(head,c,d*.25,.47,0,.19,.38,.19).rotation.z=-d*.42;
   const hand=group(rig,d*.39,.89,0),leg=group(rig,d*.21,.42,0);
   ball(hand,c,d*.1,-.17,.04,.17,.28,.17);
   ball(hand,mine?'#ffbc45':'#19223e',d*.15,-.36,.1,.225,.23,.22);
   ball(leg,'#10182e',0,-.22,.064,.21,.21,.275);
   limbs.push({d,hand,leg});
  }
  if(i%3===2)for(let n=-1;n<=1;n++)ball(head,edge,0,.46,.19*n,.11,.17,.12);
  const arrow=mine?mesh(root,geometry('arrow',()=>new T.CylinderGeometry(.16,0,.3,4)),'#fff88e',0,2.25,0,true):null;
  return {root,head,rig,limbs,shadow,arrow};
 });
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
   cam.fov=2*Math.atan(Math.max(6.48/aspect,7.3)/19)*180/Math.PI;
   cam.position.set(0,15.8,11.5);cam.lookAt(0,0,0);cam.updateProjectionMatrix();
  }
  if(preview){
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
  deck.scale.set(scale,1,scale);arm.rotation.y=beamAngle(t);
  const hazard=ventAt(state);
  ports.forEach(({port,warning,flare},i)=>{
   port.visible=Math.hypot(port.position.x,port.position.z)<ringRadius(state);
   warning.visible=i===hazard.index&&hazard.phase>.32;
   warning.scale.setScalar(.68+hazard.phase*.32);
   flare.visible=i===hazard.index&&hazard.phase>.82;
   flare.scale.y=1.5+Math.sin(t*22)*.3;
  });
  fighters.forEach(({root,head,rig,limbs,shadow,arrow},i)=>{
   const p=state.roster[i],fall=p.out?t-p.out:0;
   root.visible=fall<.6;
   const lerp=1-Math.exp(-25*dt);
   root.position.x+=(p.x-root.position.x)*lerp;root.position.z+=(p.z-root.position.z)*lerp;
   const walk=Math.min(1,Math.hypot(p.vx,p.vz)/4),cycle=Math.sin(t*14+i)*walk;
   rig.position.y=p.y+Math.abs(cycle)*.08-fall*fall*19;
   rig.rotation.order='YXZ';rig.rotation.y=p.angle;rig.rotation.x=p.stun?-.5:walk*.15;
   rig.rotation.z=fall*6+(p.hit?Math.sin(p.hit*15)*.33:cycle*.08);
   head.rotation.z=reduced?0:Math.sin(4*t+i)*.065;
   shadow.visible=!p.out;shadow.scale.x=shadow.scale.z=Math.max(.2,.51-p.y*.1);
   if(arrow){arrow.visible=!p.out;arrow.position.y=2.21+p.y+(reduced?0:Math.sin(5*t)*.1);}
   for(const {d,leg,hand} of limbs){
    leg.rotation.x=p.y>.25?d*.74:cycle*d*.7;
    hand.rotation.x=p.hold?-1.6:p.punch?-1.83:p.y>.24?-2.3:-.28-d*cycle*.66;
    hand.rotation.z=d*(p.stun?1.55:.25);
   }
  });
  world.updateMatrixWorld(true);
  for(const update of updates)update();
  renderer.render(world,cam);
 }
 return {draw,dispose(){for(const item of [...geos.values(),...materials.values(),...textures,...instances])item.dispose();world.clear();}};
}
