/* Visual-only fictional vehicle studio. The match retains its independent light renderer. */
import * as T from '../../vendor/three-r187-pegs.js';
import {SHOP_ITEMS} from './cosmetics.js?v=33.59.41-iron1';
import {liveries,stencil} from './finishes.js?v=33.59.41-iron1';
const styles=[
 ['#262d37','#596777','#419dff'],['#313c45','#566c78','#45c9ef'],['#342c30','#8d5145','#ee763d'],
 ['#a6b4bc','#d7e0e4','#88d8f2'],['#40394a','#817591','#c89dff'],['#5b4f38','#a68953','#f1c979'],
 ['#083748','#13837f','#57ffe8'],['#941731','#fc454d','#fff0e0'],['#372059','#8050c8','#f597ff'],['#131821','#705733','#ffd78a'],...liveries.slice(10)
];
const colors=['#242b34','#766451','#4a426c','#783e51','#9ca9b1','#ae9060'];
const TAU=Math.PI*2;
const registry=new WeakMap();
function texture(){
 const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d');let seed=5763;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 c.fillStyle='#c9c9c9';c.fillRect(0,0,256,256);
 for(let i=0;i<9000;i++){const n=135+Math.floor(rand()*105);c.fillStyle='rgba('+n+','+n+','+n+',.3)';c.fillRect(rand()*256,rand()*256,1+rand()*3,1);}
 for(let i=0;i<130;i++){c.strokeStyle='rgba(30,30,30,.13)';c.beginPath();const x=rand()*256,y=rand()*256;c.moveTo(x,y);c.lineTo(x+rand()*20,y+rand()*3-1.5);c.stroke();}
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1.5,1.5);return t;
}
function makeStudio(host,under){
 const canvas=document.createElement('canvas');canvas.className='tg-real3d';canvas.setAttribute('aria-hidden','true');host.append(canvas);
 let renderer;
 try{
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});if(!context){canvas.remove();return null;}const ext=context.getExtension('WEBGL_debug_renderer_info'),vendor=ext?context.getParameter(ext.UNMASKED_RENDERER_WEBGL):'';if(/swiftshader|llvmpipe|software renderer/i.test(vendor)&&!new URLSearchParams(location.search).has('studio3d')){context.getExtension('WEBGL_lose_context')?.loseContext();canvas.remove();return null;}renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
 }catch{canvas.remove();return null;}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,1,.05,100),root=new T.Group();scene.add(root);
 scene.add(new T.HemisphereLight(0xbccbe1,0x242024,1.05));
 const key=new T.DirectionalLight(0xe1edff,2.8);key.position.set(4,7,5);scene.add(key);
 const rim=new T.DirectionalLight(0xd6e8ff,2.7);rim.position.set(-4,2,-5);scene.add(rim);
 const warm=new T.DirectionalLight(0xf4cc91,1.35);warm.position.set(-3,3,4);scene.add(warm);
 let pmrem,environment;try{pmrem=new T.PMREMGenerator(renderer);environment=pmrem.fromScene(new T.RoomEnvironment(),.12);scene.environment=environment.texture;scene.environmentIntensity=.5;}catch{}
 const tex=texture(),parts=new Map();let prev='',model=null,glow=null,lastW=0,lastH=0;
 const platform=new T.Mesh(new T.CylinderGeometry(2.58,2.65,.09,64),new T.MeshStandardMaterial({color:'#151b21',metalness:.34,roughness:.66}));platform.position.y=-.13;scene.add(platform);platform.visible=false;
 const ring=new T.Mesh(new T.TorusGeometry(2.51,.014,8,80),new T.MeshBasicMaterial({color:'#468eff'}));ring.rotation.x=-Math.PI/2;ring.position.y=-.075;scene.add(ring);ring.visible=false;
 // Radial soft contact shadow: grounding without costly real-time shadows.
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;const sh=shadowCanvas.getContext('2d'),g=sh.createRadialGradient(64,64,8,64,64,64);g.addColorStop(0,'rgba(0,0,0,.78)');g.addColorStop(.65,'rgba(0,0,0,.35)');g.addColorStop(1,'rgba(0,0,0,0)');sh.fillStyle=g;sh.fillRect(0,0,128,128);
 const soft=new T.Mesh(new T.PlaneGeometry(4.6,2.8),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));soft.rotation.x=-Math.PI/2;soft.position.y=-.055;scene.add(soft);
 const material=(color,metal=.52,rough=.46,weather=false)=>new T.MeshStandardMaterial({color,metalness:metal,roughness:rough,map:weather?tex:null});
 const add=(p,geometry,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);p.add(m);return m;};
 const box=(p,x,y,z,w,h,d,mat,rad=.045)=>{const geo=new T.RoundedBoxGeometry(w,h,d,2,Math.min(rad,w*.22,h*.22,d*.22));return add(p,geo,mat,x,y,z);};
 function loft(p,levels,mat){
  const verts=[],norm=[],indices=[];for(const row of levels)for(const v of row)verts.push(...v);const n=levels[0].length;
  for(let k=0;k<levels.length-1;k++)for(let i=0;i<n;i++){const j=(i+1)%n,a=k*n+i,b=k*n+j,c=(k+1)*n+i,d=(k+1)*n+j;indices.push(a,c,b,b,c,d);}
  for(let i=1;i<n-1;i++){indices.push(0,i,i+1);const j=(levels.length-1)*n;indices.push(j,j+i+1,j+i);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(verts),3));geo.setIndex(indices);const flat=geo.toNonIndexed();geo.dispose();flat.computeVertexNormals();const pos=flat.getAttribute('position'),uv=[];for(let i=0;i<pos.count;i++)uv.push(pos.getX(i)*.48+.5,pos.getZ(i)*.48+.5);flat.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2));return add(p,flat,mat);
 }
 const outline=(x,z,w,d,bevel,y)=>[[-w+bevel,-d],[w-bevel,-d],[w,-d+bevel],[w,d-bevel],[w-bevel,d],[-w+bevel,d],[-w,d-bevel],[-w,-d+bevel]].map(([a,b])=>[x+a,y,z+b]);
 function build(k){
  if(model){root.remove(model);const geos=new Set(),mats=new Set();model.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material);});for(const g of geos)g.dispose();for(const m of mats){if(m.map&&m.map!==tex)m.map.dispose();m.dispose();}}
  model=new T.Group();root.add(model);let style=styles[k.skin||0]||styles[0],bodyColor=new T.Color(style[0]);bodyColor.lerp(new T.Color(colors[k.paint||0]),k.skin?.2:.47);
  const hull=material(bodyColor,.33,.64,true),accent=material(style[1],.48,.49,true),black=material('#1c242b',.32,.61,true),rubber=material('#191d20',.05,.86),steel=material('#79848a',.78,.31,true),bolts=material('#c0c8c8',.8,.32),trim=material(style[2],.58,.36),lamp=new T.MeshStandardMaterial({color:style[2],emissive:style[2],emissiveIntensity:.55,metalness:.22,roughness:.28});
  if(k.skin>=10){
   const sheet=document.createElement('canvas');sheet.width=512;sheet.height=320;
   stencil(sheet.getContext('2d'),k.skin);
   const wrap=new T.CanvasTexture(sheet);wrap.colorSpace=T.SRGBColorSpace;
   hull.color.set('#f0f0ef');hull.map=wrap;accent.map=wrap;accent.color.set('#bbbbbe');
  }
  const wide=k.model===1?1.07:1.0,length=k.model===1?1.90: k.model===2?1.68:1.78;
  const wheelGeo=new T.CylinderGeometry(.225,.225,.16,26),hubGeo=new T.CylinderGeometry(.136,.136,.04,18),capGeo=new T.CylinderGeometry(.052,.052,.044,12);
  // Detailed continuous tread loop: separate outer links, road wheels, hubs and rivets.
  for(const side of [-1,1]){
   const z=side*wide;
   box(model,0,.32,z,length*2,.63,.43,rubber,.17);
   for(let i=0;i<7;i++){const x=-1.42+i*.47;const m=add(model,wheelGeo,black,x,.30,z+side*.225);m.rotation.x=Math.PI/2;const r=add(model,hubGeo,steel,x,.30,z+side*.32);r.rotation.x=Math.PI/2;const cap=add(model,capGeo,bolts,x,.30,z+side*.354);cap.rotation.x=Math.PI/2;
    for(let j=0;j<5;j++){const a=j*TAU/5;const b=add(model,capGeo,black,x+.087*Math.cos(a),.30+.087*Math.sin(a),z+side*.363);b.scale.setScalar(.32);b.rotation.x=Math.PI/2;}
   }
   const linkGeo=new T.RoundedBoxGeometry(.175,.068,.48,1,.014),instanceCount=44;const mesh=new T.InstancedMesh(linkGeo,black,instanceCount);const dummy=new T.Object3D();
   let idx=0;for(const y of [.07,.61])for(let j=0;j<18;j++){dummy.position.set(-1.53+j*.18,y,z);dummy.rotation.set(0,0,0);dummy.updateMatrix();mesh.setMatrixAt(idx++,dummy.matrix);}
   for(const sign of [-1,1])for(let j=0;j<4;j++){const theta=-Math.PI/2+j*Math.PI/3;dummy.position.set(sign*(1.53+.31*Math.cos(theta)),.34+.30*Math.sin(theta),z);dummy.rotation.set(0,0,sign*theta+Math.PI/2);dummy.updateMatrix();mesh.setMatrixAt(idx++,dummy.matrix);}
   mesh.count=idx;model.add(mesh);
   // Long cast fenders and independently shaded overlapping armor skirts.
   box(model,-.05,.73,z,length*2-.25,.13,.43,hull,.055);
   for(let i=0;i<4;i++){const x=-1.22+i*.78;let m=box(model,x,.62,z+side*.23,.72,.24,.12,i===1?accent:hull,.035);m.rotation.z=-.03;for(const u of [-.22,.22])box(model,x+u,.67,z+side*.302,.055,.055,.033,bolts,.015);}
   for(let i=0;i<5;i++){const x=-1.25+i*.56;box(model,x,.82,z,.49,.045,.36,i===2?accent:hull,.025);for(const u of [-.16,.16])box(model,x+u,.85,z+side*.10,.035,.016,.035,bolts,.008);}
   for(let i=0;i<8;i++){const x=-1.48+i*.41;box(model,x,.45,z+side*.234,.024,.055,.025,steel,.006);}
   const emblem=document.createElement('canvas');emblem.width=256;emblem.height=96;const eg=emblem.getContext('2d');eg.clearRect(0,0,256,96);eg.font='bold 49px sans-serif';eg.fillStyle='#d9d6c8';eg.fillText('MK-'+String((k.model||0)+1).padStart(2,'0'),13,62);eg.fillStyle='#b0ad9d';eg.fillRect(14,70,145,3);eg.fillRect(170,24,5,45);eg.fillRect(180,24,5,45);
   const et=new T.CanvasTexture(emblem);et.colorSpace=T.SRGBColorSpace;const badge=add(model,new T.PlaneGeometry(.74,.27),new T.MeshBasicMaterial({map:et,transparent:true,depthWrite:false}),-.55,.71,z+side*.302);badge.rotation.y=side===1?0:Math.PI;

  }
  loft(model,[outline(0,0,length-.13,.76,.29,.38),outline(.03,0,length,.88,.45,.66),outline(-.12,0,length-.34,.73,.37,1.00)],hull);
  box(model,-.12,.99,0,2.60,.10,1.35,hull,.04);for(const side of [-1,1]){box(model,-.08,1.06,side*.58,1.1,.04,.09,black,.015);box(model,-.08,1.08,side*.58,.80,.018,.035,steel,.008);}for(const side of [-1,1]){const shell=box(model,.77,.90,side*.63,.94,.12,.34,accent,.05);shell.rotation.z=-.10;}
  // Rear vents, smoke-red lamps, storage and LED signatures are decorative studio details.
  for(let i=0;i<8;i++)box(model,-1.35+i*.10,1.08,0,.045,.032,.72,black,.01);
  const glacis=box(model,1.03,.91,0,.94,.07,1.06,accent,.035);glacis.rotation.z=-.21;for(const side of [-1,1]){const detail=box(model,1.11,.95,side*.35,.61,.035,.12,black,.013);detail.rotation.z=-.21;}for(let j=0;j<4;j++){const x=.73+j*.16;const q=box(model,x,.97-(x-.73)*.20,0,.09,.025,.57,hull,.012);q.rotation.z=-.21;}

  for(const side of [-1,1]){box(model,1.25,.83,side*.62,.43,.20,.26,black,.04);box(model,1.39,.87,side*.62,.18,.10,.20,lamp,.03);for(let j=0;j<4;j++)box(model,1.22+j*.08,.95,side*.57,.035,.024,.18,black,.008);box(model,-1.39,.82,side*.55,.33,.24,.31,accent,.05);box(model,-1.52,.86,side*.55,.14,.09,.25,trim,.03);}
  const turret=new T.Group();turret.position.set(-.17,1.02,0);model.add(turret);
  const baseRing=add(turret,new T.CylinderGeometry(.65,.71,.16,32),black,0,.08,0);
  const turretWide=k.model===1?.78:.66,l=k.model===1?1.02:.92;
  loft(turret,[outline(-.03,0,l-.09,turretWide-.06,.24,.10),outline(-.04,0,l,turretWide,.35,.25),outline(-.16,0,l-.25,turretWide-.18,.30,.54)],hull);
  loft(turret,[outline(-.15,0,l-.26,turretWide-.18,.25,.54),outline(-.16,0,l-.31,turretWide-.22,.22,.61)],accent);
  for(const side of [-1,1]){const sidePlate=box(turret,-.07,.37,side*(turretWide+.01),.77,.20,.10,black,.04);sidePlate.rotation.z=-.14;box(turret,-.12,.46,side*(turretWide+.03),.60,.055,.045,trim,.013);}
  for(const side of [-1,1]){const p=box(turret,.08,.49,side*.43,.54,.075,.20,accent,.04);p.rotation.z=-.13;for(let j=0;j<3;j++)box(turret,-.30+j*.17,.63,side*.39,.07,.033,.065,steel,.015);}
  const hatch=add(turret,new T.CylinderGeometry(.215,.24,.07,24),black,-.39,.72,.19);const ringH=add(turret,new T.TorusGeometry(.204,.024,8,32),steel,-.39,.766,.19);ringH.rotation.x=Math.PI/2;box(turret,-.39,.79,.19,.15,.045,.25,accent,.025);
  box(turret,-.53,.70,-.22,.39,.09,.22,black,.035);for(let i=0;i<4;i++)box(turret,-.67+i*.09,.76,-.22,.034,.02,.15,steel,.007);
  for(const side of [-1,1])for(const x of [-.52,-.24,.10])add(turret,new T.CylinderGeometry(.026,.026,.045,8),bolts,x,.69,side*.41);
  // Imaginary energy emitter silhouettes, cosmetic only, not weapon engineering.
  const gunId=k.gun||0,dual=gunId===2||k.model===2,br=gunId===3?.115:gunId===1?.071:.084;const emitterTone=['#5eaaff','#63edff','#a89aff','#ff7f4d','#86f7b9','#b9acff','#42f5c1'][gunId],emitter=new T.MeshStandardMaterial({color:emitterTone,emissive:emitterTone,emissiveIntensity:.85,metalness:.36,roughness:.30});
  for(const z of dual?[-.17,.17]:[0]){
   const cyl=(x,r1,r2,len,mat)=>{const c=add(turret,new T.CylinderGeometry(r1,r2,len,20),mat,x,.34,z);c.rotation.z=-Math.PI/2;};
   cyl(.72,br*1.65,br*1.9,.41,black);cyl(1.18,br*.95,br, .62,steel);cyl(1.54,br*1.18,br*1.12,.17,accent);cyl(1.67,br*1.48,br*1.48,.12,black);cyl(1.74,br*.84,br*.84,.015,emitter);if(gunId===1||gunId===4){for(let i=0;i<3;i++)cyl(.95+i*.18,br*1.21,br*1.21,.035,emitter);}if(gunId===3)cyl(1.40,br*1.48,br*1.48,.12,emitter);if(gunId===2)cyl(1.47,br*1.19,br*1.19,.045,emitter);
  }
  if(k.engine){const tone=['#65adff','#f1b25e','#b3cbdd','#61e7ff','#ea93ff','#85efcc'][k.engine],engineGlow=new T.MeshStandardMaterial({color:tone,emissive:tone,emissiveIntensity:.38,metalness:.58,roughness:.36});for(const side of [-1,1]){box(model,-1.24,.97,side*.63,.45,.22,.32,black,.06);box(model,-1.38,1.08,side*.63,.18,.05,.24,engineGlow,.02);}}
  for(const side of [-1,1]){box(turret,-.85,.42,side*.38,.22,.30,.25,black,.045);box(turret,-.87,.57,side*.38,.16,.06,.18,trim,.025);}
  const antenna=add(turret,new T.CylinderGeometry(.014,.025,.64,8),black,-.64,.95,-.46);antenna.rotation.z=.10;
  if(k.trim){const item=SHOP_ITEMS.trim[k.trim],m=material(item?.tone||'#a9b9c1',.78,.35,true);for(const side of [-1,1]){box(model,.83,.94,side*.70,.62,.14,.18,m,.06);box(turret,-.30,.59,side*.46,.59,.045,.12,m,.018);}}
  // Distinct fictional class ornamentation: sleek light signature, broad layered armor, or luminous angular panels.
  for(const side of [-1,1]){
   if(k.model===3){
    for(let i=0;i<3;i++)box(model,-.94+i*.34,.95,side*.85,.24,.28,.16,trim,.02).rotation.z=-.45;
    box(turret,-.42,.74,side*.4,.07,.52,.07,steel,.015);
    box(turret,-.42,1.02,side*.4,.1,.10,.1,lamp,.02);
   }
   if(k.model===4){
    box(model,-.62,.94,side*.92,1.16,.36,.46,accent,.06);
    box(model,-.62,1.13,side*.92,.34,.04,.34,lamp,.03).rotation.y=Math.PI/4;
   }
   if(k.model===0){const r=box(model,.25,.86,side*.82,1.25,.055,.10,lamp,.02);r.rotation.y=side*.10;}
   if(k.model===1){for(let j=0;j<3;j++){const x=-.65+j*.60;box(model,x,.79,side*1.21,.52,.24,.12,accent,.035);box(model,x,.91,side*1.18,.42,.035,.07,trim,.01);}}
   if(k.model===2){for(let j=0;j<3;j++){const r=box(model,-.75+j*.36,.92,side*.72,.24,.055,.25,lamp,.025);r.rotation.y=side*.35;}}
  }
  // Small vehicle insignia is a physical raised plate, not a large toy sticker.
  const sig=material(k.mark===5?'#e7c67d':style[2],.68,.37);const sign=box(turret,-.01,.72,0,.30,.025,.19,sig,.045);sign.rotation.y=.3;
  if(k.skin===3){for(const side of [-1,1])box(model,-.2,.81,side*1.0,.8,.07,.28,trim,.018);}
  for(const side of [-1,1]){
   if(k.skin===6)for(let i=0;i<3;i++)box(model,-.92+i*.47,.86,side*1.04,.28,.06,.15,lamp,.018);
   if(k.skin===7)box(turret,.02,.69,side*.29,1.35,.04,.12,bolts,.01);
   if(k.skin===8)for(let i=0;i<3;i++)box(turret,-.48+i*.3,.58,side*.53,.18,.14,.13,lamp,.02).rotation.z=.5;
   if(k.skin===9)for(let i=0;i<5;i++)box(model,-1.15+i*.55,.87,side*.97,.4,.08,.2,trim,.025);
  }
  if(k.skin===5){for(const side of [-1,1])box(turret,-.3,.6,side*.48,.65,.07,.12,trim,.022);}
  glow=new T.Group();model.add(glow);const trailTone=SHOP_ITEMS.trail[k.trail||0]?.tone||'#71defa';for(const side of [-1,1]){const lightMat=new T.MeshBasicMaterial({color:trailTone,transparent:true,opacity:.39});let f=add(glow,new T.CylinderGeometry(.012,.08,.72,12),lightMat,-2.05,.48,side*.56);f.rotation.z=-Math.PI/2;}
 }
 function draw(k,angle,jet=false,stamp=0){
  if(!host.isConnected)return false;const r=host.getBoundingClientRect();if(r.width<35||r.height<35)return false;
  const mark=JSON.stringify(k);if(mark!==prev){build(k);prev=mark;}
  const width=under.clientWidth,height=under.clientHeight;
  if(!width||!height)return false;
  if(canvas.clientWidth!==Math.round(width)||canvas.clientHeight!==Math.round(height)){canvas.style.width=width+'px';canvas.style.height=height+'px';}
  if(width!==lastW||height!==lastH){renderer.setSize(width,height,false);lastW=width;lastH=height;}camera.aspect=width/height;
  // Fit both landscape and portrait: adjust camera distance, not vessel proportions.
  const d=Math.max(6.0,7.3/(camera.aspect||1)),a=angle-1.8;
  camera.position.set(Math.cos(a)*d,3.05*(d/6),Math.sin(a)*d);camera.lookAt(0,.57,0);camera.updateProjectionMatrix();
  if(glow){glow.visible=jet;glow.scale.x=.83+Math.sin(stamp*.01)*.14;}
  renderer.render(scene,camera);canvas.classList.add('tg-real3d-ready');under.classList.add('tg-3d-under');return true;
 }
 function dispose(){try{renderer.dispose();renderer.forceContextLoss();pmrem?.dispose();environment?.dispose();tex.dispose();}catch{}canvas.remove();under.classList.remove('tg-3d-under');}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();under.classList.remove('tg-3d-under');canvas.classList.remove('tg-real3d-ready');});
 return {draw,dispose};
}
export function drawShowroom3d(under,kit,angle,jet,stamp){
 const host=under.parentElement;if(!host)return false;let r=registry.get(under);
 if(r===undefined){try{r=makeStudio(host,under);registry.set(under,r||null);}catch{registry.set(under,null);return false;}}
 if(!r)return false;
 try{return r.draw(kit,angle,jet,stamp);}catch{r.dispose();registry.set(under,null);return false;}
}

export function releaseShowroom3d(under){const r=registry.get(under);if(r){r.dispose();registry.delete(under);}}
