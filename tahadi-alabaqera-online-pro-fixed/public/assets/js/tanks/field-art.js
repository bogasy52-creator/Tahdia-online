import {liveries,stencil} from './finishes.js?v=33.59.41-iron1';
import {MARKS,PAINTS} from './royale.js?v=33.59.41-iron1';
import {SHOP_ITEMS} from './cosmetics.js?v=33.59.41-iron1';
const assets=new Map(),painted=new Map(),patterns=new Map();
export function sprite(id,notify){
 if(typeof Image==='undefined')return null;
 let entry=assets.get(id);
 if(!entry){
  const im=new Image(),callbacks=new Set();entry={callbacks};assets.set(id,entry);
  im.onload=()=>{entry.im=im;for(const draw of callbacks)draw();callbacks.clear()};
  im.onerror=()=>{entry.failed=true;for(const draw of callbacks)draw();callbacks.clear()};
  im.src='/assets/tanks/field/'+id+'.webp';
 }
 if(notify&&!entry.im&&!entry.failed&&entry.callbacks.size<80)entry.callbacks.add(notify);
 return entry.im||null
}
function surface(w,h){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv
}
export function waiting(id){return assets.has(id)&&!assets.get(id).failed&&!assets.get(id).im}
export function finish(id,k={},redraw,mini=false){
 const im=sprite(id,redraw);if(!im)return null;
 const skin=k.skin||0,paint=k.paint||0;
 if(!skin&&!paint)return im;
 const key=id+'-'+skin+'-'+paint+'-'+mini;
 if(painted.has(key)){const hit=painted.get(key);painted.delete(key);painted.set(key,hit);return hit}
 const w=mini?164:im.width,h=Math.round(im.height*w/im.width),cv=surface(w,h),c=cv.getContext('2d');
 let pattern=patterns.get(skin);
 if(!pattern||paint){
  pattern=surface(512,320);
  if(skin)stencil(pattern.getContext('2d'),skin);
  if(!paint)patterns.set(skin,pattern)
 }
 if(paint){
  const brush=pattern.getContext('2d');brush.globalAlpha=skin?.21:1;brush.fillStyle=PAINTS[paint];brush.fillRect(0,0,512,320);
 }
 c.drawImage(im,0,0,w,h);
 // Keep the dark tread recesses, bright welds and glass from the original render.
 c.globalCompositeOperation='source-atop';c.globalAlpha=skin?.77:.44;
 c.drawImage(pattern,0,0,w,h);
 c.globalCompositeOperation='overlay';c.globalAlpha=1;c.drawImage(im,0,0,w,h);
 c.globalCompositeOperation='multiply';c.globalAlpha=.15;c.drawImage(im,0,0,w,h);
 c.globalCompositeOperation='destination-in';c.globalAlpha=1;c.drawImage(im,0,0,w,h);
 if(painted.size>=42)painted.delete(painted.keys().next().value);
 painted.set(key,cv);return cv
}
export function plate(canvas,k,redraw,mini=false,jet=false,t=0){
 const im=finish('portrait'+(k.model||0),k,redraw,mini);
 if(!im)return false;
 const rect=mini?null:canvas.getBoundingClientRect(),swap=window.innerHeight>window.innerWidth&&document.body.classList.contains('tanks-page');
 const width=mini?180:Math.round((canvas.clientWidth||(swap?rect.height:rect.width))*Math.min(devicePixelRatio,2));
 const height=mini?117:Math.round((canvas.clientHeight||(swap?rect.width:rect.height))*Math.min(devicePixelRatio,2));
 if(!width||!height)return false;
 if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;
 const c=canvas.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,width,height);
 const s=Math.min(.96*width/im.width,(mini?.98:.91)*height/im.height),w=im.width*s,h=im.height*s;
 const x=(width-w)/2,y=height*(mini?.5:.535)-h/2;
 c.save();c.translate(x,y);c.scale(w,h);
 const shadow=c.createRadialGradient(.55,.84,.03,.55,.84,.42);
 shadow.addColorStop(0,'#000e');shadow.addColorStop(.66,'#0009');shadow.addColorStop(1,'#0000');
 c.save();c.translate(0,.84);c.scale(1,.32);c.translate(0,-.84);c.fillStyle=shadow;c.fillRect(0,0,1,1.5);c.restore();
 if(jet){
  const tone=SHOP_ITEMS.trail[k.trail||0]?.tone||'#ffb96b';
  const plume=c.createLinearGradient(.85,0,1.15,0);plume.addColorStop(0,'#fff3c4');plume.addColorStop(.48,tone);plume.addColorStop(1,tone+'00');
  c.fillStyle=plume;c.beginPath();c.ellipse(.93,.59,.19+.03*Math.sin(t*.03),.05,.05,0,Math.PI*2);c.fill();
 }
 c.drawImage(im,0,0,1,1);
 if(k.mark||k.trim){
  const point=[[.67,.61],[.68,.61],[.62,.60],[.67,.60],[.6,.65]][k.model||0];
  c.translate(...point);c.transform(.003,-.001,0,.004,0,0);
  c.fillStyle=k.trim?SHOP_ITEMS.trim[k.trim].tone:liveries[k.skin||0][2];c.fill(new Path2D(MARKS[k.mark||0]),'evenodd')
 }
 c.restore();return true
}
