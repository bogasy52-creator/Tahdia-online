/* Articulated hero actors, linked to authoritative board cell targets.
   No photograph, full-screen cut-in, solid scrim, or input-blocking overlay. */
const ROOT='/assets/jewels-heroes/';
const poses=['idle','charge','cast','win'];
const guardians=new Set(['dragon','wolf','falcon','tiger','phoenix']);
export const heroSprite=(id,pose='idle')=>ROOT+id+(guardians.has(id)?'':'-'+pose)+'.webp';
const heroes=['phantom','titan','shadow','volt'];
// One choreography per ability, not a shared projectile recolored four ways.
export const HERO_TIMINGS=Object.freeze({
 phantom:{wind:226,impact:536,end:982},titan:{wind:283,impact:638,end:1120},
 shadow:{wind:245,impact:565,end:996},volt:{wind:186,impact:477,end:909}
});
// Single-texture skeletal deformation. No switching photos, no interpolated
// image atlas, no bounce/rewind between waves. The texture is the original
// charge artwork; the mesh is continuously skinned to articulated bones.
const loaded=new Map(),SIZE=224;
export const HERO_RIGS=Object.freeze({
 phantom:{pelvis:[103,241],neck:[103,151],head:[118,83],left:[[63,170],[32,187],[35,135],[40,108]],right:[[145,163],[157,192],[181,219],[216,205]],r:[47,58,24,20,16]},
 titan:{pelvis:[158,239],neck:[140,116],head:[159,77],left:[[64,110],[34,172],[85,196],[111,174]],right:[[191,145],[224,183],[222,226],[228,199]],r:[63,49,38,30,24]},
 shadow:{pelvis:[150,244],neck:[135,117],head:[150,59],left:[[104,123],[47,134],[55,77],[60,43]],right:[[192,147],[198,203],[216,218],[224,189]],r:[45,58,29,22,18]},
 volt:{pelvis:[155,237],neck:[152,151],head:[143,78],left:[[99,146],[48,158],[46,120],[44,90]],right:[[185,155],[206,210],[214,199],[223,184]],r:[44,55,24,21,18]}
});
const ZERO=Object.freeze([0,0,0,0,0,0,0,0]);
const pose=(body,head,lu,lf,lh,ru,rf,rh)=>[body,head,lu,lf,lh,ru,rf,rh];
// A different gesture for every actual mechanic, including its continuation.
export const HERO_GESTURES=Object.freeze({
 phantom:{rest:pose(0,-.02,.13,-.28,.03,.04,.12,0),prep:pose(-.035,-.07,.03,-.13,0,.04,.04,-.03),collect:pose(.045,.075,-.35,.62,.35,-.45,-.32,.25),collectNext:pose(.016,-.07,.68,.72,.32,.64,-.72,-.35),ready:pose(-.02,.05,-.16,.12,0,-.04,.02,.03),win:pose(-.015,-.09,-.13,.18,-.06,.05,.08,0)},
 titan:{rest:pose(0,.02,.08,-.13,0,-.10,.12,0),prep:pose(-.038,-.045,.16,-.25,.05,-.18,.18,-.04),drop:pose(-.025,-.075,-.72,-.67,.20,-.68,.61,-.35),detonate:pose(.065,.055,-.10,.66,.20,.26,-.04,.35),ready:pose(-.025,.01,-.14,-.14,.02,.11,.09,.01),win:pose(-.025,-.06,-.14,-.10,.02,.12,.13,-.03)},
 shadow:{rest:pose(0,.015,-.13,.21,.02,.02,-.04,.015),prep:pose(-.03,-.045,-.1,.10,-.02,.04,-.04,0),convert:pose(.038,.06,-.67,-.08,.22,.08,-.34,-.04),convertNext:pose(-.016,-.09,-.36,.64,.35,.51,-.65,.20),ready:pose(-.016,.025,.12,-.08,.08,.02,-.02,0),win:pose(-.025,-.08,.10,-.06,-.06,.1,-.02,.02)},
 volt:{rest:pose(0,-.018,.11,-.14,0,-.02,.14,0),prep:pose(-.03,.04,-.08,-.10,.02,-.04,.08,0),relay:pose(.04,-.055,-.65,-.23,.02,-.19,-.25,-.20),ready:pose(-.025,.08,-.11,.09,-.07,.14,-.08,.03),win:pose(.014,-.08,.10,-.17,.05,-.12,-.13,.08)}
});
export function heroTargetsForMotion(id,mechanic,stage,kind='strike'){
 const g=HERO_GESTURES[id]||HERO_GESTURES.phantom;
 if(kind==='charged')return g.ready.slice();
 if(kind==='victory'||kind==='celebrate')return g.win.slice();
 if(kind==='intro'||kind==='combo'){
   const point=kind==='combo'?g.win:g.ready;
   const amount=kind==='combo'?.58:.77;
   const aim=g.rest.map((angle,i)=>angle+(point[i]-angle)*amount);
   aim[1]+=kind==='intro'?-.054:.055;
   return aim;
 }
 return (g[mechanic+(stage>1?'Next':'')]||g[mechanic]||g.collect||g.drop||g.convert||g.relay||g.ready).slice();
}
export function stepHeroPose(current,filtered,target,dt){
 // Two cascaded exponential filters; monotone step response, smooth
 // velocity, no spring overshoot, no reset on a changed target.
 const a=1-Math.exp(-Math.max(0,Math.min(60,dt))/56);
 return {filtered:filtered.map((x,i)=>x+(target[i]-x)*a),current:current.map((x,i)=>x+(filtered[i]-x)*a)};
}
export function preloadHeroMotion(id){
 if(!heroes.includes(id)||loaded.has(id)||typeof Image!=='function')return;
 const img=new Image();img.decoding='async';img.src=heroSprite(id,'charge');loaded.set(id,img);
}
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=t=>1-Math.pow(1-t,3);
const lerp=(a,b,t)=>a+(b-a)*t;
function bezier(a,c,b,t){const q=1-t;return {x:q*q*a.x+2*q*t*c.x+t*t*b.x,y:q*q*a.y+2*q*t*c.y+t*t*b.y};}
const ident=[1,0,0,1,0,0];
function around(p,a){const c=Math.cos(a),s=Math.sin(a);return[c,s,-s,c,p[0]-c*p[0]+s*p[1],p[1]-s*p[0]-c*p[1]];}
function mul(a,b){return[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];}
function distance(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);}
export function heroMatrices(id,v){
 const r=HERO_RIGS[id]||HERO_RIGS.phantom,root=around(r.pelvis,v[0]),head=mul(root,around(r.neck,v[1]));
 const l=mul(root,around(r.left[0],v[2])),lf=mul(l,around(r.left[1],v[3])),lh=mul(lf,around(r.left[2],v[4]));
 const rr=mul(root,around(r.right[0],v[5])),rf=mul(rr,around(r.right[1],v[6])),rh=mul(rf,around(r.right[2],v[7]));
 return[root,head,l,lf,lh,rr,rf,rh,ident];
}
export function createHeroMesh(id,grid=16){
 const r=HERO_RIGS[id]||HERO_RIGS.phantom,points=[],weights=[],triangles=[];
 const segments=[[r.pelvis,r.neck,r.r[0],1.45],[r.neck,r.head,r.r[1],1.65],...[r.left,r.right].flatMap(arm=>[[arm[0],arm[1],r.r[2],2.3],[arm[1],arm[2],r.r[3],3.1],[arm[2],arm[3],r.r[4],4.0]])];
 for(let y=0;y<=grid;y++)for(let x=0;x<=grid;x++){
  const px=x*256/grid,py=y*256/grid;points.push(px,py);
  const raw=segments.map(([a,b,rad,strength],i)=>{
   const d=distance(px,py,a,b),headBias=i===1&&py<r.neck[1]-20?1.8:1;
   return strength*headBias*Math.exp(-1.7*(d/rad)**2);
  });
  // A small static anchor outside the opaque body, especially along
  // the lower edge: the waist is planted and movement stays in frame.
  raw.push(.02+Math.max(0,(py-239)/17)*.55);
  const sum=raw.reduce((a,b)=>a+b,0);weights.push(raw.map(w=>w/sum));
 }
 for(let y=0;y<grid;y++)for(let x=0;x<grid;x++){const a=y*(grid+1)+x,b=a+1,c=a+grid+1,d=c+1;triangles.push(a,b,d,a,d,c);}
 return {points:new Float32Array(points),weights,triangles:new Uint16Array(triangles),grid};
}
export function skinHeroMesh(mesh,id,v){
 const matrices=heroMatrices(id,v),out=new Float32Array(mesh.points.length);
 for(let i=0;i<mesh.weights.length;i++){const x=mesh.points[i*2],y=mesh.points[i*2+1],w=mesh.weights[i];let xx=0,yy=0;
  for(let k=0;k<w.length;k++){const m=matrices[k];xx+=w[k]*(m[0]*x+m[2]*y+m[4]);yy+=w[k]*(m[1]*x+m[3]*y+m[5]);}
  out[i*2]=xx;out[i*2+1]=yy;
 }return out;
}
function webglRig(layer,texture,mesh){
 let gl;try{gl=layer.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,depth:false,stencil:false,preserveDrawingBuffer:true});}catch{}
 if(!gl)return null;
 try{
  const shader=(type,src)=>{const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error('mesh shader');return sh;};
  const vs=shader(gl.VERTEX_SHADER,'attribute vec2 aPosition;attribute vec2 aUV;varying vec2 uv;void main(){uv=aUV;gl_Position=vec4(aPosition.x/128.0-1.0,1.0-aPosition.y/128.0,0.0,1.0);}');
  const fs=shader(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D tex;varying vec2 uv;void main(){gl_FragColor=texture2D(tex,uv);}');
  const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('mesh program');gl.useProgram(program);
  const positions=gl.createBuffer(),uv=gl.createBuffer(),indices=gl.createBuffer(),tex=gl.createTexture();
  gl.bindBuffer(gl.ARRAY_BUFFER,uv);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(Array.from(mesh.points,x=>x/256)),gl.STATIC_DRAW);
  const aUV=gl.getAttribLocation(program,'aUV');gl.enableVertexAttribArray(aUV);gl.vertexAttribPointer(aUV,2,gl.FLOAT,false,0,0);
  const aPos=gl.getAttribLocation(program,'aPosition');gl.bindBuffer(gl.ARRAY_BUFFER,positions);gl.enableVertexAttribArray(aPos);gl.vertexAttribPointer(aPos,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.triangles,gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.viewport(0,0,layer.width,layer.height);gl.clearColor(0,0,0,0);
  return{kind:'gpu',draw(points){if(gl.isContextLost())return false;gl.clear(gl.COLOR_BUFFER_BIT);gl.bindBuffer(gl.ARRAY_BUFFER,positions);gl.bufferData(gl.ARRAY_BUFFER,points,gl.DYNAMIC_DRAW);gl.drawElements(gl.TRIANGLES,mesh.triangles.length,gl.UNSIGNED_SHORT,0);return true;},dispose(){try{gl.deleteTexture(tex);gl.deleteBuffer(positions);gl.deleteBuffer(uv);gl.deleteBuffer(indices);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);gl.getExtension('WEBGL_lose_context')?.loseContext();}catch{}}};
 }catch{return null;}
}
function canvasRig(layer,texture,mesh){
 const ctx=layer.getContext('2d',{alpha:true});if(!ctx||!ctx.drawImage)return null;
 const {points,triangles}=mesh,s=layer.width/256;
 return{kind:'cpu',draw(dest){
  ctx.clearRect(0,0,layer.width,layer.height);
  for(let k=0;k<triangles.length;k+=3){
   const i=triangles[k]*2,j=triangles[k+1]*2,l=triangles[k+2]*2;
   const x=points[i],y=points[i+1],x2=points[j],y2=points[j+1],x3=points[l],y3=points[l+1];
   const X=dest[i]*s,Y=dest[i+1]*s,X2=dest[j]*s,Y2=dest[j+1]*s,X3=dest[l]*s,Y3=dest[l+1]*s,det=(x2-x)*(y3-y)-(x3-x)*(y2-y);
   if(Math.abs(det)<1e-6)continue;
   const a=((X2-X)*(y3-y)-(X3-X)*(y2-y))/det,b=((Y2-Y)*(y3-y)-(Y3-Y)*(y2-y))/det,c=((X3-X)*(x2-x)-(X2-X)*(x3-x))/det,d=((Y3-Y)*(x2-x)-(Y2-Y)*(x3-x))/det;
   // Slightly expand the clipping triangles to avoid hairline seams.
   const cx=(X+X2+X3)/3,cy=(Y+Y2+Y3)/3;ctx.save();ctx.beginPath();for(const [n,[u,v]] of [[X,Y],[X2,Y2],[X3,Y3]].entries()){const len=Math.hypot(u-cx,v-cy)||1,px=u+(u-cx)/len*.45,py=v+(v-cy)/len*.45;if(n)ctx.lineTo(px,py);else ctx.moveTo(px,py);}ctx.closePath();ctx.clip();ctx.setTransform(a,b,c,d,X-a*x-c*y,Y-b*x-d*y);ctx.drawImage(texture,0,0,256,256);ctx.restore();
  }return true;
 },dispose(){}};
}
export function createHeroMotion({board,geometry,drawGem=()=>{},lowMotion=()=>false}){
 const actors=new Map(),fallbackActors=new Set(),pending=new WeakSet();let fx=null,raf=0,leadTimer=0,releaseLead=null,layer=null;
 const canvas=()=>{if(!layer){layer=document.createElement('canvas');layer.id='jwHeroTrail';layer.setAttribute('aria-hidden','true');layer.style.pointerEvents='none';document.body.append(layer);}return layer;};
 function stopFx(){if(raf&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(raf);raf=0;fx=null;if(layer){layer.hidden=true;const ctx=layer.getContext('2d');ctx&&ctx.clearRect(0,0,layer.width,layer.height);}clearTimeout(leadTimer);leadTimer=0;if(releaseLead){releaseLead();releaseLead=null;}}
 function stopActor(el){if(el._flare)cancelAnimationFrame(el._flare);el._flare=0;el._reaction?.cancel();el._reaction=null;fallbackActors.delete(el);const rec=actors.get(el);if(rec){if(rec.raf)globalThis.cancelAnimationFrame?.(rec.raf);clearTimeout(rec.timer);rec.rig?.dispose();actors.delete(el);}if(el?.isConnected){el.querySelector('.jw-rig-canvas')?.remove?.();el.classList.remove('jw-rigged','jw-rig-idle','jw-hero-prep','jw-hero-cast','jw-hero-victory','jw-hero-enter','jw-hero-awaken');el.dataset.pose='idle';const img=el.querySelector('.jw-hero-sprite');if(img){img.src=heroSprite(el.dataset.hero,'charge');img.dataset.pose='idle';}}}
 function cancel(){stopFx();for(const el of [...actors.keys(),...fallbackActors])stopActor(el);fallbackActors.clear();}
 function meta(el,name){el.dataset.pose=name;const img=el.querySelector('.jw-hero-sprite');if(img)img.dataset.pose=name;}
 function ensureActor(el){
  if(!el?.isConnected||lowMotion()||document.hidden)return null;
  const cached=actors.get(el);if(cached)return cached;
  preloadHeroMotion(el.dataset.hero);const texture=loaded.get(el.dataset.hero);if(!texture?.complete||!texture.naturalWidth||!el.appendChild||!el.getBoundingClientRect?.().width){
    if(texture&&!texture.complete&&!pending.has(el)&&texture.addEventListener){pending.add(el);texture.addEventListener('load',()=>{pending.delete(el);idle(el);},{once:true});}
    return null;
  }
  let layer=document.createElement('canvas');layer.className='jw-rig-canvas';layer.width=layer.height=SIZE;layer.setAttribute('aria-hidden','true');
  let mesh=createHeroMesh(el.dataset.hero,16),rig=webglRig(layer,texture,mesh);
  if(!rig){layer=document.createElement('canvas');layer.className='jw-rig-canvas';layer.width=layer.height=SIZE;layer.setAttribute('aria-hidden','true');mesh=createHeroMesh(el.dataset.hero,8);rig=canvasRig(layer,texture,mesh);}
  if(!rig)return null;
  el.appendChild(layer);el.classList.add('jw-rigged');layer.dataset.renderer=rig.kind;
  const rest=(HERO_GESTURES[el.dataset.hero]||HERO_GESTURES.phantom).rest.slice();
  const rec={layer,rig,mesh,rest,current:rest.slice(),filtered:rest.slice(),target:rest.slice(),start:performance.now(),last:performance.now(),drawn:0,frame:0,raf:0,timer:0,inAbility:false,action:null};actors.set(el,rec);
  rec.points=skinHeroMesh(mesh,el.dataset.hero,rec.current);rig.draw(rec.points);layer.dataset.frame='idle';
  meta(el,'idle');
  function tick(now){
   if(actors.get(el)!==rec)return;if(!el.isConnected||lowMotion()||document.hidden){stopActor(el);return;}
   const dt=Math.max(1,now-rec.last);rec.last=now;
   if(rec.action){
    const elapsed=now-rec.action.start,timing=rec.action.timing;
    if(rec.action.kind==='strike'){
     // Stage one winds up once. Further waves go directly to their
     // continuation target and hold it until the complete board replay.
     if(elapsed>=rec.action.releaseAt&&!rec.action.released){rec.action.released=true;rec.target=rec.action.goal;meta(el,'cast');el.classList.remove('jw-hero-prep');el.classList.add('jw-hero-cast');}
    }else if(elapsed>=rec.action.duration){rec.target=rec.rest;rec.action=null;meta(el,'idle');}
   }
   const tgt=rec.target.slice(),seconds=(now-rec.start)/1000;
   if(rec.action){
     const elapsed=now-rec.action.start;
     if(rec.action.kind==='strike'){
       const {timing}=rec.action;
       // Transfer weight from shoulder to wrist, then follow through.
       const phase=clamp((elapsed-timing.wind)/(timing.impact-timing.wind));
       const reach=Math.sin(phase*Math.PI),follow=Math.sin(clamp((elapsed-timing.impact)/(timing.end-timing.impact))*Math.PI);
       const side=el.dataset.hero==='shadow'||el.dataset.hero==='volt'?1:-1;
       tgt[0]+=side*(reach*.035-follow*.022);
       tgt[1]+=reach*.045-follow*.03;
       tgt[side>0?4:7]+=.145*reach-.068*follow;
       tgt[side>0?3:6]-=.083*reach;
     }else{
       const u=clamp(elapsed/rec.action.duration),envelope=Math.sin(Math.PI*u);
       tgt[1]+=(rec.action.kind==='combo'?.09:-.055)*envelope;
       tgt[0]-=envelope*.028;
       for(let i=0;i<tgt.length;i++)tgt[i]=lerp(rec.rest[i],tgt[i],Math.min(1,envelope*1.55));
     }
   }
   // Subtle breathing and gaze only: bounded motion, no repeated action,
   // no rhythmic rebound, no scale pulsing.
   tgt[0]+=Math.sin(seconds*1.42)*.006;tgt[1]+=Math.sin(seconds*.91+.7)*.009;
   tgt[2]+=Math.sin(seconds*1.3)*.006;tgt[5]-=Math.sin(seconds*1.3)*.006;
   const step=stepHeroPose(rec.current,rec.filtered,tgt,dt);rec.current=step.current;rec.filtered=step.filtered;
   const active=rec.inAbility||rec.action||rec.current.some((x,i)=>Math.abs(x-rec.rest[i])>.026),interval=rig.kind==='gpu'?(active?16:100):(active?33:148);
   if(!active||now-rec.drawn>=interval){rec.drawn=now;rec.points=skinHeroMesh(mesh,el.dataset.hero,rec.current);const ok=rig.draw(rec.points);if(!ok){stopActor(el);return;}layer.dataset.frame=active?String(++rec.frame):'idle';}
   // No redraw loop for an idle actor hidden behind the arena portrait.
   rec.raf=active?requestAnimationFrame(tick):0;
  }
  rec.wake=()=>{if(!rec.raf){rec.last=performance.now();rec.raf=requestAnimationFrame(tick);}};
  return rec;
 }
 // A short-lived pitched orbit and falling embers above the portrait.
 // Idle portraits keep no RAF or WebGL context alive.
 function guardianFlare(el,strong=false){
   if(!el?.isConnected||lowMotion())return;
   let layer=el.querySelector('.jw-rig-canvas');
   if(!layer){
     layer=document.createElement('canvas');layer.className='jw-rig-canvas';
     layer.width=layer.height=192;layer.dataset.renderer='guardian';layer.setAttribute('aria-hidden','true');
     el.appendChild(layer);fallbackActors.add(el);
   }
   if(el._flare)cancelAnimationFrame(el._flare);
   const ctx=layer.getContext('2d'),born=performance.now(),color=el.style.getPropertyValue('--hero-color')||'#ffa627';
   if(!ctx)return;
   const frame=now=>{
     el._flare=0;ctx.clearRect(0,0,192,192);
     const t=(now-born)/(strong?910:740);
     if(!el.isConnected||lowMotion()||t>=1)return;
     const bright=Math.sin(Math.PI*t)*(strong?1:.57);
     ctx.save();ctx.translate(96,109);
     for(let k=0;k<14;k++){
       const theta=k*2.4+t*2.5,r=57+((k*17)%29)+t*12;
       const x=r*Math.cos(theta),y=52+Math.sin(theta)*19-160*t+92*t*t-((k*23)%91);
       ctx.globalAlpha=bright;ctx.fillStyle=k%3?color:'#fff4c4';
       ctx.beginPath();ctx.ellipse(x,y,1.4,3.4,theta*.3,0,2*Math.PI);ctx.fill();
     }
     ctx.rotate(-.27);ctx.scale(1,.34);ctx.lineCap='round';
     for(let k=0;k<2;k++){
       const angle=t*4.8+k*Math.PI;
       ctx.globalAlpha=bright;ctx.lineWidth=k?3:5;ctx.strokeStyle=k?'#fff0aa':color;
       ctx.beginPath();ctx.arc(0,0,89,angle,angle+1.38);ctx.stroke();
     }
     ctx.restore();el._flare=requestAnimationFrame(frame);
   };
   el._flare=requestAnimationFrame(frame);
 }
 function idle(el){
   if(guardians.has(el?.dataset.hero)){guardianFlare(el);return;}
   ensureActor(el);
 }
 function animateActor(el,kind,mechanic,stage){
  if(!el)return;
  if(guardians.has(el.dataset.hero)){
    if(lowMotion())return;
    const cast=kind==='strike',img=el.querySelector('.jw-hero-sprite');
    const facing=el.dataset.facing==='flip'?-1:1;
    const pose=cast?'cast':kind==='charged'?'charge':'win';
    guardianFlare(el,cast||kind==='victory');
    meta(el,pose);el.dataset.gesture=kind;fallbackActors.add(el);
    const prev=el._reaction;
    if(prev){prev.onfinish=null;prev.cancel();}
    const angle=kind==='setback'?7:cast?5:-5;
    const frame=(x,y,scale,rot)=>({translate:x*facing+'% '+y+'%',scale:String(scale),rotate:rot*facing+'deg'});
    const rest=frame(0,0,1,0);
    el._reaction=img?.animate?.([rest,frame(-3,-2,1.025,-angle*.48),
       frame(cast?6:kind==='setback'?-5:1,kind==='setback'?4:cast?2:-5,kind==='setback'?.955:1.067,angle),rest],
       {duration:cast?815:675,easing:'cubic-bezier(.25,.65,.36,1)'});
    if(el._reaction)el._reaction.onfinish=()=>{meta(el,'idle');el._reaction=null;};
    else meta(el,'idle');
    return;
  }
  const rec=ensureActor(el),g=HERO_GESTURES[el.dataset.hero]||HERO_GESTURES.phantom;
  if(lowMotion())return;
  if(!rec){fallbackActors.add(el);meta(el,kind==='strike'?'charge':'idle');return;}
  const timing=HERO_TIMINGS[el.dataset.hero]||HERO_TIMINGS.phantom,now=performance.now();
  if(rec.inAbility&&kind!=='strike')return;
  el.dataset.gesture=kind;rec.wake();
  if(kind==='strike'){
   const continuation=rec.inAbility&&stage>1;
   rec.inAbility=true;rec.target=continuation?heroTargetsForMotion(el.dataset.hero,mechanic,stage):g.prep.slice();
   rec.action={kind,start:now,timing,releaseAt:continuation?0:timing.wind*.82,goal:heroTargetsForMotion(el.dataset.hero,mechanic,stage)};
   // Do not restart wind-up or rewind a live actor between board waves.
   meta(el,continuation?'cast':'charge');el.classList.toggle('jw-hero-prep',!continuation);el.classList.toggle('jw-hero-cast',continuation);
   el.dataset.ability=(continuation?'continue':'begin');el.dataset.abilityStage=String(stage);
  }else if(!rec.inAbility){rec.target=heroTargetsForMotion(el.dataset.hero,mechanic,stage,kind);rec.action={kind,start:now,duration:kind==='victory'?1160:kind==='charged'?980:kind==='combo'?700:840};meta(el,kind==='charged'?'charge':'win');}
 }
 function finish(el){const rec=actors.get(el);if(!rec){if(el){meta(el,'idle');fallbackActors.delete(el);}return;}rec.inAbility=false;rec.action=null;rec.target=rec.rest.slice();meta(el,'idle');el.classList.remove('jw-hero-prep','jw-hero-cast');el.dataset.ability='finish';}
 function handPoint(el,fallback,mechanic){
  const rec=actors.get(el),r=el?.getBoundingClientRect?.(),def=HERO_RIGS[el?.dataset?.hero];
  if(!rec?.points||!r?.width||!def)return fallback;
  const hand=mechanic==='collect'?def.right:mechanic==='detonate'?def.right:def.left,point=hand[3];
  const g=rec.mesh.grid,px=clamp(point[0]/256*g,0,g-.001),py=clamp(point[1]/256*g,0,g-.001),i=Math.floor(px),j=Math.floor(py),u=px-i,v=py-j,n=g+1;
  const at=(x,y,k)=>rec.points[(y*n+x)*2+k],sample=k=>lerp(lerp(at(i,j,k),at(i+1,j,k),u),lerp(at(i,j+1,k),at(i+1,j+1,k),u),v)/256;
  const x=sample(0),y=sample(1);
  return{x:r.left+r.width*(el.dataset.facing==='flip'?1-x:x),y:r.top+r.height*y};
 }
 function cellPoint(index){
  const r=board.getBoundingClientRect(),g=geometry();return{x:r.left+(g.pad+(index%8+.5)*g.cell)*r.width/g.size,y:r.top+(g.pad+(Math.floor(index/8)+.5)*g.cell)*r.height/g.size,cell:g.cell*r.width/g.size};
 }
 function line(ctx,pts,color,width,alpha,blur=0){
  if(pts.length<2)return;ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';if(blur){ctx.shadowBlur=blur;ctx.shadowColor=color;}ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i].x,pts[i].y);ctx.stroke();ctx.restore();
 }
 function impact(ctx,b,t,id,color,cell){
  if(t<=0||t>=1)return;const radius=cell*(.26+1.05*ease(t)),alpha=1-t;
  ctx.save();ctx.lineWidth=1.6;ctx.strokeStyle=color;ctx.globalAlpha=alpha*.8;ctx.shadowColor=color;ctx.shadowBlur=8;
  if(id==='shadow'){
    ctx.translate(b.x,b.y);ctx.rotate(t*1.7);for(let k=0;k<2;k++){const r=radius*(k?.64:1);ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r,0);ctx.lineTo(0,r);ctx.lineTo(-r,0);ctx.closePath();ctx.stroke();}
  }else{
    ctx.beginPath();ctx.arc(b.x,b.y,id==='titan'?radius*1.35:radius*.75,0,Math.PI*2);ctx.stroke();
    if(id==='titan'){ctx.lineWidth=.8;ctx.beginPath();ctx.arc(b.x,b.y,radius*.83,0,Math.PI*2);ctx.stroke();}
  }
  ctx.restore();
  for(let i=0;i<(id==='titan'?14:9);i++){
   const a=i*2.39996,dist=radius*(.4+((i*7)%9)/10),x=b.x+Math.cos(a)*dist,y=b.y+Math.sin(a)*dist;
   ctx.save();ctx.translate(x,y);ctx.rotate(a+t*3);ctx.globalAlpha=alpha*.92;ctx.fillStyle=i%3?'#fff6df':color;ctx.shadowColor=color;ctx.shadowBlur=5;
   ctx.beginPath();ctx.moveTo(0,-2.8);ctx.lineTo(1.7,0);ctx.lineTo(0,2.8);ctx.lineTo(-1.7,0);ctx.closePath();ctx.fill();ctx.restore();
  }
 }
 function ring(ctx,p,r,color,alpha,width=2,ellipse=1){
  ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.shadowColor=color;ctx.shadowBlur=9;ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*ellipse,0,0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 function blade(ctx,p,angle,size,color,alpha){
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.globalAlpha=alpha;ctx.shadowBlur=12;ctx.shadowColor=color;
  const g=ctx.createLinearGradient(-size,0,size,0);g.addColorStop(0,color+'00');g.addColorStop(.65,color);g.addColorStop(1,'#fff5d8');ctx.fillStyle=g;
  ctx.beginPath();ctx.moveTo(-size,0);ctx.quadraticCurveTo(-size*.2,-size*.3,size,0);ctx.quadraticCurveTo(size*.1,size*.24,-size,0);ctx.fill();ctx.restore();
 }
 function boltLine(ctx,a,b,color,t,alpha=1){
  const d=Math.hypot(b.x-a.x,b.y-a.y),nx=-(b.y-a.y)/(d||1),ny=(b.x-a.x)/(d||1),pts=[a];
  for(let i=1;i<8;i++){const f=i/8,j=Math.sin(i*13.31+Math.floor(t/27)*2.71)*Math.min(12,d*.13)*Math.sin(f*Math.PI);pts.push({x:lerp(a.x,b.x,f)+nx*j,y:lerp(a.y,b.y,f)+ny*j});}
  pts.push(b);line(ctx,pts,color,7,alpha*.26,10);line(ctx,pts,color,2.8,alpha*.93,6);line(ctx,pts,'#f2fff4',1,alpha*.98);
 }
 function draw(now){
  if(!fx||!layer)return;raf=0;if(fx.lastDraw&&now-fx.lastDraw<24){raf=requestAnimationFrame(draw);return;}fx.lastDraw=now;const t=now-fx.started,{id,color,targets,timing,stage,mechanic}=fx,a=handPoint(fx.element,fx.a,mechanic);
  if(t>timing.end||lowMotion()||document.hidden){stopFx();return;}
  const ctx=layer.getContext('2d');if(!ctx){stopFx();return;}const dpr=Math.min(1.15,devicePixelRatio||1);
  if(layer.width!==Math.round(innerWidth*dpr)||layer.height!==Math.round(innerHeight*dpr)){layer.width=Math.round(innerWidth*dpr);layer.height=Math.round(innerHeight*dpr);}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,innerWidth,innerHeight);
  const k=clamp(t/timing.wind),u=clamp((t-timing.wind)/(timing.impact-timing.wind)),v=clamp((t-timing.impact)/(timing.end-timing.impact)),b=targets[0],c=b.cell;
  // Collection is a real pickup: the same gem art leaves each actual cell,
  // arcs into the character and disappears into a golden catch-ring.
  if(guardians.has(id)){
    const fade=1-v, reach=ease(u);
    const trace=(p,q,alpha,width)=>{
      line(ctx,[p,q],color,width,alpha*.72,7);
      line(ctx,[p,q],'#fff9da',Math.max(1,width*.21),alpha,0);
    };
    ring(ctx,a,c*(.18+.26*k),color,(1-u)*.85,2);
    if(id==='dragon'||id==='tiger'){
      const lanes=id==='dragon'?[targets.slice(0,8),targets.slice(8)]:[targets];
      for(const lane of lanes){
        if(!lane.length)continue;
        const from=lane[0],to=lane[lane.length-1];
        if(u>0)for(const d of [-1,0,1]){
          const off=d*c*.17,at=t=>({x:lerp(from.x,to.x,t),y:lerp(from.y,to.y,t)+off});
          trace(at(Math.max(0,reach-.58+v*.58)),at(reach),fade,d===0?8:3);
        }
        for(let i=0;i<lane.length;i++){
          const f=reach*lane.length-i;
          if(f>0&&f<3)ring(ctx,lane[i],c*(.1+f*.17),color,fade*(1-f/3),3);
        }
      }
    }else if(id==='falcon'){
      for(const q of targets){
        const p=bezier(a,{x:q.x,y:a.y-c},q,reach);
        ring(ctx,q,c*(.71-.34*reach+v*.6),color,fade,2);
        if(u>0&&u<1){trace({x:p.x,y:p.y-c*.44},p,1,6);blade(ctx,p,Math.PI,c*.38,color,1);}
        if(v>0)impact(ctx,q,v,id,color,c);
      }
    }else{
      const origin=targets[0];
      for(const q of targets.slice(1)){
        const point={x:lerp(origin.x,q.x,reach),y:lerp(origin.y,q.y,reach)};
        if(u>0)trace(origin,point,fade*.78,3);
        ring(ctx,q,c*(.12+.34*reach),color,fade*.8,1.6);
        if(id==='wolf')blade(ctx,point,reach*Math.PI,c*.22,color,fade);
      }
      if(id==='phoenix')drawGem(ctx,origin.x,origin.y,c*(.15+.87*reach),origin.gem?.c??4,'bomb',now);
    }
    raf=requestAnimationFrame(draw);return;
  }
  if(mechanic==='collect'){
   const mouth={x:a.x,y:a.y+4};
   const tt=clamp((t-timing.wind*.3)/(timing.impact-timing.wind*.3));
   ring(ctx,mouth,c*(.34+.12*Math.sin(tt*Math.PI)), '#ffce76',.85,2.5,.7);
   for(const [i,q] of targets.entries()){
     const local=clamp((tt-i*.035)/(1-i*.035)),bend={x:q.x+(i%2?c:-c),y:Math.min(q.y,mouth.y)-c*.75};
     const p=bezier(q,bend,mouth,ease(local));
     if(local<1){const trail=Array.from({length:7},(_,j)=>bezier(q,bend,mouth,ease(lerp(Math.max(0,local-.22),local,j/6))));line(ctx,trail,'#ffbf60',6,.34,10);line(ctx,trail,'#fff5c7',1.7,.8);drawGem(ctx,p.x,p.y,c*(1-local*.65),q.gem?.c??3,q.gem?.s??'',now);}
     else if(tt<1||v<.45)impact(ctx,mouth,clamp((tt-local+.15)*3+v),id,'#ffc46e',c*.5);
   }
   if(t>=timing.impact){ctx.save();ctx.globalAlpha=1-v;ctx.textAlign='center';ctx.font='900 '+(c*.43)+'px system-ui';ctx.fillStyle='#fff0c5';ctx.shadowColor='#c66112';ctx.shadowBlur=8;ctx.fillText('+'+targets.length,mouth.x,mouth.y-c*.35-v*c*.5);ctx.restore();}
   raf=requestAnimationFrame(draw);return;
  }
  if(mechanic==='drop'){
   // The bombs themselves enter from above, not a colored beam.
   targets.forEach((q,i)=>{const local=clamp((u-i*.09)/(1-i*.09)),top={x:a.x+(i-1)*c*.38,y:a.y+4};const bend={x:q.x+(i-1)*c*.6,y:q.y-c*3};const p=bezier(top,bend,q,local);if(t<timing.impact){ring(ctx,q,c*.43,'#f6c975',.6,2,.78);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(local*Math.PI*2+i);drawGem(ctx,0,0,c*.98,q.gem?.c??3,'bomb',now);ctx.restore();}else{ring(ctx,q,c*(.5+v),color,(1-v)*.8,2,.65);}});
   raf=requestAnimationFrame(draw);return;
  }
  if(mechanic==='convert'){
   targets.forEach((q,i)=>{const local=clamp((u-i*.045)/(1-i*.045)),r=c*(.45+.10*Math.sin(local*Math.PI));ctx.save();ctx.globalAlpha=.8;ctx.translate(q.x,q.y);ctx.rotate(local*Math.PI);ctx.strokeStyle='#d7a2ff';ctx.shadowColor='#9a5cff';ctx.shadowBlur=10;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r,0);ctx.lineTo(0,r);ctx.lineTo(-r,0);ctx.closePath();ctx.stroke();ctx.restore();if(local>.5&&t<timing.impact){ring(ctx,q,r,'#fff0ff',(local-.5)*.9,2);}});
   raf=requestAnimationFrame(draw);return;
  }
  if(mechanic==='relay'){
   const pts=[a,...targets],steps=Math.min(pts.length-1,Math.max(0,u)*(pts.length-1));
   for(let i=0;i<Math.ceil(steps);i++){const f=clamp(steps-i),prev=pts[i],next=pts[i+1];boltLine(ctx,prev,{x:lerp(prev.x,next.x,f),y:lerp(prev.y,next.y,f)},color,t,1);}
   targets.forEach((q,i)=>{if(steps>i){ring(ctx,q,c*.48,'#94ffe0',.8,2);if(t>=timing.impact)impact(ctx,q,v,'volt',color,c);}});
   raf=requestAnimationFrame(draw);return;
  }
  if(t<timing.wind){
   if(id==='phantom'){for(let i=0;i<2;i++){const angle=k*2.8+i*Math.PI;blade(ctx,{x:a.x+Math.cos(angle)*13,y:a.y+Math.sin(angle)*13},angle+1.57,9+k*10,color,k);}}
   if(id==='titan'){for(let i=0;i<3;i++)ring(ctx,{x:a.x,y:a.y+16},5+(1-k)*18+i*5,color,k*.6,1.5,.45);}
   if(id==='shadow'){for(let i=0;i<4;i++){const angle=k*4+i*Math.PI/2;blade(ctx,{x:a.x+Math.cos(angle)*15,y:a.y+Math.sin(angle)*15},angle,9,color,k*.8);}}
   if(id==='volt'){for(let i=0;i<3;i++){const angle=i*2.1+k*4;boltLine(ctx,a,{x:a.x+Math.cos(angle)*(8+k*16),y:a.y+Math.sin(angle)*(8+k*16)},color,t,k*.75);}}
  }else if(t<timing.impact){
   if(id==='phantom'){
    targets.forEach((q,i)=>{const bend={x:(a.x+q.x)/2+(i?55:-55),y:(a.y+q.y)/2-28};
     const p=bezier(a,bend,q,ease(u)),p0=bezier(a,bend,q,ease(Math.max(0,u-.10))),angle=Math.atan2(p.y-p0.y,p.x-p0.x);
     const trail=Array.from({length:12},(_,j)=>bezier(a,bend,q,ease(lerp(Math.max(0,u-.48),u,j/11))));line(ctx,trail,color,8,.35,14);line(ctx,trail,'#ffe6a4',2.5,.9,6);blade(ctx,p,angle,c*.58,color,1);});
   }else if(id==='titan'){
    // A falling kinetic core and vertical impact column; no curved projectile.
    targets.forEach((q,i)=>{const v=clamp(u*1.18-i*.075),p={x:lerp(a.x,q.x,Math.min(1,v*1.65)),y:lerp(a.y,q.y,v*v)};
    const h=Math.max(7,c*.75*(1-v));line(ctx,[{x:p.x,y:p.y-h*3},p],color,9,.6,14);ring(ctx,p,c*(.22+v*.14),'#e9faff',.95,3);ring(ctx,q,c*(.25+v*.9),color,.75,1.5,.55);});
   }else if(id==='shadow'){
    // A moving prism folds inward; every converted cell has its own violet rune.
    const r=c*(.3+.32*Math.sin(u*Math.PI));const p={x:lerp(a.x,b.x,ease(u)),y:lerp(a.y,b.y,ease(u))};
    for(let i=0;i<4;i++){const ang=u*4+i*Math.PI/2;blade(ctx,{x:p.x+Math.cos(ang)*r,y:p.y+Math.sin(ang)*r},ang+Math.PI/2,c*.28,color,.88);}
    targets.forEach((q,i)=>{if(u>.35)line(ctx,[p,q],color,1.5,(u-.35)*.8,7);});
   }else{
    // Electric chain traverses the actual nine targets in sequence, not a beam to one cell.
    const pts=[a,...targets],steps=(pts.length-1)*u;
    for(let i=0;i<Math.ceil(steps);i++){const f=clamp(steps-i),prev=pts[i],next=pts[i+1];boltLine(ctx,prev,{x:lerp(prev.x,next.x,f),y:lerp(prev.y,next.y,f)},color,t,Math.max(.25,1-(steps-i-1)*.14));}
   }
  }else{
   if(id==='titan'){
    targets.forEach(q=>{const r=c*(.25+(stage===3?2.1:1.8)*ease(v));ring(ctx,q,r,color,(1-v)*.95,3);ring(ctx,q,r*.72,'#e9faff',(1-v)*.7,2);impact(ctx,q,v,id,color,c);});
    for(const q of targets){ctx.save();ctx.globalAlpha=(1-v)*.8;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.shadowColor=color;ctx.shadowBlur=7;const d=q.cell*.44;ctx.strokeRect(q.x-d,q.y-d,d*2,d*2);ctx.restore();}
   }else if(id==='shadow'){
    for(const q of targets){const r=c*(.28+.4*ease(v));ctx.save();ctx.translate(q.x,q.y);ctx.rotate(Math.PI/4+v*1.8);ctx.globalAlpha=(1-v)*.88;ctx.strokeStyle=color;ctx.lineWidth=2.4;ctx.shadowColor=color;ctx.shadowBlur=9;ctx.strokeRect(-r/2,-r/2,r,r);ctx.restore();impact(ctx,q,v,id,color,c);}
   }else if(id==='volt'){
    for(let i=1;i<targets.length;i++){if(v<.65)boltLine(ctx,targets[i-1],targets[i],color,t,(1-v/.65)*.75);}targets.forEach(q=>impact(ctx,q,v,id,color,q.cell*.54));
   }else targets.forEach((q,i)=>{blade(ctx,q,i?Math.PI/2:0,c*(.8+v*.3),color,1-v);impact(ctx,q,v,id,color,c);});
  }
  raf=requestAnimationFrame(draw);
 }
 function play(hero,element,{kind='strike',cells=[],stage=1,mechanic,tiles}={}){
  if(!hero||!element)return Promise.resolve();
  element.dataset.wave=String(stage);animateActor(element,kind,mechanic,stage);
  if(kind!=='strike'||lowMotion()||!cells.length)return Promise.resolve();
  stopFx();const r=element.getBoundingClientRect(),target=cellPoint(cells[0]);
  if(!r.width||!r.height||!target.cell)return Promise.resolve();
  const a={x:r.left+r.width*(target.x>r.x+r.width/2?.72:.28),y:r.top+r.height*.55};
  // Two simultaneous ruby shards, one precise impact for the other powers.
  const targets=cells.slice(0,16).filter(i=>Number.isInteger(i)&&i>=0&&i<64).map(i=>({...cellPoint(i),gem:tiles?.[i]}));
  if(!targets.length)return Promise.resolve();const timing=HERO_TIMINGS[hero.id]||HERO_TIMINGS.phantom;canvas().hidden=false;fx={id:hero.id,color:hero.color,a,element,targets,timing,stage,mechanic,started:performance.now()};raf=requestAnimationFrame(draw);
  return new Promise(resolve=>{releaseLead=resolve;leadTimer=setTimeout(()=>{releaseLead=null;leadTimer=0;resolve();},timing.impact);});
 }
 return Object.freeze({play,cancel,idle,finish,preload:preloadHeroMotion,get running(){return !!fx;}});
}
