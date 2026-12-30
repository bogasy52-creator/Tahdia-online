/* Original cut-crystal artwork and a cancellable Canvas presentation layer.
   This module never decides a move: it replays the engine's before/phases record. */
// 33.16: faceted ruby, star, emerald, sapphire, amethyst and amber stones.
// Crystal Vault — distinct, saturated stone cuts with restrained reflected metal light.
// Original arcade pieces: rounded, glossy dimensional game tokens.
// Arcade jewel color system: bright chroma, shaded edges, glass highlights.
export const GEM_COLORS = Object.freeze([
 {base:'#e44362',light:'#ffb2bd',dark:'#a41e42',rim:'#68152f',glow:'#ff6c87'},
 {base:'#ffc72f',light:'#fff4a5',dark:'#bc8415',rim:'#7c4d0a',glow:'#ffe170'},
 {base:'#38cc73',light:'#b2ffbc',dark:'#1d8a50',rim:'#145633',glow:'#83ffa1'},
 {base:'#28b8e9',light:'#c0f3ff',dark:'#167cae',rim:'#16466f',glow:'#73e2ff'},
 {base:'#b968ee',light:'#e8c5ff',dark:'#7838ad',rim:'#482176',glow:'#d792ff'},
 {base:'#f28e36',light:'#ffd5a1',dark:'#ad551d',rim:'#74361d',glow:'#ffb45f'},
]);
const FX_ENERGY=Object.freeze([
 {core:'#ff345c',light:'#ff91a8'},{core:'#ffcf16',light:'#fff5a2'},{core:'#39ee72',light:'#afffc1'},
 {core:'#12aaff',light:'#9dedff'},{core:'#c65aff',light:'#ecc5ff'},{core:'#ff831c',light:'#ffd2a0'}
]);
const energyFor=c=>FX_ENERGY[c]||FX_ENERGY[3];
// A quick rise, held luminous impact and smooth fade: never strobe.
export const impactEnvelope=t=>Math.max(0,Math.min(1,t/.11,(1-t)/.37));
const studioTAU = Math.PI * 2;
function studioPath(ctx, points) { ctx.beginPath(); points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.closePath(); }
function studioRound(ctx,x,y,w,h,r) {
  r = Math.max(0,Math.min(r,w/2,h/2)); ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
function studioPoints(color,r){
 const shapes=[
   Array.from({length:24},(_,i)=>[Math.cos(i*studioTAU/24)*r*.94,Math.sin(i*studioTAU/24)*r*.94]),
   [[0,-1.04], [1,.72], [.65,.96],[-.65,.96],[-1,.72]].map(([x,y])=>[x*r,y*r]),
   [[0,-1.02],[1.02,0],[0,1.02],[-1.02,0]].map(([x,y])=>[x*r,y*r]),
   Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,q=r*(i%2?.59:1.04);return[Math.cos(a)*q,Math.sin(a)*q]}),
   [[-.93,-.93],[.93,-.93],[.93,.93],[-.93,.93]].map(([x,y])=>[x*r,y*r]),
   [[-.60,-.92],[.60,-.92],[1,-.31],[.68,.57],[0,1],[-.68,.57],[-1,-.31]].map(([x,y])=>[x*r,y*r])
 ];return shapes[color]||shapes[0];
}
function roundedToken(ctx,points,curve=.26){
 const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 ctx.beginPath();const first=lerp(points[0],points[points.length-1],curve);ctx.moveTo(...first);
 for(let i=0;i<points.length;i++){const current=points[i],next=points[(i+1)%points.length],prev=points[(i+points.length-1)%points.length];ctx.lineTo(...lerp(current,prev,curve));ctx.quadraticCurveTo(current[0],current[1],...lerp(current,next,curve));}
 ctx.closePath();
}
function studioSpark(ctx,x,y,r,alpha=1) {
  ctx.save();ctx.globalAlpha*=alpha;ctx.translate(x,y);ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,-r);ctx.quadraticCurveTo(r*.08,-r*.08,r,0);ctx.quadraticCurveTo(r*.08,r*.08,0,r);ctx.quadraticCurveTo(-r*.08,r*.08,-r,0);ctx.quadraticCurveTo(-r*.08,-r*.08,0,-r);ctx.fill();ctx.restore();
}
// Power pieces own the whole silhouette. Nothing is printed on a normal gem.
// All four are raster-cached by drawStudioGem, including the highlights.
function paintPower(ctx,x,y,size,color,special){
 const p=GEM_COLORS[color]||GEM_COLORS[0],r=size*.45;
 ctx.save();ctx.translate(x,y);ctx.lineJoin='round';ctx.lineCap='round';
 const gradient=(x1,y1,x2,y2,stops)=>{const g=ctx.createLinearGradient(x1,y1,x2,y2);stops.forEach(([at,c])=>g.addColorStop(at,c));return g;};
 if(special==='rh'||special==='rv'){
   // Each colored arrow is a single faceted, DOUBLE-HEADED crystal.
   // Horizontal clears left + right, vertical clears up + down.
   if(special==='rv')ctx.rotate(Math.PI/2);
   const energy=energyFor(color),point=([x,y])=>[x*r,y*r];
   const outline=[[-1,0],[-.39,-.67],[-.39,-.30],[.39,-.30],[.39,-.67],[1,0],[.39,.67],[.39,.30],[-.39,.30],[-.39,.67]];
   const path=points=>studioPath(ctx,points.map(point));
   const facet=(points,fill)=>{path(points);ctx.fillStyle=fill;ctx.fill();};
   ctx.save();ctx.translate(0,r*.105);path(outline);ctx.fillStyle=p.rim;ctx.strokeStyle=p.rim;ctx.lineWidth=r*.09;ctx.shadowColor='#020d28cc';ctx.shadowBlur=r*.12;ctx.fill();ctx.stroke();ctx.restore();
   path(outline);ctx.fillStyle=gradient(0,-r*.72,0,r*.72,[[0,p.light],[.28,energy.light],[.48,energy.core],[.76,p.dark],[1,p.rim]]);ctx.fill();ctx.strokeStyle=p.rim;ctx.lineWidth=r*.055;ctx.stroke();
   facet([[-.39,-.30],[.39,-.30],[.28,0],[-.28,0]],gradient(0,-r*.3,0,r*.08,[[0,p.light],[.5,energy.light],[1,energy.core]]));
   facet([[-.28,0],[.28,0],[.39,.30],[-.39,.30]],gradient(0,0,0,r*.35,[[0,energy.core],[1,p.dark]]));
   for(const d of [-1,1]){
     ctx.save();ctx.scale(d,1);
     facet([[.39,-.67],[1,0],[.50,-.11],[.28,0],[.39,-.30]],gradient(r*.37,-r*.65,r*.87,0,[[0,'#ffffff'],[.23,energy.light],[.75,energy.core],[1,p.base]]));
     facet([[.28,0],[.50,-.11],[1,0],[.50,.11]],gradient(r*.28,0,r,0,[[0,p.light],[.4,energy.core],[1,p.light]]));
     facet([[.28,0],[.50,.11],[1,0],[.39,.67],[.39,.30]],gradient(r*.5,0,r*.43,r*.68,[[0,p.base],[1,p.rim]]));
     ctx.strokeStyle='#ffffffd0';ctx.lineWidth=r*.031;ctx.beginPath();ctx.moveTo(r*.40,-r*.64);ctx.lineTo(r*.96,0);ctx.stroke();
     ctx.strokeStyle=energy.light+'aa';ctx.lineWidth=r*.03;ctx.beginPath();ctx.moveTo(r*.28,0);ctx.lineTo(r*.96,0);ctx.stroke();ctx.restore();
   }
   ctx.strokeStyle='#ffffffa0';ctx.lineWidth=r*.032;ctx.beginPath();ctx.moveTo(-r*.37,-r*.29);ctx.lineTo(r*.37,-r*.29);ctx.stroke();studioSpark(ctx,-r*.18,-r*.25,r*.085,.92);
 }else if(special==='bomb'){
   const bodyR=r*.82,cy=r*.12;
   // Separate sculpted round body and raised fuse/cap, with negative space.
   ctx.save();ctx.translate(0,cy+r*.10);ctx.beginPath();ctx.arc(0,0,bodyR,0,studioTAU);ctx.fillStyle=p.rim;ctx.fill();ctx.restore();
   let g=ctx.createRadialGradient(-r*.3,-r*.25,r*.04,0,cy,bodyR);g.addColorStop(0,p.light);g.addColorStop(.36,p.base);g.addColorStop(.75,p.dark);g.addColorStop(1,p.rim);
   ctx.beginPath();ctx.arc(0,cy,bodyR,0,studioTAU);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=p.rim;ctx.lineWidth=r*.055;ctx.stroke();
   ctx.save();ctx.beginPath();ctx.arc(0,cy,bodyR,0,studioTAU);ctx.clip();ctx.rotate(-.55);
   studioRound(ctx,-r*.19,-r,r*.38,r*2.2,r*.08);ctx.fillStyle=gradient(-r*.19,0,r*.19,0,[[0,'#98552a'],[.3,'#ffe7a1'],[.54,'#d89539'],[1,'#895022']]);ctx.fill();ctx.restore();
   ctx.strokeStyle='#fff2c2';ctx.lineWidth=r*.04;ctx.beginPath();ctx.ellipse(-r*.23,cy-r*.29,r*.21,r*.09,-.55,0,studioTAU);ctx.stroke();
   studioRound(ctx,-r*.25,-r*.81,r*.50,r*.26,r*.06);ctx.fillStyle=gradient(-r*.25,0,r*.25,0,[[0,'#ac661d'],[.45,'#fff3bb'],[1,'#b8782d']]);ctx.fill();ctx.strokeStyle='#6b4539';ctx.stroke();
   ctx.strokeStyle='#ffe7a4';ctx.lineWidth=r*.10;ctx.beginPath();ctx.moveTo(r*.02,-r*.79);ctx.quadraticCurveTo(r*.13,-r*1.10,r*.40,-r*.91);ctx.stroke();studioSpark(ctx,r*.43,-r*.9,r*.15);
 }else if(special==='crystal'||special==='bolt'){
   const points=(special==='bolt'?[[.27,-1],[-.70,.12],[-.11,.12],[-.38,1],[.77,-.18],[.15,-.18]]:[[.22,-1],[.70,-.24],[.52,.59],[-.17,1],[-.68,.22],[-.53,-.55]]).map(([a,b])=>[a*r,b*r]);
   roundedToken(ctx,points,.035);ctx.fillStyle=gradient(-r,-r,r,r,[[0,p.light],[.40,p.base],[.76,p.dark],[1,p.light]]);ctx.fill();ctx.strokeStyle=p.light;ctx.lineWidth=r*.042;ctx.stroke();
   ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);ctx.lineTo(0,0);ctx.lineTo(points[3][0],points[3][1]);ctx.strokeStyle='#ffffff88';ctx.stroke();
 }else if(special==='ball'){
   const br=r*.91;let g=ctx.createRadialGradient(-r*.3,-r*.36,r*.03,0,r*.03,br);
   g.addColorStop(0,'#f0f9ff');g.addColorStop(.18,'#526190');g.addColorStop(.55,'#151b3e');g.addColorStop(1,'#070f27');
   ctx.beginPath();ctx.arc(0,r*.04,br,0,studioTAU);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#b9ecff';ctx.lineWidth=r*.055;ctx.stroke();
   // Six dimensional prismatic facets radiate out of a central crystal.
   for(let k=0;k<6;k++){
     const a=k*studioTAU/6-Math.PI/2, v=GEM_COLORS[k],point=(a,q)=>[Math.cos(a)*q*r,Math.sin(a)*q*r+r*.04];
     const shape=[point(a,.30),point(a-.40,.53),point(a-.28,.80),point(a+.28,.80),point(a+.40,.53)];
     roundedToken(ctx,shape,.18);ctx.fillStyle=gradient(...point(a-.30,.80),...point(a+.30,.36),[[0,v.light],[.45,v.base],[1,v.dark]]);ctx.fill();ctx.strokeStyle=v.rim;ctx.lineWidth=r*.035;ctx.stroke();
     const [sx,sy]=point(a-.13,.69);studioSpark(ctx,sx,sy,r*.085,.88);
   }
   const core=Array.from({length:8},(_,i)=>[Math.cos(i*studioTAU/8)*r*.29,Math.sin(i*studioTAU/8)*r*.29+r*.04]);roundedToken(ctx,core,.1);
   ctx.fillStyle=gradient(-r*.2,-r*.25,r*.25,r*.32,[[0,'#fff'],[.48,'#c7f5ff'],[1,'#926ff1']]);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=r*.045;ctx.stroke();studioSpark(ctx,-r*.08,-r*.04,r*.20);
 }
 ctx.restore();
}

function paintCrystal(ctx,x,y,size,color=0,special=''){
 if(['rh','rv','bomb','ball','crystal','bolt'].includes(special)){paintPower(ctx,x,y,size,color,special);return;}
 const pal=GEM_COLORS[color]||GEM_COLORS[0],r=size*.435;
 const points=studioPoints(color,r),curve=color===0?.48:color===3?.22:.23;
 ctx.save();ctx.translate(x,y);
 // Molded, rounded body with substantial depth, silhouette remains legible at 30 px.
 ctx.save();ctx.translate(0,r*.19);roundedToken(ctx,points,curve);ctx.fillStyle=pal.rim;ctx.shadowColor='#120b3a99';ctx.shadowBlur=r*.1;ctx.fill();ctx.lineWidth=r*.08;ctx.strokeStyle=pal.rim;ctx.stroke();ctx.restore();
 ctx.save();ctx.translate(0,r*.08);roundedToken(ctx,points,curve);ctx.fillStyle=pal.dark;ctx.fill();ctx.restore();
 roundedToken(ctx,points,curve);let g=ctx.createLinearGradient(-r*.35,-r,r*.45,r);g.addColorStop(0,pal.light);g.addColorStop(.28,pal.base);g.addColorStop(.71,pal.base);g.addColorStop(1,pal.dark);ctx.fillStyle=g;ctx.fill();
 ctx.strokeStyle=pal.rim;ctx.lineWidth=Math.max(1.4,r*.055);ctx.stroke();
 // Raised glossy edge and a soft embossed inner face: no faceted crystal noise.
 const inner=points.map(([px,py])=>[px*.73,py*.71-r*.045]);
 roundedToken(ctx,inner,curve);g=ctx.createLinearGradient(0,-r*.7,0,r*.75);g.addColorStop(0,pal.base);g.addColorStop(.38,pal.light);g.addColorStop(.73,pal.base);g.addColorStop(1,pal.base);ctx.fillStyle=g;ctx.fill();
 ctx.strokeStyle=pal.dark+'9c';ctx.lineWidth=r*.038;ctx.stroke();
 ctx.save();roundedToken(ctx,points,curve);ctx.clip();
 g=ctx.createLinearGradient(-r,-r,r,r*.42);g.addColorStop(0,'#ffffffa8');g.addColorStop(.28,'#ffffff24');g.addColorStop(.63,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(-r,-r,r*2,r*2);
 // Curved highlight across one corner, keeping the central face clean.
 ctx.beginPath();ctx.ellipse(-r*.32,-r*.56,r*.28,r*.085,-.35,0,studioTAU);ctx.fillStyle='#ffffffa5';ctx.fill();ctx.restore();
 ctx.restore();
}
// Original 30-piece sprite atlas (six colors, 18 colored powers, prism,
// and five tools). Loaded once, drawn directly from the same immutable image.
export const JEWELS_ART_URL='/assets/jewels/opal-gems.webp';
const LEGACY_JEWELS_ART_URL='/assets/jewels/arena-jewels-v33-59-12.webp';
export const JEWELS_POWER_ART_URL='/assets/jewels/opal-powers.webp';
const LEGACY_POWER_ART_URL='/assets/jewels/arena-powers-v33-59-17.webp';
// One master texture. Only the ruby facets take the matching hue.
let bombArt=null;
const bombSkins=new Map();
function royalBomb(ctx,x,y,size,color,time){
  if(!bombArt)return false;
  let skin=bombSkins.get(color);
  if(!skin){
    try{
      skin=document.createElement('canvas');skin.width=skin.height=256;
      const g=skin.getContext('2d',{willReadFrequently:true});
      g.drawImage(bombArt,0,0,256,256);
      if(color!==0){
        const frame=g.getImageData(0,0,256,256),data=frame.data;
        const tint=[[1,0,.08],[1,.82,.025],[.01,1,.32],[.02,.64,1],[.76,.12,1],[1,.36,.014]][color];
        for(let i=0;i<data.length;i+=4){
          const r=data[i],a=data[i+1],b=data[i+2],lo=Math.min(a,b),chroma=r-lo;
          if(data[i+3]<4||chroma<8||r<=a||i<256*80*4)continue;
          const mask=Math.min(1,Math.max(0,((r-a)/chroma-.51)*4));
          for(let k=0;k<3;k++)data[i+k]+=(lo+chroma*tint[k]-data[i+k])*mask;
        }
        g.putImageData(frame,0,0);
      }
      bombSkins.set(color,skin);
    }catch{return false;}
  }
  drawPowerGlow(ctx,x,y,size,color);
  const d=size*1.055;
  ctx.drawImage(skin,x-d*.485,y-d*.545,d,d);
  if(time)studioSpark(ctx,x+d*.294,y-d*.365,d*(.06+.016*Math.cos(time*.016+x)),.94);
  return true;
}
let joyfulArt=null,joyfulLoading=null,toolBadges=null,powerArt=null;
// Grade texture pixels once at load. This is not a tile redraw or a
// per-frame CSS filter: all subsequent Canvas draws use a cached bitmap.
export function jewelGradePixel(r,g,b,strength=1){
 const l=.2126*r+.7152*g+.0722*b,hi=Math.max(r,g,b),lo=Math.min(r,g,b),spread=hi-lo;
 // Do not tint specular whites or the nearly-neutral outline. Emphasize
 // chromatic midtones while keeping highlights and bevels three-dimensional.
 const chroma=Math.min(1,spread/70),q=l/255,mid=4*q*(1-q);
 const sat=1+strength*chroma*(.27+.30*mid),lift=1+strength*.09*mid;
 return [r,g,b].map(v=>Math.round(Math.max(0,Math.min(255,(l+(v-l)*sat)*lift))));
}
// The color grade is baked into the transparent WebP atlas at build time.
// Mobile devices only decode these images: no expensive pixel readback.
export function loadJewelsArt(){
 if(joyfulArt)return Promise.resolve(true);
 if(joyfulLoading)return joyfulLoading;
 if(typeof Image!=='function')return Promise.resolve(false);
 function load(src,fallback,w,h,assign){
   return new Promise(resolve=>{
     const img=new Image();let retried=false;
     img.onload=()=>{const ok=img.naturalWidth===w&&img.naturalHeight===h;if(ok)assign(img);resolve(ok);};
     img.onerror=()=>{if(!retried){retried=true;img.src=fallback;}else resolve(false);};img.src=src;
   });
 }
 const bomb=load('/assets/jewels/royal-bomb.webp',JEWELS_POWER_ART_URL,256,256,x=>bombArt=x);
 const tools=load('/assets/jewels/arena-tools-v33-59-38.webp','/assets/jewels/arena-tools-v33-59-13.webp',800,160,x=>toolBadges=x);
 const gems=load(JEWELS_ART_URL,LEGACY_JEWELS_ART_URL,960,800,x=>joyfulArt=x);
 const powers=load(JEWELS_POWER_ART_URL,LEGACY_POWER_ART_URL,960,960,x=>powerArt=x);
 joyfulLoading=Promise.all([gems,tools,powers,bomb]).then(([ok])=>ok);
 return joyfulLoading;
}
export function jewelsArtReady(){return Boolean(joyfulArt);}
export function jewelsPowerArtReady(){return Boolean(powerArt);}
function spriteIndex(color,special){
 const c=Number.isInteger(color)&&color>=0&&color<6?color:0;
 return special==='rh'?6+c:special==='rv'?12+c:special==='bomb'?18+c:special==='ball'?24:special==='crystal'?30+c:special==='bolt'?36+c:c;
}
function drawJoyfulSprite(ctx,k,x,y,size){
 if(!joyfulArt)return false;
 const special=(k>=6&&k<=24||k>=30&&k<=41)&&powerArt;const sheet=special?powerArt:joyfulArt;const i=special?(k>=30?k-11:k-6):k>=30?24:k;
 ctx.drawImage(sheet,i%6*160,Math.floor(i/6)*160,160,160,x-size/2,y-size/2,size,size);return true;
}
const crystalAtlas=new Map(),glowAtlas=new Map();
function drawPowerGlow(ctx,x,y,size,color){
 let c=glowAtlas.get(color);if(!c){try{c=globalThis.document?.createElement?.('canvas');if(!c)return;c.width=c.height=96;const cg=c.getContext('2d'),pal=GEM_COLORS[color]||GEM_COLORS[1],glow=cg.createRadialGradient(48,48,4,48,48,48);glow.addColorStop(0,pal.glow+'66');glow.addColorStop(.7,pal.glow+'22');glow.addColorStop(1,'#ffffff00');cg.fillStyle=glow;cg.fillRect(0,0,96,96);glowAtlas.set(color,c);}catch{return;}}if(c)ctx.drawImage(c,x-size*.52,y-size*.52,size*1.04,size*1.04);
}
export function drawStudioGem(ctx,x,y,size,color=0,special='',time=0){
  if(special==='bomb'&&royalBomb(ctx,x,y,size,color,time))return;
  if(joyfulArt&&(!['crystal','bolt'].includes(special)||powerArt)){
   if(special)drawPowerGlow(ctx,x,y,size,color);
   drawJoyfulSprite(ctx,spriteIndex(color,special),x,y,size*(special?1:.94));
   if(special&&time)studioSpark(ctx,x+size*.26,y-size*.25,size*.06,.6+Math.sin(time*.004)*.2);return;
 }
  const key=color+':'+special;let atlas=crystalAtlas.get(key);
  if(!atlas){atlas=globalThis.document?.createElement?.('canvas')||(typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(224,224):null);if(atlas){atlas.width=atlas.height=224;paintCrystal(atlas.getContext('2d'),112,108,224,color,special);crystalAtlas.set(key,atlas);if(crystalAtlas.size>32)crystalAtlas.delete(crystalAtlas.keys().next().value);}}
  if(atlas)ctx.drawImage(atlas,x-size/2,y-size*.482,size,size);else paintCrystal(ctx,x,y,size,color,special);
  if(special&&time)studioSpark(ctx,x+size*.19,y-size*.20,size*.045,.35+Math.sin(time*.003+x*.01)*.2);
}
export function drawBoosterIcon(canvas,index,size=112) {
  canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,size,size);if(toolBadges){ctx.drawImage(toolBadges,index*160,0,160,160,0,0,size,size);return;}if(drawJoyfulSprite(ctx,25+index,size/2,size/2,size*.99))return;const s=size/100;ctx.save();ctx.scale(s,s);ctx.translate(50,50);ctx.lineJoin='round';ctx.lineCap='round';
  if(index===0){ctx.rotate(-.48);ctx.shadowColor='#60154766';ctx.shadowBlur=5;ctx.shadowOffsetY=4;studioRound(ctx,-5,-4,10,38,4);ctx.fillStyle='#d97b49';ctx.fill();studioRound(ctx,-23,-24,46,26,8);const gr=ctx.createLinearGradient(0,-24,0,2);gr.addColorStop(0,'#ffe9f0');gr.addColorStop(.3,'#ff6d9e');gr.addColorStop(1,'#d62b6c');ctx.fillStyle=gr;ctx.fill();ctx.strokeStyle='#fff3fa';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#ffffff9c';studioRound(ctx,-17,-20,10,17,4);ctx.fill();}
  else if(index===1){ctx.rotate(-.65);for(const dx of [-12,12]){ctx.save();ctx.translate(dx,0);studioPath(ctx,[[0,-31],[9,-11],[7,18],[-7,18],[-9,-11]]);const gr=ctx.createLinearGradient(-8,0,8,0);gr.addColorStop(0,'#dffbff');gr.addColorStop(.4,'#8ce6ff');gr.addColorStop(1,'#329ce3');ctx.fillStyle=gr;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();studioPath(ctx,[[-7,13],[-12,23],[0,18],[12,23],[7,13]]);ctx.fillStyle='#7ccfff';ctx.fill();studioPath(ctx,[[-4,20],[0,35],[4,20]]);ctx.fillStyle='#ffd071';ctx.fill();ctx.restore();}}
  else if(index===3){
    // the beak: a pickaxe with a green head
    ctx.rotate(.62);ctx.shadowColor='#0b3a1a66';ctx.shadowBlur=5;ctx.shadowOffsetY=4;studioRound(ctx,-4,-14,8,46,4);ctx.fillStyle='#c98a4b';ctx.fill();ctx.strokeStyle='#7a4a1e';ctx.lineWidth=2;ctx.stroke();
    ctx.beginPath();ctx.moveTo(-32,-6);ctx.quadraticCurveTo(0,-34,32,-6);ctx.quadraticCurveTo(0,-20,-32,-6);ctx.closePath();const gr=ctx.createLinearGradient(0,-30,0,-6);gr.addColorStop(0,'#d7ffd9');gr.addColorStop(.4,'#4fdc6c');gr.addColorStop(1,'#168a3c');ctx.fillStyle=gr;ctx.fill();ctx.strokeStyle='#eaffee';ctx.lineWidth=2;ctx.stroke();studioRound(ctx,-7,-24,14,14,4);ctx.fillStyle='#9a6431';ctx.fill();studioSpark(ctx,-24,-14,5);}
  else if(index===4){
    // the mix: two arrows chasing round a candy
    for(const turn of[0,Math.PI]){ctx.save();ctx.rotate(turn);ctx.beginPath();ctx.arc(0,0,28,Math.PI*1.08,Math.PI*1.86);ctx.strokeStyle='#ffd23f';ctx.lineWidth=8;ctx.lineCap='round';ctx.stroke();const ex=Math.cos(Math.PI*1.86)*28,ey=Math.sin(Math.PI*1.86)*28;studioPath(ctx,[[ex+9,ey-2],[ex-4,ey-10],[ex-2,ey+8]]);ctx.fillStyle='#ffd23f';ctx.fill();ctx.restore();}
    ctx.beginPath();ctx.arc(0,0,14,0,studioTAU);const gr=ctx.createRadialGradient(-4,-5,1,0,0,15);gr.addColorStop(0,'#fff4b0');gr.addColorStop(.4,'#ffc21c');gr.addColorStop(1,'#c97c00');ctx.fillStyle=gr;ctx.fill();ctx.strokeStyle='#734300';ctx.lineWidth=2;ctx.stroke();studioSpark(ctx,-5,-6,4);studioSpark(ctx,22,-24,5);}
  else {for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(0,(i-1)*10,26-i*5,9,0,Math.PI*.1,Math.PI*1.85);ctx.strokeStyle=['#e8ceff','#cb8cff','#a568fa'][i];ctx.lineWidth=8-i;ctx.stroke();}studioSpark(ctx,17,-25,8);studioSpark(ctx,-17,14,5);}
  ctx.restore();
}
export const jewelBoardPadding=size=>Math.max(4,Math.round(size*.013));
const VAULT_DEFAULT=Object.freeze({edge:'#9351ca',light:'#f7e5c9',surface:'#53358b',well:'#311f55',tile:'#1e1535',alternate:'#120e27',pattern:'arcade'});
const vaultBackdrops=new Map();
function vaultPalette(p){return !p||p.id==='royal'?VAULT_DEFAULT:p;}
function paintVaultBed(ctx,size,p){
 const pad=jewelBoardPadding(size),cell=(size-pad*2)/8;
 ctx.clearRect(0,0,size,size);
 let g=ctx.createLinearGradient(0,0,size,size);g.addColorStop(0,p.light);g.addColorStop(.13,p.edge);g.addColorStop(.55,p.surface);g.addColorStop(.94,p.edge);g.addColorStop(1,p.light);
 studioRound(ctx,.8,.8,size-1.6,size-1.6,size*.026);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#b5a2e08a';ctx.lineWidth=1.2;ctx.stroke();
 studioRound(ctx,pad*.47,pad*.47,size-pad*.94,size-pad*.94,size*.021);ctx.fillStyle=p.well;ctx.fill();ctx.strokeStyle='#16132d';ctx.lineWidth=1.5;ctx.stroke();
 const inset=Math.max(.6,cell*.011);
 for(let row=0;row<8;row++)for(let col=0;col<8;col++){
   const x=pad+col*cell,y=pad+row*cell,odd=(row+col)%2;
   studioRound(ctx,x+inset,y+inset,cell-2*inset,cell-2*inset,cell*.097);
   g=ctx.createLinearGradient(0,y,0,y+cell);g.addColorStop(0,odd?p.alternate:p.tile);g.addColorStop(1,p===VAULT_DEFAULT?p.alternate:odd?p.tile:p.well);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#9e8bc816';ctx.lineWidth=.6;ctx.stroke();
 }
}
function drawVaultBed(ctx,size,p){
  const key=[size,p.edge,p.light,p.surface,p.well,p.tile,p.alternate].join('|');let bitmap=vaultBackdrops.get(key);
  if(!bitmap){
    bitmap=globalThis.document?.createElement?.('canvas')||(typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(size*2,size*2):null);
    if(bitmap){bitmap.width=bitmap.height=size*2;const layer=bitmap.getContext('2d');layer.setTransform(2,0,0,2,0,0);paintVaultBed(layer,size,p);vaultBackdrops.set(key,bitmap);if(vaultBackdrops.size>4)vaultBackdrops.delete(vaultBackdrops.keys().next().value);}
  }
  if(bitmap)ctx.drawImage(bitmap,0,0,size,size);else paintVaultBed(ctx,size,p);
}
export function drawStudioBoard(ctx,board,size,{selection=-1,cursor=-1,focus=false,hint=null,aim=[],pull=null,time=0,tiles=null,palette=globalThis.BS_TABLE_STUDIO?.palette}={}){
  const p=vaultPalette(palette),pad=jewelBoardPadding(size),cell=(size-pad*2)/8;ctx.clearRect(0,0,size,size);ctx.save();
  drawVaultBed(ctx,size,p);
  ctx.save();studioRound(ctx,pad-2,pad-2,size-pad*2+4,size-pad*2+4,size*.014);ctx.clip();
  for(const index of aim){if(index<0||index>=64)continue;studioRound(ctx,pad+index%8*cell+2,pad+Math.floor(index/8)*cell+2,cell-4,cell-4,cell*.16);ctx.fillStyle='#ffe58a3a';ctx.fill();ctx.strokeStyle='#ffe58a';ctx.lineWidth=1.6;ctx.stroke();}
  const paint=(tile,index,scale=1,alpha=1)=>{
    let x=pad+((tile.x??index%8)+.5)*cell,y=pad+((tile.y??Math.floor(index/8))+.5)*cell;
    ctx.save();ctx.globalAlpha=alpha;
    if (hint?.includes(index)) scale*=1+Math.sin(time/150)*.06;
    if (pull && (index===pull.from || index===pull.to)) {
      const sign=index===pull.from?1:-1;
      const dx=pull.to%8-pull.from%8,dy=Math.floor(pull.to/8)-Math.floor(pull.from/8);
      x+=sign*dx*cell*pull.amount;
      y+=sign*dy*cell*pull.amount;
      scale*=sign===1?1.09:.90;
    }
    drawStudioGem(ctx,x,y,cell*1.04*scale,tile.c,tile.s,time);ctx.restore();
  };
  if (tiles) {
    for (const tile of tiles.values()) {
      if (tile.alpha<=0) continue;
      const i=tile.y*8+tile.x;
      if (pull && i===pull.from) continue;
      paint(tile,i,tile.scale,Math.max(0,Math.min(1,tile.alpha)));
    }
    if (pull && board?.[pull.from]) paint(board[pull.from],pull.from);
  } else board?.forEach((tile,index)=>{if(tile)paint(tile,index);});
  ctx.restore();
  const ring=(index,color,dash=false)=>{if(index<0)return;ctx.save();ctx.strokeStyle=color;ctx.lineWidth=selection===index?3:1.8;if(dash)ctx.setLineDash([4,3]);ctx.shadowColor=color;ctx.shadowBlur=selection===index?10:0;studioRound(ctx,pad+index%8*cell+1.5,pad+Math.floor(index/8)*cell+1.5,cell-3,cell-3,cell*.16);ctx.stroke();ctx.restore();};if(focus && !pull)ring(cursor,'#9fe3ff',true);ring(selection,'#fff4b2');if(hint&&!pull)for(const index of hint)ring(index,'#d9dcff',true);if(pull)ring(pull.to,'#c8f5ff',true);
  ctx.restore();return{size,pad,cell};
}
export function drawStudioHero(ctx,width=840,height=570,time=0) {
  ctx.clearRect(0,0,width,height);ctx.save();ctx.translate(width/2,height/2);
  const glow=ctx.createRadialGradient(0,0,0,0,0,width*.45);glow.addColorStop(0,'#71dfff62');glow.addColorStop(.55,'#355fbd18');glow.addColorStop(1,'#ffffff00');ctx.fillStyle=glow;ctx.fillRect(-width/2,-height/2,width,height);
  ctx.save();ctx.rotate(-.27);for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(0,18,185+i*40,86+i*21,0,0,studioTAU);ctx.strokeStyle=i===0?'#d6c0ff57':'#d6c0ff20';ctx.lineWidth=i===0?2:1;ctx.stroke();}ctx.restore();
  const gems=[[-245,25,115,4,'',-.17],[-123,-109,148,1,'',.12],[63,-54,222,3,'',.08],[237,-8,118,0,'',.22],[-96,123,125,2,'',-.2],[120,137,145,5,'',.16],[-285,-121,54,2,'',.1],[277,127,55,4,'',-.2]];
  gems.forEach(([x,y,size,col,special,angle],i)=>{ctx.save();ctx.translate(x,y+Math.sin(time/1400+i)*4);ctx.rotate(angle);drawStudioGem(ctx,0,0,size,col,special,time);ctx.restore();});
  [[-183,113,10],[187,-137,12],[304,-60,7],[-43,-174,6],[27,171,7],[-305,61,5]].forEach(([x,y,r],i)=>studioSpark(ctx,x,y,r,.55+Math.sin(time/800+i)*.2));ctx.restore();
}

// Cinematic, bounded VFX. Coordinates use board-relative units so resizing
// doesn't stretch or reset a bolt. All paths are computed once per impact.
function noise01(n){n=(n|0)^0x9e3779b9;n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967295;}
export function makeLightningPath(x1,y1,x2,y2,seed=1,detail=9){
 const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy);
 if(length<.01)return [[x1,y1],[x2,y2]];
 const nx=-dy/length,ny=dx/length,count=Math.max(3,Math.min(12,Math.ceil(detail)));
 const amp=Math.min(.33,length*.16);const points=[[x1,y1]];
 for(let k=1;k<count;k++){
   const t=k/count,offset=(noise01(seed+17*k)-.5)*2*amp*Math.sin(Math.PI*t);
   // Slight stagger along the axis, without overshooting adjacent segments.
   const advance=t+(noise01(seed+53*k)-.5)*.45/count;
   points.push([x1+dx*advance+nx*offset,y1+dy*advance+ny*offset]);
 }
 points.push([x2,y2]);return points;
}
function boltBranches(path,seed){
 const branches=[];const n=path.length;
 for(let j=0;j<2;j++){
   const k=Math.max(1,Math.min(n-2,Math.round((n-1)*(.34+j*.32))));
   const [x,y]=path[k],[tx,ty]=path[k+1],dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy)||1;
   const side=noise01(seed+j*71)<.5?-1:1,extent=.22+noise01(seed+j*83+5)*.44;
   const ex=x+dx/len*.25-dy/len*extent*side,ey=y+dy/len*.25+dx/len*extent*side;
   branches.push({at:k/(n-1),path:makeLightningPath(x,y,ex,ey,seed+101+j*13,4)});
 }
 return branches;
}

export function createJewelsRenderer({canvas,calm=()=>false,reduceMotion=()=>false,lightEffects=()=>false,onScore=()=>{},onCascade=()=>{},onSound=()=>{},onPhase=()=>{},onExtra=()=>{},onHeroWave=()=>{},onFrame=()=>{},raf=fn=>requestAnimationFrame(fn),caf=id=>globalThis.cancelAnimationFrame?.(id),now=()=>performance.now()}={}) {
  const ctx=canvas.getContext('2d');
  const scene={board:[],tiles:new Map(),grid:[],size:400,dpr:1,pad:15,cell:46,selection:-1,cursor:0,hint:null,aim:[],focus:false,fx:[],parts:[],floaters:[],frame:0,shake:0};
  let epoch=0,animations=0,slowFrames=0,lastPaint=-Infinity,lastFrame=0,fastFrames=0;const pending=new Set();
  let desiredDpr=1,pendingDpr=0;
  function pixelResolution(dpr){scene.dpr=dpr;const pixels=Math.round(scene.size*dpr);if(canvas.width!==pixels||canvas.height!==pixels){canvas.width=pixels;canvas.height=pixels;}}
  const active=token=>token===epoch;
  function setBoard(board){if(scene.frame){caf(scene.frame);scene.frame=0;}scene.pull=null;scene.board=board||[];scene.tiles.clear();scene.grid=[];scene.board.forEach((t,i)=>{if(!t)return;scene.tiles.set(t.i,{id:t.i,c:t.c,s:t.s,x:i%8,y:Math.floor(i/8),scale:1,alpha:1});scene.grid[i]=t.i;});invalidate();}
  function resize(size,dpr=1){scene.size=Math.max(200,Math.round(size));desiredDpr=Math.max(1,Math.min(lightEffects()?1.25:1.75,dpr));pendingDpr=0;pixelResolution(slowFrames>=3?Math.min(desiredDpr,1.25):desiredDpr);canvas.style.width=scene.size+'px';canvas.style.height=scene.size+'px';scene.pad=jewelBoardPadding(scene.size);scene.cell=(scene.size-2*scene.pad)/8;invalidate();return geometry();}
  function geometry(){return {size:scene.size,pad:scene.pad,cell:scene.cell};}
  function invalidate(){if(!scene.frame&&!globalThis.document?.hidden)scene.frame=raf(frame);}
  function frame(time){scene.frame=0;if(globalThis.document?.hidden)return;const t=Number.isFinite(time)?time:now();
    if(slowFrames>=3&&t-lastPaint<30){invalidate();return;}
    const start=now(),gap=lastFrame?t-lastFrame:0;lastFrame=t;try{if(pendingDpr){pixelResolution(pendingDpr);pendingDpr=0;}render(t);}catch(error){console.warn('jewels frame skipped',error);cancel(false);return;}
    lastPaint=t;const slow=now()-start>16||(animations&&gap>36&&gap<160);slowFrames=slow?Math.min(8,slowFrames+1):Math.max(0,slowFrames-1);fastFrames=slow?0:fastFrames+1;
    // Lower only backing-store resolution, never change logical cell geometry.
    if(slowFrames>=3&&scene.dpr>1.25){pendingDpr=Math.min(desiredDpr,1.25);fastFrames=0;}else if(fastFrames>=80&&scene.dpr<desiredDpr&&!animations){pendingDpr=desiredDpr;fastFrames=0;}
    if(pendingDpr||animations||scene.fx.length||scene.parts.length||scene.floaters.length)invalidate();
  }
  function render(time=now()){
    const d=scene.dpr;ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,scene.size,scene.size);ctx.save();
    if(scene.shake>0&&!reduceMotion()){ctx.translate(Math.sin(time*.12)*scene.shake,Math.cos(time*.14)*scene.shake*.55);scene.shake*=.8;if(scene.shake<.25)scene.shake=0;}
    drawStudioBoard(ctx,scene.board,scene.size,{selection:scene.selection,cursor:scene.cursor,focus:scene.focus,hint:scene.hint,aim:scene.aim,pull:scene.pull,time:reduceMotion()||!animations?0:time,tiles:scene.tiles});ctx.save();studioRound(ctx,scene.pad-1,scene.pad-1,scene.size-2*scene.pad+2,scene.size-2*scene.pad+2,scene.cell*.1);ctx.clip();drawEffects(time);ctx.restore();ctx.restore();ctx.setTransform(1,0,0,1,0,0);onFrame();
  }
  function configure(options){Object.assign(scene,options);invalidate();}
  function cancel(repaint=true){epoch++;if(scene.frame){caf(scene.frame);scene.frame=0;}for(const task of pending){caf(task.frame);task.resolve(false);}pending.clear();animations=0;scene.fx=[];scene.parts=[];scene.floaters=[];scene.pull=null;scene.selection=-1;scene.hint=null;scene.aim=[];scene.shake=0;if(repaint)invalidate();}
  function tween(ms,update,token=epoch){
    if(!active(token))return Promise.resolve(false);
    if(reduceMotion()||globalThis.document?.hidden){update(1);invalidate();return Promise.resolve(true);}
    animations++;invalidate();ms*=calm()?1.18:1;
    return new Promise((resolve,reject)=>{const task={resolve,frame:0},start=now();pending.add(task);
      const finish=(ok,error)=>{if(!pending.delete(task))return;animations=Math.max(0,animations-1);if(error)reject(error);else resolve(ok);};
      const step=time=>{if(!active(token)){finish(false);return;}try{const progress=Math.max(0,Math.min(1,(time-start)/ms));update(progress);invalidate();if(progress<1)task.frame=raf(step);else finish(true);}catch(error){finish(false,error);}};
      task.frame=raf(step);
    });
  }
  const ease=t=>1-Math.pow(1-t,3);
  async function swap(a,b,back=false,token=epoch,pull=scene.pull){
    const first=scene.tiles.get(scene.grid[a]),second=scene.tiles.get(scene.grid[b]);
    if(!first||!second)return false;
    const ax=a%8,ay=Math.floor(a/8),bx=b%8,by=Math.floor(b/8);
    const start=pull?.from===a&&pull.to===b?pull.amount:0;
    scene.pull=null;
    const move=(e,lift)=>{
      first.x=ax+(bx-ax)*e;first.y=ay+(by-ay)*e;
      second.x=bx+(ax-bx)*e;second.y=by+(ay-by)*e;
      first.scale=1+.09*lift;second.scale=1-.1*lift;
    };
    move(start,start?1:0);
    onSound('swap');
    if(!await tween(176-98*start,t=>{
      // Continue at the finger's release position. A tap accelerates from rest.
      const e=start?1-(1-t)**2:t*t*(3-2*t);
      move(start+(1-start)*e,start?1-t:Math.sin(t*Math.PI)*.76);
    },token))return false;
    if(back)return tween(160,t=>move(1-t*t*(3-2*t),0),token);
    scene.grid[a]=second.id;scene.grid[b]=first.id;return true;
  }
  const center=index=>[scene.pad+(index%8+.5)*scene.cell,scene.pad+(Math.floor(index/8)+.5)*scene.cell];
  // Keep the preview outside scene.tiles. Cancelling a drag must not change
  // either grid, especially while waiting for a server to accept the swap.
  function showPull(from,to,amount) {
    scene.pull = to>=0 ? {from,to,amount:Math.min(.47,amount*.55)} : null;
    invalidate();
  }
  function impactLight(removed,depth) {
    if (!removed.length || reduceMotion() || lightEffects() || slowFrames>=3 || scene.fx.length>=10) return;
    const cells=removed.slice(0,12).map(t=>[t.y*8+t.x,t.c]);
    scene.fx.push({kind:'contact',depth,t0:now(),ms:300,index:0,cells});
  }
  function contact(fx,t) {
    const u=scene.cell,energy=impactEnvelope(t);
    for(const [i,color] of fx.cells){
      const [x,y]=center(i),pal=GEM_COLORS[color]||GEM_COLORS[1],v=energyFor(color);
      // Facets refract a coloured pair of short rays before the next drop.
      ctx.save();ctx.translate(x,y);ctx.rotate((i%5)*.6+t*.38);
      ctx.fillStyle=v.core;ctx.globalAlpha=energy*.85;
      for(const sign of [-1,1]){
        ctx.beginPath();ctx.moveTo(sign*u*.14,0);ctx.lineTo(sign*u*(.25+t*.22),-u*.045);
        ctx.lineTo(sign*u*(.33+t*.28),0);ctx.lineTo(sign*u*(.25+t*.22),u*.045);ctx.fill();
      }
      ctx.restore();
      ctx.save();ctx.translate(x,y);const halo=ctx.createRadialGradient(0,0,0,0,0,u*.47);halo.addColorStop(0,v.light+'be');halo.addColorStop(.42,v.core+'66');halo.addColorStop(1,'#ffffff00');ctx.globalAlpha=energy*.78;ctx.fillStyle=halo;ctx.fillRect(-u*.48,-u*.48,u*.96,u*.96);ctx.rotate(-.65);
      const g=ctx.createLinearGradient(-u*.40,0,u*.40,0);g.addColorStop(0,'#ffffff00');g.addColorStop(.43,pal.glow+'aa');g.addColorStop(.5,'#ffffe5');g.addColorStop(.57,pal.glow+'aa');g.addColorStop(1,'#ffffff00');
      ctx.globalAlpha=energy*.98;ctx.fillStyle=g;ctx.fillRect(-u*.45,-u*.063,u*.90,u*.126);ctx.restore();
    }
  }
  function forge(i,color=3) {
    if (reduceMotion() || lightEffects() || slowFrames>=3 || scene.fx.length>=10) return;
    scene.fx.push({kind:'forge',index:i,t0:now(),ms:480,color:energyFor(color).light,core:energyFor(color).core});
  }
  function lens(fx,x,y,t) {
    const u=scene.cell,r=u*(.64-.24*ease(t)),alpha=impactEnvelope(t);
    ctx.save();ctx.translate(x,y);ctx.rotate(.85*t);
    const glow=ctx.createRadialGradient(0,0,0,0,0,u*.8);glow.addColorStop(0,'#fff8');glow.addColorStop(.36,fx.core+'b0');glow.addColorStop(1,'#ffffff00');ctx.globalAlpha=alpha*.75;ctx.fillStyle=glow;ctx.fillRect(-u*.8,-u*.8,u*1.6,u*1.6);
    ctx.globalAlpha=alpha;ctx.strokeStyle=fx.light||fx.color;ctx.lineWidth=u*.067;
    for(let k=0;k<4;k++){const a=k*studioTAU/4;ctx.beginPath();ctx.arc(0,0,r,a,a+.91);ctx.stroke();}
    ctx.globalAlpha=alpha*.95;ctx.strokeStyle='#ffffff';ctx.lineWidth=u*.025;ctx.beginPath();ctx.arc(0,0,r*.86,0,studioTAU);ctx.stroke();
    for(let k=0;k<5;k++){const a=k*studioTAU/5+t*.5;ctx.globalAlpha=alpha*.8;ctx.fillStyle=fx.color;ctx.beginPath();ctx.ellipse(Math.cos(a)*r,Math.sin(a)*r,u*.056,u*.018,a,0,studioTAU);ctx.fill();}
    ctx.restore();
  }
  function burst(tile,count=4){
    if(reduceMotion())return;
    const lite=lightEffects()||slowFrames>=3,cap=lite?20:82;
    count=Math.min(lite?2:count,Math.max(0,cap-scene.parts.length));
    if(!count)return;
    const [x,y]=center(Math.round(tile.y)*8+Math.round(tile.x)),u=scene.cell,pal=GEM_COLORS[tile.c]||GEM_COLORS[1],seed=tile.id||Math.round(x+y);
    // Uneven shard shapes and velocities, not confetti/stars. The cap is
    // enforced before allocating so a full-board clear cannot flood memory.
    for(let j=0;j<count;j++){
      const n=seed*97+j*61,angle=j/count*studioTAU+noise01(n)*.75,speed=u*(2.25+noise01(n+19)*4.0);
      scene.parts.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-u*.75,color:energyFor(tile.c).core,edge:energyFor(tile.c).light,shadow:pal.dark,size:u*(.045+noise01(n+7)*.103),born:now(),life:320+noise01(n+9)*260,spin:(noise01(n+12)-.5)*12,angle:noise01(n+33)*studioTAU,facet:noise01(n+55)});
    }
  }
  const unitCenter=i=>[(i%8)+.5,Math.floor(i/8)+.5];
  function addFx([kind,index,color,struck],cleared){
    if(reduceMotion())return;
    const light=lightEffects()||slowFrames>=3,cap=light?4:8;
    if(scene.fx.length>=cap)return;
    const tile=scene.tiles.get(scene.grid[index]),pal=energyFor(Number.isInteger(color)?color:tile?.c);
    const base={index,t0:now(),ms:light?260:530,color:pal.light,core:pal.core};
    const push=fx=>{if(scene.fx.length<cap)scene.fx.push({...base,...fx});};
    if(kind==='rh'||kind==='rv')push({kind:'volley',lines:[{index,vertical:kind==='rv',offset:0}]});
    else if(kind==='cross'||kind==='bombline'){
      const lines=[];
      for(const d of kind==='bombline'?[0,-1,1]:[0]){
        if(index+d*8>=0&&index+d*8<64)lines.push({index:index+d*8,vertical:false,offset:Math.abs(d)*.10});
        if(index%8+d>=0&&index%8+d<8)lines.push({index:index+d,vertical:true,offset:Math.abs(d)*.10+.045});
      }
      push({kind:'volley',lines,ms:light?300:580,combo:kind==='bombline'});
      if(kind==='bombline')push({kind:'nova',radius:1.68,ms:light?290:510,light});
    }else if(kind==='pick')push({kind:'blast',radius:.80,ms:300});
    else if(kind==='bomb'||kind==='bomb2')push({kind:'nova',radius:kind==='bomb2'?2.94:1.76,ms:light?310:570,light});
    else if(kind==='hammer')push({kind:'blast',radius:1.75,ms:light?300:580});
    else if(kind==='ball'||kind==='storm'||kind==='crystal'||kind==='bolt'){
      const counts=Array(6).fill(0);if(kind==='storm'&&tile?.s==='ball')for(const id of scene.grid){const q=scene.tiles.get(id);if(q&&q.s!=='ball'&&q.c>=0&&q.c<6)counts[q.c]++;}
      const col=kind==='storm'?(tile?.s==='ball'?counts.indexOf(Math.max(...counts)):tile?.c):color,from=unitCenter(index);
      const targets=(kind==='bolt'&&Array.isArray(struck)?struck.filter(i=>cleared.has(i)&&i!==index):scene.grid.map((id,i)=>scene.tiles.get(id)?.c===col&&cleared.has(i)?i:-1).filter(i=>i>=0&&i!==index)).sort((a,b)=>Math.hypot(...unitCenter(a).map((v,k)=>v-from[k]))-Math.hypot(...unitCenter(b).map((v,k)=>v-from[k]))).slice(0,light?8:14);
      // Chain discharge: each target is linked from the nearest already
      // energized node, not 14 straight spokes from the origin. A bounded
      // spanning tree creates readable forks and traveling pulses.
      const charged=[{point:from,depth:0}],waiting=[...targets],bolts=[];
      while(waiting.length){
        let best={distance:Infinity,at:0,parent:0};
        for(let k=0;k<waiting.length;k++){const end=unitCenter(waiting[k]);for(let j=0;j<charged.length;j++){const node=charged[j],distance=Math.hypot(end[0]-node.point[0],end[1]-node.point[1])+.08*node.depth;if(distance<best.distance)best={distance,at:k,parent:j};}}
        const i=waiting.splice(best.at,1)[0],end=unitCenter(i),parent=charged[best.parent],depth=parent.depth+1;
        const path=makeLightningPath(...parent.point,...end,17+index*19+i*113,light?4:Math.max(4,Math.min(9,Math.ceil(best.distance*2))));
        bolts.push({index:i,path,branch:light||best.distance<1.15?[]:boltBranches(path,index*37+i*13),offset:Math.min(.30,parent.depth*.055+bolts.length*.007)});
        charged.push({point:end,depth});
      }
      push({kind:'lightning',bolts,color:energyFor(col).light,core:energyFor(col).core,ms:light?300:560});
    }else if(kind==='all')push({kind:'sweep',ms:light?320:560});
    scene.shake=light?0:Math.min(kind==='all'||kind==='bomb2'||kind==='bombline'?3.0:2.4,scene.cell*.065);invalidate();
  }
  // Stroke only the growing end of a polyline. The dark colored corona is
  // intentionally wider than the razor-thin bright core, to feel electrical,
  // not like a flat white ruler. Branches grow a beat after the main path.
  function traceBolt(path,progress){
    const count=path.length-1,n=Math.max(0,Math.min(count,progress*count)),whole=Math.floor(n);
    ctx.beginPath();ctx.moveTo(scene.pad+path[0][0]*scene.cell,scene.pad+path[0][1]*scene.cell);
    for(let k=1;k<=whole;k++)ctx.lineTo(scene.pad+path[k][0]*scene.cell,scene.pad+path[k][1]*scene.cell);
    if(whole<count){const f=n-whole,[x,y]=path[whole],[xx,yy]=path[whole+1];ctx.lineTo(scene.pad+(x+(xx-x)*f)*scene.cell,scene.pad+(y+(yy-y)*f)*scene.cell);}
  }
  function drawLightning(fx,t,x,y){
    const u=scene.cell,lite=lightEffects()||slowFrames>=3;ctx.lineCap='round';ctx.lineJoin='round';
    for(const bolt of fx.bolts){
      const local=Math.max(0,Math.min(1,(t-bolt.offset)/(1-bolt.offset)));if(t<bolt.offset)continue;
      const reach=ease(Math.min(1,local*3.9)),fade=impactEnvelope(local);
      traceBolt(bolt.path,reach);
      ctx.globalAlpha=fade*.35;ctx.strokeStyle=fx.core;ctx.lineWidth=u*.46;ctx.stroke();
      ctx.globalAlpha=fade*.85;ctx.strokeStyle=fx.core;ctx.lineWidth=u*.20;ctx.stroke();
      ctx.globalAlpha=fade;ctx.strokeStyle=fx.color;ctx.lineWidth=u*.105;ctx.stroke();
      ctx.globalAlpha=fade;ctx.strokeStyle='#ffffff';ctx.lineWidth=Math.max(1.2,u*.043);ctx.stroke();
      if(!lite)for(const branch of bolt.branch){if(reach<branch.at)continue;traceBolt(branch.path,Math.min(1,(reach-branch.at)*5));ctx.globalAlpha=fade*.75;ctx.strokeStyle=fx.core;ctx.lineWidth=u*.075;ctx.stroke();ctx.globalAlpha=fade*.92;ctx.strokeStyle=fx.color;ctx.lineWidth=Math.max(.75,u*.030);ctx.stroke();}
      if(reach>.85){
        const [tx,ty]=center(bolt.index),rr=u*(.21+.43*ease(local)),g=ctx.createRadialGradient(tx,ty,0,tx,ty,rr);
        g.addColorStop(0,'#ffffffff');g.addColorStop(.19,fx.color+'ff');g.addColorStop(.43,fx.core+'8a');g.addColorStop(1,'#ffffff00');ctx.globalAlpha=fade*.86;ctx.fillStyle=g;ctx.fillRect(tx-rr,ty-rr,rr*2,rr*2);
        if(!lite){ctx.globalAlpha=fade*.76;ctx.strokeStyle=fx.color;ctx.lineWidth=u*.028;ctx.beginPath();ctx.arc(tx,ty,rr*.65,0,studioTAU);ctx.stroke();}
      }
    }
    const r=u*(.34+.57*ease(t)),g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#ffffffed');g.addColorStop(.2,fx.color+'dd');g.addColorStop(.5,fx.core+'7a');g.addColorStop(1,'#ffffff00');ctx.globalAlpha=impactEnvelope(t)*.9;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function drawVolley(fx,t){
    const u=scene.cell,lite=lightEffects()||slowFrames>=3,span=scene.size-scene.pad;
    for(const line of fx.lines){
      const [x,y]=center(line.index);const local=Math.max(0,(t-line.offset)/(1-line.offset));if(t<line.offset||local>=1)continue;
      const a=impactEnvelope(local);
      for(const d of [-1,1]){
        const limit=line.vertical?(d>0?span-y:y-scene.pad):(d>0?span-x:x-scene.pad);
        const travel=Math.min(1,local*2.85),head=Math.min(limit,travel*u*8),tail=Math.max(0,head-u*(fx.combo?3.8:2.8));
        ctx.save();ctx.translate(x,y);if(line.vertical)ctx.rotate(Math.PI/2);ctx.scale(d,1);
        // A travelling packet and tapered wake, leaving a narrow, fading trail.
        const g=ctx.createLinearGradient(tail,0,Math.max(tail+.01,head),0);g.addColorStop(0,'#ffffff00');g.addColorStop(.70,fx.color+'bb');g.addColorStop(1,'#f7ffff');
        ctx.globalAlpha=a*.24;ctx.strokeStyle=fx.core;ctx.lineWidth=u*.90;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(head,0);ctx.stroke();
        ctx.globalAlpha=a*.78;ctx.strokeStyle=fx.core;ctx.lineWidth=u*.40;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(head,0);ctx.stroke();
        ctx.globalAlpha=a;ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(tail,0);ctx.quadraticCurveTo(head-u*.80,-u*.37,head+u*.22,0);ctx.quadraticCurveTo(head-u*.80,u*.37,tail,0);ctx.closePath();ctx.fill();
        ctx.globalAlpha=a;ctx.strokeStyle='#f1faff';ctx.lineWidth=Math.max(1.2,u*.075);ctx.beginPath();ctx.moveTo(tail,0);ctx.lineTo(head,0);ctx.stroke();
        if(!lite){
          // The crystal tip is a moving solid projectile, with a separate hot wake.
          ctx.globalAlpha=a;const tip=ctx.createLinearGradient(head-u*.62,-u*.25,head,u*.25);tip.addColorStop(0,fx.core);tip.addColorStop(.45,fx.color);tip.addColorStop(1,'#fff');ctx.fillStyle=tip;studioPath(ctx,[[head+u*.18,0],[head-u*.36,-u*.29],[head-u*.17,0],[head-u*.36,u*.29]]);ctx.fill();
          ctx.globalAlpha=a*.80;ctx.strokeStyle=fx.color;ctx.lineWidth=u*.038;ctx.beginPath();ctx.moveTo(tail,.18*u);ctx.lineTo(head-.2*u,0);ctx.lineTo(tail,-.18*u);ctx.stroke();const hit=ctx.createRadialGradient(head,0,0,head,0,u*.47);hit.addColorStop(0,'#ffffff');hit.addColorStop(.32,fx.light||fx.color);hit.addColorStop(1,'#ffffff00');ctx.globalAlpha=a*.88;ctx.fillStyle=hit;ctx.fillRect(head-u*.47,-u*.47,u*.94,u*.94);}
        ctx.restore();
      }
    }
  }
  function drawNova(fx,t,x,y){
    const u=scene.cell,alpha=impactEnvelope(t),p=1-(1-t)**3;
    const r=u*(.18+(fx.radius-.18)*p),lite=fx.light||slowFrames>=3||scene.fx.length>5;
    ctx.translate(x,y);
    const bloom=ctx.createRadialGradient(0,0,0,0,0,r);
    bloom.addColorStop(0,'#fffbe9');bloom.addColorStop(.18,fx.color);
    bloom.addColorStop(.51,fx.core+'a8');bloom.addColorStop(.84,fx.core+'55');bloom.addColorStop(1,fx.core+'00');
    ctx.globalAlpha=alpha*(1-t)*.92;ctx.fillStyle=bloom;ctx.fillRect(-r,-r,2*r,2*r);
    // A broken pressure front, followed by tumbling, two-sided crystal shards.
    for(let i=0;i<(lite?1:2);i++){
      const rad=r*(i?.73:1);
      ctx.lineWidth=Math.max(1,u*(i?.043:.082)*(1-t));ctx.strokeStyle=i?fx.color:fx.core;
      ctx.globalAlpha=alpha*(1-.63*t);ctx.beginPath();ctx.arc(0,0,rad,0,studioTAU);ctx.stroke();
      ctx.lineWidth=Math.max(.65,u*.024);ctx.strokeStyle=i?'#ffda7d':'#fff9ed';
      for(let n=0;n<4;n++){const start=n*Math.PI/2+t*(i?-1:1);ctx.beginPath();ctx.arc(0,0,rad,start,start+1.1);ctx.stroke();}
    }
    if(lite)return;
    for(let n=0;n<18;n++){
      const seed=fx.index*41+n*13,ang=(n+.52*noise01(seed))*studioTAU/18;
      const dist=r*(.51+.65*noise01(seed+9)),dx=Math.cos(ang),dy=Math.sin(ang);
      const len=u*(.09+.16*noise01(seed+19))*(1-t*.65);
      ctx.save();ctx.translate(dx*dist,dy*dist+u*.47*t*t);
      ctx.globalAlpha=alpha*(.88-.45*t);ctx.rotate(ang);
      ctx.fillStyle=fx.core;ctx.beginPath();ctx.moveTo(-len*2.8,-len*.045);ctx.lineTo(0,-len*.28);ctx.lineTo(0,len*.28);ctx.fill();
      ctx.rotate(t*(n%2?5:-5));
      for(const side of [-1,1]){
        ctx.fillStyle=side<0?'#fffde9':n%4?fx.color:'#ffbe48';
        ctx.beginPath();ctx.moveTo(-len,0);ctx.lineTo(len*.1,side*len*.4);ctx.lineTo(len,0);ctx.fill();
      }
      ctx.restore();
    }
    studioSpark(ctx,0,0,u*.95*(1-t)**2,alpha);
  }
  function drawBox(fx,t,x,y){
    const d=scene.cell*(.97+.16*t),a=impactEnvelope(t);
    ctx.translate(x+scene.cell/2,y+scene.cell/2);ctx.strokeStyle=fx.color;
    ctx.lineWidth=scene.cell*.08;ctx.globalAlpha=a*.64;ctx.strokeRect(-d,-d,2*d,2*d);
    ctx.lineWidth=scene.cell*.029;ctx.strokeStyle='#fffbd4';ctx.globalAlpha=a;
    ctx.strokeRect(-d,-d,2*d,2*d);
    for(const k of [-1,1])for(const j of [-1,1])studioSpark(ctx,d*k,d*j,scene.cell*.22,a);
  }
  function drawBlast(fx,t,x,y){
    const u=scene.cell,lite=lightEffects()||slowFrames>=3,r=u*fx.radius*(.12+.91*ease(t)),a=impactEnvelope(t);
    ctx.save();ctx.translate(x,y);
    const core=u*(.27+.53*ease(t)),g=ctx.createRadialGradient(0,0,0,0,0,Math.max(.1,r));
    g.addColorStop(0,'#ffffffcf');g.addColorStop(.16,fx.color+'bb');g.addColorStop(.45,fx.core+'80');g.addColorStop(.75,fx.core+'44');g.addColorStop(1,'#ffffff00');
    ctx.globalAlpha=a*.82;ctx.fillStyle=g;ctx.fillRect(-r,-r,r*2,r*2);
    for(const [factor,width,alpha,color] of [[.89,.28,.55,fx.core],[.98,.10,.95,fx.color],[1.02,.036,1,'#ffffff']]){
      ctx.globalAlpha=a*alpha;ctx.strokeStyle=color;ctx.lineWidth=Math.max(.8,u*width);ctx.beginPath();ctx.arc(0,0,r*factor,0,studioTAU);ctx.stroke();
    }
    if(!lite){
      const inner=r*(.50+.16*ease(t));ctx.globalAlpha=a*.64;ctx.strokeStyle=fx.core;ctx.lineWidth=u*.07;ctx.beginPath();ctx.arc(0,0,inner,0,studioTAU);ctx.stroke();
      for(let n=0;n<12;n++){const angle=n*studioTAU/12+noise01(fx.index*13+n)*.33,len=r*(.76+.25*noise01(n*17+fx.index));ctx.globalAlpha=a*.80;ctx.strokeStyle=n%3?'#fff5dc':fx.color;ctx.lineWidth=u*(.018+.025*noise01(n+fx.index));ctx.beginPath();ctx.moveTo(Math.cos(angle)*r*.18,Math.sin(angle)*r*.18);ctx.lineTo(Math.cos(angle)*len,Math.sin(angle)*len);ctx.stroke();}
      const c=ctx.createRadialGradient(0,0,0,0,0,core*1.25);c.addColorStop(0,'#ffffff');c.addColorStop(.28,fx.color+'ef');c.addColorStop(1,'#ffffff00');ctx.globalAlpha=Math.max(0,1-t*2)*.9;ctx.fillStyle=c;ctx.fillRect(-core,-core,core*2,core*2);
    }
    ctx.restore();
  }
  const toolArt={hammer:25,cross:26,storm:27,pick:28,shuffle:29};
  function launchTool(id,index){
    if(reduceMotion()||lightEffects()||slowFrames>=3||!joyfulArt||!(id in toolArt)||scene.fx.length>=12)return;
    scene.fx.push({kind:'toolLaunch',tool:id,index,t0:now(),ms:420});
  }
  function drawToolLaunch(fx,t,x,y){
    const u=scene.cell,s=Math.sin(Math.PI*t),easeIn=ease(Math.min(1,t*2.7));
    ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=Math.max(0,Math.min(1,(1-t)*2));
    const yy=y+u*1.15*(1-easeIn)-u*.18*s;
    ctx.translate(x,yy);ctx.rotate((1-easeIn)*-.45+s*.12);
    drawJoyfulSprite(ctx,toolArt[fx.tool],0,0,u*(.6+1.0*s));
    ctx.restore();
  }
  function drawSweep(fx,t){
    const u=scene.cell,span=scene.size-2*scene.pad,x=scene.pad+ease(t)*span,a=1-t;
    const w=u*.95,g=ctx.createLinearGradient(x-w,0,x+w,0);
    g.addColorStop(0,'#ffffff00');g.addColorStop(.22,'#7cb7e855');g.addColorStop(.40,'#9fa1e9aa');g.addColorStop(.5,'#fff4dcdd');g.addColorStop(.6,'#d1bbeb99');g.addColorStop(.83,'#f6bf7855');g.addColorStop(1,'#ffffff00');
    ctx.globalAlpha=a*.82;ctx.fillStyle=g;ctx.fillRect(x-w,scene.pad,w*2,span);
    ctx.globalAlpha=a*.62;ctx.strokeStyle='#fcf8e4';ctx.lineWidth=u*.035;ctx.beginPath();ctx.moveTo(x,scene.pad);ctx.lineTo(x,scene.pad+span);ctx.stroke();
  }
  function rim(t,depth) {
    const inset=scene.pad+1,span=scene.size-2*inset;
    ctx.save();studioRound(ctx,inset,inset,span,span,scene.size*.024);ctx.globalAlpha=Math.sin(t*Math.PI)*.48;ctx.strokeStyle=depth>1?'#f4d4a2':'#93d5ed';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
  }
  function drawEffects(time){
    scene.fx=scene.fx.filter(f=>time-f.t0<f.ms);scene.parts=scene.parts.filter(p=>time-p.born<p.life);scene.floaters=scene.floaters.filter(p=>time-p.t0<950);
    for(const fx of scene.fx){
      const t=Math.max(0,(time-fx.t0)/fx.ms),[x,y]=center(fx.index);ctx.save();
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1-t;
      if(fx.kind==='contact')contact(fx,t);
      else if(fx.kind==='forge')lens(fx,x,y,t);
      else if(fx.kind==='rim')rim(t,fx.depth);
      else if(fx.kind==='volley')drawVolley(fx,t);
      else if(fx.kind==='nova')drawNova(fx,t,x,y);
      else if(fx.kind==='square')drawBox(fx,t,x,y);
      else if(fx.kind==='blast')drawBlast(fx,t,x,y);
      else if(fx.kind==='sweep')drawSweep(fx,t);
      else if(fx.kind==='toolLaunch')drawToolLaunch(fx,t,x,y);
      else if(fx.kind==='lightning')drawLightning(fx,t,x,y);
      ctx.restore();
    }
    for(const part of scene.parts){
      const dt=Math.max(0,(time-part.born)/1000),alpha=Math.max(0,1-(time-part.born)/part.life),r=part.size;
      ctx.save();ctx.globalAlpha=alpha*.90;ctx.translate(part.x+part.vx*dt,part.y+part.vy*dt+scene.cell*4.5*dt*dt);ctx.rotate(part.angle+dt*part.spin);
      studioPath(ctx,[[0,-r],[r*.65,-r*.25],[r*.43,r*.81],[-r*.57,r*.42]]);ctx.fillStyle=part.shadow;ctx.fill();
      studioPath(ctx,[[0,-r],[r*.65,-r*.25],[-r*.07,r*.02],[-r*.57,r*.42]]);ctx.fillStyle=part.color;ctx.fill();
      if(part.facet>.42){studioPath(ctx,[[0,-r],[r*.65,-r*.25],[-r*.07,r*.02]]);ctx.fillStyle=part.edge;ctx.fill();}ctx.restore();
    }
    for(const floater of scene.floaters){const t=(time-floater.t0)/950;ctx.save();ctx.globalAlpha=Math.min(1,(1-t)*2.2);ctx.translate(floater.x,floater.y-scene.cell*t*.8);ctx.scale(1+Math.sin(Math.min(1,t*3)*Math.PI)*.14,1+Math.sin(Math.min(1,t*3)*Math.PI)*.14);ctx.textAlign='center';ctx.direction='ltr';ctx.font=`800 ${Math.round(scene.cell*(floater.big?.71:.50))}px system-ui,sans-serif`;ctx.lineWidth=3.2;ctx.strokeStyle='#0c143d';ctx.strokeText(floater.text,0,0);ctx.fillStyle='#fff5d4';ctx.shadowColor='#f8bb5770';ctx.shadowBlur=5;ctx.fillText(floater.text,0,0);ctx.restore();}
  }
  async function animate(last,{skipSwap=false}={}){
    const token=epoch,pull=scene.pull;if(!last?.before)return false;let extraShown=false;const multi=Array.isArray(last.heroWaves),speed=multi?Math.min(.94,Math.max(.56,7/Math.max(1,last.phases.length))):1;scene.fx=[];scene.parts=[];scene.floaters=[];scene.shake=0;scene.pull=null;scene.selection=-1;scene.hint=null;scene.aim=[];setBoard(last.before);
    if(last.kind==='swap'){if(skipSwap){const a=scene.tiles.get(scene.grid[last.a]),b=scene.tiles.get(scene.grid[last.b]);if(a&&b){[a.x,b.x]=[b.x,a.x];[a.y,b.y]=[b.y,a.y];[scene.grid[last.a],scene.grid[last.b]]=[scene.grid[last.b],scene.grid[last.a]];}}else if(!await swap(last.a,last.b,false,token,pull))return false;}
    for(let k=0;k<(last.phases?.length||0);k++){
      if(!active(token))return false;const phase=last.phases[k],pace=multi?speed:Math.max(.80,1-.065*k);if(phase.heroWaveStart){const wave=last.heroWaves?.[phase.heroWave-1];if(wave){if(wave.mechanic==='collect'){for(const i of wave.origins){const tile=scene.tiles.get(scene.grid[i]);if(tile)tile.alpha=0;}invalidate();}await onHeroWave({last,wave,board:scene.board});if(!active(token))return false;}}if(k===0&&last.kind==='booster'&&!multi)launchTool(last.booster,last.cell??27);if(phase.heroForge){
        const ids=[...(phase.made||[]).map(([i])=>i),...(phase.recolored||[])],tiles=ids.map(i=>scene.tiles.get(scene.grid[i])).filter(Boolean);
        for(const tile of tiles){forge(tile.y*8+tile.x,tile.c);burst(tile,5);}
        onSound('made',0);if(!await tween(220*speed,t=>{for(const tile of tiles){tile.scale=1+.16*Math.sin(t*Math.PI);tile.alpha=1-t*.5;}},token))return false;
        setBoard(phase.board);const forged=ids.map(i=>scene.tiles.get(scene.grid[i])).filter(Boolean);
        for(const tile of forged){forge(tile.y*8+tile.x,tile.c);tile.scale=.4;}
        if(!await tween(240*speed,t=>{for(const tile of forged)tile.scale=.4+.6*t+.18*Math.sin(t*Math.PI);},token))return false;
        for(const tile of forged)tile.scale=1;continue;
      }if(phase.shuffle){onCascade(phase.booster?'خلطة سحرية! ✨':'نرتّب فرصة جديدة',true);if(phase.booster)onSound('special',0,'shuffle');if(!await tween(phase.booster?260:180,t=>{for(const tile of scene.tiles.values()){tile.scale=1-t*.7;if(phase.booster)tile.alpha=1-t*.6;}},token))return false;setBoard(phase.board);
        // 33.10.5: «الخلطة» — the three gems it turns special pop in
        const grown=(phase.made||[]).map(([i])=>scene.tiles.get(scene.grid[i])).filter(Boolean);if(grown.length){grown.forEach(t=>{t.scale=0;burst(t,7);forge(t.y*8+t.x,t.c);});onSound('made',0);if(!await tween(320,t=>{for(const tile of grown)tile.scale=Math.min(1.25,t*1.5)-Math.max(0,t-.7)*.8;},token))return false;grown.forEach(t=>{t.scale=1;});}continue;}
      const gone=(phase.clear||[]).map(i=>scene.tiles.get(scene.grid[i])).filter(Boolean);
      // The engine confirmed a qualifying direct match. Announce at the
      // first impact, prior to every clear/refill/cascade, once per replay.
      if(last.extra===true&&!extraShown&&gone.length){extraShown=true;onExtra(last);
        if(last.square&&!reduceMotion()&&!lightEffects()&&scene.fx.length<7){
          const index=last.square[0],tile=scene.tiles.get(scene.grid[index]);
          scene.fx.push({kind:'square',index,t0:now(),ms:370,color:energyFor(tile?.c).light});
        }}
      const effect=phase.fx?.[0]?.[0] || '';
      const cleared=new Set(phase.clear||[]);(phase.fx||[]).forEach(fx=>addFx(fx,cleared));
      if(!effect||gone.length<=10)impactLight(gone,k);
      if(k>=2&&!reduceMotion()&&!lightEffects()&&slowFrames<3&&scene.fx.length<10)scene.fx.push({kind:'rim',index:0,depth:k,t0:now(),ms:340});
      const step=Math.max(1,Math.ceil(gone.length/18));for(let j=0;j<gone.length;j+=step)burst(gone[j],effect?7:4);
      // Reduced-motion replays settle synchronously. Play only a single chord,
      // even if the engine resolved many phases on the very same frame.
      if (!reduceMotion() || k===0) {
        onSound(effect?'special':'match',k,effect,0,gone[0]?.c);
        // A chained rocket or lightning still has its own audible impact.
        if(effect&&!lightEffects()&&!reduceMotion()){const family=name=>['rh','rv','cross','bombline'].includes(name)?'arrow':name==='bolt'?'bolt':/bomb|hammer/.test(name)?'bomb':['crystal','all','storm','ball'].includes(name)?'crystal':name;const found=new Set([family(effect)]);for(const [secondary] of phase.fx||[]){const id=family(secondary);if(found.has(id)||found.size>=3)continue;found.add(id);onSound('special',k,secondary,1);}}
        if(phase.made?.length)onSound('made',k);
      }
      onPhase({depth:phase.heroDepth??k,phase,effect,gone,seat:last.seat,instant:reduceMotion()});
      if (phase.pts && !reduceMotion()) {
        const sum=(phase.clear||[]).reduce((v,i)=>[v[0]+i%8,v[1]+Math.floor(i/8)],[0,0]),count=Math.max(1,phase.clear.length);
        const x=scene.pad+(sum[0]/count+.5)*scene.cell, y=scene.pad+(sum[1]/count+.5)*scene.cell;
        scene.floaters.length=0;scene.floaters.push({text:'+'+phase.pts,x:Math.max(scene.cell,Math.min(x,scene.size-scene.cell)),y:Math.max(y,scene.cell*1.42),t0:now(),big:phase.pts>=15||k>=2});
      }
      const lineStrike=['rh','rv','cross','bombline'].includes(effect);
      const explosion=effect==='bomb'||effect==='bomb2';
      const clearTime=(lineStrike?270:explosion?265:effect?230:180)*pace;
      if(!await tween(clearTime,t=>{for(const tile of gone){const origin=phase.fx?.[0]?.[1]??27,dist=Math.hypot(tile.x-origin%8,tile.y-Math.floor(origin/8)),delay=effect?Math.min(lineStrike?.68:.44,dist*(lineStrike?.093:explosion?.14:.060)):0,local=Math.max(0,(t-delay)/(1-delay));tile.scale=1+.12*Math.sin(local*Math.PI)-.24*local;tile.alpha=phase.heroMechanic==='collect'?0:1-local;}},token))return false;
      for (const [i] of phase.made||[]) { const color=scene.tiles.get(scene.grid[i])?.c;scene.tiles.delete(scene.grid[i]); forge(i,color); }
      gone.forEach(tile=>scene.tiles.delete(tile.id));onScore(last.seat,phase.pts||0);
      const changes=[],made=new Set((phase.made||[]).map(([index])=>index)),fresh=Array(8).fill(0);phase.board.forEach((t,i)=>{if(!scene.tiles.has(t.i)&&!made.has(i))fresh[i%8]++;});
      phase.board.forEach((t,i)=>{const x=i%8,y=Math.floor(i/8);let tile=scene.tiles.get(t.i);if(!tile){tile={id:t.i,c:t.c,s:t.s,x,y:made.has(i)?y:y-fresh[x]-.4,scale:made.has(i)?0:1,alpha:1};scene.tiles.set(t.i,tile);}tile.c=t.c;tile.s=t.s;changes.push({tile,x0:tile.x,y0:tile.y,x,y,made:made.has(i)});});
      const distance=Math.max(1,...changes.map(m=>m.y-m.y0));scene.board=phase.board;
      // Keep a column together. Ease out at the cell centre without reversing
      // direction or intersecting the next stone on long falls.
      const falling=changes.filter(m=>m.made||m.y!==m.y0||m.x!==m.x0);
      // Lower stones land first. Each column keeps its ordering throughout.
      for(const m of falling)m.lag=lightEffects()?0:(7-m.y)*.011+Math.abs(m.x-3.5)*.006;
      let landed=false;
      if(!await tween(Math.min(445,156+108*Math.sqrt(distance))*pace,t=>{
        if(!landed&&t>=.86&&falling.length){
          landed=true;if(k<3&&!lightEffects())onSound('land',k,'',0,falling.length);
        }
        for(const m of falling){
          const u=Math.max(0,(t-m.lag)/(1-m.lag)),q=Math.min(1,u/.935);
          // Constant acceleration, then a short braking interval before contact.
          const e=q<.72?q*q/.72:1-(1-q)**2/.28;
          m.tile.x=m.x0+(m.x-m.x0)*e;m.tile.y=m.y0+(m.y-m.y0)*e;
          m.tile.scale=m.made?Math.min(1,u*2)*(1+.1*Math.sin(u*Math.PI)):1-.017*Math.sin(Math.PI*Math.max(0,(u-.87)/.13));
        }
      },token))return false;
      changes.forEach(m=>{m.tile.x=m.x;m.tile.y=m.y;m.tile.scale=1;m.tile.alpha=1;});scene.grid=phase.board.map(t=>t.i);
    }
    invalidate();return active(token);
  }
  return Object.freeze({setBoard,resize,geometry,showPull,configure,invalidate,cancel,animate,swap,render,get board(){return scene.board;},get selected(){return scene.selection;},get cursor(){return scene.cursor;},get hint(){return scene.hint;}});
}
