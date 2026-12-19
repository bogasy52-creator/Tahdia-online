// Costumes use local joint coordinates. No accessory participates in collisions.
import * as T from '../../vendor/three-r187-pegs.js';

const gear={
 zafran:['#ed5e25','#ffdf66','ribbon'], nakhla:['#104d50','#a3f76d','leaf'],
 thalj:['#3d68b7','#afffff','shard'],mouj:['#14458d','#52faff','fin'],
 halawa:['#b12a73','#fff1bc','bow'],sahab:['#7364c9','#e2f7ff','wing'],
 qamar:['#182952','#8efbff','jet'],neon:['#29214e','#51ffc5','jet'],
 jamra:['#932340','#ffb432','shard'],saqr:['#492746','#ffce7e','wing'],
 sadu:['#4e1326','#fff2cd','ribbon'],dhahab:['#9b2038','#ffda68','wing']
};
export function styleRunner(root,ch,look){
 const {head,body,feet,hands}=root.userData;
 const [base,light,type]=gear[ch.id];
 const fabric=new T.MeshStandardMaterial({color:base,roughness:.44,metalness:.15});
 const edge=new T.MeshStandardMaterial({color:light,emissive:light,emissiveIntensity:.26,metalness:.24,roughness:.28});
 const enamel=new T.MeshStandardMaterial({color:'#152138',roughness:.27,metalness:.34});
 const gem=new T.MeshBasicMaterial({color:light});
 const shape=(parent,geometry,material,x,y,z)=>{
  const part=new T.Mesh(geometry,material);
  part.position.set(x,y,z);parent.add(part);return part;
 };
 const block=(parent,material,x,y,z,w,h,d)=>shape(parent,new T.RoundedBoxGeometry(w,h,d,1,Math.min(w,h,d)*.32),material,x,y,z);
 const jewel=shape(body,new T.CylinderGeometry(.085,.09,.044,6),edge,0,.56,.47);
 jewel.rotation.x=Math.PI/2;
 block(body,enamel,0,.56,.503,.082,.082,.012).rotation.z=Math.PI/4;
 // The open racing hood follows the back of the skull and leaves the face and equipped hats free.
 if(!look.hat||look.hat==='none'){
  const hood=shape(head,new T.SphereGeometry(.354,18,12,Math.PI,Math.PI,.42,2.38),fabric,0,0,0);
  hood.scale.z=1.045;
  const band=shape(head,new T.TorusGeometry(.269,.021,6,24),edge,0,.231,0);
  band.rotation.x=Math.PI/2;
  block(head,edge,0,.005,-.371,.119,.119,.023).rotation.z=Math.PI/4;
  if(!ch.top){
   for(const side of [-1,1]){
    const disc=shape(head,new T.CylinderGeometry(.091,.1,.059,12),enamel,.341*side,0,0);disc.rotation.z=Math.PI/2;
    shape(disc,new T.CylinderGeometry(.059,.06,.075,12),edge,0,0,0);
   }
  }
 }
 const fins=[];
 for(let i=0;i<2;i++){
  const side=i?1:-1;
  block(feet[i],fabric,0,.068,0,.227,.088,.265);
  block(feet[i],edge,0,.057,-.136,.174,.036,.022);
  block(hands[i],fabric,0,.04,0,.193,.135,.225);
  const rig=new T.Group();rig.position.set(side*.214,.77,-.48);body.add(rig);
  if(type==='ribbon'){
   const scarf=block(rig,fabric,side*.083,-.18,-.062,.176,.57,.047);
   scarf.rotation.z=side*.24;
   block(scarf,edge,0,-.209,-.023,.173,.044,.014);
  }else if(type==='jet'){
   shape(rig,new T.CylinderGeometry(.082,.102,.38,10),enamel,side*.071,-.088,-.064);
   shape(rig,new T.CylinderGeometry(.097,.072,.104,10),gem,side*.071,-.299,-.064);
   block(rig,edge,side*.071,-.07,-.153,.045,.19,.018);
  }else if(type==='bow'){
   const loop=shape(rig,new T.SphereGeometry(.18,12,9),fabric,.14*side,.03,-.067);
   loop.scale.set(1.22,.8,.48);loop.rotation.z=side*.39;
   block(loop,edge,0,0,-.17,.12,.12,.02).rotation.z=Math.PI/4;
  }else{
   const long=type==='wing', leaf=type==='leaf';
   for(let j=0;j<3;j++){
    const length=(long?.58:.46)-j*.065;
    const geo=leaf?new T.SphereGeometry(.1,10,7):new T.CylinderGeometry(.008,.085,length,type==='shard'?5:8);
    const feather=shape(rig,geo,j===1?fabric:edge,side*(.165-.024*j),.086-j*.106,-.051*j);
    feather.rotation.z=-side*((type==='shard'?.52:1.03)+j*.34);
    if(leaf)feather.scale.set(.64,2.4-j*.24,.42);
   }
  }
  fins.push(rig);
 }
 root.userData.gear={fins,type};
}

export function gait(figure,anim,phase,t,emote){
 const {gear,head,body,feet,hands}=figure.userData;
 if(!gear)return;
 const run=anim==='run',air=anim==='jump'||anim==='fall',stride=Math.sin(phase*2.2);
 const lift=air?.93:anim==='dash'?1.22:run?.64:.13;
 gear.fins.forEach((rig,i)=>{
  const side=i?1:-1;
  rig.rotation.x=(gear.type==='ribbon'?lift:lift*.26)+.1*Math.sin(t*(run?13:4)+side*.4);
  rig.rotation.z=side*(gear.type==='wing'?(air?.15:-.42)+.11*Math.cos(phase+t*3):.055*Math.sin(4*t));
  feet[i].rotation.x=emote?0:air?(i?-.68:.34):run?-.43*stride*side:0;
 });
 if(emote)return;
 if(run){
  body.rotation.y=stride*.13;head.rotation.y=-body.rotation.y*.62;
  head.rotation.z=.042*stride;
  hands[0].position.y+=Math.max(0,stride)*.16;
  hands[1].position.y+=Math.max(0,-stride)*.16;
 }else{
  head.rotation.z*=.76;
  if(air){
   const fall=anim==='fall';
   hands.forEach((hand,i)=>hand.position.set((i?1:-1)*(fall?.74:.55),fall?.83:i?1.25:.55,i?-.06:.29));
   feet[0].position.set(-.17,.21,.26);feet[1].position.set(.17,.11,-.22);
   body.rotation.x=fall?-.13:.18;head.rotation.x=fall?.15:-.14;
  }
 }
}

// A small portrait for every card avoids allocating twelve additional WebGL contexts.
export function portrait(ch){
 const cv=document.createElement('canvas');cv.width=156;cv.height=142;cv.className='tw-portrait';
 const a=cv.getContext('2d'),[base,light,type]=gear[ch.id];
 const oval=(x,y,w,h,color,rot=0)=>{a.fillStyle=color;a.beginPath();a.ellipse(x,y,w,h,rot,0,Math.PI*2);a.fill();};
 const radial=(x,y,r,...colors)=>{const g=a.createRadialGradient(x,y,0,x,y,r);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;};
 const ink='#14112d';
 oval(78,129,50,10,'#0005');
 for(const side of [-1,1]){
  if(['wing','leaf','fin','shard'].includes(type)){
   for(let i=0;i<3;i++)oval(78+side*(49-i*4),92+i*10,11,27,i===1?base:light,-side*(.55+i*.28));
  }else oval(78+side*42,91,18,23,base);
 }
 oval(78,112,38,24,ink);oval(78,112,34,21,base);
 oval(78,117,9,9,light);oval(78,117,5,5,'#fff');
 oval(78,69,53,49,ink);oval(78,68,49,45,radial(63,42,68,'#fff',ch.body,base));
 oval(78,75,42,34,radial(65,55,59,'#fffae6',ch.body,ch.trim));
 for(const side of [-1,1]){
  oval(78+side*17,74,10,14,ink);oval(78+side*17,77,7,9,base);
  oval(74+side*17,69,3.6,4,'white');oval(78+side*30,88,7,4,'#f07179aa');
  if(type==='jet'||ch.top==='muffs'){oval(78+side*47,74,9,16,ink);oval(78+side*47,74,6,11,light);}
 }
 a.strokeStyle=ink;a.lineWidth=3;a.beginPath();a.arc(78,85,9,.3,Math.PI-.3);a.stroke();
 if(ch.beak)oval(78,83,8,6,'#ffad3d');
 if(ch.top==='antenna'){a.fillStyle=ink;a.fillRect(76,9,4,18);oval(78,10,8,8,light);}
 else if(ch.top==='cloud'||type==='bow'){for(let i=-1;i<=1;i++)oval(78+i*16,26+Math.abs(i)*3,16,13,i?ch.trim:light);}
 else if(ch.top||ch.metal){for(let i=-1;i<=1;i++)oval(78+i*12,23+Math.abs(i)*7,8,21,i?ch.trim:light,i*.8);}
 else{a.strokeStyle=base;a.lineWidth=8;a.beginPath();a.arc(78,69,42,3.76,5.67);a.stroke();oval(78,30,8,8,light);}
 return cv;
}
