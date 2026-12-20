// One opaque pass for coloured jelly. A backlight, internal bubbles and two
// reflected softboxes avoid transmission buffers and depth sorting on mobile.
function jellyShader(shader){
 const vary='varying vec3 gelN; varying vec3 gelPoint;\n';
 shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  gelPoint=position;
  vec3 gn=normal;
  #ifdef USE_INSTANCING
   mat3 basis=mat3(instanceMatrix);
   gn=basis*(gn/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
  #endif
  gelN=normalMatrix*gn;
 `);
 shader.fragmentShader=vary+shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 gn=normalize(gelN);
  float rim=pow(1.-clamp(gn.z,0.,1.),2.);
  float key=max(0.,dot(gn,vec3(-.51,.7,.49)));
  float light=.055+key*.68+.42*rim+.15*max(-gn.y,0.);
  vec3 glow=pow(diffuseColor.rgb,vec3(1.22))*light;
  glow+=sqrt(diffuseColor.rgb)*(.055*key*key+.33*rim);
  glow+=vec3(.51,.92,1.)*rim*max(gn.x,0.)*.89;
  float gleam=max(dot(gn,vec3(-.43,.63,.646)),0.);
  glow+=vec3(1.,.99,.86)*(pow(gleam,90.)*2.3+pow(gleam,14.)*.18);
  glow+=vec3(.81,.98,1.)*1.7*pow(max(0.,dot(gn,vec3(.74,.36,.569))),130.);
  vec2 pt=gelPoint.xy*6.+gelPoint.z*1.4;
  vec2 cell=floor(pt);
  float seed=fract(52.982*fract(dot(cell,vec2(.06711,.005837))));
  vec2 uv=fract(pt)-.28-.42*vec2(seed,fract(seed*47.));
  float radius=.009+.154*seed*seed;
  float bubble=1.-smoothstep(.012,.046,abs(length(uv)-radius));
  glow+=diffuseColor.rgb*bubble*(uv.y>0.?-.045:.33);
  glow+=vec3(.68)*step(length(uv-vec2(-.39,.49)*radius),radius*.37);
  outgoingLight=glow;
  #include <opaque_fragment>
 `);
}
export function fighterKit({T,group,box,ball,mesh,geometry,colors}){
 const pear=geometry('pear',()=>{
  const g=new T.SphereGeometry(1,28,20),pos=g.attributes.position;
  for(let k=0;k<pos.count;k++){
   const y=pos.getY(k),w=(1-y*.23)*(1-.082*Math.exp(-((y+.02)**2)*15));
   pos.setXYZ(k,pos.getX(k)*w,y,pos.getZ(k)*w);
  }
  g.computeVertexNormals();return g;
 });
 const band=geometry('sash',()=>new T.CylinderGeometry(.405,.534,.149,30,1,true));
 const dark='#230f23',cream='#fff0cc';
 function suit(root,i,detail){
  const c=i===0?'#8ee703':colors[i],rig=group(root),body=group(rig),face=group(body,0,1.48,.466);
  const gel=(parent,x,y,z,w,h=w,d=w)=>{
   const m=ball(parent,c,x,y,z,w,h,d,true);
   m.material.onBeforeCompile=jellyShader;return m;
  };
  const belly=mesh(body,pear,c,0,1.08,0,true);
  belly.material.onBeforeCompile=jellyShader;
  const width=[1,.88,1.04,1.07,.97,1.04,.98,.95,.92,1.08][i];
  belly.scale.set(.825,1,.717);
  // The bend at the tip trails the turn of the body.
  const tuft=group(body,0,2,0);
  if(i===0||i===2||i===6||i===8){
   gel(tuft,.05,.069,0,.21,.176,.19).rotation.z=-.46;
   gel(tuft,.186,.174,0,.202,.102,.113).rotation.z=.21;
   gel(tuft,.362,.165,0,.087,.066,.082);
   gel(tuft,.482,.072,.01,.052,.072,.049).rotation.z=.74;
  }
  const accent=['#c41022','#2a1933','#096393','#5e411f','#eb5333','#147142','#921223','#b82029','#fa3586','#392f47'][i];
  const scarf=group(body,0,1.822,0);
  scarf.rotation.z=-.073;scarf.scale.set(1.055,1,.92);
  if(i===0||i===6||i===9){
   mesh(scarf,band,accent);
   ball(scarf,accent,-.465,.026,.02,.132,.113,.15);
   for(const d of [-1,1]){
    const tab=box(scarf,accent,-.757,d*.11,0,.56,.11,.059);
    tab.rotation.z=-d*.36;
    box(scarf,accent,-1.076,d*.15,0,.18,.091,.055).rotation.z=d*.38;
   }
  }
  if(i===1||i===4){
   for(const d of [-1,1]){
    const h=mesh(body,geometry('horn',()=>new T.CylinderGeometry(.01,.153,.49,10)),i===1?cream:dark,d*.38,2,0);
    h.rotation.z=-d*.42;
   }
  }
  if(i===3||i===7){
   const cap=group(body,0,1.958,0);cap.rotation.z=i===3?.18:-.16;
   ball(cap,i===3?'#222137':'#e92939',0,0,0,.49,.275,.453);
   ball(cap,i===3?'#343048':cream,0,-.104,i===3?.32:0,.55,i===3?.043:.1,.49);
   if(i===7)ball(cap,cream,.11,.27,0,.115);
  }
  if(i===5||i===9){
   for(let j=-2;j<=2;j++){
    const tuft=gel(body,.18*j,2.07-.047*j*j,0,.106,.3-.04*Math.abs(j),.146);
    tuft.rotation.z=-j*.34;
   }
  }
  if(i===8){
   for(const d of [-1,1])ball(body,'#981543',-.36+d*.15,2.01,.17,.19,.119,.103).rotation.z=d*.45;
   ball(body,'#fff2be',-.36,2.01,.253,.092);
  }
  const eyes=[],arms=[],feet=[];
  for(const d of [-1,1]){
   const eye=group(face,d*.254,d*(i===0?.041:.01),.035);
   eye.rotation.y=.29*d;eye.rotation.x=-.26;
   const eyepatch=i===6&&d<0;
   if(i===2||i===9)ball(eye,dark,0,0,.024,.277,.238,.192);
   ball(eye,eyepatch?dark:cream,0,0,.051,.229,.193,.168);
   if(!eyepatch){
    const pupil=group(eye,-d*.052,.01,.204);
    ball(pupil,dark,0,0,0,.065,.077,.041);
    if(detail)ball(pupil,'#ffffff',-.018,.03,.037,.017,.019,.008,true);
   }else box(eye,dark,0,.078,0,.52,.055,.039).rotation.z=.9;
   const brow=gel(eye,0,.124,.157,.29,.074,.078);
   brow.rotation.z=d*(i===8?-.27:i===7?.09:.44);
   eyes.push(eye);
   const hand=group(rig),arm=gel(rig,0,0,0,.16,.51,.16);
   gel(hand,0,0,0,.23,.205,.213);gel(hand,-d*.134,.054,.128,.112,.108,.117);
   if(detail)for(let k=-1;k<2;k++)gel(hand,k*.112,-.063,.12,.096,.116,.088);
   arms.push({d,arm,hand});
   const foot=gel(rig,d*.407,.124,.094,.295,.174,.363);
   feet.push({foot,d});
  }
  const mouth=group(face,.038,-.323,.197);
  mouth.rotation.z=i===5?-.15:.127;
  ball(mouth,dark,0,0,0,.327,.142,.073);
  ball(mouth,'#e64654',-.046,-.083,.037,.14,.047,.03);
  gel(mouth,0,.133,-.013,.323,.069,.048);
  for(let k=0;k<(i===4?2:1);k++){
   box(mouth,cream,k?-.16:.1,.007,.074,.091,.103,.043).rotation.z=.035;
  }
  return {rig,body,tuft,face,eyes,mouth,arms,feet,width,heading:0,land:0,axis:new T.Vector3(0,1,0),delta:new T.Vector3()};
 }
 function pose(f,p,t,dt,i,carried,preview,reduced,fall,held){
  const {rig,body,eyes,face,arms,feet,tuft,mouth}=f;
  const rate=reduced?0:1,run=Math.min(1,Math.hypot(p.vx,p.vz)/4.7);
  const idle=Math.sin(t*3.6+i)*rate,step=Math.sin(t*14+i)*run*rate;
  const angle=p.angle||0;
  const turn=Math.atan2(Math.sin(angle-f.heading),Math.cos(angle-f.heading));
  f.heading+=turn*(preview||!f.posed||held||reduced?1:1-Math.exp(-21*dt));f.posed=true;
  // Rotate the entire skeleton about the centre of the belly during a throw.
  // Both shoulders, the feet and the face share the same transform.
  const pitch=carried?-.97:p.dash?.53:p.hit?-.32:p.hang?-.12:.07*run;
  const pivot=carried?.93:.38,off=-Math.sin(pitch)*pivot;
  rig.rotation.set(pitch,f.heading,fall*6+(carried?.33:0),'YXZ');
  rig.position.set(off*Math.sin(f.heading),.078+p.y-19*fall*fall+pivot*(1-Math.cos(pitch)),off*Math.cos(f.heading));
  const flatten=Math.max(0,f.land*1.36,p.hit*.48,(p.wave||0)*.84);
  const scale=1+.026*idle+Math.abs(step)*.066-flatten+Math.min(.22,Math.abs(p.vy)*.023);
  body.scale.set(f.width/Math.sqrt(scale),scale,1/Math.sqrt(scale));
  body.rotation.z=step*.081+.034*idle;
  face.rotation.x=preview?-.084:-.33;
  mouth.scale.y=p.hit||p.diving||carried?1.56:1+idle*.074;
  const blink=!reduced&&(t+1.7+i*.64)%3.53<.092;
  eyes.forEach((eye,j)=>{eye.scale.y=blink?.13:p.hit?.39:j===0?.87:1;});
  tuft.rotation.z=.19*idle-.41*step;
  for(const {d,foot} of feet){
   foot.position.z=.117+step*d*.32;
   foot.position.y=.137+Math.max(0,-step*d)*.24;
   foot.rotation.x=step*d*.46;
  }
  for(const {d,hand,arm} of arms){
   const a=run*.7,raised=d<0,reach=p.reach?Math.sin(Math.PI*p.reach/.34):0;
   const punch=raised?Math.sin(Math.PI*Math.min(1,p.punch/.3)):0;
   let x=d*(.819+.046*idle),y=(raised?1.257:.355)+.09*idle+step*d*.26,z=(raised?.63:.295)+a*.17;
   if(held){
    const dx=held.x-p.x,dz=held.z-p.z;
    x=d*.38+dx*Math.cos(f.heading)-dz*Math.sin(f.heading);
    z=dx*Math.sin(f.heading)+dz*Math.cos(f.heading);y=held.y-p.y+.68;
   }else if(p.hang){y=1.78;x=d*.61;z=.63;}
   else if(p.diving||carried){y=1.91;z=.1;x=d*.976;}
   else if(reach||punch){z+=reach*2.53+punch*1.05;y=1.02;x=d*.43;}
   hand.position.set(x,y,z);
   const sx=d*.606*f.width,sy=1.076*scale;
   f.delta.set(x-sx,y-sy,z);
   arm.position.set((sx+x)/2,(sy+y)/2,z/2);
   arm.scale.y=f.delta.length()/2+.11;
   arm.scale.x=arm.scale.z=.141/Math.max(1,Math.sqrt(arm.scale.y));
   arm.quaternion.setFromUnitVectors(f.axis,f.delta.normalize());
  }
 }
 return {suit,pose};
}
