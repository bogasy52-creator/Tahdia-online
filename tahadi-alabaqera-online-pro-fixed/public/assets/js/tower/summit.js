// Hand-drawn distance layers. Only one texture upload per world, no painting in the render loop.
import * as T from '../../vendor/three-r187-pegs.js';
import {rng} from './course.js?v=33.34.0&summit=2';

const schemes={
 forest:['#061634','#145584','#ffb581','#5a6486','#234465','#123650','#062437','#041a2b','#ffe29b','#47ebc3'],
 ice:['#151b52','#297ac4','#d3faff','#619dc7','#335893','#273779','#141c52','#0b1132','#eeffff','#92fffc'],
 candy:['#371658','#a83f97','#ffc390','#995991','#644980','#57307a','#2c1d50','#211236','#fff1b6','#ffb9ed'],
 desert:['#1a1645','#b34563','#ffda94','#c46e55','#994957','#65335a','#402043','#1d162e','#fff3bd','#ffd086'],
 space:['#050920','#1c1560','#955bb9','#563795','#38216e','#23174d','#130933','#07081b','#fff1c2','#65e6ff'],
 lava:['#100d29','#722338','#ff8a52','#a24138','#702637','#4c1b35','#24122c','#140d25','#ffdc8e','#ff7046']
};

export function panorama(world,low){
 const c=document.createElement('canvas'), W=2048,H=1024;
 c.width=low?W/2:W;c.height=c.width/2;
 const a=c.getContext('2d'),random=rng(3027+world.id.charCodeAt(0));
 a.scale(c.width/W,c.width/W);
 const [sky,mid,light,far,ridge,rock,base,abyss,gold,glow]=schemes[world.id];
 const grad=(y,h,...colors)=>{const g=a.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;};
 const rect=(x,y,w,h,color)=>{a.fillStyle=color;a.fillRect(x,y,w,h);};
 const dot=(x,y,r,color)=>{a.beginPath();a.arc(x,y,r,0,2*Math.PI);a.fillStyle=color;a.fill();};
 const shape=(points,color)=>{a.beginPath();for(const [x,y] of points)a.lineTo(x,y);a.closePath();a.fillStyle=color;a.fill();};
 const aura=(x,y,rad,color)=>{
  const g=a.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  rect(x-rad,y-rad,2*rad,2*rad,g);
 };
 rect(0,0,W,H,grad(0,0.78*H,sky,mid,light,rock,base,abyss));
 const sx=W/2-121,sy=235;
 aura(sx,sy,240,light+'ab');aura(sx,sy,90,gold+'bf');
 dot(sx,sy,41,grad(sy-42,85,'#ffffed',gold,light));
 if(world.stars){
  a.save();a.translate(sx,sy);a.rotate(-.32);a.scale(1,.2);
  for(let i=60;i<81;i+=3){a.strokeStyle=glow+'94';a.lineWidth=2;a.beginPath();a.arc(0,0,i,-.35,Math.PI+.4);a.stroke();}a.restore();
 }
 for(let i=0;i<1000;i++){
  const x=random()*W,y=random()*310,r=.15+random()**5*1.25;
  a.globalAlpha=random()*(1-y/420);dot(x,y,r,'#fffced');
  if(r>1.28){rect(x-.5,y-4,1,8,'#fffbed');aura(x,y,9,gold+'ac');}
 }
 a.globalAlpha=1;
 for(let i=0;i<100;i++){
  const x=random()*W,y=random.range(160,363),w=random.range(8,140);
  shape([[x-w,y+4],[x-w*.34,y],[x,y-random()*9],[x+w*.35,y],[x+w,y+3]],gold+'29');
 }
 const tree=(x,y,h,color)=>{
  rect(x-h*.025,y-h,h*.05,h,color);
  for(let i=0;i<4;i++){
   const b=y-h*(.53-.17*i),r=h*(.095+i*.028);
   shape([[x-r,b],[x,b-h*.46],[x+r,b],[x,b-h*.04]],color);
  }
 };
 function turret(x,y,w,h,col){
  const t=y-h;
  rect(x-w/2,t,w,h,col);rect(x-w/2,t,w*.16,h,light+'36');
  for(let j=0;j<3;j++)rect(x-w*.61,t+3-j*3,w*1.22,2,col);
  if(world.gusty||world.jelly){dot(x,t-3,w*.59,col);rect(x-w*.62,t-4,w*1.24,2,gold+'79');}
  else shape([[x-w*.72,t-5],[x-w*.31,t-w*.62],[x,t-w*1.92],[x+w*.31,t-w*.62],[x+w*.72,t-5]],col);
  const top=t-w*(world.gusty||world.jelly?.66:1.9);
  rect(x-.6,top-9,1.2,10,col);dot(x,top-9,1.6,gold);
  for(let row=t+9;row<y-4;row+=11)for(let j=-1;j<=1;j++){
   if(random()<.4)continue;
   rect(x+j*w*.29-1,row,2,4,gold+'dd');aura(x+j*w*.29,row+2,5,light+'68');
  }
 }
 for(let layer=0;layer<5;layer++){
  const fill=[far,ridge,rock,base,abyss][layer], y0=350+layer*110;
  const at=x=>y0+Math.sin(x*.018+layer*2.9)*43+Math.cos(x*.041+layer)*21+
   80*Math.exp(-(((x-1024)/104)**2))+(world.icy?Math.cos(x*.081)*27:0);
  const points=[[0,H]];
  for(let x=0;x<=W;x+=4)points.push([x,at(x)+random()*8]);
  points.push([W,H]);shape(points,grad(y0-65,215,fill,layer<3?ridge:abyss));
  if(layer===1||layer===3){
   for(const x of [130,420,667,845,1166,1392,1653,1888]){
    for(let j=-2;j<=2;j++)turret(x+j*17,at(x+j*17)+15,random.range(12,21),122-31*Math.abs(j)+random.range(-15,18),fill);
   }
  }
  for(let i=0;i<570;i++){
   const x=random()*W,y=at(x)+8,h=random.range(9,42+layer*14);
   if(world.id==='forest'||world.icy)tree(x,y,h,fill);
   else if(world.jelly){rect(x-1,y-h,2,h,fill);dot(x,y-h,h*.3,fill);}
   else if(!world.gusty)shape([[x-7,y],[x+6,y-h],[x+12,y]],fill);
   else rect(x-4,y-h*.48,9,h*.48,fill);
   if(i%7===0)rect(x,y+6,1.3,random()*83,light+'33');
  }
  for(let j=0;j<14;j++){
   const x=j*147+random.range(-28,35),y=at(x)+10;
   for(let i=0;i<6;i++)rect(x+i*2,y+random()*10,1.45,137,grad(y,136,glow+'99',glow+'09'));
   aura(x+4,y,24,glow+'60');
  }
  rect(0,y0+16,W,143,grad(y0+16,143,light+'00',layer<3?light+'63':glow+'24',light+'00'));
 }
 rect(0,705,W,319,grad(705,319,abyss+'00',abyss));
 for(let i=0;i<710;i++){
  const x=random()*W,y=random.range(400,1005),r=random()**3*1.45;
  aura(x,y,8,glow+'50');dot(x,y,r,gold+'bb');
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 return map;
}

export function frameScenery(scene){
 const map=scene.scene.background;
 if(!map?.isTexture)return;
 const width=Math.min(1,scene.camera.aspect/2);
 const height=Math.min(1,2/scene.camera.aspect);
 map.repeat.set(width,height);map.offset.set((1-width)*.5,(1-height)*.5);
}

// Match each static landing to its collision surface. The luminous slits share one instanced draw.
export function landings(group,platforms,theme){
 const light=new T.MeshBasicMaterial({color:theme.light,toneMapped:false});
 const stone=new T.MeshStandardMaterial({color:theme.base,metalness:.35,roughness:.38});
 const gold=new T.MeshStandardMaterial({color:theme.trim,metalness:.66,roughness:.27});
 const matrix=new T.Object3D();
 function batch(geo,material,items){
  if(!items.length){geo.dispose();return;}
  const inst=new T.InstancedMesh(geo,material,items.length);
  items.forEach(([x,y,z,w,h,d,angle=0],i)=>{
   matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.rotation.y=angle;
   matrix.updateMatrix();inst.setMatrixAt(i,matrix.matrix);
  });
  group.add(inst);
 }
 const bands=[],bases=[],lamps=[],trim=[],guides=[];
 for(const p of platforms){
  const w=p.r?p.r*2:p.w,depth=p.r?p.r*2:p.d,y=p.y-p.h,s=Math.min(w,depth);
  if(s<1.1)continue;
  bases.push([p.x,y-.22,p.z,s*.39,.53,s*.39,Math.PI/8]);
  bands.push([p.x,y-.41,p.z,s*.28,.10,s*.28,Math.PI/8]);
  lamps.push([p.x,y-.72,p.z,.27,.54,.27]);
  if(p.r)continue;
  for(const sign of [-1,1]){
   trim.push([p.x+sign*(w*.5-.14),p.y+.006,p.z,.066,.022,depth-.43]);
   if(depth>=2.25&&w>=2.25){
    guides.push([p.x+sign*.23,p.y+.025,p.z+depth*.23,.57,.022,.085,sign*.58]);
    guides.push([p.x+sign*(w/2-.17),p.y-.36,p.z-depth/2,.18,.14,.06]);
   }
  }
 }
 batch(new T.CylinderGeometry(1,.63,1,8),stone,bases);
 batch(new T.CylinderGeometry(1,.93,1,8),gold,bands);
 batch(new T.SphereGeometry(1,5,2),light,lamps);
 batch(new T.RoundedBoxGeometry(1,1,1,1,.07),gold,trim);
 batch(new T.RoundedBoxGeometry(1,1,1,1,.07),light,guides);
}

export function inlay(material,world,side=false){
 const tex=material.map,canvas=tex.image,ctx=canvas.getContext('2d'),s=canvas.width;
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
 const c=schemes[world.id],g=ctx.createLinearGradient(0,0,0,s);
 if(side){
  g.addColorStop(0,c[6]+'e6');g.addColorStop(.55,c[5]+'ce');g.addColorStop(1,c[7]+'f3');
  ctx.fillStyle=g;ctx.fillRect(0,0,s,s);
  for(const y of [16,210]){
   ctx.fillStyle='#fbc465';ctx.fillRect(0,y,s,9);
   ctx.fillStyle='#fff2b0';ctx.fillRect(0,y,s,3);
  }
  ctx.translate(s/2,118);ctx.scale(1,2.7);ctx.rotate(Math.PI/4);
  ctx.strokeStyle='#e6ac57';ctx.lineWidth=3;ctx.strokeRect(-18,-18,36,36);
  ctx.fillStyle=c[9];ctx.fillRect(-10,-10,20,20);
 }else{
  g.addColorStop(0,c[7]+'63');g.addColorStop(.5,c[5]+'22');g.addColorStop(1,c[7]+'8a');
  ctx.fillStyle=g;ctx.fillRect(0,0,s,s);
  ctx.lineWidth=5;ctx.strokeStyle='#4c2d1b';ctx.strokeRect(6,6,s-12,s-12);
  ctx.lineWidth=3;ctx.strokeStyle='#ffe2a1';ctx.strokeRect(9,9,s-18,s-18);
  for(let i=0;i<4;i++){
   ctx.translate(s,0);ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(9,52);ctx.lineTo(52,9);ctx.stroke();
   ctx.fillStyle=c[9];ctx.fillRect(17,17,9,9);
  }
 }
 ctx.restore();tex.needsUpdate=true;
}
