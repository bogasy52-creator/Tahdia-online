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
  // Thick tinted gel: coloured absorption in the centre, bright transmitted
  // light at the edges and broad rectangular studio reflections.
  float facing=clamp(gn.z,0.,1.);
  float rim=pow(1.-facing,1.75);
  float key=max(0.,dot(gn,normalize(vec3(-.46,.72,.55))));
  float back=pow(max(0.,dot(gn,normalize(vec3(.45,-.56,.69)))),3.);
  vec3 gel=pow(max(diffuseColor.rgb,vec3(.001)),vec3(.76));
  vec3 deep=pow(diffuseColor.rgb,vec3(1.48))*(.025+.35*key);
  vec3 glow=deep+gel*(.028+.48*rim+.29*back);
  glow+=vec3(.60,.92,1.)*pow(rim,2.8)*max(0.,gn.x)*.29;
  glow+=gel*.29*pow(max(0.,1.-abs(gn.y+.46)),13.);
  float broad=pow(max(0.,dot(gn,normalize(vec3(-.52,.65,.57)))),19.);
  float pin=pow(max(0.,dot(gn,normalize(vec3(-.48,.72,.51)))),112.);
  glow+=vec3(1.,.96,.77)*(.21*broad+2.4*pin);
  glow+=vec3(.74,.95,1.)*1.18*pow(max(0.,dot(gn,normalize(vec3(.75,.42,.55)))),78.);
  // Suspended pockets of air. Two scales, seeded in object coordinates.
  for(int i=0;i<2;i++){
    float scale=i==0?2.8:5.6;
    vec2 pt=(gelPoint.xy+vec2(gelPoint.z*.32,gelPoint.z*.18))*scale;
    vec2 cell=floor(pt);
    float seed=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
    vec2 uv=fract(pt)-.25-.5*vec2(seed,fract(seed*31.));
    float radius=.028+.16*seed*seed;
    float r=length(uv);
    float bubble=1.-smoothstep(.008,.033,abs(r-radius));
    float core=1.-smoothstep(radius*.76,radius,r);
    glow=mix(glow,glow*.53,core*.58*facing);
    glow+=gel*bubble*(uv.y>0.?-.03:.26);
    glow+=vec3(.92,.97,.87)*(1.-smoothstep(.012,.025,length(uv-vec2(-.38,.52)*radius)))*.8;
  }
  outgoingLight=glow;
  #include <opaque_fragment>
 `);
}
export function fighterKit({T,group,box,ball,mesh,geometry,colors}){
 // A soft, fluted skirt with a tapered neck. Each ring can lag the next
 // instead of scaling a solid sphere. One position buffer per player.
 // Rounded pear-shaped torso with shoulder mass, a small chin and an
 // expressive crown. Feet are separate gel lobes rather than a puddle.
 const profile=[[0,.025],[.045,.36],[.105,.61],[.20,.80],[.34,.88],
  [.50,.91],[.68,.88],[.84,.80],[1.0,.73],[1.16,.70],[1.30,.72],
  [1.44,.74],[1.58,.70],[1.73,.62],[1.87,.49],[1.99,.34],[2.065,.16],[2.09,.005]];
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
  const {belly,segments,bendX,bendZ,spill,shape}=f;
  const pos=belly.geometry.attributes.position;
  let k=0;
  for(const [h,base] of profile){
   const a=h/2.061,bottom=Math.max(0,1-h*1.68),b=a*(2-a);
   const surge=rate*Math.sin(5.1*t-4.8*a);
   const lag=(1-b)*run*(air?.26:.58);
   for(const {x,z,ripple,phase} of segments){
    const lobes=bottom*(ripple+.105*Math.sin(phase+t*4.7)*rate);
    const radius=base*(1+lobes*.45+bottom*spill*.22+surge*.035*(1-a))*(1+shape.belly*(1-a)*(1-a));
    const px=x*radius*(1-.11*air)+b*bendX;
    const pz=z*radius*.96+b*bendZ-lag*(1-z*.44);
    pos.setXYZ(k++,px,h*(1+shape.height)+.055*bottom*Math.max(0,surge*x),pz);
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
 const band=geometry('sash',()=>{
  const g=new T.BufferGeometry(),pts=[],uv=[],idx=[],n=64;
  for(let j=0;j<=n;j++){
   const a=j/n*2*Math.PI;
   for(const edge of [-1,1]){
    const r=(edge<0?.53:.445)+.013*Math.sin(a*9)+.008*Math.sin(a*17);
    pts.push(Math.sin(a)*r,edge*.088+.017*Math.sin(a*3)+.009*Math.cos(a*15),Math.cos(a)*r);
    uv.push(j/n,(edge+1)/2);
   }
  }
  for(let j=0;j<n;j++){const i=j*2;idx.push(i,i+2,i+1,i+1,i+2,i+3);}
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(pts),3));
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2));g.setIndex(idx);g.computeVertexNormals();return g;
 });
 const tail=geometry('sashTail',()=>{
  const g=new T.BufferGeometry(),pts=[],uv=[],idx=[];
  for(let i=0;i<=12;i++){
   const t=i/12,w=.075*(1-.36*t);
   for(const d of [-1,1]){pts.push(-t*.71,.08*Math.sin(t*7)+d*w,.08*Math.sin(t*5));uv.push(t,(d+1)/2);}
  }
  for(let i=0;i<12;i++){const j=i*2;idx.push(j,j+1,j+2,j+1,j+3,j+2);}
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(pts),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2));
  g.setIndex(idx);g.computeVertexNormals();return g;
 });
 const smile=geometry('gelSmile',()=>{
  const g=new T.BufferGeometry(),pos=[0,-.055,.035],indices=[];
  const curves=[[-.39,.06,-.1,-.02,.36,.13],[.36,.13,.49,.15,.27,-.105],
    [.27,-.105,0,-.29,-.25,-.13],[-.25,-.13,-.4,-.05,-.39,.06]];
  for(const [ax,ay,bx,by,cx,cy] of curves)for(let i=0;i<12;i++){
   const t=i/12,u=1-t,x=u*u*ax+2*u*t*bx+t*t*cx,y=u*u*ay+2*u*t*by+t*t*cy;
   pos.push(x,y,-.018*(x/.4)**2);
  }
  for(let i=1;i<=48;i++)indices.push(0,i%48+1,i);
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setIndex(indices);g.computeVertexNormals();return g;
 });
 const dark='#230f23',cream='#fff0cc';
 function suit(root,i,detail){
  const c=i===0?'#80df03':colors[i],rig=group(root),body=group(rig),crown=group(body),face=group(crown,0,1.436,.474);
  const gel=(parent,x,y,z,w,h=w,d=w)=>{
   const m=ball(parent,c,x,y,z,w,h,d,true);
   m.material.onBeforeCompile=jellyShader;return m;
  };
  const n=detail?48:28;
  const segments=Array.from({length:n},(_,j)=>{
   const a=2*Math.PI*j/n;
   return {x:Math.sin(a),z:Math.cos(a),phase:3*a+i,ripple:.154*Math.cos(a*5+i)+.07*Math.sin(a*3)};
  });
  const belly=mesh(body,surface(n,profile.length),c,0,0,0,true);
  belly.frustumCulled=false;
  belly.material.onBeforeCompile=jellyShader;
  const width=[1.00,.84,1.13,1.19,.93,.94,1.02,.83,1.07,1.11][i];
  const shape={belly:[.06,-.08,.12,.17,-.07,.04,.09,-.04,.13,.14][i],
    height:[0,.07,-.04,-.07,.05,.03,0,.10,-.04,-.03][i]};
  face.position.y*=1+shape.height;crown.position.y=0;
  // Feet and toes spring independently; the main mesh breathes above them.
  const feet=[];
  for(const d of [-1,1]){
   const foot=group(rig,d*.48,.11,.13);
   gel(foot,0,.045,.12,.37,.205,.46);
   gel(foot,d*.12,-.028,.24,.19,.12,.21);
   feet.push({d,foot});
  }

  // The bend at the tip trails the turn of the body.
  const tuft=group(crown,0,2,0);
  if(i===0||i===2||i===6||i===8){
   gel(tuft,.05,.069,0,.21,.176,.19).rotation.z=-.46;
   gel(tuft,.186,.174,0,.202,.102,.113).rotation.z=.21;
   gel(tuft,.362,.165,0,.087,.066,.082);
   gel(tuft,.482,.072,.01,.052,.072,.049).rotation.z=.74;
  }
  const accent=['#c41022','#2a1933','#096393','#5e411f','#eb5333','#147142','#921223','#b82029','#fa3586','#392f47'][i];
  const scarf=group(crown,0,1.835*(1+shape.height),0);
  scarf.rotation.z=-.073;scarf.scale.set(1.055,1,.92);
  if(i===0||i===6||i===9){
   const ribbon=mesh(scarf,band,accent);
   ribbon.scale.set(1.30,1.14,1.04);ribbon.material.roughness=.91;ribbon.material.side=T.DoubleSide;
   // Overlapping fabric folds and a fat tied knot.
   for(let j=0;j<3;j++)ball(scarf,accent,-.59-j*.015,.012+j*.012,.09,.16,.085,.14);
   ball(scarf,accent,-.465,.026,.02,.132,.113,.15);
   for(const d of [-1,1]){
    const tab=mesh(scarf,tail,accent,-.63,d*.035,.025);
    tab.material.side=T.DoubleSide;tab.material.roughness=.92;tab.rotation.z=-d*.38;
   }
  }
  if(i===1||i===4){
   for(const d of [-1,1]){
    const h=mesh(crown,geometry('horn',()=>new T.CylinderGeometry(.01,.153,.49,10)),i===1?cream:dark,d*.38,2,0);
    h.rotation.z=-d*.42;
   }
  }
  if(i===7){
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
  // Each silhouette gets its own gag rather than a palette swap.
  if(i===1){ // tiny devil, enormous moustache
   for(const d of [-1,1])ball(face,dark,d*.22,-.24,.28,.24,.078,.12).rotation.z=d*.30;
  }
  if(i===2){ // bubbly diver goggles
   for(const d of [-1,1])ball(crown,'#ffd77a',d*.47,1.58,.52,.32,.29,.10);
   box(crown,'#ffcd64',0,1.57,.58,.28,.09,.11);
   gel(crown,.48,2.04,.02,.11,.28,.11);
  }
  if(i===3){ // sleepy chef's toque
   const hat=group(crown,0,1.92,0);hat.rotation.z=.13;
   ball(hat,'#eee1c8',0,.047,0,.43,.13,.39);
   ball(hat,'#fff5dc',0,.15,0,.37,.20,.33);
   for(let j=-1;j<=1;j++)ball(hat,'#fff9eb',j*.22,.25,0,.21,.19,.24);
  }
  if(i===4){ // mischievous monster ears
   for(const d of [-1,1]){gel(crown,d*.59,1.82,0,.22,.35,.19).rotation.z=-d*.64;ball(crown,'#ff9ad2',d*.64,1.88,.14,.09,.19,.06).rotation.z=-d*.64;}
  }
  if(i===5){ // spiky cactus with a tiny flower
   for(const d of [-1,1])gel(crown,d*.60,1.40,0,.14,.30,.16).rotation.z=d*.46;
   for(let j=0;j<5;j++)ball(crown,'#ffb1de',.25+.14*Math.sin(j*1.257),2.15+.14*Math.cos(j*1.257),.17,.12,.12,.07);
   ball(crown,'#fff2a5',.25,2.15,.22,.09);
  }
  if(i===6){ // gold pirate earring
   const m=mesh(crown,geometry('earring',()=>new T.TorusGeometry(.12,.032,8,20)),'#ffcb55',-.64,1.42,.13);
  }
  if(i===7){ // snowman's pompom, crooked carrot
   ball(face,'#ff9a3a',.03,-.18,.34,.093,.085,.21);
  }
  if(i===8){ // bubblegum bubble
   gel(crown,.68,1.39,.17,.23,.19,.21);
  }
  if(i===9){ // scientist with wildly uneven eyebrows
   ball(crown,'#d3eaff',-.22,2.14,.05,.12,.31,.14).rotation.z=.45;
   ball(crown,'#d3eaff',.25,2.19,.02,.12,.33,.14).rotation.z=-.42;
  }
  const eyes=[],arms=[];
  for(const d of [-1,1]){
   const eye=group(face,d*.286,d*(i===0?.048:i===9?.08:.01),.14);
   eye.rotation.y=.29*d;eye.rotation.x=-.26;
   const eyepatch=i===6&&d<0;
   if(i===2||i===9)ball(eye,dark,0,0,.024,.277,.238,.192);
   ball(eye,eyepatch?dark:cream,0,0,.051,.273,i===3?.16:.223,.193);
   if(!eyepatch){
    const pupil=group(eye,-d*.044,.01,.235);
    ball(pupil,'#725135',0,0,0,.099,.105,.05);ball(pupil,'#160e12',0,0,.032,.068,.081,.043);
    ball(pupil,'#ffffff',-.022,.034,.068,.025,.027,.012,true);
   }else box(eye,dark,0,.078,0,.52,.055,.039).rotation.z=.9;
   const brow=gel(eye,0,.17,.19,.32,.092,.105);
   brow.rotation.z=d*(i===8?-.27:i===7?.09:.44);
   eyes.push(eye);
   const hand=group(rig),arm=mesh(rig,surface(8,9),c,0,0,0,true);
   arm.frustumCulled=false;
   gel(hand,0,0,0,.31,.27,.28);gel(hand,-d*.179,.095,.17,.145,.14,.15);
   for(let k=-1;k<2;k++)gel(hand,k*.145,-.055,.19,.119,.145,.115);
   arms.push({d,arm,hand});

  }
  const mouth=group(face,.042,-.345,.27);
  mouth.rotation.z=i===5?-.15:.127;
  mesh(mouth,smile,'#160e12',0,0,.023);
  ball(mouth,'#b54549',-.063,-.109,.082,.135,.035,.027);
  gel(mouth,0,.092,-.02,.38,.045,.05);
  for(let k=0;k<(i===0||i===4||i===8?2:1);k++){
   box(mouth,cream,k?-.015:.101,.018,.089,.095,.115,.05).rotation.z=.035;
  }
  const rim=Array.from({length:8},(_,j)=>new T.Vector3(Math.sin(j*Math.PI/4),0,Math.cos(j*Math.PI/4)));
  return {rig,body,tuft,face,eyes,mouth,arms,width,crown,segments,belly,feet,shape,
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
  const pitch=carried?-.97:p.dash?.53:p.hit?-.32:p.hang?-.12:p.skillFx&&p.skin===0?.34:.07*run;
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
  face.rotation.x=preview?-.04:-.20;
  mouth.scale.y=p.hit||p.diving||carried?1.53:p.hold?.62:1+idle*.084;
  for(const {d,foot} of f.feet){
   foot.position.set(d*.52*spread,.10+Math.max(0,d*step)*.11,.12+d*step*.22);
   foot.rotation.x=d*step*.45;foot.scale.set(spread,Math.max(.72,scale),spread);
  }
  const blink=!reduced&&(t+1.7+i*.64)%3.53<.092;
  eyes.forEach((eye,j)=>{eye.scale.y=blink?.13:p.hit?.39:carried?1.18:j===0?.87:1;});
  tuft.rotation.z=.33*idle-.41*step;
  for(const {d,hand,arm} of arms){
   const a=run*.7,raised=d<0,reach=p.reach?Math.sin(Math.PI*p.reach/.34):0;
   const punch=raised?Math.sin(Math.PI*Math.min(1,p.punch/.3)):0;
   let x=d*(1.01+.066*idle)*spread,y=((raised?1.39:.36)+.09*idle+step*d*.21)*scale,z=(raised?.77:.30)+a*.17;
   if(p.skillFx>.26&&!held){
    const cast=Math.sin(Math.PI*Math.min(1,(.72-p.skillFx)/.46));
    if(p.skin===0||p.skin===1){y=1.37;z=.75+cast*1.25;x=d*.52;}
    else if(p.skin===2||p.skin===5||p.skin===7){x=d*(.95+cast*.8);y=1.3+cast*.45;z=.55;}
    else if(p.skin===4){x=d*.62;y=2.05;z=.16;}
    else if(p.skin===3){x=d*.74;y=.48+cast*.25;z=.65+cast*.68;}
    else if(p.skin===6){x=d*.48;y=1.08;z=d<0?.85+cast*2.65:.38;}
    else if(p.skin===8){x=d*(.95+cast*.25);y=.86+cast*.28;z=.48+cast*1.62;}
    else{x=d*.55;y=1.15+cast*.28;z=.68+cast*1.23;}
   }else if(held){
    const dx=held.x-p.x,dz=held.z-p.z;
    x=d*.38+dx*Math.cos(f.heading)-dz*Math.sin(f.heading);
    z=dx*Math.sin(f.heading)+dz*Math.cos(f.heading);y=held.y-p.y+.68;
   }else if(p.hang){y=1.78;x=d*.61;z=.63;}
   else if(p.diving||carried){y=1.91;z=.1;x=d*.976;}
   else if(reach||punch){z+=reach*3.56+punch*1.39;y=1.02;x=d*.43;}
   hand.position.set(x,y,z);
   const sx=(d*.55+f.bendX*.81)*f.width*spread,sy=1.23*scale;
   strand(f,arm,x,y,z,sx,sy,(f.bendZ*.79-.12*run)*spread,d,rate,t);
  }
 }
 return {suit,pose};
}
