import {theaters,validMap} from './theaters.js?v=33.59.41-iron1';
import {tankMap,TANKS} from './core.js?v=33.59.41-iron1';
import {sprite} from './field-art.js?v=33.59.41-iron1';
let current=7;
try{const saved=localStorage.getItem('tank-field');if(saved!==null&&validMap(+saved))current=+saved}catch{}
export const selectedMap=()=>current;
function survey(canvas,id){
 const img=sprite(theaters[id][1],()=>{if(canvas.isConnected&&canvas.dataset.map===String(id))survey(canvas,id)});
 const {W,H}=TANKS;
 canvas.dataset.map=id;canvas.width=588;canvas.height=504;
 const c=canvas.getContext('2d');c.scale(.4,.4);c.translate(0,W);c.rotate(-Math.PI/2);
 if(img)c.drawImage(img,0,0,W,H);
 c.fillStyle='#0c17277d';c.fillRect(0,0,W,H);
 for(const {type,x,y,w,h} of tankMap(id)){
  c.fillStyle='#111b22a8';c.fillRect(x-8,y+9,w,h);
  c.fillStyle=type==='stone'?'#e1d4b7':type==='crate'?'#efa84e':'#ed6f51';c.fillRect(x,y,w,h);
 }
 c.strokeStyle='#eae4d5';c.lineWidth=5;c.strokeRect(3,3,W-6,H-6);
 c.beginPath();c.arc(W/2,H/2,105,0,Math.PI*2);c.strokeStyle='#ffda8b';c.stroke()
}
export function mapButton(){
 const btn=document.createElement('button');btn.type='button';btn.className='tg-field-open';
 const label=()=>btn.textContent='⌖ '+theaters[current][0];label();
 btn.onclick=()=>{
  const dlg=document.createElement('dialog');dlg.className='tg-fields';dlg.dir='rtl';dlg.setAttribute('aria-label','اختيار الساحة');
  let pick=current;
  dlg.innerHTML='<aside><canvas></canvas><b></b><small></small></aside><section><header>ساحات القتال<button data-back aria-label="رجوع">×</button></header><div>'+
   theaters.map((t,id)=>'<button data-id="'+id+'" style="background-image:linear-gradient(90deg,#09121a66,#08111de6),url(/assets/tanks/field/'+t[1]+'.webp)">'+t[0]+'</button>').join('')+'</div><button data-use>اعتماد الساحة</button></section>';
  function draw(id){
   pick=id;survey(dlg.querySelector('canvas'),id);
   dlg.querySelector('b').textContent=theaters[id][0];dlg.querySelector('small').textContent=theaters[id][2];
   for(const b of dlg.querySelectorAll('[data-id]'))b.setAttribute('aria-pressed',String(+b.dataset.id===id))
  }
  dlg.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if('id'in b.dataset){draw(+b.dataset.id);return}
   if('use'in b.dataset){current=pick;try{localStorage.setItem('tank-field',String(pick))}catch{}label()}
   dlg.close()
  };
  dlg.onclose=()=>dlg.remove();document.body.append(dlg);dlg.showModal();draw(pick)
 };return btn
}
