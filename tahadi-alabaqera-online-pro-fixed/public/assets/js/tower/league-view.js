import {altars,coils,direction,COURTS,SPORTS,LIMIT} from './league.js';
import {ART} from './league-menu.js';
import {COLORS} from './ring.js?v=5';
const tau=Math.PI*2,team=['#35ffed','#ff5288'],gold='#ffcf51',white='#fffce4',navy='#07172b';
const $=id=>document.getElementById(id);
function set(id,text){const e=$(id);if(e.textContent!==text)e.textContent=text;}
const X=x=>200+x*40,Y=z=>300+z*40;
export function leagueView(canvas,initial,me,audio,reduced=false,online=false){
 const ctx=canvas.getContext('2d'),bodies=new Map(),particles=[],m=initial.map;
 const pic='url('+ART[m]+')';
 canvas.style.backgroundImage=pic;
 $('twRing').style.setProperty('--pitch',pic);
 set('ringStage',COURTS[m]+'  ·  '+SPORTS[m]);$('ringHint').hidden=true;
 const ratio=Math.min(2,Math.max(1,devicePixelRatio));
 canvas.width=400*ratio;canvas.height=600*ratio;
 ctx.scale(ratio,ratio);
 let lastHit=0,lastDash=0,owner='',total=0,burst=0;
 const path=(color,width=1)=>{
  if(color){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
 };
 function orb(x,y,r,color,ry=r,border=null,width=1,tilt=0){
  ctx.beginPath();ctx.ellipse(x,y,r,ry,tilt,0,tau);
  if(color){ctx.fillStyle=color;ctx.fill();}
  path(border,width);
 }
 function line(color,w,...coords){
  ctx.beginPath();ctx.moveTo(coords[0],coords[1]);
  for(let i=2;i<coords.length;i+=2)ctx.lineTo(coords[i],coords[i+1]);
  path(color,w);
 }
 function label(x,y,str,color=white,size=14){
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
  ctx.font='900 '+size+'px system-ui,sans-serif';ctx.lineWidth=3.5;ctx.strokeStyle='#03132acc';
  ctx.strokeText(str,x,y);ctx.fillText(str,x,y);
 }
 function arc(x,y,r,portion,ink,w,start=-.25){
  ctx.beginPath();ctx.arc(x,y,r,tau*start,tau*(start+Math.min(1,portion)));path(ink,w);
 }
 function gradient(x,y,r,...colors){
  const g=ctx.createRadialGradient(x,y,.2,x,y,r);
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;
 }
 function emit(x,y,color,n){
  if(reduced)return;
  for(let i=0;i<n&&particles.length<96;i++){
   const a=Math.random()*tau,v=40+Math.random()*135;
   particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,color,t:.28+Math.random()*.28});
  }
 }
 function splashes(dt){
  for(let i=particles.length-1;i>=0;i--){
   const f=particles[i];f.t-=dt;
   if(f.t<=0){particles.splice(i,1);continue;}
   f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=350*dt;
   orb(f.x,f.y,6*f.t,f.color,9*f.t,'#fff9',.8,f.vx*.013);
  }
 }
 function reef(s){
  const ink='#bdfafa88';
  line(ink,1.35,49,300,351,300);orb(200,300,55,'#003b681e',55,ink,1.6);
  for(let side=0;side<2;side++){
   ctx.save();ctx.translate(200,side?60:540);if(!side)ctx.rotate(Math.PI);
   const c=team[side];
   ctx.fillStyle='#041729a8';ctx.fillRect(-76,-21,152,22);
   for(let i=-70;i<76;i+=12)line(c+'80',1,i,-20,i-5,1);
   for(let i=-20;i<0;i+=6)line(c+'80',1,-76,i,76,i);
   ctx.beginPath();ctx.arc(0,0,95,.14,Math.PI-.14);path(ink,1.2);
   for(const w of [10,4,1.3])line(w===10?c+'55':w===4?c:white,w,-77,8,-77,-22,77,-22,77,8);
   for(let x=-30;x<=30;x+=30)line(c,2,x-6,18,x,13,x+6,18);
   ctx.restore();
  }
 }
 function temple(s){
  for(const pad of altars(s)){
   const x=X(pad.x),y=Y(pad.z);
   orb(x,y,48,'#4422398f',48,'#ffdea7',1.5);orb(x,y,38,'#432544bd',38,gold,1.5);
   for(let i=0;i<12;i++){
    const a=i*tau/12+(reduced?0:s.t*.31);
    line(gold,3,x+32*Math.cos(a),y+32*Math.sin(a),x+36*Math.cos(a),y+36*Math.sin(a));
   }
   for(let k=0;k<2;k++){
    const lit=s.roster.some(p=>p.team===k&&!p.hit&&Math.hypot(pad.x-p.x,pad.z-p.z)<1.03);
    arc(x,y,43,.46,team[k]+(lit?'ff':'61'),5,k*.5+.02);
    if(s.banks[k])arc(x,y,50+k*5,s.banks[k]/88,team[k],4);
   }
   label(x,y,'✦','#ffed99',27);
  }
 }
 function polar(s){
  ctx.fillStyle='#06193263';ctx.fillRect(173,70,54,460);
  for(let y=74;y<=527;y+=14)line('#342835b0',5,170,y,230,y);
  for(const x of [181,219]){
   line('#233952',6,x,68,x,532);line('#d4f3ff',2,x-1,68,x-1,532);
  }
  for(let k=0;k<2;k++){
   const dir=k?1:-1;
   for(let i=1;i<=3;i++){
    const y=300+70*dir*i;
    line(team[k],2,152,y,248,y);
    label(143,y,i<=s.flags[k]?'✓':i===3?'★':'+1',team[k]);
   }
   const x=X(coils[k].x);
   orb(x,300,27,'#061e42cd',27,'#b2f5ff',1.8);
   arc(x,300,24,1-s.coil[k]/8,gold,4);
   if(!s.coil[k])line(gold,5,x+4,286,x-6,301,x+5,300,x-4,314);
   else label(x,300,String(Math.ceil(s.coil[k])));
  }
  const y=Y(s.cart),c=s.pressure>0?team[1]:s.pressure<0?team[0]:white;
  orb(200,y,81,c+'25',81,c,2);
  ctx.save();ctx.translate(200,y);
  for(let i=-1;i<=1;i+=2)for(const j of [-1,1])orb(i*22,j*16,6,navy,10,gold,1.5);
  ctx.fillStyle='#243950';ctx.fillRect(-20,-25,40,50);ctx.strokeStyle='#f4ab49';ctx.lineWidth=3;ctx.strokeRect(-20,-25,40,50);
  for(const j of [-1,1])line('#ffc773',5,-22,j*26,22,j*26);
  orb(0,0,17,gradient(-5,-7,24,white,c,'#2b5a97'),17,'#deb46f',3);
  if(s.pressure)label(0,0,s.pressure>0?'↓':'↑',white,22);
  if(s.pressure&&!reduced&&Math.random()<.22)emit(183,300+40*s.cart,white,2);
  ctx.restore();
 }
 function slime(p,b,t,mine){
  const x=X(b.x),y=Y(b.z),skin=COLORS[p.skin],c=team[p.team],speed=Math.hypot(p.vx,p.vz);
  const wobble=reduced?0:Math.sin(t*8+p.lane*2),look=Math.sign(p.vx);
  ctx.save();ctx.translate(x,y);
  if(p.dash||p.boost){
   for(let k=3;k>0;k--)orb(-p.vx*2*k,-p.vz*2*k,20-k*2,skin+'48',14-k);
  }
  orb(0,8,24,'#03112e85',15);
  orb(0,6,23,c+'31',17,c,mine?3:2);
  if(p.guard)orb(0,-3,29,'#c4fffc38',29,'#eeffff',2);
  if(p.help){
   arc(0,0,30,1,c,2);label(0,-39,'+',c,20);
  }
  if(mine){
   const h=-49+wobble*2;
   ctx.beginPath();ctx.moveTo(-8,h);ctx.lineTo(8,h);ctx.lineTo(0,h+9);ctx.closePath();
   ctx.fillStyle=gold;ctx.fill();path(navy,1.8);
  }
  // A spring trails the feet, carrying the shoulders and eyes through turns.
  ctx.translate(0,-3);
  ctx.transform(1,b.lagZ*.018,b.lagX*.032,1,0,0);
  const squash=p.hit?.67:1+wobble*.043-Math.min(.1,speed*.01);
  ctx.scale(1/Math.sqrt(squash),squash);
  const band=['#ed383c','#ffc945','#113464','#c82a39','#efab38','#5649ab','#131423','#36b5d3','#8a346e','#c62531'][p.skin];
  // Distinct silhouettes retain the same collision footprint.
  const height=[1.06,1.17,.92,.93,1.14,1.04,.98,1.11,.92,1][p.skin];
  ctx.scale(1/Math.sqrt(height),height);
  const gel=gradient(-9,-14,36,white,skin,skin,'#06204d');
  const side=look||1;
  for(const i of [-1,1]){
   if([0,6,8].includes(p.skin)&&i===-side){
    line('#480f29',6,i*13,-13,i*25,-15+wobble*3,i*31,-10+wobble*3);
    line(band,4,i*13,-13,i*25,-15+wobble*3,i*31,-10+wobble*3);
   }
   const arm=p.arm&&i===(Math.sign(p.ax)||1)?Math.sin(p.arm/.28*Math.PI):0;
   const norm=Math.hypot(p.ax,p.az)||1;
   const u=i*18+arm*p.ax/norm*35,v=4+arm*p.az/norm*41+i*wobble*2;
   line('#072247',11,8*i,3,u,v);line(skin,8,8*i,3,u,v);orb(u,v,6,skin,6,'#142040',1.1);
   orb(u-1,v-2,2,white,1);
  }
  if(p.skin===8)for(const i of [-1,1])orb(i*9,-21,5,skin,10,navy,1.5,i*.24);
  if([1,4].includes(p.skin))for(const i of [-1,1]){
   ctx.beginPath();ctx.moveTo(i*4,-17);ctx.lineTo(i*15,-30);ctx.lineTo(i*14,-11);
   ctx.closePath();ctx.fillStyle=p.skin===1?'#fff1c4':skin;ctx.fill();path(navy,1.5);
  }
  ctx.beginPath();ctx.moveTo(-20,10);
  ctx.bezierCurveTo(-15,2,-22,-16,-9,-21);
  ctx.bezierCurveTo(1,-25,15,-22,16,-11);
  ctx.bezierCurveTo(17,-2,25,8,19,14);
  ctx.bezierCurveTo(13,20,9,12,4,16);
  ctx.bezierCurveTo(-3,22,-7,14,-11,16);
  ctx.bezierCurveTo(-17,18,-24,16,-20,10);
  ctx.fillStyle=gel;ctx.fill();path('#051932',1.6);
  orb(-7,-19,6,'#ffffffbc',2,null,1,-.27);
  line('#681d3e',6,-16,-12,1,-15,15,-12);
  line(band,4.5,-16,-13,1,-16,15,-13);
  line('#fff6',1,-14,-14,0,-17,11,-15);
  if(p.skin===3||p.skin===5){
   for(const i of [-1,1])orb(5*i,-23,8,'#86de49',3.7,navy,1.1,-i*.52+wobble*.1);
  }
  if(p.skin===7||p.skin===9){
   orb(0,-19,15,band,8,navy,1.4);orb(0,-27,5,white,5,navy,1);
   line(white,4,-15,-14,0,-16,15,-14);
  }
  if(p.skin===2){line(navy,3,15,-7,20,-8,20,-24);line('#ffba3c',4,18,-24,22,-24);}
  const blink=p.hit||Math.sin(t*2.3+p.skin*2+p.lane)>.993;
  for(const i of [-1,1]){
   const eye=i*7;
   if(blink){line(navy,2,eye-4,-5,eye,-3,eye+4,-5);continue;}
   if(p.skin===2||p.skin===6)orb(eye,-5,8,navy,8.5,'#96e6ff',1.3);
   orb(eye,-5,6.3,white,i>0?7.2:6.5,navy,1.25);
   orb(eye+look*1.8,-4,3.65,navy,4.6);
   orb(eye-1+look*1.8,-6,1.6,'#fff');
   if(p.skin%3===1||p.dash)line(navy,2,eye-i*4,-9,eye+i*5,-13);
  }
  if(p.skin===6){line(navy,3,-15,-13,14,-2);orb(-7,-5,7,navy,7,'#47648b',1);line(white,1.5,-9,-7,-5,-3);line(white,1.5,-5,-7,-9,-3);}
  if(p.hit)orb(0,7,4,navy,5);
  else{
   ctx.beginPath();ctx.moveTo(-8,4);ctx.quadraticCurveTo(0,6,9,2);
   ctx.bezierCurveTo(8,13,-6,15,-8,4);ctx.fillStyle='#260e2e';ctx.fill();
   orb(1,9,4,'#ff5874',1.8);ctx.fillStyle=white;ctx.fillRect(-5,4,4,3);
  }
  orb(-14,8,2.7,'#fff8',1.8);orb(14,5,2,'#fff7',1.5);
  ctx.restore();
 }
 function ball(s){
  const b=s.ball,x=X(b.x),y=Y(b.z);
  if(b.owner)arc(x,y,16,1,b.chain?gold:white,2);
  ctx.save();ctx.translate(x,y);ctx.rotate(s.t*2);
  orb(0,0,13,gradient(-4,-5,17,white,'#ffdb5a','#d36d1a'),13,white,1.8);
  for(let i=0;i<5;i++){
   ctx.rotate(tau/5);line('#8a4907',1,0,-4,0,-12);orb(0,-11,3,navy,1.7);
  }
  orb(0,0,5,navy,5);orb(-5,-6,3,white,1.8);ctx.restore();
 }
 function draw(s,dt,clock=0,input={}){
  const player=s.roster.find(p=>p.id===me),us=player.team,vs=1-us;
  const b=s.ball,carrier=s.roster.find(p=>p.id===b.owner),has=carrier===player;
  const totalNow=s.scores[0]+s.scores[1];
  if(totalNow>total){
   audio.fx('cp');burst=.7;
   for(const k of [0,1])emit(64+272*k,250,team[s.scores[us]>s.scores[vs]?us:vs],30);
  }
  if(!lastHit&&player.hit)audio.fx('impact');
  if(!lastDash&&player.dash)audio.fx('dash');
  if(owner!==me&&has)audio.fx('tick');
  owner=b.owner;lastHit=player.hit;lastDash=player.dash;total=totalNow;
  const arrow=us?'↓':'↑';
  let tip=has?(b.chain?'سدّد الآن ×٢':'مرّر لزميلك أو سدّد')+' '+arrow:
   carrier?.team===us?'تقدّم '+arrow+' واطلب تمريرة':'خذ الكرة وسجّل '+arrow;
  if(!m&&clock)tip='خذ الكرة ومرّرها · هدف التمريرة بنقطتين';
  if(m===1)tip='ختم لك وختم لزميلك · '+Math.floor(s.banks[us]/.88)+'٪';
  if(m===2)tip=s.power[us]?'قوة مضاعفة · '+Math.ceil(s.power[us])+' ث':'رافق العربة '+arrow+' أو خذ البرق';
  if(player.help&&carrier?.team!==us)tip='دعم الزميل القريب بالدرع والسرعة';
  if(s.t>=LIMIT&&!s.done)tip='النقطة الذهبية · التعادل يُحسم بالتقدّم';
  if(player.hit)tip='استخدم الدرع لصدّ الدفع';
  set('cupTip',s.done?(s.round===2?'انتهت البطولة':'انتهت الجولة'):tip);
  for(const [i,id] of [[us,'cupFriendly'],[vs,'cupRival']]){
   set(id,(i===us?'فريقك':'الخصم')+'  '+s.scores[i]);$(id).style.color=team[i];
  }
  set('cupRound','الجولة '+(s.round+1)+' / 3  ·  '+s.wins[us]+' – '+s.wins[vs]);
  set('ringTime',s.done?'انتهت':s.t<LIMIT?Math.ceil(LIMIT-s.t)+' ث':'إضافي '+Math.ceil(LIMIT+10-s.t));
  $('ringTime').classList.toggle('urgent',s.t>=LIMIT-8);
  set('ringDash',player.charge?player.charge.toFixed(1):'اندفع');
  set('ringJump',player.reload?player.reload.toFixed(1):'درع');
  set('ringGrab',has?'مرّر':carrier?.team===us?'اطلب':'ساند');
  set('ringPunch',has?'سدّد':carrier&&carrier.team!==us?'اقطع':'ادفع');
  for(const [id,cool] of [['ringJump',player.reload],['ringDash',player.charge],['ringGrab',player.cool],['ringPunch',player.cool]]){
   $(id).classList.toggle('spent',cool>0);
  }
  $('ringControls').classList.toggle('rest',s.done);
  ctx.clearRect(0,0,400,600);ctx.lineCap='round';ctx.lineJoin='round';
  [reef,temple,polar][m](s);
  for(const p of [...s.roster].sort((a,b)=>a.z-b.z)){
   if(!bodies.has(p.id))bodies.set(p.id,{x:p.x,z:p.z,lagX:0,lagZ:0,hit:0});
   const body=bodies.get(p.id);
   const smooth=online&&Math.hypot(body.x-p.x,body.z-p.z)<1.8?1-Math.exp(-25*dt):1;
   const ahead=online&&p===player&&!p.hit&&!p.dash&&input.x!=null&&!clock?.14:0;
   body.x+=(p.x+ahead*(input.x||0)-body.x)*smooth;body.z+=(p.z+ahead*(input.z||0)-body.z)*smooth;
   body.lagX+=(p.vx-body.lagX)*Math.min(1,dt*10);body.lagZ+=(p.vz-body.lagZ)*Math.min(1,dt*10);
   if(p.hit&&!body.hit)emit(X(p.x),Y(p.z),COLORS[p.skin],16);
   if(p.dash)emit(X(p.x),Y(p.z),COLORS[p.skin],3);
   body.hit=p.hit;slime(p,body,s.t,p===player);
  }
  if(!m)ball(s);
  // Keep the cart locator visible even in a crowded overtime.
  if(m===2){
   const y=Y(s.cart);
   line(navy,5,234,y,253,y);line(gold,2,234,y,253,y);
   label(264,y,s.pressure>0?'↓':s.pressure<0?'↑':'◆',gold,18);
  }
  splashes(dt);burst=Math.max(0,burst-dt);
  set('ringCue',s.done?'':clock?String(Math.ceil(clock)):s.freeze?(s.last===us?(s.bonus===2?'هدف مضاعف!':'نقطة لفريقك!'):'نقطة للخصم'):burst?'نقطة عبور!':'');
 }
 return {draw,dispose(){
  ctx.clearRect(0,0,400,600);canvas.style.backgroundImage='';
  for(const id of ['ringJump','ringGrab','ringPunch','ringDash'])$(id).classList.remove('spent');
 }};
}
