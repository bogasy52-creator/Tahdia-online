import {COURTS,RULES,SPORTS} from './league.js';
import {COLORS,SLIMES} from './ring.js?v=5';
export const ART=['reef','temple','polar'].map(k=>'/assets/brand/tower/'+k+'.webp');
export function cupMenu(ring,open,solo,net){
 const $=id=>document.getElementById(id);
 const choice={first:0,split:false,size:2};
 function skin(){
  $('cupSkin').textContent=SLIMES[ring.skin]+'  ↻';
  $('cupSkin').style.setProperty('--slime',COLORS[ring.skin]);
 }
 $('cupSkin').onclick=()=>{ring.choose(ring.skin+1);skin();};
 $('cupEntry').onclick=()=>{skin();open();};
 COURTS.forEach((court,i)=>{
  const b=document.createElement('button'),name=document.createElement('b'),note=document.createElement('small');
  name.textContent=SPORTS[i];note.textContent=court;b.style.setProperty('--art','url('+ART[i]+')');
  b.append(name,note);$('cupCourts').append(b);
  const link=b.cloneNode(true);
  link.onclick=()=>{b.click();$('cupEntry').click();};
  $('courtLinks').append(link);
 });
 function bind(id,select){
  const buttons=[...$(id).children];
  buttons.forEach((b,i)=>b.onclick=()=>{
   buttons.forEach(v=>v.setAttribute('aria-pressed',String(v===b)));
   select(i);
   $('cupDetails').textContent=(choice.split?'يتوزّع الأصدقاء بالتناوب.':'أول '+choice.size+' لاعبين في فريق واحد.')+' نكمّل العدد بلاعبين آليين.';
  });
  buttons[0].click();
 }
 bind('cupCourts',i=>{choice.first=i;$('cupRule').textContent=RULES[i];});
 bind('cupSize',i=>choice.size=i+2);bind('cupSide',i=>choice.split=!!i);
 $('cupSolo').onclick=()=>solo({...choice});$('cupNet').onclick=()=>net({...choice});
}
