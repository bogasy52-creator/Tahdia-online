import {liveries} from './finishes.js?v=33.59.41-iron1';
import {sprite,finish} from './field-art.js?v=33.59.41-iron1';
import {theaters} from './theaters.js?v=33.59.41-iron1';
import {SHOP_ITEMS} from './cosmetics.js?v=33.59.41-iron1';
/* Orthographic solid geometry over the authoritative 2D simulation. */
import {TANKS,TANK_COLORS} from './core.js?v=33.59.41-iron1';
const {W,H}=TANKS,TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const hash=n=>{let x=Math.imul(n+31,1597334677);x^=x>>>13;return(x>>>0)/4294967296;};
const shade=(hex,k)=>{const v=parseInt(hex.slice(1),16);return '#'+[v>>16,v>>8&255,v&255].map(n=>Math.round(clamp(n*k,0,255)).toString(16).padStart(2,'0')).join('');};
export function makeTankCamera(width,height,{focus=null,zoom=1}={}){
  const angle=(width>height*1.15?-Math.PI/2:0)-.085,tilt=.87,lift=.92,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
  const scale=Math.max(.025,Math.min((width-22)/(W*c+H*s+20),(height-24)/((W*s+H*c)*tilt+112)));
  const v={width,height,angle,tilt,lift,scale:scale*zoom,focusX:focus?focus.x:W/2,focusY:focus?focus.y:H/2,cx:width/2,cy:height/2+18*scale};
  if(focus){const corners=[[0,0],[W,0],[W,H],[0,H]].map(([x,y])=>projectTankPoint(v,x,y)),xs=corners.map(p=>p.x),ys=corners.map(p=>p.y),shift=(min,max,size)=>max-min<size?size/2-(min+max)/2:min>0?-min:max<size?size-max:0;v.cx+=shift(Math.min(...xs),Math.max(...xs),width);v.cy+=shift(Math.min(...ys),Math.max(...ys),height);}
  return v;
}
export function projectTankPoint(v,x,y,z=0){x-=v.focusX??W/2;y-=v.focusY??H/2;const c=Math.cos(v.angle),s=Math.sin(v.angle);return{x:v.cx+(x*c-y*s)*v.scale,y:v.cy+(x*s+y*c)*(v.tilt??1)*v.scale-z*(v.lift??0)*v.scale};}
export function unprojectTankPoint(v,x,y){const xx=(x-v.cx)/v.scale,yy=(y-v.cy)/v.scale/(v.tilt??1),c=Math.cos(v.angle),s=Math.sin(v.angle);return{x:(v.focusX??W/2)+xx*c+yy*s,y:(v.focusY??H/2)-xx*s+yy*c};}
export function tankScreenVector(v,x,y){const c=Math.cos(v.angle),s=Math.sin(v.angle),yy=y/(v.tilt??1);return{x:x*c+yy*s,y:-x*s+yy*c};}
function path(c,points){c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x??p[0],p.y??p[1]):c.moveTo(p.x??p[0],p.y??p[1]));c.closePath();}
function polygon(c,points,fill,stroke=null,width=1){path(c,points);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
const local=(x,y,a,px,py)=>[x+px*Math.cos(a)-py*Math.sin(a),y+px*Math.sin(a)+py*Math.cos(a)];
function plane(c,v,z,fn){c.save();const co=Math.cos(v.angle),si=Math.sin(v.angle),s=v.scale,t=v.tilt;c.transform(co*s,si*s*t,-si*s,co*s*t,v.cx-((v.focusX??W/2)*co-(v.focusY??H/2)*si)*s,v.cy-((v.focusX??W/2)*si+(v.focusY??H/2)*co)*s*t-z*v.lift*s);fn();c.restore();}
function line3(c,v,points,color,width=1){c.beginPath();points.forEach(([x,y,z],i)=>{const p=projectTankPoint(v,x,y,z);i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);});c.strokeStyle=color;c.lineWidth=Math.max(.6,width*v.scale);c.lineCap='round';c.lineJoin='round';c.stroke();}
// 33.56.0: the faint white edge on every face is skipped in the light drawing (about half the work)
let edges=true;
function prism(c,v,points,z,height,color,{top=1.25}={}){
  const upper=points.map(([x,y])=>projectTankPoint(v,x,y,z+height)),faces=[];
  for(let i=0;i<points.length;i++){const j=(i+1)%points.length,[x,y]=points[i],[xx,yy]=points[j],nx=yy-y,ny=-(xx-x),len=Math.hypot(nx,ny)||1;if(nx*Math.sin(v.angle)+ny*Math.cos(v.angle)<=0)continue;faces.push({depth:(x+xx)*Math.sin(v.angle)+(y+yy)*Math.cos(v.angle),points:[projectTankPoint(v,x,y,z),projectTankPoint(v,xx,yy,z),upper[j],upper[i]],fill:shade(color,.53+.21*(-nx/len*.65-ny/len*.35))});}
 faces.sort((a,b)=>a.depth-b.depth);for(const f of faces)polygon(c,f.points,f.fill,edges?'#ffffff15':null,.55);polygon(c,upper,shade(color,top),edges?'#ffffff15':null,.7);
}
function box(c,v,x,y,w,d,z,h,color,a=0,bevel=0,options={}){const bx=w/2,by=d/2,b=Math.min(bevel,bx,by),pts=b?[[-bx+b,-by],[bx-b,-by],[bx,-by+b],[bx,by-b],[bx-b,by],[-bx+b,by],[-bx,by-b],[-bx,-by+b]]:[[-bx,-by],[bx,-by],[bx,by],[-bx,by]];prism(c,v,pts.map(([px,py])=>local(x,y,a,px,py)),z,h,color,options);}
function cylinder(c,v,x,y,r,z,h,color,n=14){prism(c,v,Array.from({length:n},(_,i)=>[x+Math.cos(i*TAU/n)*r,y+Math.sin(i*TAU/n)*r]),z,h,color);}
function halo(c,p,r,color){if(r<=0)return;const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(p.x-r,p.y-r,r*2,r*2);}
export function paintTankTerrain(c,map=0){
 const draw=()=>{
  const im=sprite(theaters[map]?.[1]||'runway',draw);
  if(!im){c.fillStyle='#605e53';c.fillRect(0,0,W,H);return}
  // Mirrored quadrants keep the wheels' paths continuous across texture seams.
  for(let i=0;i<4;i++){c.save();c.translate(i%2?W:0,i>1?H:0);c.scale(i%2?-1:1,i>1?-1:1);c.drawImage(im,0,0,W/2+1,H/2+1);c.restore()}
  c.fillStyle=map===8?'#0a25363b':'#13181733';c.fillRect(0,0,W,H);
  c.save();c.lineCap='round';
  for(let i=0;i<6;i++){
   const x=hash(i+map*9)*W,y=hash(i+46)*H;
   c.save();c.translate(x,y);c.rotate(hash(i+map+7)*3.14);c.strokeStyle='#241e171c';c.lineWidth=10;c.setLineDash([4,3]);
   for(const off of [-18,18]){c.beginPath();c.moveTo(-440,off);c.bezierCurveTo(-170,off+90,110,off-140,650,off+190);c.stroke()}
   c.restore()
  }
  c.restore()
 };draw()
}
function arenaShell(c,v,terrain,map){
 plane(c,v,0,()=>{
  if(!terrain){paintTankTerrain(c,map);return}
  const fx=v.focusX??W/2,fy=v.focusY??H/2;
  const co=Math.abs(Math.cos(v.angle)),si=Math.abs(Math.sin(v.angle)),rx=(co*v.width+si*v.height/v.tilt)/(2*v.scale)+30,ry=(si*v.width+co*v.height/v.tilt)/(2*v.scale)+30;
  for(let i=-1;i<=1;i++)for(let k=-1;k<=1;k++){
   if(i*W>fx+rx||(i+1)*W<fx-rx||k*H>fy+ry||(k+1)*H<fy-ry)continue;
   c.save();c.translate(i>0?W*2:0,k>0?H*2:0);c.scale(i?-1:1,k?-1:1);c.drawImage(terrain,0,0,W,H);
   if(i||k){c.fillStyle='#08141bc9';c.fillRect(0,0,W,H)}
   c.restore()
  }
  c.lineWidth=12;c.strokeStyle='#202424';c.strokeRect(0,0,W,H);c.lineWidth=4;c.setLineDash([26,15]);c.strokeStyle='#f4c377';c.strokeRect(0,0,W,H)
 })
}
function containerCover(c,b,tone){
 const {w,h}=b,wide=w>=h,l=wide?w:h,d=wide?h:w;
 c.save();c.translate(b.x+w/2,b.y+h/2);if(!wide)c.rotate(Math.PI/2);
 c.translate(-l/2,-d/2);
 c.fillStyle=tone;c.fillRect(0,0,l,d);
 for(let i=8;i<l-4;i+=9){
  c.fillStyle='#0005';c.fillRect(i,4,4,d-8);c.fillStyle='#fff3';c.fillRect(i+4,4,2,d-8)
 }
 c.lineWidth=4;c.strokeStyle='#e6ded681';c.strokeRect(2,2,l-4,d-4);
 for(const x of [4,l-12])for(const y of [4,d-12]){c.fillStyle='#e8b45f';c.fillRect(x,y,8,8)}
 c.restore()
}
function obstacle(c,v,b,map){
 if(!b.hp)return;
 const {x,y,w,h}=b,solid=b.type==='stone',key=b.type==='barrel'?'barrel':!solid?b.id%2?'wood':'case':map===7||map===2?'rock':map===9?'bags':map===4?'bunker':map===6?'basalt':'slab';
 const ship=solid&&(map===8||map===1||map===3),im=ship?null:sprite(key),z=solid?8:6;
 plane(c,v,1,()=>{c.fillStyle='#14161977';c.beginPath();c.roundRect(x,y,w,h,b.type==='barrel'?26:12);c.fill()});
 plane(c,v,z,()=>{
  if(ship){containerCover(c,b,['#703e32','#4a6872','#765d3e','#41545c'][b.id%4]);return}
  if(im){
   const n=solid?Math.max(1,Math.round(Math.max(w,h)/Math.min(w,h)/1.5)):1;
   c.save();c.translate(x+w/2,y+h/2);if(h>w)c.rotate(Math.PI/2);
   const l=Math.max(w,h),d=Math.min(w,h);
   for(let i=0;i<n;i++)c.drawImage(im,-l/2+l*i/n-3,-d/2-3,l/n+6,d+6);
   c.restore()
  }else{c.fillStyle=solid?'#736754':'#a8784e';c.fillRect(x,y,w,h)}
  if(!solid&&b.hp<b.maxHp){c.fillStyle='#ffad58';c.fillRect(x,y-4,w*b.hp/b.maxHp,3)}
 })
}
function combatVehicle(c,v,p,color,time){
 const k=p.kit||{},model=k.model||0,base=[0,2,1,0,1][model]||0;
 const hull=finish('hull'+base,k),gun=finish('turret'+base,k);
 if(!hull||!gun){quickVehicle(c,v,p,color);return}
 const length=[78,89,82,76,84][model],width=[45,53,51,42,47][model],a=p.body||0;
 const speed=Math.hypot(p.vx||0,p.vy||0),rim=k.trim?SHOP_ITEMS.trim[k.trim].tone:color;
 plane(c,v,4,()=>{
  c.translate(p.x,p.y);c.rotate(a);
  for(const side of [-1,1]){
   if(speed>10)for(let i=0;i<4;i++){
    const f=(time*.0017+i*.25)%1;
    c.fillStyle='rgba(219,202,171,'+(.23*(1-f))+')';c.beginPath();c.arc(-length*.4-30*f,side*(width*.33+7*f),4+10*f,0,TAU);c.fill()
   }
   if(p.jet){const tone=SHOP_ITEMS.trail[k.trail||0].tone;c.fillStyle=tone;c.beginPath();c.ellipse(-length*.56,side*12,14,3,0,0,TAU);c.fill()}
  }
  c.drawImage(hull,-length*.5,-width*.5,length,width);
  for(const side of [-1,1]){
   c.fillStyle=rim;c.fillRect(-20,side*width*.35-1.4,22,2.8);
   if(speed>1){c.fillStyle='#edeae54d';for(let x=-30+(p.track||0)%6;x<26;x+=6)c.fillRect(x,side*width*.43-2,1.8,4)}
  }
 });
 plane(c,v,12,()=>{
  c.translate(p.x,p.y);c.rotate(p.aim||0);c.translate(-(p.recoil||0)*5,0);
  c.fillStyle='#0a101984';c.beginPath();c.ellipse(-2,3,24,16,0,0,TAU);c.fill();
  if(model===2||k.gun===2){
   for(const y of [-6,2])c.drawImage(gun,gun.width*.58,0,gun.width*.42,gun.height,25,y-15,36,31)
  }
  c.drawImage(gun,-23,-17,86,34);
  c.fillStyle=rim;c.fillRect(46,-2,4,4);
  if(k.mark&&typeof Path2D!=='undefined'){c.scale(.57,.57);let path=insigniaPaths.get(k.mark);if(!path){path=new Path2D(MARKS[k.mark]);insigniaPaths.set(k.mark,path)}c.fill(path,'evenodd')}
 });
 if(p.shield>0||p.safe){const q=projectTankPoint(v,p.x,p.y,9);c.save();c.strokeStyle='#a1e5ffc2';c.lineWidth=1.7;c.beginPath();c.ellipse(q.x,q.y,48*v.scale,41*v.scale,0,0,TAU);c.stroke();c.restore()}
}
import {PAINTS,MARKS,SKINS} from './royale.js?v=33.59.41-iron1';
const insigniaPaths=new Map();
// Paint is the chassis color; each unlocked skin changes the visual upper
// armor materials only. No collision, power or simulation stats are affected.
const skinFinish=[null,
 {body:'#204150',panel:'#155b64',trim:'#68e6ff'},
 {body:'#532326',panel:'#a34925',trim:'#ffa33a'},
 {body:'#9db5c8',panel:'#dbe9f2',trim:'#e3f4ff'},
 {body:'#393052',panel:'#5a4380',trim:'#d19aff'},
 {body:'#78542c',panel:'#c18e44',trim:'#ffd472'},
 {body:'#083748',panel:'#13837f',trim:'#57ffe8'}, {body:'#941731',panel:'#fc454d',trim:'#fff0e0'},
 {body:'#372059',panel:'#8050c8',trim:'#f597ff'}, {body:'#131821',panel:'#705733',trim:'#ffd78a'}
];
const finishes=new Map();
function finishColor(p,paint){
 const skin=p.kit?.skin||0,f=skinFinish[skin];if(!f)return paint;
 const key=skin+':'+paint;
 if(!finishes.has(key)){const a=parseInt(paint.slice(1),16),b=parseInt(f.body.slice(1),16);finishes.set(key,'#'+[16,8,0].map(n=>Math.round(((a>>n)&255)*.3+((b>>n)&255)*.7).toString(16).padStart(2,'0')).join(''));}
 return finishes.get(key);
}
function decals(c,v,p,x,y,a,z,w,h,time){
 const skin=p.kit?.skin||0;if(!skin)return;
 const accent=SKINS[skin]?.accent||'#d9fffc';
 plane(c,v,z,()=>{c.save();c.translate(x,y);c.rotate(a);
  c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();
  c.strokeStyle=accent;c.fillStyle=accent;c.lineWidth=1.8;
  if(skin===1){for(const side of [-1,1]){c.beginPath();c.moveTo(-w*.46,side*h*.34);c.lineTo(w*.12,side*h*.34);c.lineTo(w*.44,side*h*.17);c.stroke();}}
  else if(skin===2){for(const side of [-1,1]){c.beginPath();c.moveTo(-w*.46,side*h*.28);c.lineTo(-w*.12,side*h*.12);c.lineTo(w*.02,side*h*.38);c.lineTo(w*.39,side*h*.08);c.stroke();}}
  else if(skin===3){c.globalAlpha=.53;for(let i=0;i<4;i++){path(c,[[i*w*.31-w*.6,-h*.46],[i*w*.31-w*.38,-h*.1],[i*w*.31-w*.51,h*.44],[i*w*.31-w*.7,h*.22]]);c.fill();}}
  else if(skin===4){for(let i=-1;i<=1;i++){const xx=i*w*.3;c.beginPath();c.moveTo(xx,-h*.42);c.lineTo(xx+w*.14,0);c.lineTo(xx,h*.42);c.lineTo(xx-w*.14,0);c.closePath();c.stroke();}}
  else{c.strokeRect(-w*.46,-h*.4,w*.92,h*.8);for(const side of [-1,1]){c.beginPath();c.moveTo(-w*.33,side*h*.23);c.lineTo(-w*.22,side*h*.08);c.lineTo(-w*.11,side*h*.23);c.stroke();}}
  c.restore();
 });
}
function armor(c,v,p,a,color,time){
 const heavy=p.kit.model===1, f=skinFinish[p.kit.skin||0];
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){
   const [x,y]=local(p.x,p.y,a,(i-1)*22,side*26);
   box(c,v,x,y,21,heavy?17:12,17,heavy?15:9,i===1?'#344356':f?.panel||color,a,3);
   if(edges&&v.scale>1.15){
     const z=heavy?32:26;
     plane(c,v,z+.6,()=>{
       c.translate(x,y);c.rotate(a);
       const shine=c.createLinearGradient(-10,-3,10,3);
       shine.addColorStop(0,'#dadfff4d');shine.addColorStop(.4,'#efffff15');shine.addColorStop(1,'#111d353d');
       c.fillStyle=shine;c.fillRect(-9,-5,18,10);
       c.fillStyle='#153342';
       for(const u of [-7,7]){c.beginPath();c.arc(u,-side*2.6,.85,0,TAU);c.fill();}
       if(i===1)for(let j=-4;j<5;j+=2)c.fillRect(j,-3,1,5);
     });
   }
   const [u,w]=local(x,y,a,0,side*4);
   box(c,v,u,w,16,1.6,heavy?32:26,1,f?.trim||'#c7e0f0',a);
  }
  const [x,y]=local(p.x,p.y,a,-32,side*14);
  box(c,v,x,y,10,9,25,10,'#152431',a,2);
  const [u,w]=local(x,y,a,-3,0);
  box(c,v,u,w,3,7,35,1,p.firing?'#ffe084':'#6affee',a);
  if(p.jet){
   const len=40+10*Math.sin(time*.05+side);
   plane(c,v,24,()=>{c.save();c.translate(u,w);c.rotate(a);
    const trail=c.createLinearGradient(0,0,-len,0);
    trail.addColorStop(0,'#fff');trail.addColorStop(.28,'#55fbff');trail.addColorStop(1,'#5296ff00');
    c.fillStyle=trail;path(c,[[0,-5],[-len,0],[0,5]]);c.fill();c.restore();});
   halo(c,projectTankPoint(v,u,w,25),21*v.scale,'#48edfcb0');
  }
 }
}
// A sculpted fictional vehicle model. All coordinates are art-space only;
// no move, hitbox, health, collision or simulation properties are modified.
const MK_COLORS=['#354351','#8b7656','#69647c','#825858','#a3b0ba','#aa8b54'];
const ARMOR_MATERIALS=[
 ['#27343f','#657b91','#419dff'],
 ['#26373f','#435c65','#73c2d2'],
 ['#372d32','#70504a','#c78455'],
 ['#8c9ba7','#c6d0d7','#e0e7ed'],
 ['#383640','#615974','#a79cc1'],
 ['#4e4236','#9b8058','#d9b478'],
 ['#083748','#13837f','#57ffe8'],['#941731','#fc454d','#fff0e0'],
 ['#38205c','#7448ab','#ed99ff'],['#141724','#564433','#ffc254'],...liveries.slice(10)];
const matMix=(a,b,k)=>'#'+[16,8,0].map(s=>Math.round(((parseInt(a.slice(1),16)>>s)&255)*(1-k)+((parseInt(b.slice(1),16)>>s)&255)*k).toString(16).padStart(2,'0')).join('');
function sculptedVehicle(c,v,p,paint,time){
 const body=p.body||0,aim=p.aim||0,model=p.kit?.model||0,skin=p.kit?.skin||0,high=v.scale>1.05;
 const [base,tint,skinTrim]=ARMOR_MATERIALS[skin]||ARMOR_MATERIALS[0],trim=p.kit?(skin?skinTrim:matMix('#bec5cb',PAINTS[p.kit.paint||0],.55)):matMix('#bec5cb',paint,.68),custom=p.kit?MK_COLORS[p.kit.paint||0]:matMix('#53616a',paint,.55),armor=matMix(base,custom,skin===0?.72:.27),panel=matMix(tint,custom,.32),dark='#202830',steel='#626f77',rubber='#1d2329';
 const faces=[],light=[-.48,-.66,.57],ca=Math.cos(v.angle),sa=Math.sin(v.angle),view=[sa*(v.lift||.8),ca*(v.lift||.8),v.tilt||.6];
 const world=(x,y,z,angle=body,originX=p.x,originY=p.y)=>[originX+x*Math.cos(angle)-y*Math.sin(angle),originY+x*Math.sin(angle)+y*Math.cos(angle),z];
 const average=pts=>[0,1,2].map(i=>pts.reduce((r,q)=>r+q[i],0)/pts.length);
 function face(pts,col,center=null,metal=true){
  const q=pts[0],r=pts[1],s=pts[2],u=r.map((n,i)=>n-q[i]),k=s.map((n,i)=>n-q[i]);let n=[u[1]*k[2]-u[2]*k[1],u[2]*k[0]-u[0]*k[2],u[0]*k[1]-u[1]*k[0]],len=Math.hypot(...n);
  if(len<.001)return;n=n.map(z=>z/len);const ctr=average(pts);
  if(center&&n.reduce((t,z,i)=>t+z*(ctr[i]-center[i]),0)<0)n=n.map(z=>-z);
  if(n.reduce((t,z,i)=>t+z*view[i],0)<.001)return;
  const illum=.53+.55*Math.max(0,n.reduce((t,z,i)=>t+z*light[i],0))+.18*Math.max(0,n[2]);
  faces.push({pts,depth:ctr[0]*view[0]+ctr[1]*view[1]+ctr[2]*view[2],col:shade(col,illum),metal,normal:n});
 }
 function mesh(rings,col,angle=body,ox=p.x,oy=p.y,metal=true){
  const rs=rings.map(r=>r.map(q=>world(...q,angle,ox,oy))),ctr=average(rs.flat());const n=rs[0].length;
  face(rs[0],col,ctr,metal);face(rs.at(-1),col,ctr,metal);
  for(let j=0;j<rs.length-1;j++)for(let i=0;i<n;i++){const k=(i+1)%n;face([rs[j][i],rs[j][k],rs[j+1][k],rs[j+1][i]],col,ctr,metal);}
 }
 const outline=(w,d,b,x=0,y=0,z=0)=>[[-w+b,-d],[w-b,-d],[w,-d+b],[w,d-b],[w-b,d],[-w+b,d],[-w,d-b],[-w,-d+b]].map(([u,t])=>[u+x,t+y,z]);
 const plate=(x,y,w,d,z,h,b,col,angle=body,ox=p.x,oy=p.y)=>{const bevel=Math.min(.9,w*.25,d*.25),k=Math.min(2,h*.6);mesh([outline(w,d,Math.min(b,w,d),x,y,z),outline(w-bevel*.3,d-bevel*.3,Math.min(b,w-bevel*.3,d-bevel*.3),x,y,z+h-k),outline(w-bevel,d-bevel,Math.min(Math.max(.1,b-.3),w-bevel,d-bevel),x,y,z+h)],col,angle,ox,oy);};
 const detail=(x,y,w,d,z,h,col,angle=body,ox=p.x,oy=p.y)=>plate(x,y,w,d,z,h,Math.min(2,w/2,d/2),col,angle,ox,oy);
 const trackY=model===1?27:25,w=model===1?39:37;
 // Low slung tread silhouette and exposed road wheels; more detail in showroom.
 for(const side of [-1,1]){
  const y=side*trackY,profile=[[-w,6],[-w+6,1],[w-6,1],[w,6],[w,15],[w-7,22],[-w+7,22],[-w,15]];
  mesh([profile.map(([x,z])=>[x,y-8,z]),profile.map(([x,z])=>[x,y+8,z])],rubber);
  const visible=side*Math.cos(v.angle+body)>.03;
  if(visible&&high){for(let i=0;i<6;i++){
   const x=-29+i*11.6,outer=y+side*8.25;
   function wheel(r,z,col,offset){const n=12,ring=Array.from({length:n},(_,i)=>[x+r*Math.cos(i*TAU/n),outer+side*offset,z+r*Math.sin(i*TAU/n)]);face(ring.map(q=>world(...q)),col,[p.x,p.y,13],false);}
   wheel(5.5,10,'#12161a',0);wheel(4.65,10,'#7d898e',.15);wheel(3.3,10,'#414c53',.32);wheel(1.5,10,'#9aa3a6',.45);
  }}
  const count=high?13:6;
  for(let i=0;i<count;i++){const x=-w+5+((i*(2*w-10)/count+(p.track||0)*.2)%(2*w-10));detail(x,y,high?2:3,7.7,21,1.9,i%3===0?'#82898b':'#556168');}
  // Separate sculpted track fenders, with subdued paint inserts.
  plate(-1,y,34,8.6,23,5,5,armor);
  if(high){for(const x of [-23,-7,9,25])detail(x,y,7.2,6.4,28,1.6,panel);for(const x of [-30,30])detail(x,y,2,7,28,1.8,steel);}
 }
 // Mobile silhouettes: light scout, heavy angular body, or streamlined striker.
 const hullW=model===1?39:36,half=model===1?23:21;
 mesh([outline(hullW-4,half-2,8,0,0,12),outline(hullW,half,8,0,0,21),outline(hullW-6,half-3,7,-1,0,35)],armor);
 mesh([outline(30,18,7,0,0,34),outline(28,16,7,-2,0,37)],panel);
 // Visible plane features: layered side plates, grille, hatches, stowage and trim.
 plate(-22,0,10,13,36,2.5,3,'#303a40');
 for(let i=0;i<(high?8:3);i++)detail(-29+i*(high?2.0:5.2),0,.55,10,38,1,'#899397');
 for(const side of [-1,1]){
  plate(13,side*15.2,15,3.4,36,2,3,base);
  detail(25,side*13,4.3,2.5,37,1.3,trim);
  if(high){
    for(const x of [-26,-17,4,15,25])detail(x,side*17,1,1,38,1.4,'#b9c0bf');
    plate(-31,side*11.5,3.5,5,36,2,2,dark);
    detail(-32,side*11.5,1.5,3.5,38,1.5,'#98a1a2');
  }
 }
 // The tower is faceted, broad and wedge-shaped instead of stacked toy blocks.
 const recoil=(p.recoil||0)*4,ox=p.x-Math.cos(aim)*recoil,oy=p.y-Math.sin(aim)*recoil,tw=model===1?20:18,tl=model===1?24:21;
 const turret=(x,y,w,d,z,h,b,col)=>plate(x,y,w,d,z,h,b,col,aim,ox,oy);
 const gun=p.weapon||['shell','rapid','triple','heavy','homing','prism','nova'][p.kit?.gun||0],isTwin=gun==='triple'||model===2,heavy=gun==='heavy'||model===1;
 mesh([outline(tl-3,tw-2,7,-3,0,36),outline(tl+1,tw,9,-3,0,45),outline(tl-7,tw-4,7,-5,0,57)],armor,aim,ox,oy);
 turret(-7,0,tl-9,tw-7,57,2.5,5,panel);
 const section=(x1,x2,r1,r2,y,z,col)=>{const N=high?10:5;const ring=(x,r)=>Array.from({length:N},(_,i)=>[x,y+Math.cos(i*TAU/N)*r,z+Math.sin(i*TAU/N)*r]);mesh([ring(x1,r1),ring(x2,r2)],col,aim,ox,oy);};
 // Sleek fictional energy projector silhouettes; purely decorative.
 for(const y of isTwin?[-6.5,6.5]:[0]){
  const r=heavy?5.1:gun==='rapid'?3:3.8;
  section(14,23,r+3,r+1.6,y,47,dark);section(23,46,r,r*.84,y,47,steel);
  section(46,55,r*.84,r*1.14,y,47,armor);section(54,57,r*1.14,r*1.14,y,47,dark);
  if(high){section(30,33,r+.4,r+.4,y,47,panel);section(49,51,r*1.17,r*1.17,y,47,trim);}
  const N=high?12:6;face(Array.from({length:N},(_,i)=>world(57.2,y+Math.cos(i*TAU/N)*r*.63,47+Math.sin(i*TAU/N)*r*.63,aim,ox,oy)),p.firing?'#c8a269':'#10191d',[ox,oy,47],false);
 }
 turret(-12,4,6,5,59,2.2,3,dark);turret(-12,4,4.5,3.5,61,1,2,steel);
 turret(-9,-8,5,3,59,2.3,2,dark);
 if(high){for(const side of [-1,1]){
   turret(4,side*(tw-6),7,2.2,53,2,2,panel);
   for(const x of [-12,-5,3])turret(x,side*(tw-8),.8,.8,59.4,1.1,.3,'#c8c7bd');
 }}
 if(skin){for(const side of [-1,1]){
   turret(-4,side*9,8,1.1,59.6,.9,1,trim);detail(0,side*trackY,15,.9,30,1,trim);
   // Each collectible has its own purely cosmetic sculpted silhouette.
   if(skin===1){turret(-8,side*15,10,2.2,48,3,2,'#25343b');turret(-8,side*15,8,1,51,1,1,trim);}
   if(skin===2){for(const x of [-18,-7,6]){plate(x,side*trackY,4.6,7,29,3,2,'#3c3030');detail(x,side*trackY,1.2,5.3,32,1,trim);}}
   if(skin===3){plate(-14,side*trackY,12,8,28,4,3,'#b5c1cb');detail(-14,side*trackY,8,2.8,32,1,'#728b9e');}
   if(skin===4){mesh([[[-26,side*17,42],[-10,side*17,42],[-13,side*21,45],[-26,side*22,43]],[[-24,side*17,45],[-12,side*17,45],[-15,side*19,57],[-24,side*20,61]]],'#62576f',aim,ox,oy);}
   if(model===3){
     for(const x of [-23,-13,-3])plate(x,side*trackY,6,6,29,5,2,trim);
     turret(-14,side*11,2,2,57,15,1,steel);turret(-14,side*11,3,3,72,3,1,trim);
   }
   if(model===4){
     plate(-14,side*trackY,25,12,27,8,2,panel);detail(-14,side*trackY,10,6,36,2,'#65ffd7');
   }
   if(skin===6){for(const x of [-20,-8,4])detail(x,side*trackY,7,5,32,2,trim);turret(0,side*13,25,2,50,2,1,trim);}
   if(skin===7){turret(-3,side*6,30,3,55,2,1,'#fff1da');detail(25,side*6,16,3,35,1,'#fff1da');}
   if(skin===8){for(const x of [-16,-5,6])turret(x,side*13,4,3,53,5,1,trim);}
   if(skin===9){for(const x of [-22,-10,2,14,26])plate(x,side*trackY,9,6,28,4,1,trim);}
   if(skin===5){turret(-7,side*12,11,2.8,55,2,2,'#c4a56f');for(const x of [-18,4,22])detail(x,side*trackY,4.6,5,30,1.5,'#bda275');}
 }}
 if(p.kit?.engine){for(const side of [-1,1]){plate(-28,side*9,5,4,36,3.5,2,steel);if(high)detail(-30,side*9,2,3,40,1,trim);}}
 // Purchased additions alter only the visual silhouette.
 const accessory=p.kit?.trim||0,accessoryTone=SHOP_ITEMS.trim[accessory]?.tone||'#9ca9b1';
 if(accessory){for(const side of [-1,1]){
   if(accessory===1){plate(17,side*17,12,4,36,3,3,accessoryTone);detail(27,side*17,3,2,39,1,'#d3d5d0');}
   if(accessory===2){plate(-20,side*trackY,11,5,28,4,4,accessoryTone);turret(-13,side*13,8,3,51,3,2,'#38343f');}
   if(accessory===3){turret(-6,side*12,11,2.5,55,3,2,accessoryTone);plate(19,side*17,10,4,36,2,3,accessoryTone);}
   if(accessory===5)for(const x of [-20,-10,0,10])plate(x,side*trackY,6,7,31,3,1,accessoryTone);
   if(accessory===6){plate(18,side*trackY,21,8,29,4,2,accessoryTone);turret(0,side*13,15,3,56,2,2,accessoryTone);}
   if(accessory===4){plate(-8,side*trackY,17,5,29,2.5,3,accessoryTone);detail(-8,side*trackY,12,1,32,1,'#c4f5ff');}
 }}
 // Painter ordering with face normals gives actual 3D depth when rotated.
  if(p.jet){
  const end=world(-37,0,18),q=projectTankPoint(v,...end),trailTone=SHOP_ITEMS.trail[p.kit?.trail||0]?.tone||'#71defa';
  halo(c,q,23*v.scale,trailTone+'68');
  plane(c,v,18,()=>{c.save();c.translate(end[0],end[1]);c.rotate(body);const len=28+7*Math.sin(time*.03);const g=c.createLinearGradient(0,0,-len,0);g.addColorStop(0,'#e3f9ff');g.addColorStop(.35,trailTone+'bb');g.addColorStop(1,trailTone+'00');c.fillStyle=g;path(c,[[0,-5],[-len,0],[0,5]]);c.fill();c.restore();});
 }
 faces.sort((a,b)=>a.depth-b.depth);
 for(const f of faces){const pts=f.pts.map(q=>projectTankPoint(v,...q));let fill=f.col;
  if(high&&f.metal){const xs=pts.map(q=>q.x),ys=pts.map(q=>q.y),x=Math.min(...xs),y=Math.min(...ys),xx=Math.max(...xs),yy=Math.max(...ys);if(xx-x+yy-y>8){const g=c.createLinearGradient(x,y,xx+.1,yy+.1);g.addColorStop(0,shade(f.col,1.25));g.addColorStop(.40,f.col);g.addColorStop(1,shade(f.col,.79));fill=g;}}
  polygon(c,pts,fill,high?'#121a2465':null,.45);
 }
 if(high){
   // Side wheel faces and tread links sit on the outer plane; the engine draws them
   // last so the low-profile suspension stays readable through showroom rotations.
   const side=Math.cos(v.angle+body)>0?1:-1;
   const y=side*(trackY+8.35);
   for(let i=0;i<6;i++){
    const x=-28.7+i*11.45,N=18;
    for(const [rad,fill] of [[5.15,'#161e25'],[4.6,'#7c8589'],[3.55,'#3a464e'],[2.65,'#64747c'],[1.3,'#b5b7ae']]){
      const pts=Array.from({length:N},(_,j)=>projectTankPoint(v,...world(x+rad*Math.cos(j*TAU/N),y,10.7+rad*Math.sin(j*TAU/N))));
      polygon(c,pts,fill,'#1d2732a0',.45);
    }
    for(let j=0;j<4;j++){const theta=j*TAU/4,pt=projectTankPoint(v,...world(x+2.6*Math.cos(theta),y+.03*side,10.7+2.6*Math.sin(theta)));c.beginPath();c.arc(pt.x,pt.y,.38*v.scale,0,TAU);c.fillStyle='#c2c3bb';c.fill();}
   }
   for(const z of [2,19.5])for(let i=0;i<16;i++){const x=-32+i*4.2;line3(c,v,[world(x,y,z),world(x+.5,y,z+1.9)],'#8e9595',.55);}
   const q=world(-5,0,60,aim,ox,oy);
   plane(c,v,q[2]+.35,()=>{c.save();c.translate(q[0],q[1]);c.rotate(aim);c.scale(.55,.55);c.fillStyle=trim;const mark=MARKS[p.kit?.mark||0];if(!insigniaPaths.has(mark))insigniaPaths.set(mark,new Path2D(mark));c.fill(insigniaPaths.get(mark),'evenodd');c.restore();});
   const [ax,ay]=local(p.x,p.y,body,-29,-17);line3(c,v,[[ax,ay,36],[ax-2,ay-2,68]],'#8b969a',.7);
 }
 if(p.kit&&p.tier>1){const q=projectTankPoint(v,p.x,p.y,65);c.save();c.fillStyle='#ffd66c';for(let i=1;i<p.tier;i++)c.fillRect(q.x+(i-2)*7*v.scale,q.y,5*v.scale,2.5*v.scale);c.restore();}
 if(p.shield>0||p.safe){const q=projectTankPoint(v,p.x,p.y,25);c.save();c.strokeStyle='#a6f4ffaa';c.lineWidth=1.2;c.setLineDash([5,3]);c.beginPath();c.ellipse(q.x,q.y,47*v.scale,49*v.scale,0,0,TAU);c.stroke();c.setLineDash([]);halo(c,q,49*v.scale,'#68d7f91b');c.restore();}
}
// Fast in-match LOD: same materials, tapered silhouette and layer order in
// roughly a dozen simple projected solids. The rotating garage keeps the sculpted mesh.
function quickVehicle(c,v,p,color){
 const a=p.body||0,aim=p.aim||0,skin=p.kit?.skin||0,model=p.kit?.model||0,[base,tint,trim0]=ARMOR_MATERIALS[skin]||ARMOR_MATERIALS[0],custom=p.kit?MK_COLORS[p.kit.paint||0]:matMix('#53616a',color,.55),armor=matMix(base,custom,skin===0?.72:.27),panel=matMix(tint,custom,.32),trim=p.kit?skin?trim0:matMix('#bec5cb',PAINTS[p.kit.paint||0],.55):matMix('#bec5cb',color,.68);
 const ty=model===1?27:25;
 for(const side of [-1,1]){const [x,y]=local(p.x,p.y,a,0,side*ty);box(c,v,x,y,75,16,1,19,'#20272b',a,6);box(c,v,x,y,67,13,20,5,armor,a,4);
  plane(c,v,25.2,()=>{c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#89969a';for(let i=-29;i<30;i+=12)c.fillRect(i,-5,1.5,10);c.restore();});
 }
 box(c,v,p.x,p.y,model===1?77:71,model===1?46:42,13,17,armor,a,9);
 box(c,v,p.x,p.y,58,33,30,6,panel,a,7);
 const [rx,ry]=local(p.x,p.y,a,-22,0);box(c,v,rx,ry,17,24,35,2,'#343e43',a,3);
 const ox=p.x-Math.cos(aim)*(p.recoil||0)*4,oy=p.y-Math.sin(aim)*(p.recoil||0)*4;
 box(c,v,ox,oy,model===1?47:43,model===1?39:35,35,16,armor,aim,9);
 const [tx,ty2]=local(ox,oy,aim,-4,0);box(c,v,tx,ty2,31,25,51,4,panel,aim,5);
 const gun=p.weapon||['shell','rapid','triple','heavy','homing','prism','nova'][p.kit?.gun||0];
 for(const side of gun==='triple'||model===2?[-6,6]:[0]){const [x,y]=local(ox,oy,aim,34,side);box(c,v,x,y,41,gun==='heavy'?10:7,44,7,'#53606a',aim,2);const [mx,my]=local(ox,oy,aim,54,side);box(c,v,mx,my,7,gun==='heavy'?14:10,43,9,'#202830',aim,2);}
 plane(c,v,55.2,()=>{c.save();c.translate(tx,ty2);c.rotate(aim);c.fillStyle=trim;path(c,[[-7,-5],[8,0],[-7,5],[-3,0]]);c.fill();c.restore();});
 if(model>=3||skin>=6){
   for(const side of [-1,1]){
    const [x,y]=local(p.x,p.y,a,-12,side*ty);
    if(model===3)box(c,v,x,y,22,6,26,6,trim,a,1);
    if(model===4)box(c,v,x,y,26,12,25,9,'#36c3a0',a,3);
    if(skin>=6){const [sx,sy]=local(ox,oy,aim,0,side*11);box(c,v,sx,sy,28,3,55,1,skin===7?'#fff1da':trim,aim,1);}
   }
 }
 if(p.kit?.trim){const tone=SHOP_ITEMS.trim[p.kit.trim]?.tone||'#9ca9b1';for(const side of [-1,1]){const [x,y]=local(p.x,p.y,a,11,side*19);box(c,v,x,y,23,3,35,2,tone,a,1);}}
 if(p.jet){const [x,y]=local(p.x,p.y,a,-37,0),tone=SHOP_ITEMS.trail[p.kit?.trail||0]?.tone||'#71defa';halo(c,projectTankPoint(v,x,y,18),20*v.scale,tone+'68');line3(c,v,[[x,y,18],[x-Math.cos(a)*20,y-Math.sin(a)*20,18]],tone+'a0',3);}
 if(p.kit&&p.tier>1){const q=projectTankPoint(v,p.x,p.y,65);c.save();c.fillStyle='#ffd66c';for(let i=1;i<p.tier;i++)c.fillRect(q.x+(i-2)*7*v.scale,q.y,5*v.scale,2.5*v.scale);c.restore();}
 if(p.shield>0||p.safe){const q=projectTankPoint(v,p.x,p.y,25);c.save();c.strokeStyle='#a6f4ffaa';c.lineWidth=1.2;c.setLineDash([5,3]);c.beginPath();c.ellipse(q.x,q.y,47*v.scale,49*v.scale,0,0,TAU);c.stroke();c.restore();}
}
export function paintArmoredTank(c,v,p,color=TANK_COLORS[p.seat%4],time=0){
 if(!p.alive){box(c,v,p.x,p.y,63,47,0,15,'#252f30',p.body||0,7);box(c,v,p.x,p.y,34,30,15,13,'#3d4442',(p.body||0)+.2,5);return;}
 // Preserve team colors as a cosmetic accent for legacy rooms.
 if(v.showroom)sculptedVehicle(c,v,p,color,time);else combatVehicle(c,v,p,color,time);
}
function pickup(c,v,p,time){if(p.taken)return;const color={shield:'#8edcff',rapid:'#f0c56f',triple:'#c59cfc',repair:'#82e9a6',boost:'#6ce8f3',heavy:'#ff8d69',homing:'#ff6fb1',salvage:'#ffd359'}[p.kind]||'#fff',z=20+Math.sin(time*.003+p.x)*5,q=projectTankPoint(v,p.x,p.y,z);halo(c,q,35*v.scale,color+'38');box(c,v,p.x,p.y,29,29,z,7,'#e0d2aa',Math.PI/4,3);c.save();c.fillStyle='#173e4a';c.font=`900 ${Math.max(9,22*v.scale)}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText({shield:'◇',rapid:'ϟ',triple:'≡',repair:'+',boost:'»',heavy:'◉',homing:'➶',salvage:'▲'}[p.kind],q.x,q.y-5*v.scale);c.restore();}
function effects(c,v,fx,time,light){
  for(const e of fx){const age=(time-e.at)/1000;if(age<0)continue;
   if(e.type==='evolve'&&age<.65){const q=projectTankPoint(v,e.x,e.y,40),a=1-age/.65;halo(c,q,(35+100*age)*v.scale,'#fbd17c80');plane(c,v,24,()=>{c.globalAlpha=a;c.lineWidth=3;c.strokeStyle='#ffe39a';for(let i=0;i<2;i++){c.beginPath();c.arc(e.x,e.y,27+age*105+i*16,0,TAU);c.stroke();}});}
   if((e.type==='power'||e.type==='land')&&age<.52){
     plane(c,v,28,()=>{c.globalAlpha=1-age/.52;c.strokeStyle=e.type==='land'?'#ffd36b':['#52fff6','#a7bdff','#ff904e','#c18aff','#49ffca'][e.model];c.lineWidth=6;
       c.beginPath();c.arc(e.x,e.y,32+(e.model===0?178:e.model>=3?223:63)*Math.sqrt(age/.52),0,TAU);c.stroke();});
   }
    if(e.type==='shot'&&age<.16){const q=projectTankPoint(v,e.x+Math.cos(e.aim)*57,e.y+Math.sin(e.aim)*57,47),o=projectTankPoint(v,e.x,e.y,47),a=1-age/.16;c.save();c.globalCompositeOperation='lighter';halo(c,q,(e.weapon==='heavy'?94:68)*v.scale*a,({rapid:'#7bdffff0',triple:'#e29effcc',heavy:'#ff824dcc',homing:'#76d3f5cc',prism:'#c7b7ffcc',nova:'#55ffd0cc'})[e.weapon]||'#ffc36bbf');c.translate(q.x,q.y);c.rotate(Math.atan2(q.y-o.y,q.x-o.x));c.scale(v.scale,v.scale);polygon(c,[[0,-3],[8,-13*a],[19,-5],[40*a,0],[19,5],[8,13*a],[0,3]],'#fff0b7');polygon(c,[[0,-3],[26*a,0],[0,3]],'#fff');c.restore();}
    if(e.type==='nova'&&age<.55){plane(c,v,12,()=>{c.globalAlpha=1-age/.55;c.strokeStyle='#7bffdc';c.lineWidth=5;c.beginPath();c.arc(e.x,e.y,10+age*140,0,TAU);c.stroke();});}
    if(!['hit','kill','explosion','break','ricochet','impact','chip'].includes(e.type))continue;const big=e.type==='kill'||e.type==='explosion',wood=e.type==='break',life=big?1.65:wood?.85:.45;if(age>life)continue;const a=1-age/life,q=projectTankPoint(v,e.x,e.y,big?28:22);c.save();
    if(big){if(age<.45){const t=age/.45;halo(c,q,(55+t*80)*v.scale,'#fc9c36'+Math.round((1-t)*170).toString(16).padStart(2,'0'));c.fillStyle='#ffd578';c.beginPath();c.arc(q.x,q.y,(14+age*75)*v.scale,0,TAU);c.fill();c.strokeStyle='#ffd88d'+Math.round((1-t)*180).toString(16).padStart(2,'0');c.lineWidth=3*v.scale;c.beginPath();c.ellipse(q.x,q.y+15*v.scale,(35+t*85)*v.scale,(18+t*48)*v.scale,0,0,TAU);c.stroke();}
      for(let i=0;i<(light?3:7);i++){const theta=hash(e.id*19+i)*TAU,d=age*(20+hash(i)*18),p=projectTankPoint(v,e.x+Math.cos(theta)*d,e.y+Math.sin(theta)*d,20+age*80);c.fillStyle=`rgba(75,84,79,${a*.42})`;c.beginPath();c.arc(p.x,p.y,(12+age*17)*v.scale,0,TAU);c.fill();}}
    for(let i=0;i<(light?5:big?23:wood?14:8);i++){const theta=hash(e.id*93+i*3)*TAU,speed=45+hash(i*5+e.id)*135,z=Math.max(0,18+age*(big?150:80)-age*age*160),p=projectTankPoint(v,e.x+Math.cos(theta)*age*speed,e.y+Math.sin(theta)*age*speed,z);c.globalAlpha=a;c.fillStyle=wood?'#d6a35e':i%3?'#ffd687':'#fffbe6';c.save();c.translate(p.x,p.y);c.rotate(theta+age*i);c.fillRect(-2,-1,Math.max(1.4,(big||wood?7:11)*v.scale*a),Math.max(1.1,3*v.scale));c.restore();}c.restore();
  }
}
// 33.56.0: the tread marks (up to 460 of them) go into one path and one fill instead of two rectangles,
// a save and a restore each: the same marks for far less drawing work on a weak phone.
function treads(c,t){const co=Math.cos(t.a),si=Math.sin(t.a);for(const y0 of [-28,21]){for(let i=0;i<4;i++){const px=i===1||i===2?7:-5,py=i>1?y0+7:y0,X=t.x+px*co-py*si,Y=t.y+px*si+py*co;if(i)c.lineTo(X,Y);else c.moveTo(X,Y);}c.closePath();}}
export function drawTankScene(c,g,w,h,{time=0,view=makeTankCamera(w,h),terrain=null,fx=[],tracks=[],craters=[],localSeat=0,light=false}={}){
  edges=!light;
  const bg=c.createRadialGradient(w*.5,h*.35,0,w*.5,h*.5,Math.max(w,h)*.75);bg.addColorStop(0,'#17333f');bg.addColorStop(.7,'#071925');bg.addColorStop(1,'#050f18');c.fillStyle=bg;c.fillRect(0,0,w,h);arenaShell(c,view,terrain,g.map);
  plane(c,view,.2,()=>{if(tracks.length){c.fillStyle='#231c1749';c.beginPath();for(const t of tracks)treads(c,t);c.fill();}for(const p of craters){c.fillStyle='#070d10a0';c.beginPath();c.ellipse(p.x,p.y,43,33,.3,0,TAU);c.fill();}for(const b of g.walls)if(b.hp!==0){c.fillStyle='#090c1085';c.beginPath();c.roundRect(b.x+7,b.y+8,b.w,b.h,b.type==='barrel'?26:14);c.fill();}for(const p of g.players){c.fillStyle='#010a127d';c.beginPath();c.ellipse(p.x+10,p.y+14,45,32,p.body,0,TAU);c.fill();}if(g.zone){
   const z=g.zone;
   c.save();c.beginPath();c.rect(0,0,W,H);c.clip();c.beginPath();c.rect(0,0,W,H);
   c.moveTo(z.x+z.r,z.y);c.arc(z.x,z.y,z.r,0,TAU);c.fillStyle='#ea305147';c.fill('evenodd');
   c.beginPath();c.arc(z.x,z.y,z.r,0,TAU);c.strokeStyle='#ff395b66';c.lineWidth=17;c.stroke();
   c.strokeStyle='#ffbb9c';c.lineWidth=4;c.stroke();
   c.beginPath();c.arc(z.x,z.y,z.next,0,TAU);c.strokeStyle='#87ffdf';c.setLineDash([12,10]);c.lineWidth=2;c.stroke();c.restore();
   if(g.drop){const {x,y,at}=g.drop;
    c.strokeStyle='#ffdc80';c.lineWidth=4;c.beginPath();c.arc(x,y,26+15*(at-g.roundTime),0,TAU);c.stroke();
    line3(c,view,[[x,y,0],[x,y,140]],'#ffcd71aa',4);
    box(c,view,x,y,30,30,(at-g.roundTime)*48,25,'#eab04c',time*.002,4);
   }
  }else if(g.point){
    const p=g.point,ink=p.contested?'#ffb048':p.owner<0?'#61dafa':TANK_COLORS[p.owner];
    c.save();c.translate(p.x,p.y);c.strokeStyle=ink;c.fillStyle=ink+'35';c.lineWidth=6;
    c.beginPath();c.arc(0,0,p.r,0,TAU);c.fill();c.stroke();c.setLineDash([15,12]);c.lineDashOffset=-g.time*18;
    c.beginPath();c.arc(0,0,p.r-12,0,TAU);c.stroke();c.restore();
  }else if(!g.operation&&g.roundTime>TANKS.STORM_START){const n=Math.min(490,(g.roundTime-TANKS.STORM_START)*TANKS.STORM_RATE);c.fillStyle='#f4682840';c.fillRect(0,0,W,n);c.fillRect(0,H-n,W,n);c.fillRect(0,n,n,H-2*n);c.fillRect(W-n,n,n,H-2*n);c.strokeStyle='#f9b661';c.lineWidth=3;c.setLineDash([17,11]);c.strokeRect(n,n,W-2*n,H-2*n);c.setLineDash([]);}});
  const visible=(x,y,r)=>{const q=projectTankPoint(view,x,y,25),m=(r+75)*view.scale;return q.x>-m&&q.x<w+m&&q.y>-m&&q.y<h+m;};
  const depth=(x,y)=>x*Math.sin(view.angle)+y*Math.cos(view.angle),objects=[...g.walls.filter(b=>b.hp!==0&&visible(b.x+b.w/2,b.y+b.h/2,Math.hypot(b.w,b.h)/2)).map(b=>({d:depth(b.x+b.w/2,b.y+b.h/2),paint:()=>obstacle(c,view,b,g.map)})),...g.players.map(p=>({d:depth(p.x,p.y),paint:()=>{const q=projectTankPoint(view,p.x,p.y,36),r=view.scale*105;
 if(q.x>-r&&q.x<w+r&&q.y>-r&&q.y<h+r)paintArmoredTank(c,view,p.kit?{...p,jet:p.turbo>g.time||p.boostUntil>g.time,safe:p.safeUntil>g.time,firing:p.burst>g.time}:p,TANK_COLORS[p.seat],time);}})),...g.pickups.filter(p=>!p.taken&&visible(p.x,p.y,35)).map(p=>({d:depth(p.x,p.y),paint:()=>pickup(c,view,p,time)}))];objects.sort((a,b)=>a.d-b.d);for(const obj of objects)obj.paint();
  const self=g.players[localSeat];if(self?.alive&&g.phase==='battle'){const{x,y,aim}=self;c.save();c.setLineDash([3,6]);line3(c,view,[[x+Math.cos(aim)*64,y+Math.sin(aim)*64,44],[x+Math.cos(aim)*145,y+Math.sin(aim)*145,44]],'#b6e8d79c',2.5);c.restore();}
  for(const b of g.bullets){if(!visible(b.x,b.y,70))continue;const q=projectTankPoint(view,b.x,b.y,45),tone=({rapid:'#8ce7ff',triple:'#e29eff',heavy:'#ffad72',homing:'#76d3f5',prism:'#c8b4ff',nova:'#55ffd0'})[b.weapon]||'#ffe2a0';c.save();c.globalCompositeOperation='lighter';if(!light)halo(c,q,24*view.scale,tone+'3f');const kind=b.weapon;line3(c,view,[[b.x-b.vx*(kind==='heavy'? .075:.045),b.y-b.vy*(kind==='heavy'?.075:.045),45],[b.x,b.y,45]],tone,kind==='heavy'?9:kind==='rapid'?3:6);
 const r=Math.max(2.3,(kind==='nova'?9:kind==='heavy'?6:4)*view.scale);c.translate(q.x,q.y);c.rotate(time*.005);c.fillStyle=kind==='nova'?'#afffe0':'#fff9e3';c.strokeStyle=tone;c.lineWidth=Math.max(1,2*view.scale);
 if(kind==='prism'){polygon(c,[[0,-r*1.9],[r,0],[0,r*1.9],[-r,0]],tone);c.stroke();}
 else if(kind==='nova'||kind==='homing'){c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();c.beginPath();c.arc(0,0,r*.55,0,TAU);c.fill();}
 else if(kind==='triple'){polygon(c,[[r*1.5,0],[-r,-r],[-r,r]],tone);}
 else{c.beginPath();c.ellipse(0,0,r*(kind==='rapid'?1.8:1),r*.65,0,0,TAU);c.fill();}c.restore();}effects(c,view,fx,time,light);
  // 33.10.4: a real health bar over every tank — long, coloured by what is left, the shield in blue over it
  const lifeColor=f=>f>.6?'#45e07a':f>.3?'#ffcf4a':'#ff5a4a',onScreen=[];
  for(const p of g.players){if(!p.alive)continue;const q=projectTankPoint(view,p.x,p.y,87);if(q.x<0||q.x>w||q.y<0||q.y>h)continue;const mine=p.seat===localSeat,x=clamp(q.x,40,w-40),y=clamp(q.y,16,h-20),size=Math.max(mine?54:46,(mine?84:72)*view.scale),bh=mine?8:7,f=clamp(p.hp/(p.maxHp||TANKS.HP),0,1),sf=clamp((p.shield||0)/TANKS.SHIELD,0,1);onScreen.push({seat:p.seat,x,y});c.save();
    c.font=`800 ${Math.max(10,12.5*view.scale)}px system-ui,sans-serif`;c.textAlign='center';c.textBaseline='bottom';c.lineWidth=3.5;c.strokeStyle='#051b25';const label=mine?'أنت':p.name;c.strokeText(label,x,y-bh-4);c.fillStyle=mine?'#ffffff':'#f3f3dc';c.fillText(label,x,y-bh-4);
    c.fillStyle='#04121acc';c.beginPath();c.roundRect(x-size/2-2,y-bh-1,size+4,bh+4,4);c.fill();c.fillStyle=TANK_COLORS[p.seat];c.fillRect(x-size/2-2,y-bh-1,3,bh+4);
    c.fillStyle='#ffffff1a';c.fillRect(x-size/2,y-bh+1,size,bh);c.fillStyle=lifeColor(f);c.fillRect(x-size/2,y-bh+1,size*f,bh);c.fillStyle='#ffffff40';c.fillRect(x-size/2,y-bh+1,size*f,Math.max(1,bh*.35));
    c.fillStyle='#04121a99';for(let k=1;k<5;k++)c.fillRect(x-size/2+size*k/5-.5,y-bh+1,1,bh);
    if(sf>0){c.fillStyle='#7fd8ff';c.fillRect(x-size/2,y+1,size*sf,2.5);}
    if(mine){c.font=`900 ${Math.max(9,10*view.scale)}px system-ui,sans-serif`;c.textBaseline='top';c.lineWidth=3;c.strokeText(String(Math.ceil(p.hp)),x+size/2+12,y-bh-1);c.fillStyle=lifeColor(f);c.fillText(String(Math.ceil(p.hp)),x+size/2+12,y-bh-1);}
    c.restore();}
  // 33.10.4: an enemy off the screen shows as an arrow on the edge, in its colour, pointing where it is
  const lead=g.players[localSeat],selfQ=lead?.alive?projectTankPoint(view,lead.x,lead.y,20):{x:w/2,y:h/2};
  if(view.zoomed)for(const p of g.players){if(!p.alive||p.seat===localSeat||((g.mode==='teams'||g.mode==='solo')&&lead&&p.team===lead.team))continue;const q=projectTankPoint(view,p.x,p.y,20);if(q.x>=8&&q.x<=w-8&&q.y>=8&&q.y<=h-8)continue;const a=Math.atan2(q.y-selfQ.y,q.x-selfQ.x),m=22,ex=clamp(selfQ.x+Math.cos(a)*9999,m,w-m),ey0=selfQ.y+Math.sin(a)*Math.abs((ex-selfQ.x)/(Math.cos(a)||1e-6)),ey=clamp(ey0,m,h-m),ex2=Math.abs(ey0-ey)>.5?clamp(selfQ.x+Math.cos(a)*Math.abs((ey-selfQ.y)/(Math.sin(a)||1e-6)),m,w-m):ex;c.save();c.translate(ex2,ey);c.rotate(a);c.globalAlpha=.92;c.fillStyle=TANK_COLORS[p.seat];c.strokeStyle='#04121a';c.lineWidth=2.5;c.beginPath();c.moveTo(12,0);c.lineTo(-7,-9);c.lineTo(-3,0);c.lineTo(-7,9);c.closePath();c.stroke();c.fill();c.restore();}
  // A floating waypoint follows the projection when the camera clips the hill.
  if(g.point&&lead?.alive&&view.zoomed){
    const q=projectTankPoint(view,g.point.x,g.point.y,18);
    const x=clamp(q.x,34,w-34),y=clamp(q.y,56,h-78),out=q.x!==x||q.y!==y;
    const ink=g.point.contested?'#ffc35d':g.point.owner===localSeat?'#56ffbd':'#66ecff';
    c.save();c.translate(x,y);
    if(out){
      c.rotate(Math.atan2(q.y-y,q.x-x));
      polygon(c,[[23,0],[12,-7],[12,7]],ink,'#142836');
    }
    c.rotate(Math.PI/4);c.fillStyle='#091b32ee';c.strokeStyle=ink;c.lineWidth=2;
    c.fillRect(-9,-9,18,18);c.strokeRect(-9,-9,18,18);
    c.fillStyle=ink;c.fillRect(-4,-4,8,8);c.restore();
  }
  // the map of the arena sits in the corner farthest from your tank, and fades when a tank is under it
  if(view.zoomed){
    const rw=Math.min(84,w*.2),rh=rw*H/W,right=selfQ.x<w/2,mx=right?w-rw-10:10,my=12,under=onScreen.some(o=>o.x>mx-14&&o.x<mx+rw+14&&o.y>my-14&&o.y<my+rh+30);c.save();c.globalAlpha=under?.28:.82;c.fillStyle='#06141de0';c.beginPath();c.roundRect(mx-4,my-4,rw+8,rh+8,7);c.fill();c.strokeStyle='#b8c9b55c';c.lineWidth=1;c.stroke();
    c.save();c.beginPath();c.rect(mx,my,rw,rh);c.clip();for(const b of g.walls)if(b.hp!==0){c.fillStyle=b.type==='stone'?'#5c7b80':'#927a52';c.fillRect(mx+b.x/W*rw,my+b.y/H*rh,Math.max(2,b.w/W*rw),Math.max(2,b.h/H*rh));}
    if(g.point){c.beginPath();c.arc(mx+g.point.x/W*rw,my+g.point.y/H*rh,g.point.r*rw/W,0,TAU);c.strokeStyle=g.point.contested?'#ffbb62':'#61fff5';c.lineWidth=2;c.stroke();}
    if(g.zone){
     c.beginPath();c.arc(mx+g.zone.x/W*rw,my+g.zone.y/H*rh,g.zone.r*rw/W,0,TAU);c.strokeStyle='#ff8876';c.lineWidth=1.4;c.stroke();
     c.beginPath();c.arc(mx+g.zone.x/W*rw,my+g.zone.y/H*rh,g.zone.next*rw/W,0,TAU);c.strokeStyle='#85efca';c.lineWidth=.8;c.stroke();
     if(g.drop){c.fillStyle='#ffe298';c.fillRect(mx+g.drop.x/W*rw-3,my+g.drop.y/H*rh-3,6,6);}
    }
    for(const p of g.pickups)if(!p.taken){c.fillStyle='#e7d69a';c.fillRect(mx+p.x/W*rw-1.5,my+p.y/H*rh-1.5,3,3);}
    for(const p of g.players)if(p.alive){c.beginPath();c.arc(mx+p.x/W*rw,my+p.y/H*rh,p.seat===localSeat?3.8:2.6,0,TAU);c.fillStyle=TANK_COLORS[p.seat];c.fill();if(p.seat===localSeat){c.strokeStyle='#fff';c.lineWidth=1.2;c.stroke();}}
    c.restore();c.restore();
  }
  for(const e of fx){const t=(time-e.at)/800;if(e.type!=='hit'||!e.damage||t<0||t>1)continue;const q=projectTankPoint(view,e.x,e.y,75+40*t),x=clamp(q.x+Math.max(18,30*view.scale),16,w-16);c.save();c.globalAlpha=1-t;c.font='900 15px system-ui,sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#2c1d22';c.strokeText('−'+e.damage,x,q.y);c.fillStyle='#ffdf9c';c.fillText('−'+e.damage,x,q.y);c.restore();}
}
