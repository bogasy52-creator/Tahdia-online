// Original masked competitors. Limb rotations are local to their shoulder/hip;
// the torso follows impacts and movement through damped angular springs.
export function fighterKit({T,group,box,ball,mesh,geometry,materials,colors}){
 const black='#10141c',rubber='#202830',steel='#657784',ivory='#d3c9af',visor='#060e18';
 const jacket=geometry('jacket',()=>new T.LatheGeometry([
  [0,-.42],[.26,-.42],[.32,-.38],[.33,-.24],[.34,-.18],[.39,.1],[.435,.21],[.41,.31],[.31,.4],[.2,.44],[0,.44]
 ].map(p=>new T.Vector2(...p)),18));
 function suit(root,skin,detail){
  const c=colors[skin],trim=[ivory,'#ffb891','#b2e7ef',black,'#dad2ef',ivory,'#e6eaf5','#f5492a'][skin];
  const hood=[0,4,5].includes(skin),helmet=[2,3,6].includes(skin);
  const rig=group(root),waist=group(rig,0,.97,0),body=group(waist,0,.38),head=group(body,0,.69,.04);
  const arms=[],legs=[];
  const coat=mesh(body,jacket,c);coat.scale.z=.73;
  // Reinforced collar, waist webbing, chest harness and raised back panel.
  ball(body,black,0,.36,0,.325,.153,.28);
  box(body,black,0,-.345,0,.665,.147,.495);
  box(body,steel,0,-.341,.252,.172,.096,.042);
  box(body,black,0,.015,-.26,.497,.534,.07);
  for(let i=0;i<3;i++)box(body,trim,-.13+i*.13,.045,-.304,.064,.24,.018,true).rotation.z=-.35;
  const padding=[1,2,5,6].includes(skin);
  if(padding){
   box(body,rubber,0,.088,.239,.562,.39,.143);
   box(body,c,0,.134,.306,.336,.066,.024);
  }else{
   box(body,black,0,-.005,.26,.041,.628,.045);
   box(body,trim,-.158,.168,.282,.18,.054,.029);
  }
  for(const d of [-1,1]){
   const strap=box(body,black,d*.239,.143,.208,.089,.588,.089);
   strap.rotation.z=-d*.115;
   box(body,steel,d*.238,.21,.259,.097,.046,.041);
   if(detail)box(body,black,d*.292,-.281,.176,.145,.197,.115);
  }
  // A fitted mask and reflective brow. Each kit changes the head silhouette.
  if(hood){
   ball(head,c,0,.03,-.074,.369,.409,.346);
   ball(head,black,0,.014,.064,.323,.352,.293);
  }else{
   ball(head,rubber,0,.01,0,.309,.356,.3);
   if(helmet){
    ball(head,c,0,.129,-.025,.344,.29,.353);
    box(head,black,0,.101,.238,.644,.077,.326);
    box(head,trim,0,.297,.137,.089,.15,.157);
    for(const d of [-1,1])box(head,black,d*.305,.003,-.042,.094,.232,.196);
   }else{
    ball(head,c,0,.196,-.046,.317,.221,.307);
    box(head,c,0,.164,.219,.602,.083,.255).rotation.x=.09;
   }
  }
  box(head,visor,0,.039,.258,.514,.172,.16);
  const glass=box(head,skin===3?'#efba66':'#52788e',0,.057,.335,.455,.089,.036);
  glass.rotation.x=.15;
  box(head,'#cdefff',-.104,.083,.356,.17,.014,.015,true);
  box(head,black,0,-.124,.264,.383,.219,.133).rotation.x=-.18;
  for(const d of [-1,1]){
   box(head,c,d*.156,-.119,.331,.13,.049,.034).rotation.z=d*.43;
   if(detail)for(let n=0;n<3;n++)box(head,steel,d*(.043+.024*n),-.142,.332,.012,.076,.019);
  }
  if(skin===1||skin===4){
   ball(body,c,0,.411,.014,.36,.14,.318);
   box(body,c,.27,.28,-.326,.166,.493,.048).rotation.z=-.35;
  }
  if(skin===6||skin===7)for(const d of [-1,1]){
   ball(head,c,d*.319,.02,-.035,.081,.157,.142);
   ball(head,black,d*.359,.017,-.035,.066,.126,.114);
  }
  // Sleeves, articulated elbows, taped cuffs, padded knuckles and rubber soles.
  for(const d of [-1,1]){
   const shoulder=group(body,d*.443,.225,0),elbow=group(shoulder,0,-.434,0),fist=group(elbow,0,-.434,.028);
   ball(shoulder,c,0,-.128,0,.185,.281,.185);
   ball(shoulder,padding?black:c,0,.001,0,.194,.171,.189);
   box(shoulder,trim,d*.167,-.14,0,.035,.078,.198);
   ball(elbow,black,0,-.023,0,.145,.157,.152);
   ball(elbow,c,0,-.162,0,.155,.211,.157);
   box(elbow,skin%2?ivory:rubber,0,-.298,.013,.277,.121,.274);
   box(fist,black,0,-.071,.005,.331,.332,.359);
   box(fist,c,0,-.154,.063,.323,.202,.247);
   ball(fist,rubber,-d*.119,-.013,.132,.093,.123,.112);
   const hip=group(waist,d*.191,-.025,0),knee=group(hip,0,-.428,0),ankle=group(knee,0,-.413,0);
   ball(hip,black,0,-.175,0,.205,.331,.203);
   box(hip,rubber,d*.111,-.162,0,.191,.229,.263);
   ball(knee,rubber,0,-.133,0,.162,.259,.165);
   box(knee,c,0,-.007,.132,.238,.191,.125);
   box(knee,black,0,-.277,0,.291,.251,.297);
   box(ankle,black,0,.005,.073,.336,.212,.488);
   box(ankle,rubber,0,-.091,.09,.351,.075,.509);
   if(detail)box(ankle,trim,0,.082,.211,.233,.052,.058);
   arms.push({d,shoulder,elbow,fist});legs.push({d,hip,knee,ankle});
  }
  return {rig,waist,body,head,arms,legs,lean:0,leanV:0,roll:0,rollV:0,heading:0,init:false};
 }
 function pose(f,p,t,dt,i,carried,preview,reduced,fall){
  const {rig,waist,body,head,arms,legs}=f;
  const speed=Math.min(1,Math.hypot(p.vx,p.vz)/4.6);
  const sway=reduced?0:Math.sin(3.3*t+i)*.03;
  const beat=t*12+i*2,walking=p.y<.04&&!p.stun&&!p.hang?speed:0;
  const swing=Math.sin(beat)*walking,raising=p.hold?Math.min(1,Math.max(0,(1.24-p.grip)*2.8)):0;
  const punch=Math.sin(Math.min(1,p.punch/.24)*Math.PI);
  const air=p.y>.15&&!carried,ko=p.stun>.35;
  const turn=preview?p.angle:p.angle;
  if(!f.init){f.heading=turn;f.init=true;}
  const diff=turn-f.heading;
  f.heading+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-22*dt));
  const pitch=carried?-1.24:p.hang?-.12:ko?-1.38:p.stun?-.68:p.dash?.93:p.kick?-.43:.12+.22*speed+.15*punch-.34*raising;
  const roll=carried?.39:ko?-.53:p.hit?.35*Math.sin(i+4):-.09*swing;
  // Substeps keep the spring bounded after a background tab resumes.
  for(let left=Math.min(.12,dt);left>0;left-=1/90){
   const h=Math.min(1/90,left);
   f.leanV+=((pitch-f.lean)*238-f.leanV*20)*h;
   f.rollV+=((roll-f.roll)*206-f.rollV*17)*h;
   f.lean+=f.leanV*h;f.roll+=f.rollV*h;
  }
  rig.position.y=p.y+.071-fall*fall*21;
  rig.rotation.y=f.heading;
  waist.position.y=.975+Math.abs(swing)*.072+sway*.5-f.land*.66-(ko?.46:0);
  waist.rotation.z=f.roll+fall*5;
  waist.rotation.x=carried?f.lean:ko?-.78:0;
  body.rotation.x=carried?0:f.lean-waist.rotation.x;
  body.rotation.y=preview?-.23+.08*Math.sin(t*1.52):.19*swing+.41*punch;
  head.rotation.x=-.09-f.lean*.42+sway;head.rotation.y=-body.rotation.y*.63;
  for(const {d,shoulder,elbow,fist} of arms){
   const strike=d<0?punch:0;
   shoulder.rotation.x=p.hang?-2.69:carried||p.stun?-1.9+d*.58:p.hold?-1.38-raising*.68:
    preview?-.69+d*.29+sway:-.68+.67*d*swing-.95*strike;
   shoulder.rotation.z=d*(p.hang?.32:carried||p.stun?1.15:air?.89:p.hold?-.14:.19);
   elbow.rotation.x=p.hang?-.18:carried||p.stun?-.44:p.hold?-.29:preview?-1.65+sway:-1.58+1.46*strike+.48*walking;
   elbow.rotation.z=d*(strike?-.12:-.24);
   fist.rotation.x=-.1;
  }
  for(const {d,hip,knee,ankle} of legs){
   hip.rotation.x=carried||ko?-.39+d*.41:p.hang?.31+d*.12:p.kick&&d>0?-1.86:air?-.8+d*.52:-.25-.64*d*swing+d*.17;
   hip.rotation.z=d*(preview?.185:.137);
   knee.rotation.x=p.kick&&d>0?.06:air?.88:carried?.55:.35+Math.max(0,swing*d)*.8+f.land;
   ankle.rotation.x=-(knee.rotation.x+hip.rotation.x)*.73;
  }
 }
 return {suit,pose};
}
