/* In-game regalia. The vector pieces share a palette but move independently. */
(()=>{
 'use strict';
 if(window.BS_MAJLIS)return;
 const doc=document,by=id=>doc.getElementById(id),E=(tag,cls,txt)=>{
  const e=doc.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;
 };
 const css=E('link');css.rel='stylesheet';css.href='/assets/css/majlis.css?v=33.59.7-gift-royal-long';doc.head.append(css);
 const catalog=()=>window.BS_CAREER_CORE?.CATALOG||[],item=id=>catalog().find(i=>i.id===id);
 const kinds={'entry-none':'quiet'};
 const kind=id=>kinds[id]||String(id).replace(/^move-tribute-/,'');
 const reduced=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const tones={veloce:[164,220,330,659],oud:[261,329,392,523],blush:[392,523,659,784],emerald:[493,739,987,1174],frost:[587,880,1174,1567],orbit:[220,440,659,988],coffee:[330,415,494],rose:[523,659,784,1047],tissue:[494,370,294],crown:[392,494,587,784],royce:[165,220,330,440],palace:[349,523,698,880],falcon:[587,880,1175,988]};
 // Gift studio: curated visuals only. Prices and ownership remain server-authoritative.
 const giftStyles=Object.freeze({
  rose:{group:'classic',fx:'petal',title:'لحظة وردية'},
  coffee:{group:'classic',fx:'steam',title:'ضيافة خاصة'},
  tissue:{group:'classic',fx:'confetti',title:'لفتة مرحة'},
  crown:{group:'royal',fx:'crown',title:'تتويج ملكي'},
  royce:{group:'royal',fx:'speed',title:'دخول فاخر'},
  falcon:{group:'royal',fx:'wing',title:'صقر العز'},
  palace:{group:'royal',fx:'palace',title:'المجلس مجلسك'},
  veloce:{group:'legendary',fx:'speed',title:'شهاب قرمزي'},
  oud:{group:'legendary',fx:'steam',title:'عبق الملوك'},
  blush:{group:'legendary',fx:'petal',title:'تألّق الجوري'},
  emerald:{group:'legendary',fx:'gem',title:'بريق الزمرد'},
  frost:{group:'legendary',fx:'ice',title:'عرش البلّور'},
  orbit:{group:'legendary',fx:'orbit',title:'مدار النجوم'}
 });
 const giftGroups=Object.freeze({classic:'إهداءات',royal:'ملكية',legendary:'أسطورية'});
 const giftStyle=id=>typeof id==='string'&&id.startsWith('move-tribute-')?giftStyles[kind(id)]:null;
 const giftHold=it=>giftStyle(it.id)?.group==='legendary'?7400:giftStyle(it.id)?.group==='royal'?6500:3400;
 const accents={coffee:'#ffcd85',rose:'#ff97ac',tissue:'#b4e3ff',crown:'#ffba69',royce:'#8de6ff',palace:'#5cf5cf',falcon:'#b0dfff',quiet:'#abbdd8'};
 // Each scene uses a still backdrop. The atmospheric layers and geometry
 // are projected in real time, separately from the name and the artwork.
 const scenes=new Map([
  ['entry-regent',{tone:'#ffb43a',ink:'#42061b',light:'#ffdf8c',focus:[249,204],point:[249,52]}],
  ['entry-soar',{tone:'#53bdff',ink:'#061937',light:'#adf0ff',focus:[253,244],point:[253,244]}],
  ['entry-diwan',{tone:'#33f3ae',ink:'#01271e',light:'#87ffdc',focus:[251,349],point:[253,158]}],
  ['entry-steed',{tone:'#c774ff',ink:'#250b39',light:'#eab5ff',focus:[303,225],point:[410,91]}],
  ['entry-rose',{tone:'#ff659e',ink:'#430825',light:'#ffc3d7',focus:[254,154],point:[254,48]}],
  ['entry-iris',{tone:'#bc7eff',ink:'#26113f',light:'#f0caff',focus:[250,190],point:[120,97]}],
  ['entry-swan',{tone:'#739fff',ink:'#0c1a42',light:'#c4ebff',focus:[304,273],point:[276,39]}],
  ['entry-lulu',{tone:'#41edbd',ink:'#02352f',light:'#bcffec',focus:[254,266],point:[343,79]}]
 ]);
 const paint=(el,id)=>{
  const s=scenes.get(id);
  el.dataset.scene=id;
  if(item(id)?.series==='princess')el.dataset.collection='princess';
  for(const key of ['tone','ink','light'])el.style.setProperty('--'+key,s[key]);
  return el;
 };
 const thumb=id=>{const n=paint(E('span','mj-art ct-thumb'),id);n.setAttribute('aria-hidden','true');return n;};
 const clamp=x=>Math.min(1,Math.max(0,x)),ramp=x=>clamp(x)**2*(3-2*clamp(x)),tau=Math.PI*2;
 let activeCourt=null;
 const sheets=new Map();
 function preloadSheet(id){
  if(!scenes.has(id))return;
  const atlas=item(id)?.series==='princess'?'lumiere':'court-v2';
  if(sheets.has(atlas))return;
  const sheet=new Image();sheet.decoding='async';sheets.set(atlas,sheet);
  sheet.onerror=()=>sheets.delete(atlas);
  sheet.src='/assets/royal/'+atlas+'.webp';
 }
 function warm(id){
  if(!scenes.has(id))return;
  preloadSheet(id);
  const a=window.BS_AUDIO,s=a?.getSettings?.();
  if(!s?.muted&&s?.effects!==false&&s?.volume!==0)a?.prime?.([id]);
 }
 function stopCourt(){activeCourt?.();}
 // Fixed design coordinates avoid differences between the preview and a seat.
 function painter(canvas,id){
  const box=canvas.getBoundingClientRect(),w=Math.min(850,Math.max(220,Math.round(box.width*Math.min(window.devicePixelRatio||1,2))));
  canvas.width=canvas.height=w;
  const g=canvas.getContext('2d');if(!g)return ()=>{};
  g.scale(w/500,w/500);
  const {tone,light,focus:[fx,fy],point:[px,py]}=scenes.get(id);
  const ruby=id==='entry-regent',sky=id==='entry-soar',sea=id==='entry-diwan',night=id==='entry-steed';
  let seed=22072+id.length;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const dust=Array.from({length:w<400?50:103},()=>({x:rand(),y:rand(),z:rand(),t:rand(),k:rand(),v:rand()}));
  // Bake the soft bloom just once per canvas.
  function bloom(color){
   const c=E('canvas');c.width=c.height=96;const b=c.getContext('2d');
   const grad=b.createRadialGradient(48,48,0,48,48,48);
   grad.addColorStop(0,'#fffbe5');grad.addColorStop(.08,color+'ec');grad.addColorStop(.38,color+'50');grad.addColorStop(1,color+'00');
   b.fillStyle=grad;b.fillRect(0,0,96,96);return c;
  }
  const halo=bloom(tone),gold=bloom('#ffbc5b');
  function glow(x,y,r,a=1,h=r,sprite=halo){
   g.globalAlpha=clamp(a);g.drawImage(sprite,x-r,y-h,r*2,h*2);
  }
  function segment(ax,ay,bx,by,width,c,alpha){
   g.strokeStyle=c;g.lineWidth=width;g.globalAlpha=clamp(alpha);g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);g.stroke();
  }
  function glint(x,y,a,r=35){
   if(a<.01)return;
   glow(x,y,r*1.6,a*.75);glow(x,y,r*2.5,a,r*.065);
   g.save();g.translate(x,y);g.rotate(.34);
   glow(0,0,r*.07,a,r*.96,gold);glow(0,0,r*.76,a,r*.07,gold);g.restore();
  }
  function ribbon(time,duration,path,colour){
   for(let i=0;i<46;i++){
    const t=(time-i*.008)/duration;
    if(t<0||t>1)continue;
    const a=(1-i/46)**1.5*ramp(t*8)*ramp((1-t)*6);
    const [x,y]=path(t),[u,v]=path(t+.009/duration);
    segment(x,y,u,v,8,colour,a*.21);segment(x,y,u,v,1.85,'#fffbd7',a);
    if(i===0)glow(x,y,28,a*1.2);
   }
  }
  function bolts(t){
   for(const [delay,x,y,dx,dy] of [[.31,17,2,78,197],[.52,459,120,-8,152],[1.37,88,2,42,165],[2.16,475,4,-60,119]]){
    const age=t-delay;if(age<0||age>.43)continue;
    const alpha=Math.exp(-age*9)*(.68+.32*Math.cos(age*62));
    let ax=x,ay=y;
    glow(x+dx/2,y+dy/2,165,alpha*.8);
    for(let k=1;k<=20;k++){
     const bx=x+dx*k/20+Math.sin(k*13.43+x)*10+Math.sin(k*7.7)*6,by=y+k*dy/20;
     segment(ax,ay,bx,by,9,tone,.29*alpha);segment(ax,ay,bx,by,2,'#ffffff',1.65*alpha);
     if(k%4===0){
      const fork=16*Math.sin(k*6.7);
      segment(bx,by,bx+fork,by+12,1.5,light,alpha);segment(bx+fork,by+12,bx+fork*1.4,by+32,.9,light,alpha);
     }
     ax=bx;ay=by;
    }
   }
  }
  function waves(t){
   for(let j=0;j<4;j++){
    const u=(t-j*.42-.46)/1.54;if(u<0||u>=1)continue;
    const r=15+243*u;
    g.globalAlpha=(1-u)*.87;g.strokeStyle=j%2?tone:'#ffd36b';g.lineWidth=1.6;
    g.beginPath();g.ellipse(251,381,r,r*.145,0,0,tau);g.stroke();
    glow(251-r,381,29,1-u,4);glow(251+r,381,29,1-u,4);
   }
   for(let k=0;k<17;k++){
    const x=245+(k-8)*23+25*Math.sin(t*1.35+k);
    glow(x,45,18,.065*(1+Math.sin(k+t*3)),145);
   }
  }
  function particles(t){
   for(const p of dust){
    // Camera depth affects size, brightness and the projected velocity.
    const z=(p.z+t*(sky?.38:.16))%1,depth=1/(1.38-z),phase=(t*(sky?.52:.38)+p.t)%1;
    const radius=(.7+1.8*p.k)*depth;
    let x=250+(p.x-.5)*522*depth,y=490-520*phase;
    if(sky)y=237+(p.y-.47)*465*depth+36*t;
    else if(night){x+=80*Math.sin(t*2+p.k*4);y+=65*t*t*phase;}
    else x+=Math.sin(phase*4+p.v*t*2)*23;
    if(x<0||x>500||y<0||y>500)continue;
    const a=.96*Math.sin(z*Math.PI)*Math.sin(phase*Math.PI)*(.66+.33*Math.cos(t*5+p.k*18));
    if(sky&&p.k>.78){
     g.save();g.translate(x,y);g.rotate(p.v*t*3+p.k*11);g.globalAlpha=a;g.fillStyle='#daefff';
     g.beginPath();g.moveTo(-5*radius,0);g.quadraticCurveTo(0,-2.2*radius,4*radius,0);g.quadraticCurveTo(0,radius,-5*radius,0);g.fill();g.restore();
    }else{
     glow(x,y,radius*(p.v>.86?6:2.35),a,p.v>.86?radius*5:radius*3,p.v>.42?halo:gold);
     if(p.k>.48)segment(x,y,x+(sky?(x-250)*.045:1),y+(sky?(y-200)*.035:radius),radius*.63,'#fff7d0',a);
    }
   }
  }
  // The moving layers are drawn independently of the atlas and nameplate.
  function petals(t){
   g.save();g.globalCompositeOperation='source-over';
   for(let k=0;k<(w<400?13:24);k++){
    const p=dust[k],q=(p.t+t*(.21+.23*p.v))%1,y=434*q-21;
    const x=p.x*470+20+Math.sin(t*3.1+p.k*10)*(15+34*p.z)-q*28;
    const s=5+11*p.z,spin=5*t+p.t*12;
    g.save();g.translate(x,y);g.rotate(spin*.5+Math.sin(spin));g.scale(s*(.13+.87*Math.abs(Math.sin(spin*.71))),s);
    g.globalAlpha=Math.sin(q*Math.PI)*(.58+.36*p.z);
    const c=g.createLinearGradient(-1,-.65,.82,.74);c.addColorStop(0,'#fff1ee');c.addColorStop(.42,'#ff89b4');c.addColorStop(1,'#a30047');
    g.fillStyle=c;g.beginPath();g.moveTo(.04,1.08);g.bezierCurveTo(-1.2,.24,-1.37,-1.34,-.08,-.87);
    g.bezierCurveTo(.53,-1.55,1.46,-.32,.04,1.08);g.fill();g.restore();
   }
   g.restore();
   for(const side of [-1,1]){
    ribbon(t-.12,1.02,u=>[250+side*188*Math.sin(Math.PI*u)**3,150-10*(13*Math.cos(Math.PI*u)-5*Math.cos(2*Math.PI*u)-2*Math.cos(3*Math.PI*u)-Math.cos(4*Math.PI*u))],tone);
    glint(250+side*129,113,.98*Math.exp(-((t-1.27-side*.12)**2)/.039),21);
   }
  }
  function butterflies(t){
   for(let j=0;j<8;j++){
    const p=dust[j],q=(t*(.25+.15*p.k)+j*.154)%1,side=j%2===0?1:-1;
    const x=250+side*(59+111*Math.sin(q*2.8+p.y*.63))+25*Math.cos(t*4+p.x*9),y=392-q*369;
    const a=Math.sin(q*Math.PI),size=(9+p.t*13)*(.65+q*.6);
    glow(x,y,39,.48*a);
    g.save();g.translate(x,y);g.rotate(side*Math.sin(5*q+p.z*9)*.59);
    const phase=12.6*t+p.v*7,spread=.21+.78*Math.abs(Math.cos(phase));
    for(const dir of [-1,1]){
     g.save();g.scale(dir*size*spread,size);g.globalAlpha=a*.79;
     const c=g.createLinearGradient(0,.36,1,-.5);c.addColorStop(0,'#8073ff');c.addColorStop(.55,'#ffd4fc');c.addColorStop(1,'#ab55fa');
     g.fillStyle=c;g.strokeStyle='#ffeea6';g.lineWidth=.05;
     g.beginPath();g.moveTo(0,0);g.bezierCurveTo(.42,-.83,1.75,-1.31,.8,-.09);
     g.quadraticCurveTo(.73,.07,.38,.1);g.bezierCurveTo(1,.31,.49,1.17,0,.15);g.fill();g.stroke();g.restore();
    }
    g.restore();
   }
   for(const dir of [-1,1]){
    ribbon(t-.24,.85,u=>[250+dir*201*Math.sin(Math.PI*u),229-149*Math.sin(u*tau)-40*u],light);
    glint(250+dir*131,165,.73*Math.sin(4*t+dir*.29)**4,23);
   }
  }
  function moonLake(t){
   for(let j=0;j<6;j++){
    const u=(t-j*.39)/1.24;
    if(u<=0||u>1)continue;
    const a=Math.sin(Math.PI*u),r=35+203*u;
    g.beginPath();g.ellipse(250,337,r,r*.073,0,0,Math.PI);
    g.strokeStyle=j%2?light:'#c3edff';g.globalAlpha=a*.8;g.lineWidth=2;g.stroke();
    for(const dir of [-1,1])glow(250+dir*r,337,43,a,5);
   }
   glow(246,70,116,.15+.16*Math.sin(t*4)**2);
   for(const dir of [-1,1]){
    ribbon(t-.08,1.19,u=>[250+dir*218*Math.sin(Math.PI*u),328-283*u+dir*18*Math.sin(u*tau)],tone);
    for(let k=0;k<8;k++){
     const phase=(t*.28+k/8)%1,x=250+dir*(122+66*Math.sin(k*4+phase*5)),y=346-285*phase;
     glint(x,y,(.4+.35*Math.cos(6*t+k))*Math.sin(phase*Math.PI),11);
    }
   }
  }
  function luckyHearts(t){
   for(let j=0;j<9;j++){
    const side=j%2?1:-1,q=(j*.109+t*.41)%1,p=dust[j],a=Math.sin(q*Math.PI)**1.2;
    const x=250+side*(138+p.v*47+Math.sin(q*8+j)*30),y=364-335*q,r=(8+p.t*10)*(.75+q*.36);
    glow(x,y,r*1.94,.48*a);
    g.save();g.translate(x,y);g.rotate(.4*Math.sin(q*9+j));g.scale(r,r);g.globalAlpha=.88*a;
    g.beginPath();g.moveTo(0,.89);g.bezierCurveTo(-1.91,-.47,-.58,-1.44,0,-.48);g.bezierCurveTo(.58,-1.44,1.91,-.47,0,.89);
    g.lineWidth=.108;g.strokeStyle=j%2?'#ffe299':'#afefdb';g.stroke();g.globalAlpha=a*.25;g.fillStyle='#ffa8af';g.fill();g.restore();
   }
   for(const side of [-1,1]){
    const x=255+side*190,y=68+side*9;
    glint(x,y,.83*Math.sin(t*4+side*.79)**4,24);
    ribbon(t-.22,.9,u=>[250+side*206*Math.sin(Math.PI*u),275+99*Math.sin(tau*u)-127*u],light);
   }
   glint(222,230,Math.exp(-((t-1.94)**2)/.03),14);
  }
  // Paired gilded portcullises part, revealing the palace or crown.
  function gates(t){
   const v=ramp(t/.73);if(v===1)return;
   g.globalCompositeOperation='source-over';
   for(const dir of [-1,1]){
    g.save();g.translate(250+dir*v*300,0);g.scale(dir,1);
    const shade=g.createLinearGradient(0,0,250,0);
    shade.addColorStop(0,'#030512');shade.addColorStop(.26,ruby?'#480c19':'#06372a');shade.addColorStop(1,'#060915');
    g.globalAlpha=1;g.fillStyle=shade;g.fillRect(-.5,0,254,500);
    for(let k=0;k<4;k++)for(let j=0;j<8;j++){
     const x=k*62+32,y=j*65;g.lineWidth=1.1;g.strokeStyle='#fcdc8933';g.beginPath();
     g.moveTo(x,y);g.lineTo(x+31,y+33);g.lineTo(x,y+65);g.lineTo(x-31,y+33);g.closePath();g.stroke();
    }
    segment(0,0,0,500,6,'#ffdf81',.9);segment(9,0,9,500,1.8,'#ffe5ad',.75);
    g.globalCompositeOperation='lighter';glow(0,230,32,1,280,gold);g.restore();
   }
  }
  return (t)=>{
   g.clearRect(0,0,500,500);g.globalCompositeOperation='lighter';g.lineCap='round';
   if(night)bolts(t);
   if(sea)waves(t);
   if(ruby)for(let j=0;j<7;j++){
    g.save();g.translate(245,-30);g.rotate(.21*Math.sin(j*1.41+t*.69));glow(0,55,18,.12,264,gold);g.restore();
   }
   particles(t);
   if(id==='entry-rose')petals(t);
   else if(id==='entry-iris')butterflies(t);
   else if(id==='entry-swan')moonLake(t);
   else if(id==='entry-lulu')luckyHearts(t);
   else for(const sign of [-1,1]){
    if(ruby){
     ribbon(t-.35,.96,u=>[250+sign*228*Math.sin(4.85*u),395-u*262+sign*31*Math.cos(4.85*u)],tone);
    }else if(sky){
     for(let n=0;n<3;n++)ribbon(t-n*.13-.075,.68,u=>[250+sign*270*u,280+100*Math.sin(u*3.1)-245*u+n*21],tone);
    }else if(sea){
     ribbon(t-.55,.85,u=>[250+sign*175*Math.sin(Math.PI*u),365-307*u+32*Math.sin(2*Math.PI*u)],tone);
    }else{
     ribbon(t-.34,.92,u=>[252+sign*286*Math.sin(4*u),485-u*405+65*Math.sin(u*6)],tone);
    }
   }
   const hit=Math.exp(-((t-.74)**2)/.035);
   glow(fx,fy,115,hit*.61+.12*Math.sin(t*5)+.16);
   glint(fx,fy,hit+.73*Math.exp(-((t-1.51)**2)/.055),45);
   glint(px,py,.88*Math.exp(-((t-1.16)**2)/.048)+.7*Math.exp(-((t-2.44)**2)/.035),26);
   if(ruby||sea)gates(t);
   g.globalCompositeOperation='lighter';
   const sign=ramp((t-.59)/.85);
   if(sign>0&&sign<1)glow(40+sign*420,370,57,.8*Math.sin(Math.PI*sign),4,gold);
   g.globalAlpha=1;
  };
 }
 // A pair of spinning, cut stones on the edges of the nameplate.
 // Each stone has two belts of triangular facets, lit by a moving key light.
 function gems(canvas,id){
  canvas.width=760;canvas.height=174;
  const ctx=canvas.getContext('2d');if(!ctx)return ()=>{};
  const hue={'entry-regent':346,'entry-soar':207,'entry-diwan':163,'entry-steed':275,'entry-rose':335,'entry-iris':279,'entry-swan':209,'entry-lulu':162}[id];
  const cut=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]);
  function stone(x,angle,time){
   ctx.save();ctx.translate(x,87);
   const ring=(y,r,theta)=>cut.map(([a,b])=>{
    const X=r*(a*Math.cos(theta)-b*Math.sin(theta)),Z=r*(b*Math.cos(theta)+a*Math.sin(theta));
    return [X*145/(145-Z),y*145/(145-Z),Z];
   });
   const top=ring(-9,17,angle),bottom=ring(9,17,angle+Math.PI/8);
   const facets=[];
   for(let i=0;i<8;i++){
    const j=(i+1)%8;
    facets.push([[0,-37,0],top[i],top[j]],[top[i],top[j],bottom[i]],[bottom[i],bottom[j],top[j]],[bottom[i],bottom[j],[0,37,0]]);
   }
   const depth=tri=>tri[0][2]+tri[1][2]+tri[2][2];
   ctx.save();ctx.scale(.66,1);ctx.rotate(Math.PI/4);
   const rim=ctx.createLinearGradient(-43,-12,30,29);
   ['#fffcd7','#d08929','#fef6be','#8a4616','#fff8ce','#cc7c20'].forEach((c,i)=>rim.addColorStop(i/5,c));
   ctx.fillStyle=rim;ctx.fillRect(-34,-34,68,68);
   ctx.fillStyle='#1b1323';ctx.fillRect(-29,-29,58,58);ctx.restore();
   for(const tri of facets.sort((a,b)=>depth(a)-depth(b))){
    const [a,b,c]=tri;
    const normal=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const luminance=23+depth(tri)*.58+15*Math.sin(normal*2+time*2)+26*Math.cos(normal+time*.72)**12;
    ctx.fillStyle='hsl('+hue+',91%,'+Math.min(98,Math.max(9,luminance))+'%)';
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();
    ctx.strokeStyle=ctx.fillStyle;ctx.stroke();ctx.fill();
   }
   ctx.restore();
  }
  return t=>{
   ctx.clearRect(0,0,760,174);
   for(const side of [-1,1]){
    const x=380+317*side;
    stone(x,side*(t*.76-.45*Math.exp(-t)),t);
    const a=ramp((t-.8)/.76);
    if(a>0&&a<1){
     const cx=380+side*314*(1-a);
     const gloss=ctx.createLinearGradient(cx-38,0,cx+38,0);
     gloss.addColorStop(0,'#eec88000');gloss.addColorStop(.5,'#ffe9b139');gloss.addColorStop(1,'#eec88000');
     ctx.fillStyle=gloss;ctx.fillRect(cx-38,24,76,126);
    }
   }
  };
 }
 function playCourt(lineup,preview=false){
  const list=lineup.filter(p=>scenes.has(p.id)).slice(0,10);if(!list.length)return;
  stopCourt();by('mjFlight')?.remove();
  const sample=list[0],duo=list.length===2,group=list.length>2,quiet=reduced();
  const root=paint(E('div','ct-root'+(duo?' ct-duo':'')+(group?' ct-group':'')),sample.id);
  root.id='mjFlight';root.dataset.effect=sample.id;root.setAttribute('role','status');
  const painters=[],panels=[],timer=new AbortController();
  let rid=0,tid=0,last=-50,closed=false,layer;
  function finish(){
   if(closed)return;closed=true;
   cancelAnimationFrame(rid);clearTimeout(tid);timer.abort();
   root.remove();
   if(layer){if(layer.open)layer.close();layer.remove();}
   if(activeCourt===finish)activeCourt=null;
  }
  if(preview){
   layer=paint(E('dialog','ct-preview'),sample.id);layer.setAttribute('aria-label','معاينة الدخول');
   const actions=E('div','ct-controls'),again=btn('إعادة العرض',()=>playCourt(list,true)),close=btn('إغلاق',finish);
   actions.append(again,close);
   layer.append(root,actions);(doc.fullscreenElement||doc.body).append(layer);
   layer.addEventListener('cancel',ev=>{ev.preventDefault();finish();});
   layer.addEventListener('close',finish,{once:true});layer.showModal();
  }else (doc.fullscreenElement||doc.body).append(root);
  activeCourt=finish;
  const row=E('div','ct-line');
  for(const {id,name} of list.slice(0,duo?2:1)){
   const scene=paint(E('div','ct-scene'),id),image=E('div','ct-sky'),canvas=E('canvas','ct-canvas');
   canvas.setAttribute('aria-hidden','true');
   const ribbon=E('div','ct-banner'),tag=E('div','ct-caption');
   const title=E('b','ct-name',name||item(id)?.name||'لاعب');
   title.dir='auto';
   tag.append(E('i'),E('span','',item(id)?.name),E('i'));
   const jewels=E('canvas','ct-jewels');jewels.setAttribute('aria-hidden','true');
   ribbon.append(jewels,title,tag);
   scene.append(image,canvas,ribbon);row.append(scene);panels.push({canvas,ribbon,title,id,jewels});
  }
  if(duo)row.append(E('span','ct-versus','ضد'));
  root.append(row);
  if(group){
   const strip=E('div','ct-party');
   const rest=list.slice(1);
   strip.style.setProperty('--cols',Math.min(5,rest.length));
   for(const p of rest){
    const seat=paint(E('div','ct-seat'),p.id);seat.append(thumb(p.id),E('span','',p.name));strip.append(seat);
   }
   root.append(strip);
  }
  const mark=row.querySelector('.ct-versus');
  for(const {canvas,id,title,jewels} of panels){
   if(title.scrollWidth>title.clientWidth&&title.clientWidth>0){
    const size=parseFloat(getComputedStyle(title).fontSize);
    title.style.fontSize=Math.max(13,size*title.clientWidth/title.scrollWidth*.97)+'px';
   }
   try{
    const inlay=gems(jewels,id);
    if(quiet)inlay(2);
    else{painters.push(inlay);painters.push(painter(canvas,id));}
   }catch{canvas.remove();jewels.remove();}
  }
  const duration=quiet?1.85:3.08;
  if(!preview)doc.addEventListener('pointerdown',finish,{passive:true,once:true,capture:true,signal:timer.signal});
  const start=performance.now();
  function frameAt(now){
   if(closed)return;
   if(!root.isConnected||doc.hidden){finish();return;}
   const t=Math.max(0,(now-start)/1000);
   if(t>=duration&&!preview){finish();return;}
   if(!quiet&&(now-last>=(duo?31:21)||!t)){
    last=now;
    const fade=preview?1:ramp((duration-t)/.4);
    root.style.opacity=String(fade*ramp((t+.06)/.29));
    for(const draw of painters)draw(t);
    for(const {ribbon} of panels){
     const u=ramp((t-.43)/.52);
     ribbon.style.opacity=String(u);
     ribbon.style.transform='translateY('+((1-u)*24)+'px)';
    }
    if(mark)mark.style.opacity=String(ramp((t-.5)/.29));
   }
   if(!quiet&&t<duration)rid=requestAnimationFrame(frameAt);
  }
  frameAt(start);
  if(!preview)tid=setTimeout(finish,duration*1000+40);
  if(!closed){
   const soundLife=new AbortController();
   const syncSound=()=>{const s=window.BS_AUDIO?.getSettings?.();if(s?.effects===false||s?.muted||s?.volume===0)soundLife.abort();};
   timer.signal.addEventListener('abort',()=>soundLife.abort(),{once:true});
   window.addEventListener('bs-audio-change',syncSound,{signal:soundLife.signal});
   window.BS_AUDIO?.play?.(sample.id,{volume:.57,signal:soundLife.signal});
  }
 }
 function previewEntry(id,name,both=false){
  if(!scenes.has(id))return;
  const list=[{id,name}];
  if(both){
   const opposite={'entry-iris':'entry-rose','entry-rose':'entry-iris','entry-lulu':'entry-swan','entry-swan':'entry-lulu','entry-steed':'entry-soar'};
   list.push({id:opposite[id]||'entry-steed',name:'الخصم'});
  }
  playCourt(list,true);
 }
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stopCourt();});
 window.addEventListener('pagehide',stopCourt);
 let serial=0;
 const gem=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r/10})"><path fill="url(#g)" d="M0 -13 11 0 0 13 -11 0Z"/><path fill="url(#j)" d="M0 -10 8 0 0 10 -8 0Z"/><path fill="white" opacity=".68" d="M0 -10 -8 0 0 -2Z"/><path fill="#00213d" opacity=".55" d="M8 0 0 10 0 -2Z"/></g>`;
 const wing=`<g class="mj-wing"><path fill="url(#g)" stroke="#6b3d21" d="M110 70Q66 12 12 14L25 34 12 29Q14 45 35 56l-17-3q9 18 38 26l-18 1q24 21 65 16Z"/>
 <path fill="url(#d)" d="M99 74Q64 33 23 20q18 20 45 34L23 36q17 19 51 31L31 59q19 16 47 19L52 82q25 10 48 9Z"/>
 <path d="M92 68Q57 35 29 27M87 74Q52 52 33 47M89 82Q60 73 45 69" fill="none" stroke="url(#g)" stroke-width="3"/></g>`;
 const tower=`<g><path fill="url(#p)" stroke="url(#g)" stroke-width="2" d="M25 125V64h26v61Z"/><path fill="url(#g)" d="M20 67q0-15 18-26 18 11 18 26ZM23 74h30v5H23ZM38 29l3 16h-6Z"/><path fill="url(#g)" d="M33 110V91l5-6 5 6v19Z"/></g>`;
 const side=s=>s+'<g transform="translate(240 0) scale(-1 1)">'+s+'</g>';
 const wheel=x=>`<g transform="translate(${x} 108)"><g class="mj-wheel"><circle r="22" fill="#070e1e" stroke="#7c8394" stroke-width="2"/><circle r="15" fill="url(#d)" stroke="url(#g)" stroke-width="3"/>${[0,45,90,135].map(a=>'<path transform="rotate('+a+')" d="M0 -15V15" stroke="url(#g)" stroke-width="3"/>').join('')}<circle r="5" fill="url(#g)"/></g></g>`;
 const bodies={
  rose:'<path d="M115 74Q124 98 106 136M117 112Q83 118 76 86Q107 82 117 112M119 98Q128 69 164 73Q152 100 119 98" fill="url(#j)" stroke="#c9b968" stroke-width="3"/><g stroke="#ffad99" stroke-width="2.8" fill="url(#r)"><path d="M71 40Q81 7 115 17Q148 3 166 38L138 79H100Z"/><path d="M109 50Q79 21 122 22Q164 33 120 57Q104 39 132 34Z"/><path d="M67 32Q120 41 133 84Q73 91 67 32M101 85Q116 39 172 33Q163 96 101 85Z"/></g><path d="M106 110L127 113L117 126Z" fill="url(#g)"/>',
  coffee:'<g stroke="#f3ca7e" fill="url(#g)" stroke-width="3"><path d="M50 126H191Q168 143 75 138Z"/><path d="M161 66C223 45 205 111 163 110L165 98C194 96 197 69 164 79Z"/><path d="M63 61Q70 129 99 126H139Q165 128 173 61Z" fill="url(#p)"/><ellipse cx="118" cy="61" rx="55" ry="14" fill="#572611"/><path d="M70 86Q117 106 166 86L163 95Q117 113 74 95Z"/></g><path d="M95 46C70 20 110 27 98 8M125 44C101 28 151 24 131 7M147 47Q158 41 152 27" fill="none" stroke="#fff2dc" stroke-width="5" stroke-linecap="round"/>',
  tissue:'<path d="M48 72L85 50H197L163 74Z" fill="url(#g)"/><path d="M45 70H166V128H45Z" stroke="#ffdc94" stroke-width="3" fill="url(#p)"/><path d="M166 70L198 51V108L166 129Z" fill="url(#d)" stroke="#f5ce8c" stroke-width="3"/><path d="M97 61Q105 47 76 22Q121 28 132 6Q138 38 166 25L140 61Z" fill="#ecf9ff" stroke="#addeec" stroke-width="3"/><path d="M83 90Q103 121 129 90" fill="none" stroke="#ffdf8b" stroke-width="6" stroke-linecap="round"/>',
  quiet:'<path d="M75 72h22l26-20v55L97 87H75ZM146 62l26 30m0-30-26 30" fill="none" stroke="url(#g)" stroke-width="6"/>',
  crown:`<path d="M58 113 32 42l55 28 33-54 33 54 55-28-26 71Z" fill="url(#r)" stroke="url(#g)" stroke-width="5"/>
   ${side('<path fill="url(#g)" d="M32 41q37 57 55 26l33-51v22L89 85 55 70l12 37-9 8Z"/><circle cx="33" cy="41" r="8" fill="url(#g)"/><path fill="url(#g)" d="M80 77 69 30l28 30Z"/>')}
   <path fill="url(#g)" d="M50 99q70 14 140 0l-6 27q-64 15-128 0Z"/><path fill="url(#d)" d="M58 108q62 11 124 0l-3 11q-59 11-118 0Z"/>
   ${gem(120,75,24)}${gem(120,19,10)}${[73,95,120,145,167].map(x=>gem(x,119-((x-120)/22)**2,6)).join('')}`,
  falcon:`${side(wing)}<path fill="url(#g)" d="M89 64q31-12 62 0l-19 40 10 25-22-7-22 7 10-25Z"/>
    <path fill="url(#d)" d="M96 70h48l-24 46Z"/>${gem(120,87,15)}
    <path fill="url(#g)" d="M99 61q5-36 38-25l19 12-20 15-15 12Z"/><path fill="#0b172c" d="M108 46l32 2-19 7Z"/><circle cx="124" cy="49" r="3" fill="white"/>`,
  palace:`${side(tower)}<path fill="url(#p)" stroke="url(#g)" stroke-width="3" d="M52 126V66h136v60Z"/><path fill="url(#g)" d="M67 67q2-24 53-51 51 27 53 51Zm51-49 2-16 3 16Z"/>
    <path stroke="#fff8b4" opacity=".75" fill="none" stroke-width="2" d="M120 19q-25 21-25 46m25-46q25 21 25 46"/>
    <path d="M90 126V96q0-12 30-21 30 9 30 21v30" fill="url(#g)"/>
    ${side('<g class="mj-door"><path fill="url(#d)" stroke="url(#g)" d="M94 126V98q0-12 26-19v47Z"/>'+gem(110,107,6)+'</g>')}
    <path fill="url(#g)" d="M18 121h204v7H18Zm-7 10h218v5H11ZM41 64h158v7H41Z"/>${gem(69,94,10)}${gem(171,94,10)}`,
  royce:`<path fill="url(#p)" stroke="url(#g)" stroke-width="3" d="M12 101 20 72 60 63Q88 28 115 30l41 3 34 31 30 7 9 30-13 9H31Z"/>
    <path fill="url(#d)" stroke="url(#g)" stroke-width="2" d="M68 63q22-25 43-25h37l34 25Z"/><path d="M128 36V65m-2 7v34M13 89q88-17 210-12" fill="none" stroke="url(#g)" stroke-width="3"/>
    <path class="mj-lamp" fill="#fffde2" d="M21 74h32l-13 8H19Z"/><path fill="#fd4849" d="M195 69l26 2 5 12-21-4Z"/>
    <path stroke="url(#g)" d="M76 106h92" stroke-width="5"/>${wheel(54)}${wheel(185)}`
 };
 function art(id,live=false,sourceFallback=false){
  if(scenes.has(id))return thumb(id);
  const gift=item(id),style=giftStyle(id);
  if(gift&&style&&!sourceFallback){
   const n=E('span','mj-art mj-gift-collectible'+(live&&!reduced()?' mj-live':''));
   n.dataset.art=kind(id);n.dataset.giftGroup=style.group;n.setAttribute('aria-hidden','true');n.style.setProperty('--mj',gift.color||'#eccd88');
   const im=E('img','mg-collectible-image');im.alt='';im.decoding='async';im.src='/assets/gifts-v2/'+kind(id)+'.webp';
   im.onerror=()=>{if(n.isConnected)n.replaceWith(art(id,live,true));};n.append(im);return n;
  }
  if(gift?.jewel>=3){
   const node=E('span','mj-art mj-jewel'+(live&&!reduced()?' mj-live':''));
   node.setAttribute('aria-hidden','true');node.dataset.jewel=gift.jewel;node.style.setProperty('--mj',gift.color);return node;
  }
  const k=kind(id),n=E('span','mj-art'+(live&&!reduced()?' mj-live':''));n.dataset.art=k;
  const prefix='mj'+(++serial)+'_';n.setAttribute('aria-hidden','true');n.style.setProperty('--mj',accents[k]||'#ffdf94');
  if(!bodies[k])return n;
  const defs={g:['#8a4616','#fff2b2','#d7973d','#ffec99','#9d5c21'],p:['#86f5ee','#367692','#073252','#031329','#168082'],d:['#295183','#0b172d','#020a25'],j:['#c1fff9','#00cca1','#024c48'],r:['#c65347','#870c35','#290e2f']};
  const paints=Object.entries(defs).map(([name,stops])=>'<linearGradient id="'+name+'" x1="0" y1="0" x2=".38" y2="1">'+stops.map((c,i)=>'<stop offset="'+i/(stops.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>').join('');
  const stars=[[9,78],[63,18],[184,20],[224,44],[204,124],[38,111]].map(([x,y],i)=>`<path class="mj-star" style="animation-delay:-${i*.18}s" transform="translate(${x} ${y})" d="M0-8 2-2 7 0 2 2 0 8 -2 2 -7 0 -2-2Z" fill="#fff5c3"/>`).join('');
  // Only constant artwork enters the SVG. Display names always use textContent.
  n.innerHTML=('<svg viewBox="0 0 240 150"><defs>'+paints+'</defs><ellipse cx="120" cy="137" rx="89" ry="6" fill="#010713" opacity=".45"/><g class="mj-object">'+bodies[k]+'</g>'+stars+'</svg>').replaceAll('id="','id="'+prefix).replaceAll('url(#','url(#'+prefix);
  return n;
 }
 function sound(id){
  const audio=window.BS_AUDIO,settings=audio?.getSettings?.()||{};
  if(settings.muted||settings.effects===false||settings.volume===0)return;
  if(scenes.has(id))return audio?.play?.(id,{volume:.57});
  try{(tones[kind(id)]||[]).forEach((f,i)=>audio?.tone?.(f,.19,.038,i===0?'triangle':'sine',.09*i));}catch{}
 }
 function show(id,name,hint,area=null){
  if(scenes.has(id))return area?previewEntry(id,name):playCourt([{id,name}]);
  if(activeCourt)return;
  const it=item(id);if(!it||!tones[kind(id)])return;
  const host=area||doc.fullscreenElement||doc.body;
  const fx=E('div','mj-flight'+(area?' mj-sample':''));fx.dataset.effect=id;
  fx.style.setProperty('--mj',it.color);fx.setAttribute('role','status');
  fx.append(art(id,true),E('strong','',name||it.name),E('small','',hint||it.name));
  by('mjFlight')?.remove();fx.id='mjFlight';host.append(fx);sound(id);
  setTimeout(()=>fx.remove(),2300);
 }
 const S=()=>window.BS_SOCIAL;
 const me=()=>S()?.profile?.()?.username||'';
 const games={zahra:'لودو',snakes:'السلالم',monopoly:'الاحتكار',dice:'النرد',pegs:'الأوتاد',carrom:'الكيرم',billiards:'البلياردو',jewels:'الجواهر'};
 const btn=(txt,fn,cls='')=>{const b=E('button',cls,txt);b.type='button';b.onclick=fn;return b;};
 function link(txt,href){const a=E('a','mj-link',txt);a.href=href;return a;}
 function stat(n,t){const b=E('div');b.append(E('b','',n),E('small','',t));return b;}
 function score(data){
  const out=E('section','mj-score');
  out.append(stat(data.wins,'فزت'),stat(data.draws,'تعادل'),stat(data.losses,'فاز خصمك'));
  return out;
 }
 async function record(username){
  const t=S()?.sessionToken?.();if(!t||!username||username===me())return null;
  const r=await fetch('/api/social/rivals/'+encodeURIComponent(username),{headers:{authorization:'Bearer '+t},cache:'no-store',signal:AbortSignal.timeout(8000)});
  if(!r.ok||t!==S()?.sessionToken?.())return null;
  return (await r.json()).record;
 }
 function challenge(panel,username){
  const pick=E('select'),send=btn('أرسل الدعوة',submit),msg=E('small'),form=E('section','mj-invite');
  pick.setAttribute('aria-label','لعبة التحدي');
  for(const id of ['zahra','snakes','monopoly','dice']){
    const o=E('option','',games[id]);o.value=id;pick.append(o);
  }
  form.append(pick,send,msg);panel.append(form);
  const owner=me();
  async function submit(){
   if(!owner||me()!==owner){msg.textContent='سجّل دخولك من جديد.';return;}
   const game=pick.value;
   if(window.BS_BOARD_ROOM?.state?.status==='playing'){msg.textContent='أكمل جولتك أولًا.';return;}
   pick.disabled=send.disabled=true;msg.textContent='نجهّز الطاولة الخاصة…';
   try{
    const res=await fetch('/api/board/rooms',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
     game,name:S().accountName(),variant:game==='zahra'?'ludo':'classic',open:false,seats:2,playerLimit:2
    }),signal:AbortSignal.timeout(12000)});
    const data=await res.json();
    if(!res.ok||!data.ok||!/^\d{6}$/.test(data.code)||!data.hostKey)throw Error('room');
    if(!panel.isConnected||me()!==owner)return;
    const storageKey='mj-host:'+game+':'+data.code;
    sessionStorage.setItem(storageKey,JSON.stringify({owner,key:data.hostKey,until:Date.now()+120000}));
    try{await S().invite(username,game,data.code);}catch(error){sessionStorage.removeItem(storageKey);throw error;}
    if(me()!==owner)return;
    msg.textContent='وصلت الدعوة. نفتح الطاولة…';
    location.assign('/'+(game==='zahra'?'ludo':game)+'?room='+data.code);
   }catch(err){
    msg.textContent=err.message==='invites_not_allowed'?'إعدادات اللاعب ما تسمح بالدعوة.':'تعذّر إرسال الدعوة. تأكّد من الصداقة والسماح بالدعوات.';
    pick.disabled=send.disabled=false;
   }
  }
  return form;
 }
 function prizes(el,list,empty){
  const row=E('div','mj-prizes');
  for(const id of list||[]){
   const it=item(id);if(!it)continue;
   const b=E('div','mj-badge');
   if(it.fx?.startsWith('tribute-')||it.type==='entry'){
    const play=btn('',()=>show(id,it.type==='entry'?(window.BS_SOCIAL?.accountName?.()||it.name):it.name,'معاينة',el),'mj-mini');play.setAttribute('aria-label','عرض '+it.name);
    play.append(art(id));b.append(play);
   }else if(it.type==='dice'&&window.BS_DICE){
    const die=E('span','die');die.dataset.diceSkin=id;b.append(die);
    requestAnimationFrame(()=>{if(die.isConnected){window.BS_DICE.mount?.(die);window.BS_DICE.set?.(die,5);}});
   }else{
    const emblem=E('i','mj-medal',it.glyph||({frame:'✦',dice:'⚄',character:'♛',victory:'🏆',title:'✧',pawn:'♟'}[it.type]||'◆'));
    if(it.color)emblem.style.color=it.color;b.append(emblem);
   }
   b.append(E('small','',it.name));row.append(b);
  }
  if(!row.children.length)row.append(E('small','mj-blank',empty));
  el.append(row);
 }
 function decorate({panel,profile,rel,stats,face,note}){
  if(!profile||panel.classList.contains('mj-card'))return;
  panel.classList.add('mj-card');
  const c=profile.card||{},v=profile.showcase||{},self=rel==='self';
  const level=Math.max(1,Number(c.level)||1);
  stats.append(stat(c.games?Math.min(100,Math.round(c.wins*100/c.games))+'%':'—','نسبة الفوز'));
  stats.lastChild.className='bs-pcard-stat';
  const title=E('div','mj-level','المستوى '+level+'   ✦   '+(c.rankedWins||0)+' فوز أونلاين');
  face.before(title);
  if(v.frame&&v.frame!=='frame-none'&&item(v.frame)?.type==='frame'){
   face.classList.add('bs-avatar','bs-frame','bs-'+v.frame);
   window.BS_LEGEND_FRAMES?.decorateAvatar?.(face,v.frame);
  }
  const username=profile.username,box=E('div','mj-cabinet');
  const actions=E('div','mj-buttons');
  stats.after(box);note.hidden=!note.textContent;
  if(self)actions.append(link('سجل هداياي','/shop?gifts=inbox'),link('اختَر دخولك','/shop?regalia=1'));
  else{
   actions.append(link('أرسل هدية','/shop?giftTo='+encodeURIComponent(username)));
   if(rel==='guest')actions.append(link('سجّل دخولك للتحدّي','/social?auth=1'));
   else actions.append(btn('تحدَّ اللاعب',()=>{
    const old=box.querySelector('.mj-invite');if(old){old.remove();return;}
    const form=challenge(box,username);actions.after(form);form.querySelector('select').focus();
   }));
  }
  box.append(actions);
  const tabs=E('div','mj-tabs'),pane=E('div','mj-pane');
  const rt=!self&&rel!=='guest';
  const list=rt?['مواجهاتنا','المقتنيات','الهدايا']:['المقتنيات','الهدايا'];
  let turn=0;
  async function choose(label){
   const request=++turn;pane.replaceChildren();
   for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.textContent===label));
   if(label==='الهدايا')prizes(pane,v.gifts,'ما فيه هدايا معروضة للحين');
   else if(label==='المقتنيات')prizes(pane,v.rare,'ما فيه مقتنيات مميزة للحين');
   else{
    pane.textContent='نراجع سجل المواجهات…';
    const d=await record(username).catch(()=>null);
    if(request!==turn||!panel.isConnected)return;
    pane.replaceChildren();
    if(!d){pane.append(E('small','mj-blank','تعذّر عرض السجل الآن'));return;}
    pane.append(score(d));
    if(!d.recent.length)pane.append(E('small','mj-blank','أول مباراة ثنائية أونلاين بينكم تفتح السجل.'));
    else{
     const rec=E('div','mj-recent');rec.append(E('small','',d.recent.length===1?'آخر مواجهة':d.recent.length===2?'آخر مواجهتين':'آخر '+d.recent.length+' مواجهات'));
     for(const g of d.recent){const chip=E('span','mj-'+g.outcome,(games[g.game]||'')+' · '+({win:'فوز',loss:'خسارة',draw:'تعادل'}[g.outcome]));rec.append(chip);}
     pane.append(rec);
    }
   }
  }
  for(const label of list)tabs.append(btn(label,()=>choose(label)));
  box.append(tabs,pane);choose(list[0]);
 }
 let stamp='',lastRoom='',previous=null;
 function frame(ev){
  const detail=ev.detail,r=detail?.state;
  const giftKey=r?.status==='playing'?r.code+':'+r.startedAt:'';
  if(giftMatchKey!==giftKey){giftMatchKey=giftKey;giftQueue.length=0;doc.querySelectorAll('.mg-broadcast,.mg-sender-outline').forEach(n=>n.remove());if(giftTimer)clearTimeout(giftTimer);giftTimer=null;}
  if(!r){stopCourt();by('mjMatchGift')?.close();by('mjDuel')?.remove();previous=null;lastRoom='';by('mjFlight')?.remove();return;}
  if(!r.me||!r.players)return;
  if(r.status==='lobby'){
   const featured=r.players.find(p=>p.id===r.me.id&&scenes.has(p.look?.entry))||r.players.find(p=>scenes.has(p.look?.entry));
   if(featured&&window.BS_AUDIO?.getSettings?.()?.effects!==false){
    for(const p of r.players)preloadSheet(p.look?.entry);
    warm(featured.look.entry);
   }
  }
  if(previous==='playing'&&r.status!=='playing')stopCourt();
  const key=r.code+':'+r.startedAt;
  if(r.status==='playing'&&stamp!==key){
   stamp=key;
   // Only animate a fresh transition, never a recovery in the middle of a match.
   if(!r.resync&&(previous==='lobby'||Math.abs((r.serverNow||Date.now())-r.startedAt)<4500)){
    const entrants=r.players.filter(p=>!p.bot&&p.username&&scenes.has(p.look?.entry)).sort((a,b)=>Number(b.id===r.me.id)-Number(a.id===r.me.id));
    if(entrants.length&&window.BS_AUDIO?.getSettings?.()?.effects!==false){
     playCourt(entrants.map(p=>({id:p.look.entry,name:p.name})));
    }
   }
  }
  // The victory card may still be on its five-second timer when both players accept.
  if(previous==='finished'&&r.status!=='finished')by('bsVictory')?.querySelector('.bs-victory-card > button')?.click();
  previous=r.status;
  if(r.status!=='finished'||!r.revenge){by('mjDuel')?.remove();lastRoom='';return;}
  if(detail.client?.deferDuel&&detail.client.resultShown!==r.startedAt)return;
  const peer=r.players.find(p=>p.id!==r.me.id);if(!peer)return;
  const again=by('again');
  if(again){again.disabled=false;again.textContent='خيارات الإعادة';}
  const sig=key+':'+r.revenge.by+':'+r.revenge.ready;
  if(lastRoom===sig&&!ev.force)return;lastRoom=sig;
  by('mjDuel')?.remove();
  const bar=E('section','mj-duel');bar.id='mjDuel';
  const text=E('div'),line=E('small','','نحفظ نتيجة المباراة…'),sent=r.revenge.by===r.me.id,asked=r.revenge.by&&!sent;
  const loss=r.state?.winner===peer.index&&!(r.state.ties?.length>1);
  text.append(E('b','',asked?peer.name+(r.state?.winner===r.me.index?' يطلب الثأر':' يطلب جولة ثانية'):sent?'بانتظار '+peer.name:loss?'فرصة الثأر':'جولة ثانية؟'),line);
  const vote=btn(sent?'اسحب الطلب':asked?'اقبل التحدّي':loss?'خذ ثأرك':'اطلب الإعادة',()=>{
    if(detail.client.send('revenge',{startedAt:r.startedAt,cancel:sent,accept:asked?r.revenge.by:null})){
     vote.disabled=true;setTimeout(()=>{if(vote.isConnected)vote.disabled=false;},1800);
    }
  });
  vote.disabled=!r.revenge.ready;
  const close=btn('×',()=>bar.remove(),'mj-hide');close.setAttribute('aria-label','إخفاء طلب الإعادة');
  bar.append(text,vote,close);
  const target=doc.querySelector('dialog[open]')||doc.fullscreenElement||doc.body;
  target.append(bar);
  if(r.revenge.ready)record(peer.username).then(d=>{line.textContent=d?'فزت '+d.wins+' · تعادل '+d.draws+' · فاز خصمك '+d.losses:'تحتاج موافقة الطرفين';}).catch(()=>{line.textContent='تحتاج موافقة الطرفين';});
 }
 const readGiftSeen=()=>{try{const rows=JSON.parse(sessionStorage.getItem('bs-room-gifts-seen')||'[]');return Array.isArray(rows)?rows.filter(x=>typeof x==='string').slice(-200):[]}catch{return []}};
 const giftSeen=new Set(readGiftSeen()),giftQueue=[];let giftTimer=null,giftMatchKey='';
 function presentGift(g){
  if(!g?.ref||giftSeen.has(g.ref)||!item(g.item)||!g.item.startsWith('move-tribute-'))return;
  giftSeen.add(g.ref);if(giftSeen.size>200)giftSeen.delete(giftSeen.values().next().value);
  giftQueue.push(g);if(giftQueue.length>128)giftQueue.shift();flushGiftQueue();
 }
 function flushGiftQueue(){
  if(giftTimer||!giftQueue.length||doc.hidden)return;
  const g=giftQueue.shift(),it=item(g.item);if(!it)return flushGiftQueue();
  try{const seen=readGiftSeen().filter(x=>x!==g.ref);sessionStorage.setItem('bs-room-gifts-seen',JSON.stringify([...seen,g.ref].slice(-200)));}catch{}
  const root=giftStage(g,it),host=doc.querySelector('dialog[open]')||doc.fullscreenElement||doc.body;
  host.append(root);const outline=giftSenderOutline(g,it,host);
  sound(it.id);
  const style=giftStyle(it.id),ms=giftHold(it),premium=style?.group==='royal'||style?.group==='legendary';
  // Keep premium gifts on stage at full length unless a burst of receipts is waiting.
  const hold=giftQueue.length>=4?(premium?Math.min(4200,ms):1100):giftQueue.length&&!premium?2400:ms;
  giftTimer=setTimeout(()=>{root.remove();outline?.remove();giftTimer=null;flushGiftQueue();},hold);
 }
 function giftStage(g,it,preview=false){
  const style=giftStyle(it.id)||{group:'classic',fx:'confetti',title:'هدية على الطاولة'};
  const root=E('section','mg-broadcast mg-studio-stage mg-royal-stage'+(preview?' mg-stage-preview':'')),header=E('div','mg-broadcast-title'),names=E('div','mg-broadcast-names');
  root.dataset.tier=style.group;root.dataset.giftFx=style.fx;root.dataset.holdMs=String(giftHold(it));root.setAttribute('role','status');root.setAttribute('aria-live','polite');
  root.style.setProperty('--gift-color',it.color||'#eac67f');
  const tier=preview?'معاينة مجانية':style.group==='legendary'?'إهداء أسطوري':style.group==='royal'?'إهداء ملكي':'إهداء على الطاولة';
  header.append(E('span','mg-stage-kicker',tier),E('span','mg-scene-caption',style.title));
  const from=String(g.fromName||'لاعب'),to=String(g.toName||'لاعب');
  const sender=E('div','mg-gift-nameplate'),name=E('b','mg-gifter-name',from),crest=E('span','mg-gifter-crest');
  name.dir='auto';name.title=from;name.dataset.length=from.length>20?'long':from.length>13?'medium':'short';
  crest.setAttribute('aria-hidden','true');
  // Fixed decorative vector, never interpolated user text.
  crest.innerHTML='<svg viewBox="0 0 36 22" fill="none"><path d="M3 7 10 11 18 2 26 11 33 7 29 18H7L3 7Z" fill="currentColor"/><path d="M8 20H28" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="m18 9 2.5 3-2.5 3-2.5-3 2.5-3Z" fill="#23162b"/></svg>';
  const nameRow=E('div','mg-gifter-row');nameRow.append(E('i','mg-name-star'),name,E('i','mg-name-star'));
  sender.append(crest,E('small','mg-gifter-label','صاحب الإهداء'),nameRow,E('i','mg-name-foil'));
  const receiver=E('div','mg-gift-recipient'),toName=E('b','',to);toName.dir='auto';toName.title=to;
  receiver.append(E('span','mg-recipient-arrow','←'),E('small','','إلى'),toName);
  names.append(sender,receiver);
  const prize=E('div','mg-broadcast-art');prize.append(E('i','mg-gift-halo'),E('i','mg-art-ring'),art(it.id,true),E('strong','',it.name));
  root.append(header,prize,names);
  if(!reduced()){
   const particles=E('div','mg-gift-particles');particles.setAttribute('aria-hidden','true');
   for(let i=0;i<(style.group==='legendary'?22:style.group==='royal'?16:12);i++){
    const spark=E('i','mg-particle');const a=i*137.508;
    spark.style.setProperty('--a',a+'deg');spark.style.setProperty('--x',Math.cos(a*Math.PI/180)*(75+i%4*24)+'px');spark.style.setProperty('--y',Math.sin(a*Math.PI/180)*(22+i%3*18)+'px');spark.style.setProperty('--d',i%7*75+'ms');spark.style.setProperty('--s',(4+i%4*2)+'px');particles.append(spark);
   }root.append(particles,E('i','mg-gift-sweep'));
  }
  return root;
 }
 // The nameplate is always shown. A seat halo is optional and never guesses a seat.
 function giftSenderOutline(g,it,host){
  if(reduced()||host.tagName==='DIALOG'||!g?.from)return null;
  const players=window.BS_BOARD_ROOM?.state?.players,rows=Array.isArray(players)?players:Object.values(players||{});
  const position=rows.findIndex(p=>p&&String(p.id)===String(g.from));if(position<0)return null;
  const player=rows[position],index=Number.isInteger(player.index)?player.index:position;
  const visible=n=>{if(n.closest('[hidden],.hidden'))return false;const r=n.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;};
  let candidates=[...doc.querySelectorAll('#dmGame [data-id],[data-player-id]')].filter(n=>String(n.dataset.id||n.dataset.playerId)===String(g.from)&&visible(n));
  if(!candidates.length)candidates=[...doc.querySelectorAll('[data-reaction-seat],[data-player-tag],#mpPlayers [data-p],#players [data-seat],#tkRoster [data-seat]')].filter(n=>Number(n.dataset.reactionSeat??n.dataset.playerTag??n.dataset.p??n.dataset.seat)===index&&visible(n));
  if(candidates.length!==1)return null;
  const r=candidates[0].getBoundingClientRect(),outline=E('div','mg-sender-outline');outline.setAttribute('aria-hidden','true');outline.dataset.senderId=String(g.from);
  outline.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;--gift-color:'+it.color;
  const ms=giftStyle(it.id)?.group==='classic'?2700:4700;outline.style.setProperty('--mg-honor-duration',ms+'ms');
  host.append(outline);setTimeout(()=>outline.remove(),ms);return outline;
 }
 let giftSampleTimer=null;
 function previewGiftStage(it,dialog,toName){
  dialog.querySelector('.mg-stage-preview')?.remove();clearTimeout(giftSampleTimer);
  const stage=giftStage({fromName:S()?.profile?.()?.displayName||'أنت',toName},it,true);dialog.append(stage);sound(it.id);
  giftSampleTimer=setTimeout(()=>stage.remove(),giftHold(it));
 }
 function currentRoomGift(g){const r=window.BS_BOARD_ROOM?.state;return r?.status==='playing'&&g?.code===r.code&&g?.startedAt===r.startedAt;}
 function onRoomGift(g){
  if(!currentRoomGift(g))return;
  if(g.from===window.BS_BOARD_ROOM.state.me?.id||g.to===window.BS_BOARD_ROOM.state.me?.id)window.BS_CAREER?.refresh?.().catch(()=>{});
  presentGift(g);
 }
 window.addEventListener('bs-room-gift',e=>onRoomGift(e.detail));
 doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)flushGiftQueue();});
 function giftRoom(players,me){
  const auth=S()?.sessionToken?.();
  if(!auth||by('mjMatchGift'))return;
  const list=Object.values(players||{}).filter(p=>p&&!p.bot&&p.id!==me&&p.username&&p.username!==auth.split('.')[0]);
  const dialog=E('dialog','mg-dialog mg-studio'),head=E('div','mg-head'),close=E('button','mg-close','×'),who=E('select'),grid=E('div','mg-grid'),note=E('p','mg-studio-note'),submit=E('button','mg-send','مراجعة الهدية');
  const intro=E('div','mg-intro'),balanceLine=E('div','mg-wallet'),recipientBox=E('label','mg-recipient'),tabs=E('nav','mg-filter'),featured=E('div','mg-featured'),preview=E('button','mg-preview','معاينة التأثير');preview.type='button';close.type='button';close.setAttribute('aria-label','إغلاق');
  dialog.id='mjMatchGift';dialog.dir='rtl';dialog.setAttribute('aria-label','إهداء لاعب');
  intro.append(E('span','mg-studio-eyebrow','TAHDIA · GIFT STUDIO'),E('strong','','لحظات الإهداء'));head.append(intro,close);close.onclick=()=>dialog.close();
  who.setAttribute('aria-label','المستلم');note.setAttribute('role','status');
  recipientBox.append(E('span','','تهدي من؟'),who);
  dialog.append(head,balanceLine,recipientBox,tabs,featured,grid,note,submit);
  (doc.fullscreenElement||doc.body).append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();
  if(!list.length){note.textContent='الإهداء متاح بين اللاعبين المسجّلين فقط.';submit.hidden=recipientBox.hidden=featured.hidden=tabs.hidden=grid.hidden=balanceLine.hidden=true;return;}
  for(const p of list)who.add(new Option(p.name+' · @'+p.username,p.username));
  let order=null,selected,busy=false,section='classic';
  const career=window.BS_CAREER;
  const price=it=>window.BS_CAREER_CORE.itemPrice(it.id,career.now?.()||Date.now());
  const ownerGift=()=>career.access?.()?.role==='owner'&&career.access().capabilities?.includes('gifts.free');
  const fmt=n=>Number(n).toLocaleString('en-US');
  function giftMoney(n,unit=false){const v=E('span','mg-coin-value'),c=E('i','sx-coin');c.setAttribute('aria-hidden','true');v.append(c,E('span','',fmt(n)+(unit?' عملة':'')));return v;}
  function wallet(){const amount=E('b');amount.append(giftMoney(career.get().coins,true));balanceLine.replaceChildren(E('span','',ownerGift()?'رصيدك · إهداء المدير مجاناً':'رصيدك'),amount);}
  wallet();
  function reset(it){
   selected=it;order=null;dialog.querySelector('.mg-stage-preview')?.remove();clearTimeout(giftSampleTimer);
   for(const b of grid.children)b.setAttribute('aria-pressed',String(b.dataset.pick===it.id));
   submit.textContent=ownerGift()?'مراجعة الإهداء · مجاناً':'مراجعة الإهداء · '+fmt(price(it))+' عملة';
   note.textContent='تقدر تكرر الإهداء حتى لو كانت الهدية في خزانة المستلم.';
   const d=giftStyle(it.id),copy=E('div','mg-featured-copy');
   featured.style.setProperty('--gift-color',it.color||'#f0c878');featured.dataset.tier=d.group;
   copy.append(E('small','mg-featured-tier',giftGroups[d.group]),E('strong','',it.name),E('span','',it.text),preview);
   featured.replaceChildren(art(it.id),copy);
  }
  const cards=[];
  for(const slug of ['rose','coffee','tissue','crown','royce','falcon','palace','veloce','oud','blush','emerald','frost','orbit']){
   const it=item('move-tribute-'+slug);if(!it||!window.BS_CAREER_CORE.forSale(it.id,career.now?.()||Date.now()))continue;
   const d=giftStyle(it.id),b=E('button','mg-gift-card');b.type='button';b.dataset.pick=it.id;b.dataset.tier=d.group;b.style.setProperty('--gift-color',it.color||'#f0c878');
   const value=E('small');value.append(ownerGift()?E('span','','مجاناً للمدير'):giftMoney(price(it)));b.append(art(it.id),E('b','',it.name),value);
   b.onclick=()=>reset(it);grid.append(b);cards.push({it,b,d});
  }
  function selectGroup(group){
   section=group;for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.group===group));
   for(const c of cards)c.b.hidden=c.d.group!==group;
   const first=cards.find(c=>c.d.group===group);
   if(first&&giftStyle(selected?.id)?.group!==group)reset(first.it);
  }
  for(const [g,label] of Object.entries(giftGroups)){
   if(!cards.some(c=>c.d.group===g))continue;
   const b=E('button','',label);b.type='button';b.dataset.group=g;b.onclick=()=>selectGroup(g);tabs.append(b);
  }
  if(cards.length)selectGroup(cards[0].d.group);else {note.textContent='لا توجد هدايا متاحة الآن.';submit.disabled=true;}
  preview.onclick=()=>{if(selected&&!busy)previewGiftStage(selected,dialog,list.find(p=>p.username===who.value)?.name||'صديق');};
  who.onchange=()=>{if(selected)reset(selected);};
  function working(value){
   busy=value;for(const b of dialog.querySelectorAll('button,select'))if(b!==close)b.disabled=value;
  }
  submit.onclick=async()=>{
   if(busy||!selected||auth!==S().sessionToken())return;
   // A long free preview must never overlap a real confirmed gift.
   dialog.querySelector('.mg-stage-preview')?.remove();clearTimeout(giftSampleTimer);
   working(true);
   try{
    if(!order){
     note.textContent='نتحقق من المستلم والرصيد…';
     const [{profile:p}]=await Promise.all([S().user(who.value),career.refresh()]);
     if(!dialog.open||auth!==S().sessionToken())return;
     if(!p||p.username!==who.value||!Number.isSafeInteger(p.createdAt))throw Error('unavailable');
     const cost=price(selected),balance=career.get().coins;wallet();
     const free=ownerGift();
     if(!free&&cost>balance){note.textContent='رصيدك '+balance+' عملة، ينقصك '+(cost-balance)+' عملة.';return;}
     const r=window.BS_BOARD_ROOM?.state;
     order={id:crypto.randomUUID(),to:p.username,born:p.createdAt,item:selected.id,price:cost,...(r?.status==='playing'&&Number.isSafeInteger(r.startedAt)?{room:{code:r.code,startedAt:r.startedAt}}:{})};
     note.textContent='تهدي «'+selected.name+'» إلى '+p.displayName+' ‏(@'+p.username+')؟ '+(free?'إهداء المدير بدون خصم.':'يتبقى لك '+(balance-cost)+' عملة.');
     submit.textContent=free?'تأكيد الإهداء المجاني':'تأكيد الإهداء بـ '+cost+' عملة';return;
    }
    const data=await career.sendGift(order);
    if(auth!==S().sessionToken())return;
    const fresh=data.walletUpdated?career.get():null;
    if(!dialog.open||auth!==S().sessionToken())return;
    const delivered=data.gift.state==='delivered',pending=data.gift.state==='pending';
    wallet();
    if(delivered||pending){recipientBox.hidden=grid.hidden=tabs.hidden=featured.hidden=true;}
    if(delivered){
     submit.hidden=true;note.textContent='وصلت «'+selected.name+'» إلى @'+order.to+(data.gift.adminFree?' · بدون خصم':'');
     if(!data.announced&&!giftSeen.has(data.gift.ref)){
      const r=window.BS_BOARD_ROOM?.state,rows=Array.isArray(r?.players)?r.players:Object.values(r?.players||{}),from=r?.me?.id,to=list.find(p=>p.username===order.to);
      presentGift({ref:data.gift.ref,item:selected.id,from,fromName:S()?.profile?.()?.displayName||rows.find(p=>p.id===from)?.name||'أنت',to:to?.id,toName:to?.name||order.to});
     }
    }else if(pending){
     note.textContent='قيد التأكيد، لا نخصم مرة ثانية. اضغط للتحقق من نفس الهدية.';
     submit.textContent='تحقّق من التسليم'; // same order ID, never a second purchase
    }else{
     recipientBox.hidden=grid.hidden=tabs.hidden=featured.hidden=false;
     const reason=data.gift.error==='already_owned'?'هذه القطعة عند اللاعب من قبل.':'تعذّر الإهداء لهذا اللاعب.';
     note.textContent=reason+(data.gift.charged===0?' لم يُخصم شيء.':' رجع المبلغ لرصيدك.');
     order=null;submit.textContent='مراجعة هدية أخرى';
    }
    if(fresh)note.textContent+=' · رصيدك '+fresh.coins.toLocaleString('en-US')+' عملة';
    else note.textContent+=' · سيُحدّث الرصيد عند عودة الاتصال.';
   }catch(err){
    note.textContent=({season_closed:'انتهى عرض الشهر.',already_owned:'الهدية عند اللاعب من قبل.',unavailable:'الإهداء غير متاح لهذا الحساب.',gift_limit:'انتظر شوي قبل الهدية التالية.',insufficient_coins:'رصيدك ما يكفي.',price_changed:'تغيّر السعر. افتح الهدايا من جديد.',room_unavailable:'تعذّر التحقق من الغرفة الحالية؛ لا يوجد خصم. أعد فتح الإهداء.'})[err.message]||'تعذّر التحقق. راجع سجل الهدايا أو أعد المحاولة بنفس الطلب.';
   }finally{working(false);}
  };
 }
 function onGift(n){
  if(n?.type==='gift')window.BS_CAREER?.refresh?.().catch(()=>{});
  if(n?.type!=='gift'||!n.item?.startsWith('move-tribute-')||doc.hidden||window.BS_AUDIO?.getSettings?.()?.effects===false)return;
  // The recipient gets the durable inbox notification too. In this room the
  // confirmed board event is preferred; display a private fallback only if it is absent.
  if(n.room&&currentRoomGift(n.room)){setTimeout(()=>{if(!giftSeen.has(n.id)&&currentRoomGift(n.room))presentGift({ref:n.id,item:n.item,fromName:n.from?.displayName,toName:S()?.profile?.()?.displayName||'أنت'});},1600);return;}
  show(n.item,'هدية من '+(n.from?.displayName||'صديق'),n.itemName);
 }
 function bindGifts(){S()?.events?.addEventListener('notification',evt=>onGift(evt.detail));}
 if(S())bindGifts();else doc.addEventListener('DOMContentLoaded',bindGifts,{once:true});
 window.addEventListener('bs-board-room',frame);
 window.addEventListener('bs-social-session',()=>{stopCourt();by('mjMatchGift')?.close();by('mjDuel')?.remove();by('mjFlight')?.remove();window.BS_PLAYER_CARD?.close?.();});
 if(window.BS_BOARD_ROOM)frame({detail:window.BS_BOARD_ROOM});
 window.BS_MAJLIS=Object.freeze({giftRoom,art,show,sound,decorate,frame,previewEntry,warm});
 window.dispatchEvent(new CustomEvent('mj-ready'));
})();
