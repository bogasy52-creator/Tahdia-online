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
  float caustic=pow(max(0.,dot(gn,vec3(.31,-.76,.57))),4.);
  float light=.049+key*.54+.35*rim+.53*caustic;
  vec3 glow=pow(diffuseColor.rgb,vec3(1.22))*light;
  glow+=sqrt(diffuseColor.rgb)*(.055*key*key+.33*rim);
  glow+=vec3(.51,.92,1.)*rim*max(gn.x,0.)*.89;
  glow+=diffuseColor.rgb*.52*pow(max(0.,1.-abs(gn.y+.26)),12.);
  glow+=vec3(.96,1.,.68)*.78*pow(rim,3.);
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
 // A soft, fluted skirt with a tapered neck. Each ring can lag the next
 // instead of scaling a solid sphere. One position buffer per player.
 const profile=[[0,.02],[.024,.76],[.064,.912],[.133,.944],[.216,.88],[.32,.765],
  [.51,.69],[.74,.647],[.94,.625],[1.11,.639],[1.28,.644],[1.46,.621],
  [1.62,.578],[1.76,.496],[1.88,.385],[1.99,.233],[2.045,.102],[2.061,.005]];
 let serial=0;
 function surface(n,rows){
  const g=geometry('surface'+serial++,()=>new T.BufferGeometry());
  const indices=[];
  for(let i=0;i<rows-1;i++)for(let j=0;j<n;j++){
   const a=i*n+j,b=i*n+(j+1)%n;
   indices.push(a,b,a+n,a+n,b,b+n);
  }
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*rows*3),3));
  g.setIndex(indices);return g;
 }
 function updateSurface(g){
  g.attributes.position.needsUpdate=true;g.computeVertexNormals();
 }
 function slosh(f,t,rate,run,air){
  const {belly,segments,bendX,bendZ,spill}=f;
  const pos=belly.geometry.attributes.position;
  let k=0;
  for(const [h,base] of profile){
   const a=h/2.061,bottom=Math.max(0,1-h*1.68),b=a*(2-a);
   const surge=rate*Math.sin(5.1*t-4.8*a);
   const lag=(1-b)*run*(air?.26:.58);
   for(const {x,z,ripple,phase} of segments){
    const lobes=bottom*(ripple+.105*Math.sin(phase+t*4.7)*rate);
    const radius=base*(1+lobes+bottom*spill*.32+surge*.035*(1-a));
    const px=x*radius*(1-.13*air)+b*bendX;
    const pz=z*radius*.92+b*bendZ-lag*(1-z*.44);
    pos.setXYZ(k++,px,h+.055*bottom*Math.max(0,surge*x),pz);
   }
  }
  updateSurface(belly.geometry);
 }
 // A quadratic strand joining the shoulder and palm with a thinner waist
 // when pulled, and a sagging centre when tension is released.
 function strand(f,arm,x,y,z,sx,sy,sz,d,rate,t){
  const g=arm.geometry,pos=g.attributes.position;
  const len=f.delta.set(x-sx,y-sy,z-sz).length();
  const sag=Math.min(.36,len*.35)/(1+Math.max(0,len-1.1));
  let k=0;
  for(let j=0;j<=8;j++){
   const a=j/8,u=4*a*(1-a),w=(.216-.078*u)/Math.sqrt(Math.max(1,len*.61));
   const cx=sx+(x-sx)*a+d*(.096+.048*Math.sin(t*8)*rate)*u;
   const cy=sy+(y-sy)*a-sag*u,cz=sz+(z-sz)*a;
   f.delta.set(x-sx+d*.096*(4-8*a),y-sy-sag*(4-8*a),z-sz).normalize();
   f.rot.setFromUnitVectors(f.axis,f.delta);
   for(const v of f.rim){
    f.radial.copy(v).applyQuaternion(f.rot);
    pos.setXYZ(k++,cx+w*f.radial.x,cy+w*f.radial.y,cz+w*f.radial.z);
   }
  }
  updateSurface(g);
 }
 const band=geometry('sash',()=>new T.CylinderGeometry(.405,.534,.149,30,1,true));
 const dark='#230f23',cream='#fff0cc';
 function suit(root,i,detail){
  const c=i===0?'#8ee703':colors[i],rig=group(root),body=group(rig),crown=group(body),face=group(crown,0,1.436,.474);
  const gel=(parent,x,y,z,w,h=w,d=w)=>{
   const m=ball(parent,c,x,y,z,w,h,d,true);
   m.material.onBeforeCompile=jellyShader;return m;
  };
  const n=detail?30:20;
  const segments=Array.from({length:n},(_,j)=>{
   const a=2*Math.PI*j/n;
   return {x:Math.sin(a),z:Math.cos(a),phase:3*a+i,ripple:.154*Math.cos(a*5+i)+.07*Math.sin(a*3)};
  });
  const belly=mesh(body,surface(n,profile.length),c,0,0,0,true);
  belly.frustumCulled=false;
  belly.material.onBeforeCompile=jellyShader;
  const width=[1,.88,1.04,1.07,.97,1.04,.98,.95,.92,1.08][i];

  // The bend at the tip trails the turn of the body.
  const tuft=group(crown,0,2,0);
  if(i===0||i===2||i===6||i===8){
   gel(tuft,.05,.069,0,.21,.176,.19).rotation.z=-.46;
   gel(tuft,.186,.174,0,.202,.102,.113).rotation.z=.21;
   gel(tuft,.362,.165,0,.087,.066,.082);
   gel(tuft,.482,.072,.01,.052,.072,.049).rotation.z=.74;
  }
  const accent=['#c41022','#2a1933','#096393','#5e411f','#eb5333','#147142','#921223','#b82029','#fa3586','#392f47'][i];
  const scarf=group(crown,0,1.822,0);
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
    const h=mesh(crown,geometry('horn',()=>new T.CylinderGeometry(.01,.153,.49,10)),i===1?cream:dark,d*.38,2,0);
    h.rotation.z=-d*.42;
   }
  }
  if(i===3||i===7){
   const cap=group(crown,0,1.958,0);cap.rotation.z=i===3?.18:-.16;
   ball(cap,i===3?'#222137':'#e92939',0,0,0,.49,.275,.453);
   ball(cap,i===3?'#343048':cream,0,-.104,i===3?.32:0,.55,i===3?.043:.1,.49);
   if(i===7)ball(cap,cream,.11,.27,0,.115);
  }
  if(i===5||i===9){
   for(let j=-2;j<=2;j++){
    const tuft=gel(crown,.18*j,2.07-.047*j*j,0,.106,.3-.04*Math.abs(j),.146);
    tuft.rotation.z=-j*.34;
   }
  }
  if(i===8){
   for(const d of [-1,1])ball(crown,'#981543',-.36+d*.15,2.01,.17,.19,.119,.103).rotation.z=d*.45;
   ball(crown,'#fff2be',-.36,2.01,.253,.092);
  }
  const eyes=[],arms=[];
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
   const hand=group(rig),arm=mesh(rig,surface(8,9),c,0,0,0,true);
   arm.frustumCulled=false;
   gel(hand,0,0,0,.23,.205,.213);gel(hand,-d*.134,.054,.128,.112,.108,.117);
   if(detail)for(let k=-1;k<2;k++)gel(hand,k*.112,-.063,.12,.096,.116,.088);
   arms.push({d,arm,hand});

  }
  const mouth=group(face,.038,-.323,.197);
  mouth.rotation.z=i===5?-.15:.127;
  ball(mouth,dark,0,0,0,.327,.142,.073);
  ball(mouth,'#e64654',-.046,-.083,.037,.14,.047,.03);
  gel(mouth,0,.133,-.013,.323,.069,.048);
  for(let k=0;k<(i===4?2:1);k++){
   box(mouth,cream,k?-.16:.1,.007,.074,.091,.103,.043).rotation.z=.035;
  }
  const rim=Array.from({length:8},(_,j)=>new T.Vector3(Math.sin(j*Math.PI/4),0,Math.cos(j*Math.PI/4)));
  return {rig,body,tuft,face,eyes,mouth,arms,width,crown,segments,belly,
   rim,radial:new T.Vector3(),rot:new T.Quaternion(),bendX:0,bendZ:0,bx:0,bz:0,
   spill:0,stretch:1,v:0,heading:0,land:0,axis:new T.Vector3(0,1,0),delta:new T.Vector3()};
 }
 function pose(f,p,t,dt,i,carried,preview,reduced,fall,held){
  const {rig,body,eyes,face,arms,crown,tuft,mouth}=f;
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
  const smash=Math.max(0,f.land*2.7,p.hit*.94,(p.wave||0)*1.45);
  const lift=Math.min(.58,Math.abs(p.vy)*.068);
  const target=1+.046*idle+.084*step+(lift-smash-(p.dash?.39:0)+(p.hold?.11:0))*rate;
  const bx=rate*(step*.11+idle*.079+.12*Math.sin(turn));
  const bz=rate*(p.dash?.49:p.hit?-.24:p.hold?.31:.13*run);
  // Damped motion in world time. Clamp the integration step after tab changes.
  for(let left=Math.min(dt,.14);left>0;left-=1/120){
   const h=Math.min(left,1/120);
   f.v+=((target-f.stretch)*519-f.v*23)*h;
   f.stretch+=f.v*h;
   f.bx+=((bx-f.bendX)*211-f.bx*15)*h;
   f.bz+=((bz-f.bendZ)*211-f.bz*15)*h;
   f.bendX+=f.bx*h;f.bendZ+=f.bz*h;
  }
  const scale=Math.min(1.62,Math.max(.39,f.stretch));
  f.spill=Math.max(0,1-scale);
  const spread=1/Math.sqrt(scale);
  body.scale.set(f.width*spread,scale,spread);
  crown.position.set(f.bendX,0,f.bendZ);
  slosh(f,t+i,rate,run*rate,p.y>.16?1:0);
  face.rotation.x=preview?-.11:-.33;
  mouth.scale.y=p.hit||p.diving||carried?1.53:p.hold?.62:1+idle*.084;
  const blink=!reduced&&(t+1.7+i*.64)%3.53<.092;
  eyes.forEach((eye,j)=>{eye.scale.y=blink?.13:p.hit?.39:carried?1.18:j===0?.87:1;});
  tuft.rotation.z=.33*idle-.41*step;
  for(const {d,hand,arm} of arms){
   const a=run*.7,raised=d<0,reach=p.reach?Math.sin(Math.PI*p.reach/.34):0;
   const punch=raised?Math.sin(Math.PI*Math.min(1,p.punch/.3)):0;
   let x=d*(.93+.046*idle)*spread,y=((raised?1.18:.39)+.09*idle+step*d*.21)*scale,z=(raised?.64:.38)+a*.17;
   if(held){
    const dx=held.x-p.x,dz=held.z-p.z;
    x=d*.38+dx*Math.cos(f.heading)-dz*Math.sin(f.heading);
    z=dx*Math.sin(f.heading)+dz*Math.cos(f.heading);y=held.y-p.y+.68;
   }else if(p.hang){y=1.78;x=d*.61;z=.63;}
   else if(p.diving||carried){y=1.91;z=.1;x=d*.976;}
   else if(reach||punch){z+=reach*3.56+punch*1.39;y=1.02;x=d*.43;}
   hand.position.set(x,y,z);
   const sx=(d*.47+f.bendX*.81)*f.width*spread,sy=1.068*scale;
   strand(f,arm,x,y,z,sx,sy,(f.bendZ*.79-.12*run)*spread,d,rate,t);
  }
 }
 return {suit,pose};
}
