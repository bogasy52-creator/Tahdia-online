/* Tahdia 31.1.0 — the 3D die.
   A real rounded cube with carved pips, rendered on the GPU (WebGL, ray
   marched) with studio lighting, reflections and a soft shadow on the table.
   One hidden WebGL canvas draws every die on the page and copies each frame
   into the die's own canvas, so a page with many dice still uses a single
   context. The result face always ends on top. If WebGL is missing or the
   context is lost, pro-dice.js keeps its CSS cube. */
(function(root){
  'use strict';
  if(root.BS_DIE3D)return;
  const doc=root.document;
  const previewWorker=!doc&&typeof WorkerGlobalScope!=='undefined'&&root instanceof WorkerGlobalScope;
  const rendererURL=doc?.currentScript?.src;
  // Faces of a standard die: opposite faces add up to 7.
  // +x:3  -x:4  +y:1  -y:6  +z:2  -z:5
  const NORMAL={1:[0,1,0],6:[0,-1,0],3:[1,0,0],4:[-1,0,0],2:[0,0,1],5:[0,0,-1]};
  /* Skins: colours come from the shop item; finish decides metal, glass,
     gloss and the pip shape. */
  const SKINS={
    'dice-dragon':{body:'#920b21',pip:'#ffce7a',edge:'#ffc34d',edgeTint:1,round:.144,pipRound:1,pipSize:.091,metal:.48,rough:.13,coat:1.22,glass:.08,pattern:26},
    'dice-cosmos':{body:'#28116d',pip:'#ffcf6f',edge:'#bbecff',edgeTint:1,round:.112,pipRound:1,pipSize:.093,metal:.26,rough:.08,coat:1.32,glass:.72,pattern:27},
    'dice-corona':{body:'#050814',pip:'#ffcf62',edge:'#ffc55f',edgeTint:1,round:.148,pipRound:1,pipSize:.091,metal:.71,rough:.10,coat:1.08,glass:0,pattern:28},
    'dice-burgundy':{body:'#600d2a',pip:'#ffe2cd',edge:'#ffab91',edgeTint:.85,round:.161,pipRound:1,pipSize:.092,metal:.72,rough:.34,coat:.23,glass:0,pattern:23},
    'dice-glacier':{body:'#8caec4',pip:'#02182a',edge:'#e1faff',edgeTint:.82,round:.12,pipRound:.75,pipSize:.093,metal:.68,rough:.26,coat:.32,glass:0,pattern:24},
    'dice-sandstone':{body:'#b07b47',pip:'#2a0e08',edge:'#ffe2ad',edgeTint:.9,round:.18,pipRound:1,pipSize:.09,metal:.77,rough:.21,coat:.38,glass:0,pattern:25},
    'dice-sapphire':{body:'#02113a',pip:'#ffb34a',edge:'#ffa646',edgeTint:1,round:.148,pipRound:1,pipSize:.092,metal:.35,rough:.16,coat:.52,glass:.04,pattern:20},
    'dice-malachite':{body:'#033733',pip:'#fff7de',edge:'#c3fff7',edgeTint:.92,round:.173,pipRound:1,pipSize:.092,metal:.28,rough:.20,coat:.9,glass:.04,pattern:21},
    'dice-pomegranate':{body:'#660829',pip:'#ffedc4',edge:'#ffb7a1',edgeTint:.94,round:.122,pipRound:.72,pipSize:.092,metal:.34,rough:.22,coat:.75,glass:.04,pattern:22},
    'dice-pearl':{body:'#218a98',pip:'#fffbe9',edge:'#8cf4df',edgeTint:.75,round:.18,pipRound:1,pipSize:.09,metal:.24,rough:.16,coat:1.3,glass:.16,pattern:18},
    'dice-dune':{body:'#8f391d',pip:'#fff5d0',edge:'#ffca73',edgeTint:.82,round:.09,pipRound:.4,pipSize:.092,metal:.46,rough:.29,coat:1.1,glass:0,pattern:19},
    'dice-eclipse':{"body": "#111c2c", "pip": "#f4dab0", "edge": "#d8b178", "edgeTint": 0.8, "round": 0.1, "pipRound": 0.35, "pipSize": 0.088, "metal": 0.85, "rough": 0.18, "coat": 1.2, "glass": 0, "pattern": 5},
    'dice-tide':{"body": "#124d70", "pip": "#d5fff3", "edge": "#7ce6df", "edgeTint": 0.8, "round": 0.17, "pipRound": 1, "pipSize": 0.088, "metal": 0.2, "rough": 0.18, "coat": 1.2, "glass": 0.8, "pattern": 6},
    'dice-sakura':{"body": "#efe1e0", "pip": "#843b63", "edge": "#d28caa", "edgeTint": 0.8, "round": 0.19, "pipRound": 1, "pipSize": 0.088, "metal": 0.05, "rough": 0.18, "coat": 1.2, "glass": 0.15, "pattern": 7},
    'dice-forge':{"body": "#2c1b1a", "pip": "#ffdb9a", "edge": "#df713b", "edgeTint": 0.8, "round": 0.07, "pipRound": 0.25, "pipSize": 0.088, "metal": 0.7, "rough": 0.18, "coat": 1.2, "glass": 0, "pattern": 8},
    'dice-astral':{"body": "#302653", "pip": "#f3eaff", "edge": "#a9baff", "edgeTint": 0.8, "round": 0.13, "pipRound": 0.4, "pipSize": 0.088, "metal": 0.4, "rough": 0.18, "coat": 1.2, "glass": 0.45, "pattern": 9},
    'dice-arabesque':{"body": "#e8dfc7", "pip": "#165b60", "edge": "#b38b42", "edgeTint": 0.8, "round": 0.1, "pipRound": 0.3, "pipSize": 0.088, "metal": 0.25, "rough": 0.18, "coat": 1.2, "glass": 0, "pattern": 10},
    'dice-wind':{"body": "#dceef6", "pip": "#1f4f6e", "edge": "#9fd6f0", "edgeTint": 0.8, "pipRound": 1, "pipSize": 0.088, "coat": 1.2, "pattern": 11, "glass": 0.55, "metal": 0, "rough": 0.12, "round": 0.18},
    'dice-fire':{"body": "#2b0a04", "pip": "#ffd27a", "edge": "#ff6a1a", "edgeTint": 0.8, "pipRound": 1, "pipSize": 0.088, "coat": 1.2, "pattern": 12, "glass": 0, "metal": 0.15, "rough": 0.3, "round": 0.1},
    'dice-water':{"body": "#0c5aa0", "pip": "#eafcff", "edge": "#6fd8ff", "edgeTint": 0.8, "pipRound": 1, "pipSize": 0.088, "coat": 1.2, "pattern": 13, "glass": 0.85, "metal": 0, "rough": 0.05, "round": 0.2},
    'dice-thunder':{"body": "#efe08a", "pip": "#2e2200", "edge": "#fff36a", "edgeTint": 0.8, "pipRound": 1, "pipSize": 0.088, "coat": 1.2, "pattern": 14, "glass": 0, "metal": 0.35, "rough": 0.2, "round": 0.12},
    'dice-earth':{"body": "#6b5a45", "pip": "#f3e7c8", "edge": "#7fae4c", "edgeTint": 0.8, "pipRound": 1, "pipSize": 0.088, "coat": 1.2, "pattern": 15, "glass": 0, "metal": 0, "rough": 0.75, "round": 0.08},
    'dice-shadow':{"body": "#120c1d", "pip": "#d4a6ff", "edge": "#9b4dff", "edgeTint": 0.8, "pipRound": 1, "pipSize": 0.088, "coat": 1.2, "pattern": 16, "glass": 0, "metal": 0.25, "rough": 0.25, "round": 0.12},
    'dice-light':{"body": "#fff4d6", "pip": "#a8700f", "edge": "#ffd86b", "edgeTint": 0.8, "pipRound": 1, "pipSize": 0.088, "coat": 1.2, "pattern": 17, "glass": 0.1, "metal": 0.35, "rough": 0.15, "round": 0.16},
    'dice-ivory':{body:'#f4efe4',pip:'#0b1424',edge:'#f4efe4',round:.16,pipRound:1,pipSize:.088,metal:0,rough:.32,coat:1,glass:0,pattern:0},
    'dice-studio':{body:'#efe9db',pip:'#182027',edge:'#efe9db',round:.17,pipRound:1,pipSize:.09,metal:0,rough:.26,coat:1,glass:0,pattern:0},
    'dice-porcelain':{body:'#f1ebdc',pip:'#24313b',edge:'#d9b25e',edgeTint:.85,round:.18,pipRound:1,pipSize:.086,metal:0,rough:.18,coat:1.2,glass:0,pattern:0},
    'dice-midnight':{body:'#1e2a3e',pip:'#f6ecd9',edge:'#1e2a3e',round:.15,pipRound:1,pipSize:.09,metal:0,rough:.22,coat:1,glass:0,pattern:0},
    'dice-copper':{body:'#d39a68',pip:'#2a190d',edge:'#d39a68',round:.14,pipRound:1,pipSize:.088,metal:1,rough:.42,coat:0,glass:0,pattern:1},
    'dice-aurora':{body:'#a98de0',pip:'#241537',edge:'#a98de0',round:.16,pipRound:1,pipSize:.088,metal:0,rough:.24,coat:1,glass:0,pattern:4},
    'dice-gold':{body:'#e6b95f',pip:'#1d1404',edge:'#e6b95f',round:.14,pipRound:1,pipSize:.09,metal:1,rough:.22,coat:0,glass:0,pattern:0},
    'dice-nebula':{body:'#2a5fa3',pip:'#f3f4e7',edge:'#2a5fa3',round:.15,pipRound:1,pipSize:.1,metal:.55,rough:.3,coat:.6,glass:0,pattern:2},
    'dice-ruby':{body:'#b0304f',pip:'#fff3e0',edge:'#b0304f',round:.12,pipRound:1,pipSize:.088,metal:0,rough:.08,coat:1.3,glass:1,pattern:0},
    'dice-smoke':{body:'#3e4a52',pip:'#f2dfb9',edge:'#a6b8bd',edgeTint:.7,round:.12,pipRound:1,pipSize:.088,metal:0,rough:.1,coat:1.2,glass:.85,pattern:0},
    'dice-oxblood':{body:'#87283a',pip:'#fff3dc',edge:'#87283a',round:.2,pipRound:1,pipSize:.088,metal:0,rough:.14,coat:1.3,glass:.45,pattern:0},
    'dice-milled':{body:'#b4c0c4',pip:'#1b252b',edge:'#dfe5e2',edgeTint:.5,round:.07,pipRound:.32,pipSize:.085,metal:1,rough:.3,coat:0,glass:0,pattern:1},
    'dice-crystal':{body:'#1f9a86',pip:'#e2fff5',edge:'#9ff2dc',edgeTint:.6,round:.07,pipRound:.22,pipSize:.082,metal:0,rough:.05,coat:1.4,glass:1,pattern:0},
    'dice-obsidian':{body:'#151d26',pip:'#ecc878',edge:'#c4955c',edgeTint:.9,round:.11,pipRound:.36,pipSize:.085,metal:0,rough:.08,coat:1.4,glass:0,pattern:3}
  };
  const VERT='attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}';
  const FRAG=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;
uniform vec2 uRes;uniform mat3 uRot;uniform vec3 uPos;
uniform vec3 uBody,uPip,uEdge;uniform vec4 uMat;uniform vec4 uShape;uniform float uPattern,uEdgeTint,uShadow,uFov,uDist,uElev,uSmall;
const float PI=3.14159265;
const vec3 KEY=vec3(-.5129,.7614,.3966);
const vec3 FILL=vec3(.8253,.3069,.4743);
const vec3 RIM=vec3(.2357,.5185,-.8223);
float sdRBox(vec3 p,float r){vec3 q=abs(p)-vec3(.5-r);return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float pipOne(vec2 q){float s=uShape.z,rr=s*uShape.y;vec2 d=abs(q)-vec2(s-rr);return length(max(d,0.))+min(max(d.x,d.y),0.)-rr;}
float pips(float n,vec2 q){
  float d=10.;
  if(n==1.||n==3.||n==5.)d=pipOne(q);
  if(n>=2.){d=min(d,pipOne(q-vec2(-.25,-.25)));d=min(d,pipOne(q-vec2(.25,.25)));}
  if(n>=4.){d=min(d,pipOne(q-vec2(-.25,.25)));d=min(d,pipOne(q-vec2(.25,-.25)));}
  if(n==6.){d=min(d,pipOne(q-vec2(-.25,0.)));d=min(d,pipOne(q-vec2(.25,0.)));}
  return d;}
float faceInfo(vec3 p,out vec2 q,out float fd){
  vec3 a=abs(p);float n;
  if(a.x>=a.y&&a.x>=a.z){q=p.zy;n=p.x>0.?3.:4.;fd=a.x;}
  else if(a.y>=a.z){q=p.xz;n=p.y>0.?1.:6.;fd=a.y;}
  else{q=p.xy;n=p.z>0.?2.:5.;fd=a.z;}
  return n;}
float smax(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
float die(vec3 p){
  float d=sdRBox(p,uShape.x);
  vec2 q;float fd;float n=faceInfo(p,q,fd);
  float pd=pips(n,q);
  float depth=.026;
  float hole=max(pd,-(fd-.5+depth));
  hole=max(hole,fd-.6);
  return smax(d,-hole,.012);}
vec3 toObj(vec3 p){return (p-uPos)*uRot;}
float map(vec3 p){return die(toObj(p));}
vec3 nrm(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
vec3 env(vec3 r){
  float up=r.y;
  vec3 c=mix(vec3(.05,.055,.07),vec3(.5,.55,.64),smoothstep(-.1,.9,up));
  c+=vec3(1.,.96,.9)*6.*pow(max(dot(r,KEY),0.),40.);
  c+=vec3(1.,.97,.93)*1.1*pow(max(dot(r,KEY),0.),6.);
  c+=vec3(.75,.85,1.)*2.4*smoothstep(.93,.985,dot(r,FILL));
  c+=vec3(1.)*1.4*pow(max(dot(r,RIM),0.),18.);
  c+=vec3(.95,.93,.9)*.8*smoothstep(.16,0.,abs(up-.08));
  return mix(c,vec3(.035,.03,.028),smoothstep(0.,-.25,up));}
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float D(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
vec3 F(vec3 f0,float c){return f0+(1.-f0)*pow(1.-c,5.);}
vec3 lit(vec3 n,vec3 vv,vec3 l,vec3 col,vec3 dif,vec3 f0,float rough){
  vec3 h=normalize(l+vv);float nl=max(dot(n,l),0.),nv=max(dot(n,vv),.001),nh=max(dot(n,h),0.);
  float a=max(rough*rough,.002),k=(rough+1.)*(rough+1.)/8.;
  float g=(nv/(nv*(1.-k)+k))*(nl/(nl*(1.-k)+k));
  vec3 fr=F(f0,max(dot(vv,h),0.));
  return (dif*(1.-fr)/PI+D(nh,a)*g*fr/(4.*nv*max(nl,.001)+.001))*col*nl*PI;}
vec3 shade(vec3 p,vec3 n,vec3 vv){
  vec3 o=toObj(p),on=n*uRot;
  vec2 q;float fd;float face=faceInfo(o,q,fd);
  bool inPip=pips(face,q)<.004&&fd<.497;
  vec3 a=abs(o);float mx=max(a.x,max(a.y,a.z)),mn=min(a.x,min(a.y,a.z)),md=a.x+a.y+a.z-mx-mn;
  float edge=smoothstep(.5-uShape.x*1.15,.5-uShape.x*.25,md);
  vec3 albedo=uBody;float metal=uMat.x,rough=uMat.y,glass=uMat.z,coat=uMat.w;
  if(uPattern==18.){
    float shell=sin(dot(o,vec3(21.,27.,9.))+noise(o*6.)*7.+dot(n,vv)*3.);
    albedo=mix(albedo,mix(vec3(.35,.22,.52),uEdge,.5+.5*shell),.26);
  }
  if(uPattern==19.){
    float ridge=sin((o.y+o.z*.56)*31.+2.6*sin(o.x*5.+o.z*4.));
    albedo=mix(albedo,uEdge,.34*smoothstep(.78,1.,ridge));
  }
  if(uPattern==5.){float rings=smoothstep(.88,.98,cos(length(o.xy)*72.));albedo=mix(albedo,uEdge,rings*.55);}
  if(uPattern==6.){float wave=sin(o.x*28.+sin(o.z*18.)*2.+o.y*14.);albedo=mix(albedo,uEdge,smoothstep(.85,1.,wave)*.38);}
  if(uPattern==7.){float petal=cos(atan(o.y,o.x)*6.+length(o.xy)*12.);albedo=mix(albedo,vec3(.84,.49,.66),smoothstep(.91,1.,petal)*.28);}
  if(uPattern==8.){vec2 sc=fract(o.xy*14.);float scale=abs(length(sc-.5)-.48);albedo=mix(albedo,uEdge,smoothstep(.06,.01,scale)*.5);}
  if(uPattern==9.){albedo+=uEdge*step(.987,hash(floor(o*90.)))*.8;float orbit=abs(length(o.xy)-.65);albedo=mix(albedo,uEdge,smoothstep(.018,.004,orbit)*.5);}
  if(uPattern==10.){vec2 g=abs(fract(o.xy*11.)-.5);float inlay=smoothstep(.025,.007,abs(g.x+g.y-.44));albedo=mix(albedo,uEdge,inlay*.6);}
  if(uPattern==11.){float a=atan(o.y,o.x)+length(o.xy)*9.+noise(o*4.)*2.;float sw=smoothstep(.75,1.,sin(a*3.));albedo=mix(albedo,vec3(1.),sw*.55);}
  if(uPattern==12.){float c=abs(noise(o*7.+1.)-.5);float gl=smoothstep(.07,.0,c);albedo=mix(albedo,vec3(1.,.55,.08),gl);albedo+=vec3(1.,.35,0.)*gl*.7;}
  if(uPattern==13.){float w=sin(o.x*22.+noise(o*5.)*4.)*sin(o.y*22.+noise(o*6.+2.)*4.);albedo+=vec3(.55,.85,1.)*smoothstep(.75,1.,w)*.55;}
  if(uPattern==14.){float v=abs(noise(o*9.)-.5)+abs(noise(o*17.+5.)-.5)*.5;float b=smoothstep(.05,.0,v);albedo=mix(albedo,vec3(1.,.98,.7),b);albedo+=vec3(1.,.95,.4)*b*.6;}
  if(uPattern==15.){vec2 g=abs(fract(o.xy*6.+noise(o*3.)*.3)-.5);float crack=smoothstep(.47,.5,max(g.x,g.y));albedo*=1.-crack*.45;float moss=smoothstep(.55,.75,noise(o*5.+9.));albedo=mix(albedo,vec3(.33,.52,.2),moss*.8);rough=max(rough,.6);}
  if(uPattern==16.){float r1=abs(length(o.xy)-.62),r2=abs(length(o.xy)-.42);float rune=smoothstep(.02,.005,min(r1,r2))+smoothstep(.97,1.,cos(atan(o.y,o.x)*6.))*smoothstep(.62,.42,length(o.xy))*.6;albedo=mix(albedo,uEdge,clamp(rune,0.,1.)*.85);albedo+=uEdge*clamp(rune,0.,1.)*.35;}
  if(uPattern==17.){float rr=length(o.xy);float rays=smoothstep(.6,1.,cos(atan(o.y,o.x)*12.))*smoothstep(.75,.3,rr)+smoothstep(.22,.18,rr);albedo=mix(albedo,uEdge,clamp(rays,0.,1.)*.75);albedo+=vec3(1.,.9,.5)*clamp(rays,0.,1.)*.25;}
  if(uPattern==1.){float ring=sin(length(q)*230.)*.5+.5;rough=clamp(rough+ring*.08-.04,.05,1.);albedo*=.94+.06*ring;}
  if(uPattern==2.){float neb=noise(o*5.+3.)*.6+noise(o*11.)*.4;albedo=mix(albedo,vec3(.26,.1,.42),smoothstep(.45,.85,neb));albedo+=vec3(.9)*step(.985,hash(floor(o*70.)));}
  if(uPattern==3.){float vein=abs(noise(o*6.)-.5);albedo+=vec3(.08,.07,.06)*smoothstep(.06,.0,vein);}
  if(uPattern==4.){float sh=pow(1.-max(dot(n,vv),0.),2.);albedo=mix(albedo,albedo*vec3(.85,1.05,1.25),sh);}
  // Facets use the local face axes so that the material follows every turn.
  vec2 aq=abs(q);
  float sd=pips(face,q),spark=dot(vv,n);
  float facets=abs(fract(q.x*3.+q.y*1.7)-.5)+abs(fract(q.y*3.2-q.x*1.3)-.5);
  float cut=smoothstep(.58,.66,facets);
  if(uPattern==20.||uPattern==22.){
    float illumination=pow(.5+.5*sin(8.*spark+dot(q,vec2(5.,-7.))+facets*3.),3.);
    vec3 glow=uPattern==20.?vec3(.002,.071,.47):vec3(.56,.013,.063);
    albedo=uBody*(.35+.75*noise(o*6.))+glow*(.035+illumination*(.22+cut*.63)+edge*.29);
  }
  if(uPattern==21.){
    float bands=sin(length(q+vec2(.22,.32))*41.+noise(o*5.)*6.);
    albedo=mix(uBody,vec3(.025,.46,.27),.24+.21*bands+.36*smoothstep(.9,1.,bands));
  }
  float border=max(aq.x,aq.y);
  float bevel=smoothstep(.427,.47,border);
  float corner=length(max(aq-vec2(.21),vec2(0.)));
  float inset=abs(corner-.195);
  float fillet=1.-smoothstep(.004,.011,inset);
  float rim=1.-smoothstep(.005,.015,abs(sd-.01));
  float fine=1.-smoothstep(.002,.011,abs(border-.452));
  float detail=0.;
  if(uPattern>=20.){
    vec2 delta=aq-vec2(.42);
    float ornament=1.-smoothstep(.003,.011,abs(length(delta)-.081));
    detail=max(fine*.9,max(fillet,ornament*step(.315,min(aq.x,aq.y))));
  }else{
    albedo=mix(albedo,uEdge,edge*uEdgeTint*.64);
    detail=fillet*.46*uEdgeTint;
  }
  // Anodised satin, fine horizontal machining and a polished chamfer.
  if(uPattern>=23.&&uPattern<26.){
    float brush=.5+.5*sin(q.y*310.+sin(q.x*32.)*.18+noise(o*30.)*4.);
    float band=dot(q,vec2(.85,.42))+dot(vv*uRot,vec3(.68,.33,.35));
    float sheen=pow(max(0.,1.-abs(band-.42)),5.);
    albedo=uBody*(.8+.075*brush+.57*sheen);
    rough+=.026*(brush-.5);
    detail=smoothstep(.412,.462,border);
    if(uPattern==24.)detail=max(detail,.63*fillet);
    if(uPattern==25.)detail=max(detail,.35*(1.-smoothstep(.001,.005,abs(corner-.17))));
  }
  // The metal inlay is separate from the stone. Concentric cutting marks catch moving light.
  vec2 pipLocal=q-clamp(floor(q*4.+.5),-1.,1.)*.25;
  float radial=atan(pipLocal.y+.00001,pipLocal.x);
  float glint=pow(abs(cos(radial+dot(vv*uRot,vec3(3.,2.,1.))+.4)),5.);
  float fleck=.5+.5*cos(length(pipLocal)*340.);
  float polished=.52+.86*glint+.10*fleck;
  if(inPip){albedo=uPip*polished;metal=.56;rough=.23;glass=0.;coat=.09;}
  else if(detail>.08||rim>.05){
    float mask=max(detail,rim*.92);
    vec3 trim=uPattern>=20.?uEdge:mix(uEdge,uPip,.58);
    albedo=mix(albedo,trim*(.64+.65*abs(sin((q.x+q.y)*16.+spark*6.))),mask);
    metal=mix(metal,.78,mask);rough=.23;glass*=1.-mask;coat*=.55;
  }else if(uPattern>=20.)albedo+=uBody*.55*bevel;
  float ao=1.;{float h1=map(p+n*.03),h2=map(p+n*.08);ao=clamp(1.-1.6*((.03-h1)+(.08-h2)*.5),.25,1.);}
  vec3 f0=mix(vec3(.04),albedo,metal),dif=albedo*(1.-metal);
  vec3 c=vec3(0.);
  c+=lit(n,vv,KEY,vec3(1.,.96,.9)*2.05,dif,f0,rough);
  c+=lit(n,vv,FILL,vec3(.7,.8,1.)*.5,dif,f0,rough);
  c+=lit(n,vv,RIM,vec3(1.)*1.,dif,f0,rough);
  c+=dif*mix(vec3(.16,.13,.11),vec3(.42,.46,.55),n.y*.5+.5)*ao*.6;
  vec3 r=reflect(-vv,n);float nv=max(dot(n,vv),0.);
  c+=mix(env(r),vec3(.3,.32,.36)*(r.y*.5+.6),clamp(rough*1.6,0.,1.))*F(f0,nv)*ao*(metal>.5?1.:.8);
  if(glass>0.&&!inPip){
    vec3 t=refract(-vv,n,1./1.6);
    vec3 inner=env(vec3(t.x,abs(t.y),-t.z));
    float lum=dot(inner,vec3(.3,.5,.2));
    vec3 body=mix(uBody*uBody*.6,uBody*1.3,clamp(lum*.6+.25,0.,1.))+uBody*.5*pow(1.-nv,2.);
    float fr=.05+.95*pow(1.-nv,5.);
    vec3 g=body*(1.-fr*.5)+env(r)*fr;
    c=mix(c,g,glass);
  }
  if(coat>0.){float fc=.04+.96*pow(1.-nv,5.);c+=env(r)*fc*coat*ao*.7;vec3 h=normalize(KEY+vv);c+=vec3(1.)*pow(max(dot(n,h),0.),200.)*1.4*coat;}
  if(inPip)c=mix(c,uPip*polished,.55);
  if(uPattern==20.){
    if(inPip){
      float lightCut=.13+1.25*glint+.22*fleck;
      c=mix(vec3(.16,.044,.006),vec3(1.,.52,.107),lightCut)+vec3(.52,.54,.35)*pow(glint,4.);
    }else if(detail<.15&&rim<.15){
      c*=vec3(.39,.48,.67);
      c+=vec3(.002,.08,.38)*smoothstep(.34,.50,border)*pow(abs(sin(q.x*7.+q.y*4.+dot(vv,on))),5.);
    }
  }
  if(!inPip&&detail>.05)c=mix(c,uEdge*(.35+1.15*abs(cos(14.*q.y+q.x*9.+spark*3.))),detail*.72);
  if(uPattern>=23.&&uPattern<26.){
    float band=dot(q,vec2(.85,.42))+dot(vv*uRot,vec3(.68,.33,.35));
    float hair=.5+.5*sin(q.y*300.+noise(o*18.)*4.);
    float satin=pow(max(0.,1.-abs(band-.42)),4.);
    float rail=smoothstep(.408,.439,border);
    if(!inPip&&uPattern==23.){
      vec3 lacquer=vec3(.16,.0065,.025)*(.33+.75*max(0.,n.y)+.075*hair)+vec3(.135,.021,.036)*satin;
      c=mix(lacquer,c,.18+.67*rail);
      c+=vec3(.48,.15,.10)*(1.-smoothstep(.002,.011,abs(border-.416)));
    }
    if(!inPip&&uPattern==24.)c=mix(c,c*vec3(.66,.84,1.1),.65);
    if(!inPip&&uPattern==25.)c=mix(c,uBody*(.6+.6*abs(cos(length(q)*42.+spark))),.25);
    if(rim>.01&&!inPip)c=mix(c,uEdge*(.38+glint*.68),rim*.95);
    if(inPip)c=mix(c,uPip*(.56+glint*.86),.76);
  }
  if(!inPip && uPattern>=20.&&uPattern<23.)c+=vec3(.2,.52,1.)*.14*pow(1.-nv,3.);
  // Polished enamel. Project strip lights into the rotating face, not screen space.
  vec3 eye=vv*uRot;
  vec2 uv=q+vec2(eye.y-eye.z,eye.x)*.16;
  float sweep=uv.x+.49*uv.y+.33*eye.z+.085*sin(uv.y*5.+eye.x);
  float specA=1.-smoothstep(.009,.048,abs(sweep+.305));
  float specB=1.-smoothstep(.032,.205,abs(sweep+.18));
  float soft=1.-smoothstep(.0,.24,abs(uv.x-uv.y*.36-.34));
  float coatRim=pow(1.-clamp(nv,0.,1.),3.);
  if(uPattern>25.5){
    float len=length(uv);
    float polar=atan(uv.y+.00001,uv.x);
    vec3 gold=vec3(1.,.43,.055);
    float vein=sin(12.*len+3.*polar);
    float light=.42+.47*max(n.y,.0)+.09*dot(n,vv);
    float enamel=pow(.5+.5*cos(5.*spark+q.x*6.+facets*2.),3.);
    if(uPattern==26.){
      vec2 scaleQ=vec2(uv.x*8.,uv.y*10.);
      scaleQ.x+=mod(floor(scaleQ.y),2.)*.5;
      float scales=1.-smoothstep(.014,.13,abs(length((fract(scaleQ)-vec2(.5,.0))*vec2(1.5,1.))-.88));
      c=vec3(.29,.0006,.009)*(.16+light*noise(o*10.))+
       vec3(.46,.008,.003)*(pow(.5+.5*vein,4.)*.37+enamel*.4+edge*.43)+vec3(.22,.04,.006)*scales*.35;
    }else if(uPattern==27.){
      float cloud=noise(vec3(uv*13.,eye.y));
      float band=pow(.5+.5*sin(3.*polar+23.*len+cloud*2.),3.);
      float dust=hash(vec3(floor(uv*55.),face));
      float star=smoothstep(.988,1.,dust)*pow(.5+.5*cos(55.*uv.x+eye.x),2.);
      vec3 nebula=mix(vec3(.075,.019,.46),vec3(.60,.05,.85),cloud);
      c=vec3(.012,.011,.095)+nebula*(band*.55+cloud*.19+cut*.15)+
        vec3(.13,.44,.88)*(edge*.8+enamel*.42)+vec3(.65,.9,1.)*(star*2.2+pow(max(1.-len*4.,0.),4.));
    }else{
      float halo=1.-smoothstep(.003,.018,abs(length(q)-.303));
      float flare=pow(max(.0,1.-abs(length(q)-.302)*6.),5.);
      c=vec3(.004,.006,.014)*(.45+.6*light)+vec3(.055,.069,.091)*(enamel*.41+edge*.45)+
        gold*(.105*halo+.035*flare)*(.92+.72*cos(polar+eye.y));
    }
    float arc=abs(length(max(aq-.245,vec2(0.)))-.143);
    float etch=(1.-smoothstep(.002,.007,arc))*smoothstep(.28,.345,min(aq.x,aq.y));
    float trim=max(max(detail,etch),max(.74*rim,bevel*.97));
    float gleam=.22+.95*pow(.5+.5*cos(q.y*17.+q.x*8.+eye.x*5.),2.);
    vec3 metalHue=uPattern==27.?vec3(.57,.79,1.):gold;
    c=mix(c,metalHue*gleam+.73*pow(gleam,5.),trim);
    if(inPip)c=mix(vec3(.18,.035,.001),gold,.15+glint*.88+.15*fleck)+vec3(1.,.82,.52)*pow(glint,5.)*.91;
  }
  if(!inPip){
    float varnish=.045+.065*coatRim+specA*.22+specB*.028+soft*.021;
    float clarity=1.-smoothstep(.09,.44,max(c.r,max(c.g,c.b)));
    float edgeLine=1.-smoothstep(.002,.011,abs(border-.401));
    c*=1.12+.16*clarity;
    if(uPattern>=20.&&detail<.15&&rim<.1){
      float prism=.48+.48*clamp(n.y,0.,1.);
      c*=vec3(prism,prism,.83+.17*prism);
      if(uPattern==26.)c*=vec3(.77,.31,.44);
      if(uPattern==28.)c*=vec3(.52,.46,.5);
    }
    float stripe=1.-smoothstep(.001,.008,abs(sweep+.355));
    c+=vec3(1.,.92,.88)*stripe*.24*smoothstep(.0,.35,abs(q.y));
    if(uPattern==27.)c+=vec3(.63,.75,1.)*2.5*smoothstep(.982,.997,hash(vec3(floor(uv*46.),face)))*(1.-smoothstep(.10,.46,length(fract(uv*46.)-.5)));
    c+=vec3(.84,.92,1.)*(varnish-.045)*(.39+.32*clarity);
    c+=uEdge*.25*edgeLine+vec3(.53,.75,1.)*coatRim*.19;
    c+=vec3(1.,.93,.78)*pow(max(dot(n,normalize(vec3(.5,.8,.2))),0.),100.)*.75;
  }
  return c*ao;}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 uv=v;uv.x*=uRes.x/uRes.y;
  float ce=cos(uElev),se=sin(uElev);
  vec3 ro=vec3(0.,se,ce)*uDist+vec3(0.,.42,0.);
  vec3 fw=normalize(vec3(0.,.42,0.)-ro),rt=normalize(cross(fw,vec3(0.,1.,0.))),up=cross(rt,fw);
  float th=tan(uFov*.5);
  vec3 rd=normalize(fw+uv.x*th*rt+uv.y*th*up);
  float px=2.*th/uRes.y;
  // bounding sphere
  vec3 oc=ro-uPos;float b=dot(oc,rd),c=dot(oc,oc)-.81,disc=b*b-c;
  vec4 col=vec4(0.);
  if(disc>0.){
    float t=max(-b-sqrt(disc),0.),t1=-b+sqrt(disc),best=1e9,bestT=t;bool hit=false;
    for(int i=0;i<90;i++){
      float h=map(ro+rd*t);
      if(h<best){best=h;bestT=t;}
      if(h<.0006){hit=true;break;}
      t+=h*.9;if(t>t1)break;}
    if(hit||best<px*bestT*1.2){
      float tt=hit?t:bestT;vec3 p=ro+rd*tt,n=nrm(p);
      vec3 cc=shade(p,n,-rd);
      cc=aces(cc*.8);cc=pow(cc,vec3(1./2.2));
      float a=hit?1.:clamp(1.-best/(px*bestT*1.2),0.,1.);
      col=vec4(cc*a,a);}
  }
  if(col.a<1.&&rd.y<0.){
    float tg=-ro.y/rd.y;vec3 g=ro+rd*tg;
    float rg=length(g.xz-uPos.xz);
    if(rg<1.5){
      vec3 l=normalize(vec3(-.25,1.,.15));float res=1.,s=.02;
      for(int i=0;i<24;i++){float h=map(g+l*s);res=min(res,8.*h/s);s+=clamp(h,.03,.2);if(res<.01||s>3.)break;}
      float contact=1.-smoothstep(0.,.5+uPos.y*.3,max(rg-.35,0.));
      float sh=clamp((1.-clamp(res,0.,1.))*.55+contact*.35,0.,1.)*uShadow/(1.+uPos.y*1.4);
      sh*=smoothstep(1.5,.6,rg);
      col=vec4(col.rgb,col.a)+vec4(0.,0.,0.,sh)*(1.-col.a);}
  }
  gl_FragColor=col;
}`;
  let gl=null,canvas=null,prog=null,loc={},failed=false,lost=false;
  const views=new Set();
  function supported(){
    if(failed||lost)return false;if(gl)return true;
    try{
      if(root.BS_DIE3D_DISABLED||(!previewWorker&&!doc?.createElement))throw new Error('off');
      canvas=previewWorker?new root.OffscreenCanvas(2,2):doc.createElement('canvas');canvas.width=canvas.height=2;
      gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power'})||canvas.getContext('experimental-webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
      if(!gl)throw new Error('no_webgl');
      const make=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)||'shader');return s;};
      prog=gl.createProgram();gl.attachShader(prog,make(gl.VERTEX_SHADER,VERT));gl.attachShader(prog,make(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(prog);
      if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error('link');
      gl.useProgram(prog);
      const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      const a=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
      for(const name of ['uRes','uRot','uPos','uBody','uPip','uEdge','uMat','uShape','uPattern','uEdgeTint','uShadow','uFov','uDist','uElev','uSmall'])loc[name]=gl.getUniformLocation(prog,name);
      canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lost=true;if(previewWorker)root.postMessage(null);for(const view of [...views])view.fallback();});
      return true;
    }catch(error){failed=true;gl=null;return false;}
  }
  const lin=hex=>{const h=String(hex||'#888888').trim().replace('#','');const v=h.length===3?h.split('').map(c=>c+c).join(''):h.padEnd(6,'0');return [0,2,4].map(i=>Math.pow((parseInt(v.slice(i,i+2),16)||0)/255,2.2));};
  /* ---------- rotations ---------- */
  function quat(axis,angle){const s=Math.sin(angle/2),l=Math.hypot(...axis)||1;return [axis[0]/l*s,axis[1]/l*s,axis[2]/l*s,Math.cos(angle/2)];}
  function qmul(a,b){return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];}
  function qslerp(a,b,t){let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];if(d<0){b=b.map(x=>-x);d=-d;}if(d>.9995){const r=a.map((x,i)=>x+(b[i]-x)*t);const l=Math.hypot(...r);return r.map(x=>x/l);}const th=Math.acos(d),s=Math.sin(th);return a.map((x,i)=>(x*Math.sin((1-t)*th)+b[i]*Math.sin(t*th))/s);}
  // column-major mat3 for GLSL: world = R * obj
  function qmat(q){const [x,y,z,w]=q;return [1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)];}
  // rotation that brings the face with `value` to the top, then a yaw
  function faceUp(value,yaw){
    const n=NORMAL[value]||NORMAL[1],up=[0,1,0],dot=n[1];let q;
    if(dot>.999)q=[0,0,0,1];else if(dot<-.999)q=quat([1,0,0],Math.PI);
    else{const axis=[n[1]*up[2]-n[2]*up[1],n[2]*up[0]-n[0]*up[2],n[0]*up[1]-n[1]*up[0]];q=quat(axis,Math.acos(dot));}
    return qmul(quat([0,1,0],yaw),q);
  }
  function skinFor(el){
    const id=el.closest?.('[data-dice-skin]')?.dataset?.diceSkin||doc.documentElement?.dataset?.dice||'dice-ivory';
    const base=SKINS[id]||SKINS['dice-ivory'],style=root.getComputedStyle?.(el),css=name=>style?.getPropertyValue(name)?.trim();
    // the shop item colours win when the page sets them (previews, custom stages)
    const body=SKINS[id]?base.body:(css('--die-color')||base.body),pip=SKINS[id]?base.pip:(css('--die-pip')||base.pip);
    return {...base,id,body,pip};
  }
  const reduced=()=>{try{return root.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true}catch{return false}};
  function draw(view,state){
    if(!gl||lost)return false;
    const w=view.canvas.width,h=view.canvas.height;if(!w||!h)return false;
    if(previewWorker&&canvas.width!==w)canvas.width=canvas.height=w;
    if(canvas.width<w||canvas.height<h){canvas.width=Math.max(canvas.width,w);canvas.height=Math.max(canvas.height,h);}
    gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    const s=view.skin;
    gl.uniform2f(loc.uRes,w,h);
    gl.uniformMatrix3fv(loc.uRot,false,qmat(state.q));
    gl.uniform3f(loc.uPos,state.x||0,.5+(state.h||0),state.z||0);
    gl.uniform3fv(loc.uBody,lin(s.body));gl.uniform3fv(loc.uPip,lin(s.pip));gl.uniform3fv(loc.uEdge,lin(s.edge||s.body));
    gl.uniform4f(loc.uMat,s.metal,s.rough,s.glass,s.coat);
    gl.uniform4f(loc.uShape,s.round,Math.max(.65,s.pipRound),s.pipSize,0);
    gl.uniform1f(loc.uPattern,s.pattern||0);gl.uniform1f(loc.uEdgeTint,s.edgeTint||0);gl.uniform1f(loc.uShadow,view.shadow);
    gl.uniform1f(loc.uFov,.52);gl.uniform1f(loc.uDist,view.dist);gl.uniform1f(loc.uElev,previewWorker ? (view.elevation || .78) : view.el.closest?.('.sx-art.is-live') ? .78 : .98);gl.uniform1f(loc.uSmall,0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(previewWorker)return true;
    const c=view.ctx;c.clearRect(0,0,w,h);c.drawImage(canvas,0,canvas.height-h,w,h,0,0,w,h);
    return true;
  }
  // Reuse this exact shader and material set off the UI thread for the shop inspector.
  if(previewWorker){
    root.onmessage=({data})=>{
      try{
        if(!supported()||!draw(data,data.state))throw new Error('no preview');
        const frame=canvas.transferToImageBitmap();
        root.postMessage(frame,[frame]);
      }catch{root.postMessage(null);}
    };
    return;
  }
  function streamPreview(view,worker){
    const {el,canvas:cv,ctx}=view;
    // One draw in flight, plus just the latest pose. A slow GPU cannot queue a whole roll.
    let drawing=false,next=null;
    view.warming=true;
    const send=packet=>{
      drawing=true;
      try{worker.postMessage(packet);}catch{view.fallback();}
    };
    view.paint=()=>{
      const packet={canvas:{width:cv.width,height:cv.height},skin:view.skin,dist:view.dist,shadow:view.shadow,state:view.state};
      if(drawing)next=packet;else send(packet);
    };
    worker.onerror=()=>view.fallback();
    worker.onmessageerror=()=>view.fallback();
    worker.onmessage=({data:frame})=>{
      if(!frame){view.fallback();return;}
      if(view.disposed){frame.close();return;}
      drawing=false;
      try{
        // Until a complete frame arrives, the CSS die is both visible and playable.
        if(!(view.warming&&el.classList.contains('is-rolling'))&&(!view.warming||!next)){
          ctx.clearRect(0,0,cv.width,cv.height);
          ctx.drawImage(frame,0,0,cv.width,cv.height);
          if(view.warming){view.warming=false;el.appendChild(cv);el.classList.add('die3d');}
        }
      }catch{view.fallback();}
      finally{frame.close();}
      if(next&&!view.disposed){const packet=next;next=null;send(packet);}
    };
  }
  // Game dice share a single off-thread WebGL context. Limit the queue to
  // one frame per die. A slow draw can never hold up a turn or input.
  const pending = new Map();
  let tableWorker, painting, tableFailed = false, paintDeadline;
  function failTable() {
    clearTimeout(paintDeadline);
    tableWorker?.terminate();
    tableWorker = painting = null;
    tableFailed = true;
    pending.clear();
    for (const view of [...views]) if (view.table) view.fallback();
  }
  function drawNext() {
    if (painting || !pending.size || tableFailed) return;
    try {
      if (!tableWorker) {
        tableWorker = new root.Worker(rendererURL);
        tableWorker.onerror = tableWorker.onmessageerror = failTable;
        tableWorker.onmessage = ({data:frame}) => {
          const view = painting;
          clearTimeout(paintDeadline);
          if (!frame) return failTable();
          painting = null;
          try {
            if (view && !view.disposed && view.el.isConnected &&
                !(view.warming && view.el.classList.contains('is-rolling')) &&
                (!pending.has(view) || (view.raf && !view.warming))) {
              const cv = view.canvas;
              view.ctx.clearRect(0, 0, cv.width, cv.height);
              view.ctx.drawImage(frame, 0, 0, cv.width, cv.height);
              if (view.warming) {
                view.warming = false;
                view.el.appendChild(cv);
                view.el.classList.add('die3d');
              }
            } else if (view?.warming) view.last = null;
          } catch { view?.fallback(); }
          finally { frame.close(); }
          drawNext();
        };
      }
      const [view, packet] = pending.entries().next().value;
      pending.delete(view);
      painting = view;
      paintDeadline = setTimeout(failTable, 8000);
      tableWorker.postMessage(packet);
    } catch { failTable(); }
  }
  function attach(el,{shadow=.6}={}){
    if(!el||el.__die3d)return el?.__die3d||null;
    const inspector=el.closest?.('#previewArt')&&doc.body?.classList?.contains('shop31');
    const table = !inspector && !doc.body?.classList?.contains('shop31') && rendererURL &&
      typeof root.Worker === 'function' && !!root.OffscreenCanvas && typeof ResizeObserver === 'function';
    if (table && (tableFailed || root.BS_DIE3D_DISABLED)) return null;
    let worker=null,warmTimer;
    if(inspector){
      if(!rendererURL||typeof root.Worker!=='function'||!root.OffscreenCanvas||root.BS_DIE3D_DISABLED)return null;

    }else if(!table&&!supported())return null;
    const cv=doc.createElement('canvas');cv.className='die3d-canvas';cv.setAttribute('aria-hidden','true');
    const ctx=cv.getContext('2d');if(!ctx){worker?.terminate();return null;}
    const view={el,canvas:cv,ctx,skin:skinFor(el),shadow,dist:4.0,state:{q:faceUp(Number(el.dataset.value)||1,.69),h:0,x:0,z:0},value:Number(el.dataset.value)||1,yaw:.69,raf:0,disposed:false};
    if (table) {
      view.table = view.warming = true;
      view.paint = () => {
        pending.set(view, {canvas:{width:cv.width,height:cv.height}, skin:view.skin, dist:view.dist,
          shadow:view.shadow, state:view.state, elevation:.98});
        drawNext();
      };
    } else if(!inspector){el.appendChild(cv);el.classList.add('die3d');}
    const size=()=>{const r=el.getBoundingClientRect(),dpr=Math.min(Math.max(root.devicePixelRatio||1,1.55),2.25),css=Math.max(24,r.width||64)*1.6;const px=Math.round(css*dpr);if(cv.width!==px){cv.width=cv.height=px;}};
    view.render=()=>{
      if(view.disposed || (inspector && !worker)) return;
      if ((inspector || table) && !view.raf && !el.getClientRects().length) {
        if (table) { pending.delete(view); view.last = null; }
        return;
      }
      if(!view.raf||!view.pixels)size();
      const last=view.last;
      if(!view.warming&&!view.raf&&last&&last.value===view.value&&last.id===view.skin.id&&last.pixels===cv.width&&last.yaw===view.yaw)return;
      view.pixels=cv.width;
      view.last=view.raf?null:{id:view.skin.id,value:view.value,pixels:cv.width,yaw:view.yaw};
      if(view.paint)view.paint();else draw(view,view.state);
    };
    view.set=value=>{if(!NORMAL[value])return;view.value=value;view.skin=skinFor(el);view.state={q:faceUp(value,view.yaw),h:0,x:0,z:0};view.render();};
    view.roll=(value,duration=760)=>new Promise(resolve=>{
      if(!NORMAL[value]){resolve();return;}
      if(view.disposed){resolve();return;}
      view.finish?.();
      const finish=()=>{cancelAnimationFrame(view.raf);view.raf=0;view.finish=null;resolve();};
      view.finish=finish;view.last=null;view.skin=skinFor(el);
      if(reduced()||duration<=0){view.set(value);finish();return;}
      const start=view.state.q,yaw=(Math.random()-.5)*.44+.67,target=faceUp(value,yaw);view.yaw=yaw;
      const ang=Math.random()*Math.PI*2,axis=[Math.cos(ang),Math.random()*.35-.17,Math.sin(ang)],turns=Math.PI*2*(1.03+Math.random()*.34);
      const dx=(Math.random()-.5)*.7,dz=(Math.random()-.5)*.5,t0=performance.now();
      const arc=x=>4*x*(1-x);
      const weight=view.skin.metal>.5?.76:1;
      const hop=t=>weight*(t<.36?arc(t/.36)*.43:t<.61?arc((t-.36)/.25)*.145:t<.78?arc((t-.61)/.17)*.046:0);
      const frame=now=>{
        if(view.disposed){finish();return;}
        const t=Math.max(0,Math.min(1,(now-t0)/duration)),k=Math.pow(1-t,2.3);
        const settle=Math.min(1,t/.79),blend=settle*settle*(3-2*settle);
        const spin=turns*Math.min(1,(1-k)*1.025), wobble=t<.72?0:.105*Math.sin((t-.72)*28.)*(1-t)/.28;
        const path=qmul(qslerp(start,target,blend),quat(axis,spin+(Math.PI*2-turns)*blend+wobble));
        view.state={q:path,h:hop(t),x:dx*4*t*k,z:dz*4*t*k};
        view.render();
        if(t<1)view.raf=requestAnimationFrame(frame);else{view.state={q:target,h:0,x:0,z:0};view.value=value;finish();view.render();}
      };
      view.raf=requestAnimationFrame(frame);
    });
    view.fallback=()=>{if(view.disposed)return;view.disposed=true;pending.delete(view);clearTimeout(warmTimer);worker?.terminate();view.finish?.();view.observer?.disconnect?.();cv.remove();el.classList.remove('die3d');views.delete(view);delete el.__die3d;};
    views.add(view);el.__die3d=view;
    if(inspector){
      // Skip shader compilation for finishes the shopper flicks past.
      view.warming=true;
      warmTimer=setTimeout(()=>{
        if(view.disposed||!el.isConnected)return view.fallback();
        try{worker=new root.Worker(rendererURL);}catch{return view.fallback();}
        streamPreview(view,worker);
        view.render();
      },190);
    }else view.render();
    // keep the picture sharp when the layout or the equipped skin changes
    if(typeof ResizeObserver==='function'){view.observer=new ResizeObserver(()=>{if(!view.raf)view.render();});view.observer.observe(el);}
    return view;
  }
  root.addEventListener?.('bs-career-change',()=>{for(const view of views){view.skin=skinFor(view.el);view.render();}});
  root.BS_DIE3D=Object.freeze({supported,attach,SKINS:Object.freeze({...SKINS}),faceUp});
})(typeof window!=='undefined'?window:globalThis);
