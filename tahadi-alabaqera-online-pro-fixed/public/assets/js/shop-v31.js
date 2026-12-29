/* Tahdia 31.0.0 — the shop.
   Everything sold here changes how a game looks or how you react in a room,
   never the rules. Prices, ownership and checkout go through BS_CAREER, which
   the server checks again. The page keeps the hooks older tests and pages use
   (data-item, data-control, data-view, data-filter, the bag and preview dialogs). */
import {renderPetalBoard} from './board-petals-v29.js?v=33.11.6';
const $=id=>document.getElementById(id),core=window.BS_CAREER_CORE,api=()=>window.BS_CAREER;
const SVG_NS='http://www.w3.org/2000/svg';
const CATS=[
 ['stage','خلفيات اللعب','✦','خلفياتك المحفوظة.'],
 ['blockset','البلوكات','▦','تصاميم البلوكات المحفوظة.'],
 ['ludoset','أحجار لودو','👑','أحجارك في لودو: أربع قطع بتاج وجوهرة ونجمة وكرة، بلبس يميزك عن الباقين.'],
 ['frame','إطارات الصورة','🖼️','إطار حول صورتك في شريطك فوق، وفي ملفك، وفي بطاقتك داخل الألعاب.'],
 ['pawn','الأحجار','♟️','أحجار مجسّمة تتلوّن بلونك في الثعابين والسلالم، وتصير كرات زجاجية في الجاكارو.'],
 ['character','الشخصيات','🪖','شخصيات مجسّمة بخوذ وأقنعة تمشي بدل الأحجار في الثعابين والسلالم.'],
 ['dice','النرد','🎲','نرد ثلاثي الأبعاد يظهر في كل ألعاب النرد.'],
 ['table','الطاولات','🪵','طاولتك في البلوت: الإطار والسطح والزخرفة.'],
 ['jboard','لوحات الجاكارو','🎯','لوحة الجاكارو نفسها بممشاها وأرقامها، بلبس ثاني: ذهب، زمرد، رخام، كربون، قصر، مجلس.'],
 ['board','ألواح السلالم','🪜','لوح الثعابين والسلالم بخاناته وإطاره وسلالمه.'],
 ['deck','ورق البلوت','🃏','ورق اللعب على طاولة البلوت: الوجه والظهر في يدك وعلى الطاولة.'],
 ['snake','الثعابين','🐍','إطلالتك في حلبة الثعبان أمام بقية اللاعبين.'],
 ['emote','إيموجي','😎','إيموجي متحرك تطلقه داخل الغرف، ويظهر لكل اللاعبين.'],
 ['phrase','عبارات','💬','عبارات جاهزة تظهر باسمك في فقاعة داخل الغرفة.'],
 ['move','حركات','🎆','اختر لاعبًا وقدّم له القهوة أو توّجه أو جرّب رميات النعال.'],
 ['trail','آثار الحركة','✨','أثر يرافق حجرك وهو يمشي على اللوحة.'],
 ['striker','دوافع الكيرم','🎯','الدافع اللي تضرب فيه على طاولة الكيرم.'],
 ['cue','عصي البلياردو','🎱','عصاك على طاولة البلياردو.'],
 ['entry','دخول ملكي','♛','مؤثر باسمك في بداية مباريات الطاولة الأونلاين.'],
 ['victory','احتفالات الفوز','🏆','الاحتفال الذي يظهر عند فوزك.'],
 ['title','الألقاب','🎖️','لقب يظهر بجانب اسمك وفي شاشة الفوز.']
];
const TYPE_LABEL=Object.fromEntries(CATS.map(([id,label])=>[id,label]));
TYPE_LABEL.faces='الفيسات';
TYPE_LABEL.sandals='النعال';
TYPE_LABEL.banter='جديد الطاولة';
const isSandal=it=>Boolean(it.sandal);
const shelves={faces:it=>isFace(it),sandals:isSandal,banter:it=>it.drop==='banter'};
const isFace=it=>it.type==='emote'&&Boolean(it.face);
const isSpecial=it=>isFace(it)||Boolean(it.seal);
function sticker(it){
 const rx=window.BS_REACTIONS;
 return isSandal(it)?rx?.moveArt?.(it):isFace(it)?rx?.faceArt?.(it):rx?.sealArt?.(it);
}
function playSticker(it,stage){
 const rx=window.BS_REACTIONS;
 if(isSandal(it))rx?.playTableMove?.(it,stage.querySelector('.rx-majlis-icon'));
 else if(isFace(it))rx?.previewFace?.(it.id,stage.querySelector('.rx-face'));
 else rx?.previewSeal?.(it.id,stage.querySelector('.seal-art'));
}
const TIER={common:'عادي',rare:'نادر',epic:'ملحمي',legendary:'أسطوري',exclusive:'حصري'};
const REACTION=new Set(core.REACTION_TYPES||['emote','phrase','move']);
const SLOTS=['entry','ludoset','blockset','frame','pawn','dice','table','jboard','board','character','deck','snake','striker','cue','trail','victory','title','stage'];
const TABLE_MATERIAL={'table-club':'club','table-gallery':'ivory','table-nocturne':'carbon','table-botanic':'jade','table-royal':'royal','table-walnut':'walnut','table-cyber':'reactor','table-majlis':'majlis'};
const BOARD_LOOK={'board-forest':{cell:'#18323e',alt:'#213f4a',num:'#e0edf0',frame:'#1b303e',dark:'#0c1d28',hi:'#45606c',snake:'#52f1c5',ladder:'#8fe2ef'},'board-lava':{cell:'#1d1513',alt:'#261b17',num:'#ffb27a',frame:'#24140d',dark:'#0b0604',hi:'#ff7a2e',snake:'#ff2d55',ladder:'#ff8a3d'},'board-galaxy':{cell:'#141238',alt:'#1a1745',num:'#d6ceff',frame:'#2f2868',dark:'#0c0a22',hi:'#a59cec',snake:'#ff4fa3',ladder:'#cdc4ff'},'board-royal':{cell:'#fbf8f1',alt:'#efe6d2',num:'#8a6a2f',frame:'#c8a159',dark:'#7c5a1c',hi:'#fff0c4',snake:'#8b5cf6'},'board-cyber':{cell:'#13283c',alt:'#0f2131',num:'#7fe7ff',frame:'#0e3550',dark:'#061a28',hi:'#3fd0f5',snake:'#34e0ff'}};
const DIE_ONE={'dice-obsidian':'#ebc677','dice-crystal':'#d6fff1','dice-smoke':'#ffdf9d','dice-nebula':'#ffdf9d'};
const TRY={entry:['/ludo','العب لودو'],ludoset:['/ludo','جرّبها في لودو'],frame:['/','شوفه في شريطك فوق'],striker:['/carrom','جرّبه في الكيرم'],cue:['/billiards','جرّبها في البلياردو'],stage:['/focus','جرّب هويتك في ساحة التركيز'],deck:['/baloot','جرّبه في البلوت'],pawn:['/snakes','جرّبها في الثعابين والسلالم'],character:['/snakes','جرّبها في الثعابين والسلالم'],dice:['/dice','افتح تحدي النرد'],table:['/jackaroo','جرّبها في الجاكارو'],board:['/snakes','افتح الثعابين والسلالم'],snake:['/serpent','افتح حلبة الثعبان'],emote:['/snakes','استخدمه في غرفة لعب'],phrase:['/snakes','استخدمها في غرفة لعب'],move:['/snakes','أطلقها في غرفة لعب'],trail:['/snakes','جرّبه في الثعابين والسلالم'],victory:['/snakes','العب واربح'],title:['/social','ملفك الشخصي']};
let rarity='',searchTimer=null;
let missionKind='daily',budgetOnly=false,unownedOnly=false,likedOnly=false;
const indexed = new Map(core.CATALOG.map(item=>[item.id,item]));
// Static previews baked from our real die shader. The studio and games still use the live renderer.
const boardTiles=['jboard-neon','jboard-gold','jboard-emerald','jboard-marble','jboard-carbon','jboard-royal','jboard-majlis'];
const stillDice=["dice-dragon","dice-cosmos","dice-corona","dice-burgundy","dice-glacier","dice-sandstone","dice-sapphire","dice-malachite","dice-pomegranate","dice-pearl","dice-dune","dice-eclipse","dice-tide","dice-sakura","dice-forge","dice-astral","dice-arabesque","dice-wind","dice-fire","dice-water","dice-thunder","dice-earth","dice-shadow","dice-light","dice-ivory","dice-studio","dice-porcelain","dice-midnight","dice-copper","dice-aurora","dice-gold","dice-nebula","dice-ruby","dice-smoke","dice-oxblood","dice-milled","dice-crystal","dice-obsidian"];
const onShelf = new Set(core.STOREFRONT||core.COLLECTION.map(item=>item.id));
let heroParts=null,view='shop',filter='all',query='',sort='featured',pending=false,previewId=null,previewCleanup=()=>{},bag=[],favorites=[],accountKey='',checkout=null,observer=null,clock=null,artSequence=0;

/* ---------- small helpers ---------- */
const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined&&text!==null)el.textContent=String(text);return el;};
const svgNode=(tag,attrs={},text)=>{const el=document.createElementNS(SVG_NS,tag);for(const[k,v]of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==undefined)el.textContent=String(text);return el;};
const profile=()=>api()?.get?.()||core.normalize({}),now=()=>api()?.now?.()||Date.now(),cost=item=>core.itemPrice(item.id,now());
const tidy=value=>String(value||'').normalize('NFKD').replace(/[ً-ٟـ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').toLowerCase();
const key=()=>{try{return api()?.account?.()||'guest'}catch{return 'guest'}};
const fmt=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');
const reduced=()=>{try{return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true}catch{return false}};
function tier(item){if(item.source)return 'exclusive';if(item.tier)return item.tier;const p=item.basePrice??item.price;return p>=9000?'legendary':p>=300?'epic':p>=150?'rare':'common';}
function coin(){const i=make('i','sx-coin');i.setAttribute('aria-hidden','true');return i;}
function subtitle(item){if(item.subtitle)return item.subtitle;if(item.type==='phrase')return item.text;const d=String(item.description||'');return d.split(/[.،]/)[0].slice(0,60);}
function locked(item){return Boolean(item.source)&&item.source!=='owner'||!availableNow(item);}
function lockText(item){if(!availableNow(item))return 'الشهر القادم';return item.source==='achievement'?'يُفتح بإنجاز 50 جولة':item.source==='journey'?'يُفتح بـ '+item.unlockStars+' نجمة في رحلة النجوم':'حصري';}
function catalogue(p=profile()){
 const owned=new Set(p.owned);
 if(view==='inventory')return [...owned].map(id=>indexed.get(id)).filter(Boolean);
 return [...onShelf].map(id=>indexed.get(id)).filter(item=>item&&!item.retired&&(item.source!=='owner'||owned.has(item.id)));
}
function readList(name){try{const owned=new Set(profile().owned),rows=JSON.parse(localStorage.getItem('atelier30:'+name+':'+key())||'[]');return Array.isArray(rows)?[...new Set(rows)].filter(id=>{
 const item=indexed.get(id);
 if(!item)return false;
 if(name==='bag')return onShelf.has(id)&&!item.source&&!item.retired;
 return owned.has(id)||(onShelf.has(id)&&!item.retired&&item.source!=='owner');
 }).slice(0,name==='bag'?12:core.CATALOG.length):[];}catch{return [];}}
function saveLists(){try{localStorage.setItem('atelier30:bag:'+key(),JSON.stringify(bag));localStorage.setItem('atelier30:favorites:'+key(),JSON.stringify(favorites));}catch{message('تعذّر حفظ السلة على هذا الجهاز؛ تستطيع الشراء مباشرة.');}}
let noticeTimer;
function dismissNotice(){
 clearTimeout(noticeTimer);
 const notice=$('shopMessage');
 notice.classList.remove('show');
 notice.replaceChildren();
}
function message(text,error=false){
 dismissNotice();
 const notice=$('shopMessage');
 if(text){
  const close=make('button','sx-dismiss-notice');
  close.type='button';close.setAttribute('aria-label','إغلاق التنبيه');close.onclick=dismissNotice;
  notice.dataset.error=String(error);
  notice.append(make('span',null,text),close);notice.classList.add('show');
  // Keep errors until read. An earlier success must never clear a newer notice.
  if(!error)noticeTimer=setTimeout(dismissNotice,4000);
 }
 if($('bagDialog').open)$('bagMessage').textContent=text;
 if($('previewDialog').open)$('previewMessage').textContent=text;
}

/* ---------- art ---------- */
function svgGradient(defs,id,stops,x2=0,y2=1){const g=svgNode('linearGradient',{id,x1:0,y1:0,x2,y2});stops.forEach(([o,c,a])=>g.append(svgNode('stop',{offset:o,'stop-color':c,'stop-opacity':a??1})));defs.append(g);return 'url(#'+id+')';}
// each stone is shown in the player colour that suits its material best
const SHOWCASE={'pawn-classic':0,'pawn-atlas':1,'pawn-rook':2,'pawn-onyx':3,'pawn-orbit':5,'pawn-lance':1,'pawn-lotus':0,'pawn-monolith':3,'pawn-prism':4,'pawn-jade':3,'pawn-amethyst':4,'pawn-gold':2,'pawn-crown':4,'pawn-orb':1};
function pawnColor(item){const list=window.BS_PIECES?.COLORS||['#e0474c','#2f86e8','#f0b429','#22a565','#8b5cf6','#f2711c'];const fixed=SHOWCASE[item.id];if(fixed!==undefined)return list[fixed%list.length];const index=catalogue().filter(i=>i.type==='pawn').findIndex(i=>i.id===item.id);return list[(index<0?1:index)%list.length];}
// 31.1.0: the shop shows each board exactly as it plays — a picture of the real
// board with its tiles, ladders and arena snakes. The drawing below stays as a fallback.
// 32.0.0: the five boards on sale have new pictures; retired ones keep theirs.
const BOARD_PHOTOS={'board-royal':'board-v32-royal','board-cyber':'board-v32-cyber','board-lava':'board-v32-lava','board-galaxy':'board-v32-galaxy','board-ocean':'board-v311-ocean','board-sand':'board-v311-sand','board-twilight':'board-v311-twilight'};
function miniBoard(stage,item){
 if(!BOARD_PHOTOS[item.id])return vectorBoard(stage,item);
 const img=make('img','sx-board-photo');img.alt='';img.loading='lazy';img.decoding='async';img.src='/assets/previews/'+BOARD_PHOTOS[item.id]+'.webp';
 img.addEventListener('error',()=>{img.remove();vectorBoard(stage,item);},{once:true});
 stage.append(img);
}
function vectorBoard(stage,item){
 const look=BOARD_LOOK[item.id]||BOARD_LOOK['board-forest'],prefix='sxb'+(++artSequence),svg=svgNode('svg',{viewBox:'0 0 120 120','aria-hidden':'true',focusable:'false',class:'sx-board-art'}),defs=svgNode('defs');svg.append(defs);
 const frame=svgGradient(defs,prefix+'f',[[0,look.hi],[.25,look.frame],[1,look.dark]],1,1);
 svg.append(svgNode('rect',{x:4,y:4,width:112,height:112,rx:12,fill:frame}));
 for(let r=0;r<5;r++)for(let c=0;c<5;c++){const x=12+c*19.2,y=12+r*19.2,n=(4-r)*5+((4-r)%2?5-c:c+1);svg.append(svgNode('rect',{x,y,width:19.2,height:19.2,fill:(r+c)%2?look.alt:look.cell}));svg.append(svgNode('text',{x:x+2.2,y:y+6.4,'font-size':5.4,'font-weight':800,'font-family':'Tajawal,sans-serif',fill:look.num},n));}
 const ladder=svgNode('g',{stroke:look.ladder||'#b07a45','stroke-width':2.2,'stroke-linecap':'round'});ladder.append(svgNode('path',{d:'M30 100 62 38M40 104 72 42'}));for(let i=1;i<6;i++){const t=i/6;ladder.append(svgNode('path',{d:`M${30+32*t} ${100-62*t}L${40+32*t} ${104-62*t}`,'stroke-width':1.6}));}svg.append(ladder);
 svg.append(svgNode('path',{d:'M92 30C78 40 98 54 84 66S70 86 86 98',fill:'none',stroke:look.snake,'stroke-width':5.2,'stroke-linecap':'round'}));
 svg.append(svgNode('ellipse',{cx:92,cy:28,rx:5.4,ry:4.4,fill:look.snake}));svg.append(svgNode('circle',{cx:90,cy:27,r:1,fill:'#fff'}));
 stage.append(svg);
}
function trailArt(stage,item,live){
 const svg=svgNode('svg',{viewBox:'0 0 240 170','aria-hidden':'true',focusable:'false'}),ink=core.COSMETIC_STYLES[item.id]?.['--trail-color']||item.color,design=item.design||'line';
 svg.append(svgNode('path',{d:'M25 132C80 145 145 13 218 45',fill:'none',stroke:'#ffffff22','stroke-width':1}));
 const count=design==='echo'?12:design==='ripple'?14:20;
 for(let i=0;i<count;i++){const t=i/(count-1),x=28+t*185,y=123-84*t+Math.sin(t*Math.PI*2)*17,attrs=design==='echo'?{x:x-4,y:y-4,width:8,height:8,rx:1.5}:{cx:x,cy:y,r:design==='ripple'?3+6*t:design==='meteor'?1+4*t:1.4+3*t};svg.append(svgNode(design==='echo'?'rect':'circle',{...attrs,fill:design==='ripple'?'none':ink,stroke:ink,'stroke-width':design==='ripple'?1.4:.6,opacity:.12+t*.85}));}
 svg.append(svgNode('circle',{cx:214,cy:40,r:10,fill:'#fff6e0',stroke:ink,'stroke-width':2.4}));
 stage.append(svg);
 if(live&&!reduced()&&svg.animate){const a=svg.animate([{opacity:.45},{opacity:1},{opacity:.45}],{duration:1800,iterations:Infinity});stage.cleanups.push(()=>a.cancel());}
}
function victoryArt(stage,item,live){
 const svg=svgNode('svg',{viewBox:'0 0 240 170','aria-hidden':'true',focusable:'false',class:'sx-victory-art'}),c=item.color,design=item.design||(item.id==='victory-royal'?'royal':item.id==='victory-aurora'?'aurora':'studio');
 if(design==='orbit')for(const angle of [-35,35,90])svg.append(svgNode('ellipse',{cx:120,cy:85,rx:62,ry:22,fill:'none',stroke:c,'stroke-width':2,transform:'rotate('+angle+' 120 85)'}));
 else if(design==='bloom')for(let i=0;i<10;i++)svg.append(svgNode('ellipse',{cx:120,cy:56,rx:10,ry:27,fill:c,opacity:.6,transform:'rotate('+i*36+' 120 85)'}));
 else if(design==='aurora'){for(let i=0;i<5;i++)svg.append(svgNode('path',{d:`M${20+i*8} ${130-i*6}C80 ${40+i*10} 160 ${150-i*12} ${222-i*6} ${50+i*8}`,fill:'none',stroke:i%2?'#94d9ff':'#b9a2f2','stroke-width':4-i*.5,opacity:.75,'stroke-linecap':'round'}));}
 else{const n=design==='nova'?18:design==='royal'?12:10;for(let i=0;i<n;i++){const a=i*Math.PI*2/n,r=i%2?50:62;svg.append(svgNode('path',{d:`M${120+Math.cos(a)*30} ${85+Math.sin(a)*30}L${120+Math.cos(a)*r} ${85+Math.sin(a)*r}`,stroke:c,'stroke-width':i%2?2:3.4,'stroke-linecap':'round'}));}}
 if(design==='royal')svg.append(svgNode('path',{d:'M100 96 96 70 110 82 120 64 130 82 144 70 140 96Z',fill:'#f4d88e',stroke:'#a8741c','stroke-width':1.5}));
 else svg.append(svgNode('circle',{cx:120,cy:85,r:16,fill:'#fff6dc',stroke:c,'stroke-width':2}),svgNode('path',{d:'m112 85 6 6 11-12',fill:'none',stroke:'#2b3b3a','stroke-width':2.6,'stroke-linecap':'round'}));
 const colors=['#ff5d8f','#ffd166','#5dd6ff','#7ee081','#b28dff'];for(let i=0;i<14;i++){const x=24+((i*53)%196),y=18+((i*37)%40);svg.append(svgNode('rect',{x,y,width:5,height:3,rx:1,fill:colors[i%5],transform:`rotate(${i*29} ${x} ${y})`,class:'sx-confetti'}));}
 stage.append(svg);
 if(live&&!reduced()&&svg.animate){const a=svg.animate([{transform:'scale(.92)',opacity:.7},{transform:'scale(1.04)',opacity:1},{transform:'scale(.92)',opacity:.7}],{duration:2200,iterations:Infinity});stage.cleanups.push(()=>a.cancel());}
}
// a fan of three cards from the deck: an ace, a court card and the back
function deckArt(stage,item,live){
 const cards=window.BS_CARDS;if(!cards)return titleArt(stage,item);
 const fan=make('div','sx-deck-fan');
 for(const [card,i] of [['back',0],['KH',1],['AS',2]]){const img=make('img','sx-deck-card');img.alt='';img.decoding='async';img.src=cards.url(card,item.id);img.style.setProperty('--i',String(i));fan.append(img);}
 stage.append(fan);
 if(live&&!reduced()&&fan.animate){const a=fan.animate([{transform:'translateY(0)'},{transform:'translateY(-4px)'},{transform:'translateY(0)'}],{duration:2600,iterations:Infinity,easing:'ease-in-out'});stage.cleanups.push(()=>a.cancel());}
}
function titleArt(stage,item){const plate=make('div','sx-title-plate');plate.style.setProperty('--title-color',item.color);plate.append(make('i',null,'✦'),make('b',null,item.name),make('i',null,'✦'));stage.append(plate);}
// 33.4.0: a table is first of all a Baloot table; its Jackaroo and Zahra boards are a tap away
function balootArt(stage,item,live){
 const tables=window.BS_BALOOT_TABLES,box=make('div','sx-baloot-table'),table=tables.felt(tables.themeOf(item.id),{seats:live,cards:true});
 table.style.transformOrigin='50% 50%';box.append(table);stage.append(box);stage.dataset.boardGame='baloot';
 const fit=()=>{if(box.isConnected===false)return;const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;table.style.transform='translate(-50%,-50%) scale('+Math.min(w/300,h/400).toFixed(3)+')';};
 if(live)fit();requestAnimationFrame(fit);
 if(typeof ResizeObserver==='function'){const watch=new ResizeObserver(fit);watch.observe(box);stage.cleanups.push(()=>watch.disconnect());}
}
export function mountCollectible(target,item,{live=false,playerColor,boardGame,seats=4}={}){
 const stage=make('div','atelier-preview sx-art sx-art-'+item.type+(live?' is-live':''));stage.dataset.collectible=item.id;stage.cleanups=[];target.append(stage);
 if(item.type==='table'&&(boardGame||'baloot')==='baloot'&&window.BS_BALOOT_TABLES){
  balootArt(stage,item,live);
 }else if(item.type==='table'){
  // the tables dress the Zahra board; Jackaroo has boards of its own (jboard)
  boardGame='zahra';
  const state={turn:0,players:Array.from({length:seats},(_,i)=>({name:['أنت','سارة','محمد','ريم','خالد','نور'][i],tokens:[i===0?3:-1,i===1?9:-1,-1,-1],marbles:[i===0?3:-1,i===1?9:-1,-1,-1]}))};
  renderPetalBoard(stage,state,{game:boardGame,material:TABLE_MATERIAL[item.id]||item.design||'walnut',preview:true,active:-1});
 }else if(item.type==='jboard'&&!live&&target.dataset.art&&!target.classList.contains('sx-slot-art')&&boardTiles.includes(item.id)){
  const pos=boardTiles.indexOf(item.id),tile=make('span','board-tile');
  tile.style.backgroundPosition=(pos%4)*100/3+'% '+(pos>3?100:0)+'%';stage.append(tile);
 }else if(item.type==='jboard'){
  // 33.7.0: a Jackaroo board: the board of the picture in this dress, a few marbles on the way
  const state={turn:-1,arm:19,home:'fill',discard:['5D','8S','JH'],players:['أنت','سارة','محمد','ريم'].map((name,i)=>({name,marbles:[[0,9,-1,-1],[-1,22,-1,-1],[4,-1,-1,-1],[-1,-1,-1,13]][i]}))};
  renderPetalBoard(stage,state,{game:'jackaroo',look:item.design||'neon',preview:true,active:-1,viewer:0});
 }else if(item.type==='dice'){
  stage.dataset.diceSkin=item.id;for(const [name,value]of Object.entries(core.COSMETIC_STYLES[item.id]||{}))stage.style.setProperty(name,value);
  if(DIE_ONE[item.id])stage.style.setProperty('--die-one',DIE_ONE[item.id]);
  const frame=stillDice.indexOf(item.id);
  if(!live&&frame!==-1){
   const still=make('span','vault-die');still.setAttribute('aria-hidden','true');
   still.style.backgroundPosition=(frame%6)*20+'% '+(Math.floor(frame/6)*100/6)+'%';
   stage.append(still);stage.dispose=()=>{};return stage;
  }
  const die=make('div','die');die.dataset.diceSkin=item.id;stage.append(die);window.BS_DICE?.mount?.(die);window.BS_DICE?.set?.(die,item.jewel!=null||item.id==='dice-sapphire'?1:item.id==='dice-burgundy'?3:5);
  const session=live&&typeof AbortController==='function'?new AbortController():null;
  if(live)window.BS_AUDIO?.primeDie?.(item.id,true);
  stage.roll=value=>window.BS_DICE?.roll?.(die,value??window.BS_DICE.random(),{preview:true,signal:session?.signal});
  stage.cleanups.push(()=>{session?.abort();window.BS_DICE?.release?.(die);});
 }else if(item.type==='pawn'&&item.id==='pawn-character'){
  // 33.0.0: «شخصيتي» shows the hero you equipped, the one that walks the board
  const id=api()?.get?.()?.equipped?.character||'character-fox';
  if(window.BS_CHARACTERS){const actor=window.BS_CHARACTERS.actor(id,{pose:live?'walk':'idle',posterOnly:!live});stage.append(actor);stage.cleanups.push(()=>window.BS_CHARACTERS.dispose(actor));}
  else {const img=make('img','sx-character-art');img.src=(core.pieceArt||core.heroArt)?.(id);img.alt='';stage.append(img);}
 }else if(item.type==='pawn'){
  const svg=window.BS_PIECES?.icon?.(document,{design:window.BS_PIECES.designFor(item.id),item:item.id,color:playerColor||pawnColor(item),className:'sx-pawn-art',label:'',size:'l'});if(svg)stage.append(svg);
 }else if(item.type==='character'){
  if(window.BS_CHARACTERS){const actor=window.BS_CHARACTERS.actor(item.id,{pose:live?'entry':'idle',posterOnly:!live});stage.append(actor);stage.cleanups.push(()=>window.BS_CHARACTERS.dispose(actor));}
  else {const img=make('img','sx-character-art');img.src='/assets/heroes/'+(item.asset||'desert')+'.webp';img.alt='';img.loading='lazy';stage.append(img);}
 }else if(item.type==='deck'){deckArt(stage,item,live);
 }else if(item.type==='snake'){
  const img=make('img','sx-snake-art'+(item.id==='snake-sovereign'?' is-hero':''));img.src=item.id==='snake-sovereign'?'/assets/brand/sovereign-hero.webp':'/assets/previews/'+item.id+'.webp';img.alt='';img.loading='lazy';img.decoding='async';stage.append(img);
 }else if(item.type==='frame'){
  // 33.9.10: your own picture in this frame
  const P=window.BS_PROFILE_PRO,me=window.BS_SOCIAL?.profile?.()||{},name=api()?.get?.()?.name||me.displayName||'أنت';
  const pic=P?P.avatar({username:me.username||'',photo:me.photo||null,name},'bs-avatar sx-frame-pic'):make('span','bs-avatar sx-frame-pic',String(name).slice(0,1));
  pic.classList.add('bs-frame','bs-frame-'+(item.design||'none'));stage.append(pic);
  window.BS_LEGEND_FRAMES?.decorateAvatar(pic,item.id);
  if(item.collection==='legend-frames-33-11-5'){const label=make('b','legend-nameplate',name);window.BS_LEGEND_FRAMES?.decorateName(label,item.id);stage.append(label);}
 }else if(item.type==='ludoset'){
  // 33.17.0: the four pieces of the set, drawn by the Ludo board itself
  stage.classList.add('sx-ludoset-stage');import('./ludo/board.js?v=33.29.0').then(m=>{if(stage.isConnected!==false)stage.append(m.ludoPiecesPreview(item.design||'royal'))}).catch(()=>{});
 }else if(item.type==='blockset'){
  const wrap=make('div','sx-blocks-art bk-skin-'+(item.design||'jewel')),grid=make('div','bk-piece');grid.style.setProperty('--rows','3');grid.style.setProperty('--cols','4');grid.style.setProperty('--cell','26px');
  for(const [r,c,col] of [[1,1,'#ef3b45'],[2,1,'#ef3b45'],[2,2,'#ef3b45'],[1,3,'#2f74ff'],[1,4,'#2f74ff'],[2,3,'#2f74ff'],[2,4,'#2f74ff'],[3,1,'#ffc21a'],[3,2,'#22b04b'],[3,3,'#22b04b'],[3,4,'#9b4dff']]){const b=make('i');b.style.gridRow=String(r);b.style.gridColumn=String(c);b.style.setProperty('--c',col);grid.append(b);}
  wrap.append(grid);stage.append(wrap);
 }else if(item.type==='striker'||item.type==='cue'){
  const L=window.BS_LOOKS,cv=document.createElement('canvas');cv.className='sx-look-art sx-look-'+item.type;cv.width=320;cv.height=item.type==='cue'?120:320;stage.append(cv);
  const c=cv.getContext?.('2d');
  if(c&&L&&item.type==='striker')L.drawStriker(c,160,152,118,item.id);
  else if(c&&L)L.drawCue(c,18,302,60,26,item.id);
 }else if(item.type==='board'){miniBoard(stage,item);
 }else if(item.type==='stage'){stage.style.background='radial-gradient(ellipse at top,'+item.color+'44,transparent 70%),#0d1b26';stage.append(make('span','sx-stage-symbol','✦'),make('b','sx-stage-label',item.name));
 }else if(item.type==='emote'){const g=make('span','sx-glyph fx-'+(item.fx||'pop'),item.glyph);stage.append(sticker(item)||window.BS_REACTION_ART?.make?.(item)||g);
 }else if(item.type==='phrase'){const b=make('div','sx-bubble tier-'+tier(item));b.append(make('span',null,item.text||item.name));stage.append(b);
 }else if((item.type==='entry'||item.fx?.startsWith('tribute-'))&&window.BS_MAJLIS){
  stage.append(window.BS_MAJLIS.art(item.id,live));
 }else if(item.majlis&&window.BS_REACTIONS?.moveArt){
  const icon=window.BS_REACTIONS.moveArt(item);
  if(live&&item.sandal){
   const parcel=make('span','sandal-stage');
   parcel.append(icon);stage.append(parcel);
  }else{
   stage.append(icon);
   if(live)window.BS_REACTIONS.playTableMove(item,icon,false);
  }
 }else if(item.type==='move'&&item.fx?.startsWith('desk-')&&window.BS_REACTIONS?.deskIcon){
  stage.append(window.BS_REACTIONS.deskIcon(item));
 }else if(item.type==='move'){stage.dataset.fx=item.fx;const scene=make('div','sx-scene');for(let i=0;i<9;i++){const d=make('i');d.style.setProperty('--i',String(i));scene.append(d);}const performer=window.BS_REACTION_ART?.make?.(item);if(performer)stage.append(performer);else stage.append(scene,make('span','sx-glyph',item.glyph));
 }else if(item.type==='trail')trailArt(stage,item,live);
 else if(item.type==='victory')victoryArt(stage,item,live);
 else titleArt(stage,item);
 stage.dispose=()=>{for(const cleanup of stage.cleanups)try{cleanup()}catch{}};
 return stage;
}
/* Spread expensive SVG mounts across frames. Cancel work as soon as a shelf leaves view. */
const artQueue=new Set();
let artFrame=0;
function drawShelf(){
 artFrame=0;
 const deadline=performance.now()+4;
 for(const slot of artQueue){
  artQueue.delete(slot);observer.unobserve(slot);
  const item=indexed.get(slot.dataset.art);
  if(item&&slot.isConnected&&!slot.firstChild)mountCollectible(slot,item);
  if(performance.now()>=deadline)break;
 }
 if(artQueue.size)artFrame=requestAnimationFrame(drawShelf);
}
function lazyArt(slot,item){
 if(typeof IntersectionObserver!=='function'){mountCollectible(slot,item);return;}
 observer??=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting&&target.isConnected)artQueue.add(target);
   else artQueue.delete(target);
  }
  if(artQueue.size&&!artFrame)artFrame=requestAnimationFrame(drawShelf);
 },{rootMargin:'235px 0px'});
 slot.dataset.art=item.id;observer.observe(slot);
}

/* Show the account, price and actual post-purchase balance before spending. */
function confirmSpend(label, price, action, ids=[]) {
 if(pending||$('priceDialog').open)return;
 const account=key(),p=profile(),dialog=$('priceDialog');
 if(!price)return action();
 $('priceItem').textContent=label;
 const list=$('pricePieces');
 list.replaceChildren();
 for(const id of ids){
  const item=indexed.get(id);
  const row=make('div','price-row');
  row.append(make('span',null,item.name),make('small',null,p.owned.includes(id)?'مملوكة · بلا تكلفة':'ضمن الباقة'));
  list.append(row);
 }
 dialog.dataset.balance=String(p.coins);dialog.dataset.gems=String(p.gems);
 $('priceBalance').textContent='رصيدك '+fmt(p.coins)+' عملة · بعد الشراء '+fmt(p.coins-price)+' عملة';
 const button=$('confirmPrice');
 button.textContent='تأكيد · '+fmt(price)+' عملة';
 button.disabled=price>p.coins;
 button.onclick=()=>{
  if(!dialog.open||pending)return;
  dialog.close();
  if(key()!==account)return message('تغيّر الحساب. راجع القطعة من جديد.',true);
  if(profile().coins!==p.coins||profile().gems!==p.gems)return message('تغيّر رصيدك. راجع المبلغ من جديد.',true);
  return action();
 };
 dialog.showModal();
}
$('cancelPrice').onclick=$('backPrice').onclick=()=>$('priceDialog').close();
$('priceDialog').addEventListener('close',()=>{$('confirmPrice').onclick=null;});

/* ---------- actions ---------- */
// 33.57.0: collected coins fly into the wallet, which then counts up to the new balance
function flyCoins(from,count){import('/assets/js/win-fx-v33-57.js?v=33.57.0').then(fx=>fx.coins(from,$('walletButton'),{count})).catch(()=>{});}
async function operate(work,success){
 if(pending)return false;
 const owner=key();
 pending=true;render();
 try{
  await work();
  if(key()!==owner)return false;
  message(success);window.BS_AUDIO?.play?.('reward',{volume:.4});return true;
 }catch(error){
  if(key()!==owner)return false;
  const errors={season_closed:'انتهى عرض الشهر. حدّث المتجر.',insufficient_coins:'رصيدك لا يكفي. افتح المكافآت واجمع العملات من اللعب.',insufficient_gems:'ما عندك جواهر كفاية.',price_changed:'تغيّر السعر؛ راجعه قبل التأكيد.',unauthorized:'انتهت جلسة الحساب. سجّل الدخول مرة أخرى.',account_changed:'تغيّر الحساب؛ راجع مقتنيات الحساب الحالي.',checkout_conflict:'تغيّرت السلة؛ راجعها قبل الشراء.',item_not_owned:'هذه القطعة غير مملوكة.',item_locked:'هذه القطعة تُفتح بإنجاز ولا تُشترى.',item_retired:'هذه القطعة لم تعد تُباع.'};
  let status=errors[error.message]||'لم تكتمل العملية. أعد المحاولة بعد التحقق من الاتصال.';
  if(error.message==='price_changed'||error.message==='checkout_conflict')checkout=null;
  if(owner!=='guest'&&['price_changed','insufficient_coins','checkout_conflict'].includes(error.message)&&typeof api()?.refresh==='function'){
   if(error.message!=='checkout_conflict')checkout=null;
   message('جاري تحديث السعر والرصيد…');
   try{await api().refresh();}
   catch{status='تعذّر تحديث السعر والرصيد. تحقّق من الاتصال وأعد المحاولة.';}
  }
  if(key()===owner)message(status,true);
  return false;
 }finally{pending=false;render();}
}
function buy(item,quotedPrice=cost(item),reviewed=false){
 const owned=profile().owned.includes(item.id);
 if(owned&&REACTION.has(item.type))return Promise.resolve();
 // 33.31.0: a new item gets its moment: it opens big on the screen with light, sparks and a sound
 if(!owned){
  if(locked(item))return message(lockText(item),true);
  const purchase=()=>operate(()=>api().purchase(item.id,{expectedPrice:quotedPrice}),REACTION.has(item.type)?'أصبح «'+item.name+'» في حسابك. تجده في زر التفاعل داخل الغرف.':'تم تجهيز '+item.name+' داخل ألعابك.').then(()=>{if(profile().owned.includes(item.id))unbox(item);});
  return reviewed?purchase():confirmSpend(item.name,quotedPrice,purchase);
 }
 return operate(()=>owned?api().equip(item.id):api().purchase(item.id,{expectedPrice:quotedPrice}),REACTION.has(item.type)?'أصبح «'+item.name+'» في حسابك. تجده في زر التفاعل داخل الغرف.':'تم تجهيز '+item.name+' داخل ألعابك.');
}
function unbox(item){
 document.querySelector('.sx-unbox')?.remove();
 const t=tier(item),veil=make('dialog','sx-unbox tier-'+t);veil.setAttribute('role','dialog');veil.setAttribute('aria-label','صار لك '+item.name);
 const card=make('div','sx-unbox-card'),rays=make('i','sx-unbox-rays'),slot=make('div','sx-unbox-art');rays.setAttribute('aria-hidden','true');
 let mounted;try{mounted=mountCollectible(slot,item);}catch{}
 veil.addEventListener('close',()=>mounted?.dispose?.(),{once:true});
 const ok=make('button','sx-unbox-ok','متابعة');ok.type='button';
 card.append(rays,make('span','sx-unbox-kicker','انضمّت إلى خزانتك'),slot,make('b','sx-unbox-name',item.name),make('span','sx-unbox-tier',TIER[t]+' · '+(TYPE_LABEL[item.type]||'')),ok);
 veil.style.cssText='border:0;margin:0;max-width:none;max-height:none;width:100%;height:100%;box-sizing:border-box;color:white;';
 veil.append(card);document.body.append(veil);veil.showModal?.();
 const close=()=>{veil.classList.add('is-out');setTimeout(()=>{veil.close?.();veil.remove();},260);};
 veil.addEventListener('cancel',e=>{e.preventDefault();close();});
 ok.onclick=close;veil.onclick=e=>{if(e.target===veil)close();};setTimeout(()=>ok.focus(),50);
 if(isSpecial(item))playSticker(item,slot);
 else if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)try{window.BS_CELEBRATE?.fireworks?.(veil,{count:t==='legendary'||t==='exclusive'?5:3});}catch{}
 try{if(!isSpecial(item))window.BS_AUDIO?.play?.(t==='legendary'||t==='exclusive'?'win':'reward',{volume:.55});window.BS_AUDIO?.vibrate?.([18,40,18]);}catch{}
}
function addToBag(item){if(pending||locked(item))return;if(bag.includes(item.id))return openBag();if(bag.length>=12)return message('السلة تستوعب 12 قطعة في العملية الواحدة.',true);bag.push(item.id);checkout=null;saveLists();message('أضفنا '+item.name+' إلى السلة.');render();}
function heart(){const svg=svgNode('svg',{viewBox:'0 0 24 24','aria-hidden':'true'});svg.append(svgNode('path',{d:'M20 5c-2-3-6-2-8 1C10 3 6 2 4 5c-4 5 2 10 8 14 6-4 12-9 8-14Z'}));return svg;}

/* ---------- cards ---------- */
function state(item,p){const owned=p.owned.includes(item.id),equipped=!REACTION.has(item.type)&&p.equipped[item.type]===item.id;return {owned,equipped,price:cost(item),offer:core.dailyOffer(now()).id===item.id&&!owned};}
function card(item,p){
 const s=state(item,p),t=tier(item),article=make('article','atelier-product sx-card tier-'+t+(s.owned?' is-owned':'')+(s.equipped?' is-equipped':''));article.dataset.item=item.id;article.dataset.type=item.type;
 if(isSpecial(item))article.classList.add('is-seal');
 const art=make('div','sx-card-art'),inspect=make('button','sx-inspect');inspect.type='button';inspect.dataset.control='inspect';inspect.setAttribute('aria-label','معاينة '+item.name);inspect.setAttribute('aria-haspopup','dialog');
 const slot=make('div','sx-slot');inspect.append(slot);lazyArt(slot,item);inspect.onclick=()=>openPreview(item);art.append(inspect);
 art.append(make('span','sx-tier',TIER[t]));
 const favorite=make('button','atelier-favorite sx-fav');favorite.type='button';favorite.dataset.control='favorite';favorite.setAttribute('aria-label','تفضيل '+item.name);favorite.setAttribute('aria-pressed',String(favorites.includes(item.id)));favorite.append(heart());
 favorite.onclick=()=>{favorites=favorites.includes(item.id)?favorites.filter(id=>id!==item.id):[...favorites,item.id];saveLists();
  // Keep the player on the same card instead of rebuilding all shelves on a heart tap.
  if(likedOnly||filter==='favorites')render();
  else{favorite.setAttribute('aria-pressed',String(favorites.includes(item.id)));renderRail(profile());$('collectionGrid').shelfVersion=null;}
  document.querySelector('[data-item="'+item.id+'"] [data-control="favorite"]')?.focus({preventScroll:true});};art.append(favorite);
 if(s.owned)art.append(make('span','atelier-owned-tag sx-owned',s.equipped?'مجهّز':REACTION.has(item.type)?'في حسابك':'في خزانتك'));
 if(s.offer)art.append(make('span','sx-deal','عرض اليوم'));
 article.append(art);
 const body=make('div','sx-card-body');body.append(make('h3',null,item.name),make('p',null,isFace(item)?'فيسات التحدّي':item.seal?'ردود الحسم':REACTION.has(item.type)?TYPE_LABEL[item.type]+' · '+TIER[t]:TYPE_LABEL[item.type]+' · '+subtitle(item)));
 const actions=make('div','atelier-product-actions sx-actions'),button=make('button','atelier-button sx-price');button.type='button';button.dataset.control='buy';
 if(locked(item)&&!s.owned){button.textContent=lockText(item);button.disabled=true;button.classList.add('is-locked');}
 else if(s.owned){button.textContent=s.equipped?'مجهّز ✓':REACTION.has(item.type)?'مملوك':'تجهيز';button.disabled=pending||s.equipped||REACTION.has(item.type);button.classList.add('is-owned');}
 else{if(s.offer)button.append(make('s',null,fmt(item.price)));button.append(coin(),make('b',null,s.price===0?'مجاني':fmt(s.price)));button.disabled=pending||p.coins<s.price;if(p.coins<s.price)button.classList.add('is-short');}
 button.setAttribute('aria-label',(s.owned?'تجهيز ':'شراء ')+item.name+(s.owned?'':' مقابل '+s.price+' عملة'));button.onclick=()=>buy(item,s.price);
 if(isSpecial(item)&&s.owned){
  const pin=window.BS_REACTIONS?.pinned?.().includes(item.id);
  button.textContent=pin?'مثبّت ✓':'جرّب وثبّت';
  button.setAttribute('aria-label',button.textContent+' · '+item.name);
  button.disabled=pending;
  button.onclick=()=>openPreview(item,button);
 }
 actions.append(button);
 if(!s.owned&&!locked(item)){const add=make('button','atelier-add sx-add','+');add.type='button';add.setAttribute('aria-label','إضافة '+item.name+' إلى السلة');add.disabled=pending;add.onclick=()=>addToBag(item);actions.append(add);}
 body.append(actions);article.append(body);return article;
}
const searchIndex = new Map();
function matches(item){
 if(!query.trim())return true;
 let text=searchIndex.get(item.id);
 if(!text){
  text=tidy([item.name,item.sandal?'نعال نعلة نعله شبشب شحاطة رمية':isFace(item)?'فيسات فيس '+item.glyph:'',subtitle(item),item.description,item.text,TYPE_LABEL[item.type],TIER[tier(item)]].join(' '));
  searchIndex.set(item.id,text);
 }
 return tidy(query).trim().split(/\s+/).every(word=>text.includes(word));
}
function visibleItems(p){
 const owned=new Set(p.owned);
 const rows=catalogue(p).filter(item=>{
  if(Object.hasOwn(shelves,filter)?!shelves[filter](item):filter==='favorites'?!favorites.includes(item.id):filter!=='all'&&item.type!==filter)return false;
  if(likedOnly&&!favorites.includes(item.id))return false;
  if(rarity&&tier(item)!==rarity)return false;
  if(unownedOnly&&owned.has(item.id))return false;
  if(budgetOnly&&(owned.has(item.id)||locked(item)||cost(item)>p.coins))return false;
  return matches(item);
 });
 if(filter==='move'&&sort==='featured'){
  const rank=it=>it.sandal?0:it.majlis?1:2;
  rows.sort((a,b)=>rank(a)-rank(b));
 }
 if(filter==='faces'&&sort==='featured'){
  const rank=it=>(it.drop==='banter'?0:2)+(owned.has(it.id)?0:1);
  rows.sort((a,b)=>rank(a)-rank(b)||a.face-b.face);
 }
 if(filter==='banter'&&sort==='featured'){
  const group=it=>it.sandal?0:it.face?1:2;
  rows.sort((a,b)=>group(a)-group(b));
 }
 if(sort!=='featured'){
  const prices=new Map(rows.map(i=>[i.id,owned.has(i.id)?0:cost(i)]));
  rows.sort((a,b)=>(prices.get(a.id)-prices.get(b.id))*(sort==='price-low'?1:-1));
 }
 return rows;
}
function clearArt(node){
 for(const art of node.querySelectorAll('.sx-art'))art.dispose?.();
 for(const slot of node.querySelectorAll('[data-art]')){observer?.unobserve(slot);artQueue.delete(slot);}
 node.replaceChildren();
}
function syncTools(){
 for(const tab of document.querySelectorAll('[data-shelf]'))tab.setAttribute('aria-pressed',String(tab.dataset.shelf===filter));
 $('shopJump').hidden=view!=='shop';
 $('quickShop').hidden=view!=='shop';
 const active=filter!=='all'||!!rarity||likedOnly||unownedOnly||budgetOnly||sort!=='featured';
 $('removePicks').hidden=!active&&!query;
 $('browseLabel').textContent=filter==='favorites'?'المفضلة':TYPE_LABEL[filter]||TIER[rarity]||'الأقسام';
 $('browseCatalog').classList.toggle('has-picks',active);
 $('shopTier').value=rarity;
 for(const [id,pressed] of [['shopBudget',budgetOnly],['shopFresh',unownedOnly],['shopLikes',likedOnly||filter==='favorites']]){
  const button=$(id);
  button.hidden=view==='inventory'&&id!=='shopLikes';
  button.setAttribute('aria-pressed',String(pressed));
 }
 $('quickPicks').hidden=view!=='shop';
 for(const pick of document.querySelectorAll('#quickPicks [data-pick]')){
  pick.setAttribute('aria-pressed',String(pick.dataset.pick==='shopBudget'?budgetOnly:pick.dataset.pick==='shopFresh'?unownedOnly:likedOnly||filter==='favorites'));
 }
}
function renderRail(p){
 const rail=$('collectionFilters');rail.replaceChildren();const all=catalogue(p).filter(item=>view!=='inventory'||p.owned.includes(item.id));
 const entries=[['all','الكل','✦'],['faces',TYPE_LABEL.faces,''],['sandals',TYPE_LABEL.sandals,''],['banter',TYPE_LABEL.banter,''],...CATS.map(([id,label,icon])=>[id,label,icon]),['favorites','المفضلة','♥']];
 for(const [id,label,icon] of entries){
  const count=id==='all'?all.length:id==='favorites'?all.filter(i=>favorites.includes(i.id)).length:Object.hasOwn(shelves,id)?all.filter(shelves[id]).length:all.filter(i=>i.type===id).length;
  if(!count&&id!=='all'&&id!==filter)continue;
  const b=make('button','sx-filter'+(id===filter?' active':''));b.type='button';b.dataset.filter=id;b.setAttribute('aria-pressed',String(id===filter));b.append(make('span','sx-filter-icon',icon),make('span',null,label),make('small',null,String(count)));
  rail.append(b);
 }

}
// Defer building off-screen rows. A filter, account change or purchase retires the
// previous observer along with its snapshots, including callbacks already queued.
let rowObserver=null;
const rowBuilders=new WeakMap();
function deferRow(section,list,fill){
 if(typeof IntersectionObserver!=='function'){fill();return;}
 if(!rowObserver)rowObserver=new IntersectionObserver((entries,watcher)=>{
  if(watcher!==rowObserver)return;
  for(const {target,isIntersecting} of entries){
   if(!isIntersecting||!target.isConnected)continue;
   watcher.unobserve(target);
   const build=rowBuilders.get(target);
   rowBuilders.delete(target);build?.();
  }
 },{rootMargin:'360px 0px'});
 list.classList.add('awaiting-row');
 // Observe the sized section itself. Measuring its children can force layout
 // inside a content-visibility:auto subtree before it is near the screen.
 rowBuilders.set(section,()=>{list.classList.remove('awaiting-row');fill();});
 rowObserver.observe(section);
}
// Extend long shelves before the player reaches the last visible card. Counts,
// search and checkout always use the complete catalogue, including unmounted cards.
let batchObserver=null;
const nextBatch=new WeakMap();
function fillShelf(list,items,p,horizontal=false){
 const batch=horizontal?6:12;
 if(items.length<=batch||typeof IntersectionObserver!=='function'){
  for(const item of items)list.append(card(item,p));
  return;
 }
 if(!batchObserver)batchObserver=new IntersectionObserver((entries,observer)=>{
  if(observer!==batchObserver)return;
  for(const {target,isIntersecting} of entries){
   if(isIntersecting&&target.isConnected)nextBatch.get(target)?.();
  }
 },{rootMargin:'360px 0px'});
 let at=0;
 const markers=new Set();
 const owner=batchObserver;
 function extend(){
  if(owner!==batchObserver)return;
  for(const marker of markers){owner.unobserve(marker);nextBatch.delete(marker);}
  markers.clear();
  const end=Math.min(items.length,at+batch);
  while(at<end)list.append(card(items[at++],p));
  if(at===items.length){list.removeEventListener('focusin',onFocus);return;}
  // A fast flick can skip the prefetch card entirely. Also watch the
  // last card, so both a slow scroll and a jump to the end keep loading.
  markers.add(list.children[at-(horizontal?3:6)]);
  markers.add(list.lastElementChild);
  for(const marker of markers){nextBatch.set(marker,extend);owner.observe(marker);}
 }
 function onFocus(event){
  if(markers.size&&list.lastElementChild?.contains(event.target))extend();
 }
 list.addEventListener('focusin',onFocus);
 extend();
}
function renderCollection(p){
 const grid=$('collectionGrid');
 // Changing tabs, prices or the owner's outfit invalidates the shelf. Merely opening the bag does not.
 const version=JSON.stringify([accountKey,view,filter,rarity,sort,query,budgetOnly,likedOnly,unownedOnly,favorites,p.owned,p.equipped,p.name,p.coins,core.riyadhDay(now()),pending,window.BS_SOCIAL?.profile?.()?.photo]);
 if(grid.shelfVersion===version)return;
 rowObserver?.disconnect();rowObserver=null;
 batchObserver?.disconnect();batchObserver=null;
 const items=visibleItems(p);clearArt(grid);syncTools();
 $('catalogDone').textContent='عرض النتائج · '+items.length;
 $('collection').classList.toggle('has-query',!!query.trim());
 const combined=filter==='all'&&(sort!=='featured'||!!query.trim()||budgetOnly||likedOnly||unownedOnly||!!rarity);
 const groups=combined?[{id:'results',label:'نتائجك',about:'',items}]:filter==='all'?CATS.map(([id,label,icon,about])=>({id,label,icon,about,items:items.filter(i=>i.type===id)})).filter(g=>g.items.length):[{id:filter,label:filter==='favorites'?'المفضلة':TYPE_LABEL[filter],icon:'',about:filter==='sandals'?'جرّب الرمية وصوتها مجانًا، ثم اختر لاعبًا داخل المباراة.':filter==='banter'?'فيسات ورميات وعبارات جديدة. جرّبها قبل الشراء.':filter==='faces'?'جرّب الفيس وثبّته في أول قائمة التفاعل.':filter==='favorites'?'القطع التي حفظتها بالقلب.':(CATS.find(c=>c[0]===filter)?.[3]||''),items}];
 const rows=filter==='all'&&!combined;
 if(rows&&view==='inventory'){
  const priority=['emote','frame','dice','entry','victory'];
  const rank=group=>priority.includes(group.id)?priority.indexOf(group.id):priority.length;
  groups.sort((a,b)=>rank(a)-rank(b));
 }
 for(const g of groups){if(!g.items.length)continue;const section=make('section','sx-section');section.dataset.section=g.id;const head=make('header','sx-section-head'),title=make('div');title.append(make('h3',null,g.label),make('p',null,g.about));head.append(title);
  if(rows){const more=make('button','sx-see-all');more.type='button';more.append(make('span',null,'عرض الكل'),make('small',null,String(g.items.length)));more.setAttribute('aria-label','عرض كل '+g.label);more.onclick=()=>{filter=g.id;updateFilterUrl();render();$('collection').scrollIntoView?.({block:'start'});};head.append(more);}else head.append(make('span','sx-count',g.items.length+' قطعة'));
  // 33.22.0: the frames shelf is split by tier, from عادي up to أسطوري
  if(!rows&&g.id==='frame'&&sort==='featured'){section.append(head);for(const t of ['common','rare','epic','legendary','exclusive']){const tierItems=g.items.filter(i=>tier(i)===t);if(!tierItems.length)continue;const band=make('div','sx-tier-band tier-'+t);band.append(make('b',null,TIER[t]),make('small',null,t==='legendary'?'تاج متحرك ودخول وفوز خاص':t==='epic'?'حركة وبريق حول صورتك':t==='rare'?'ألوان لامعة':'صورتك كما هي'));const list=make('div','sx-grid');fillShelf(list,tierItems,p);section.append(band,list);}grid.append(section);continue;}
  const list=make('div',rows?'sx-row':'sx-grid');
  section.append(head,list);grid.append(section);
  const fill=()=>fillShelf(list,g.items,p,rows);
  if(rows&&g!==groups[0])deferRow(section,list,fill);else fill();
 }
 grid.shelfVersion=version;$('collectionCount').textContent=items.length+' قطعة';$('collectionEmpty').hidden=items.length>0;
}

/* ---------- daily offer ---------- */
function nextReset(){const day=core.riyadhDay(now());return Date.parse(day+'T00:00:00Z')-10800000+86400000;}
function clockText(){const left=Math.max(0,nextReset()-now()),h=Math.floor(left/3600000),m=Math.floor(left%3600000/60000),s=Math.floor(left%60000/1000);return [h,m,s].map(n=>String(n).padStart(2,'0')).join(':');}
// 33.24.0: the legendary hall: the dearest frames side by side under the daily offer, each with its moving art
function renderShowcase(p){
 let hall=$('legendShowcase');
 if(!hall){hall=make('section','sx-legend-hall');hall.id='legendShowcase';hall.setAttribute('aria-labelledby','legendHallTitle');$('shopHero')?.after(hall);}
 const owned=new Set(p.owned),items=catalogue(p).filter(i=>i.type==='frame'&&(i.tier||i.rarity)==='legendary').sort((a,b)=>(b.source==='owner')-(a.source==='owner')||b.price-a.price);
 hall.hidden=view!=='shop'||!items.length;if(hall.hidden)return;
 const sig=core.riyadhDay(now())+items.map(i=>i.id+(owned.has(i.id)?1:0)+(p.equipped.frame===i.id?1:0)).join();if(hall.dataset.sig===sig)return;hall.dataset.sig=sig;hall.replaceChildren();
 const head=make('header','sx-legend-head'),title=make('h2',null,'القاعة الأسطورية');title.id='legendHallTitle';head.append(make('span','sx-eyebrow','إطارات بتاج ودخول وفوز خاص'),title);
 const rail=make('div','sx-legend-rail');
 for(const item of items){
  const card=make('button','sx-legend-card'+(item.source==='owner'?' is-owner':''));card.type='button';card.dataset.legendItem=item.id;card.style.setProperty('--edge',item.color||'#f6cf71');
  const art=make('span','sx-legend-art'),img=make('img');img.alt='';img.decoding='async';img.loading='lazy';img.src=window.BS_LEGEND_ART?.url?.(item.id)||'';art.append(img);
  const state=item.source==='owner'?'حصري للمدير':p.equipped.frame===item.id?'مجهّز ✓':owned.has(item.id)?'في خزانتك':null;
  const price=make('span','sx-legend-price');if(state)price.textContent=state;else price.append(coin(),make('b',null,fmt(cost(item))));
  card.append(art,make('b','sx-legend-name',item.name),make('small',null,(item.features||[]).find(f=>f.startsWith('دخول:'))?.slice(6)||TIER.legendary),price);
  card.onclick=()=>openPreview(item,card);rail.append(card);
 }
 hall.append(head,rail);
}
function renderHero(p){
 const hero=$('shopHero'),offer=core.dailyOffer(now()),item=core.CATALOG.find(i=>i.id===offer.id);hero.hidden=view!=='shop'||!item;if(hero.hidden||!item)return;
 if(hero.dataset.offer!==item.id||!heroParts){heroParts?.stage?.dispose?.();hero.replaceChildren();hero.dataset.offer=item.id;
  const art=make('div','sx-hero-art'),copy=make('div','sx-hero-copy'),title=make('h1',null,item.name);art.dataset.slot='offer';title.id='offerName';
  heroParts={eyebrow:make('span','sx-eyebrow sx-hero-eyebrow'),meta:make('p','sx-hero-meta'),price:make('div','sx-hero-price'),timer:make('p','sx-timer'),actions:make('div','sx-hero-actions')};
  copy.append(heroParts.eyebrow,title,heroParts.meta,heroParts.price,heroParts.timer,heroParts.actions);hero.append(art,copy);heroParts.stage=mountCollectible(art,item,{live:item.type!=='dice'});
 }
 const s=state(item,p),t=tier(item);hero.className='sx-hero tier-'+t;
 heroParts.eyebrow.textContent='عرض اليوم · خصم 20%';
 heroParts.meta.textContent=TYPE_LABEL[item.type]+' · '+TIER[t];
 const price=heroParts.price;price.replaceChildren();if(s.owned)price.append(make('b',null,s.equipped?'مجهّز في ألعابك':'في خزانتك'));else{price.append(make('s',null,fmt(offer.originalPrice)),coin(),make('b',null,fmt(offer.price)));}
 heroParts.clock=make('b','sx-clock',clockText());heroParts.timer.replaceChildren(make('span',null,'يتجدد العرض بعد '),heroParts.clock);
 const actions=heroParts.actions;actions.replaceChildren();
 const main=make('button','sx-button primary',s.owned?(s.equipped||REACTION.has(item.type)?'معاينة':'تجهيز'):p.coins<offer.price?'تحتاج '+fmt(offer.price-p.coins)+' عملة':'اشترِ الآن');main.type='button';main.dataset.offerAction='buy';
 main.disabled=pending||!s.owned&&p.coins<offer.price;main.onclick=()=>s.owned&&(s.equipped||REACTION.has(item.type))?openPreview(item):buy(item,offer.price);
 const look=make('button','sx-button ghost','معاينة');look.type='button';look.dataset.offerAction='inspect';look.onclick=()=>openPreview(item);actions.append(main);if(!(s.owned&&(s.equipped||REACTION.has(item.type))))actions.append(look);
 if(!clock&&typeof setInterval==='function'){clock=setInterval(()=>{if(heroParts?.clock)heroParts.clock.textContent=clockText();if($('shopHero').dataset.offer!==core.dailyOffer(now()).id||view==='shop'&&$('treasury')&&$('treasury').dataset.month!==core.riyadhDay(now()).slice(0,7))render();},1000);clock?.unref?.();}
}

/* ---------- sets, rewards, loadout ---------- */
/* ---------- 33.22.0: gems (الجواهر) — a gem re-rolls the Ludo die once in a turn ---------- */
function deskButton(text,onclick,cls=''){
 const btn=make('button',cls,text);btn.type='button';btn.onclick=onclick;return btn;
}
function deskDialog(id,label){
 const dialog=make('dialog','desk-room'),head=make('header'),body=make('section');
 dialog.id=id;dialog.setAttribute('aria-label',label);
 head.append(make('h2',null,label),deskButton('إغلاق',()=>dialog.close()));
 dialog.append(head,body);document.body.append(dialog);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 dialog.showModal();return {dialog,body};
}
function openBanter(){
 const {dialog,body}=deskDialog('banterRoom','طقطقة المجلس');
 const tabs=make('div','desk-tabs'),list=make('div','desk-list');
 function tab(type){
  list.replaceChildren();list.dataset.kind=type;
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.tab===type));
  for(const it of core.REACTIONS.filter(i=>i.id.startsWith(type+'-desk-'))){
   const button=deskButton('',()=>{dialog.close();openPreview(it);});
   button.dataset.reaction=it.id;
   if(type==='move')button.append(window.BS_REACTIONS?.deskIcon?.(it)||make('span',null,it.glyph));
   button.append(make('b',null,type==='move'?it.name:it.text),make('small',null,it.id===profile().equipped?.entry?'مجهّز':profile().owned.includes(it.id)?'في خزانتك':fmt(cost(it))+' عملة'));
   list.append(button);
  }
  list.scrollTop=0;
 }
 for(const [kind,title] of [['move','حركات'],['phrase','عبارات']]){
  const button=deskButton(title,()=>tab(kind));button.dataset.tab=kind;tabs.append(button);
 }
 body.append(make('p',null,'اختر حركة أو عبارة عشان تجرّبها أو تهديها.'),tabs,list);
 tab('move');
}
function openWallet(price=0,label=''){
 const {dialog,body}=deskDialog('coinRoom','رصيدي'),p=profile(),short=Math.max(0,price-p.coins),account=key(),store=window.BS_COIN_STORE;
 const balance=make('div','desk-balance');
 balance.append(make('b',null,fmt(p.coins)+' عملة'),make('b',null,fmt(p.gems)+' جوهرة'));
 body.append(balance);
 if(short)body.append(make('p',null,label+' · ينقصك '+fmt(short)+' عملة.'));
 const rewards=deskButton('اجمع عملات من اللعب والمكافآت',()=>{
  dialog.close();for(const id of ['previewDialog','bagDialog','fitRoom'])if($(id)?.open)$(id).close();
  setView('rewards');
 });
 body.append(rewards);
 const info=window.BS_PLAY_APP?null:store?.catalog?.(),packs=info?.enabled?info.coinPacks||[]:[];
 if(!packs.length){body.append(make('p',null,window.BS_PLAY_APP?'تجمع العملات من هديتك اليومية ومهام الألعاب والفوز.':'الشحن بالريال غير مفعّل حاليًا. تقدر تجمع عملات من هديتك اليومية ومهام الألعاب.'));return;}
 body.append(make('h3',null,info.mode==='test'?'شحن العملات · وضع تجريبي':'شحن العملات'),make('p',null,'الشحن يضيف عملات فقط. شراء القطع والجواهر خطوة منفصلة.'));
 const choices=make('div','cash-list'),review=make('div','cash-review');
 body.append(choices,review);
 let waiting=false;
 for(const offer of packs){
  const amount=(offer.amount/100).toFixed(2)+' ر.س';
  const btn=deskButton('',()=>{
   if(waiting||key()!==account)return;
   choices.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
   const after=profile().coins+offer.coins,summary=make('p',null,'رصيدك بعد الشحن '+fmt(after)+' عملة'+(price>after?' · يبقى عليك '+fmt(price-after)+' عملة':''));
   const proceed=deskButton(store.signedIn()?'متابعة للدفع · '+amount:'سجّل الدخول للشحن',async()=>{
    if(waiting||key()!==account)return;
    waiting=true;proceed.disabled=true;summary.textContent='جارٍ مراجعة الطلب…';
    try{summary.textContent=await store.start(offer)||'جارٍ الانتقال…';}finally{waiting=false;proceed.disabled=false;}
   });
   review.replaceChildren(summary,proceed);
  });
  btn.dataset.offer=offer.id;btn.append(make('b',null,fmt(offer.coins)+' عملة'),make('span',null,amount));
  choices.append(btn);
 }
}
function metalCollection(){
 const shelf=$('metalShelf');if(!shelf)return;
 for(const id of ['dice-burgundy','dice-glacier','dice-sandstone']){
  const it=indexed.get(id);if(!it)continue;
  const button=deskButton('',()=>openPreview(it,button));button.dataset.metal=it.id;
  shelf.append(button);mountCollectible(button,it);
  button.append(make('b',null,it.name),make('small',null,fmt(cost(it))+' عملة'));
 }
}
function renderGems(p){
 let shelf=$('gemShelf');
 if(!shelf){shelf=make('section','sx-gems');shelf.id='gemShelf';shelf.setAttribute('aria-labelledby','gemShelfTitle');}
 const anchor=$('shopHero');if(anchor&&shelf.previousElementSibling!==anchor)anchor.after(shelf);else if(!shelf.isConnected)$('setsSection').before(shelf);
 shelf.hidden=view!=='shop'||!core.GEM_PACKS;if(shelf.hidden)return;
 const head=make('div','jewel-head'),title=make('h2',null,'جواهر لودو');title.id='gemShelfTitle';
 head.append(title,make('b',null,fmt(p.gems)+' جوهرة معك'));
 const row=make('div','jewel-list'),unit=core.GEM_PACKS[0].price/core.GEM_PACKS[0].gems;
 for(const pack of core.GEM_PACKS){
  const card=make('article','jewel-pack');card.dataset.pack=pack.id;
  const art=make('div','jewel-art'),copy=make('div'),saving=pack.gems*unit-pack.price;
  art.setAttribute('aria-hidden','true');for(let i=0;i<(pack.gems===5?1:pack.gems===15?2:3);i++)art.append(make('i'));
  copy.append(make('b',null,pack.gems+(pack.gems===5?' جواهر':' جوهرة')),make('small',null,(pack.price/pack.gems).toFixed(pack.price%pack.gems?2:0)+' عملة للجوهرة'));
  if(saving)copy.append(make('em',null,'وفّر '+fmt(saving)+' عملة'));
  const label=pack.gems+' جوهرة لودو',short=p.coins<pack.price,limit=p.gems+pack.gems>100000;
  const button=deskButton('',()=>{
   if(short)return openWallet(pack.price,label);
   const requestId=crypto.randomUUID().replaceAll('-','');
   confirmSpend(label+' · رصيدك بعد الشراء '+fmt(p.gems+pack.gems)+' جوهرة',pack.price,()=>operate(()=>api().buyGems(pack.id,{expectedPrice:pack.price,requestId}),'وصلتك '+pack.gems+' جوهرة'));
  });
  button.append(make('b',null,fmt(pack.price)+' عملة'),make('small',null,limit?'حد الرصيد':short?'خيارات الرصيد':'شراء'));
  button.disabled=pending||limit;card.append(art,copy,button);row.append(card);
 }
 const daily=core.dailyStatus(p,{now:now()}),gift=deskButton(daily.claimed?'مهام ومكافآت إضافية':'استلم هدية اليوم · '+daily.gems+' 💎 و'+daily.coins+' عملة',()=>daily.claimed?setView('rewards'):operate(()=>api().daily(),'وصلتك هدية اليوم'),'jewel-gift');
 gift.disabled=pending;
 shelf.replaceChildren(head,make('p',null,'إعادة الرمية تكلف جوهرة واحدة، والنتيجة عشوائية. تقدر تعيد مرة واحدة إذا ظهر زر الإعادة.'),row,make('small',null,'التوفير مقارنة بشراء باقات الـ 5 جواهر.'),gift);
}
function renderSets(p){
 renderGems(p);
 const target=$('setsGrid'),royal=$('royalGrid'),me=window.BS_SOCIAL?.profile?.();
 const version=JSON.stringify([accountKey,p.coins,p.owned,p.equipped,p.name,me?.username,me?.displayName,me?.photo,core.riyadhDay(now()),pending]);
 if(target.shelfVersion===version){
  $('setsSection').hidden=!target.children.length;
  $('royalSets').hidden=!royal.children.length;
  return;
 }
 clearArt(target);clearArt(royal);const shelf=new Set(core.STOREFRONT||[]);
 for(const set of [...core.BUNDLES,...(core.REGALIA||[])].filter(row=>row.items.every(id=>shelf.has(id)))){
  const quote=core.bundleQuote(p,set.id,{now:now()}),card=make('article',set.collection==='regalia'?'royal-look sx-set':'atelier-set sx-set');card.dataset.bundle=set.id;if(set.collection==='studio')card.classList.add('studio-set');card.style.setProperty('--set-color',set.color);
  const art=make('div','sx-set-art');for(const id of set.items.slice(0,3)){const item=core.CATALOG.find(i=>i.id===id);const cell=make('div','sx-set-cell');art.append(cell);lazyArt(cell,item);}
  const footer=make('div','sx-set-footer'),price=make('div','sx-set-price');
  if(quote.missing.length){price.append(make('s',null,fmt(quote.originalPrice)),coin(),make('b',null,fmt(quote.price)),make('small',null,'وفّر '+fmt(quote.saving)));}else price.append(make('b',null,'مكتملة في خزانتك'));
  const button=make('button','sx-button '+(quote.missing.length?'primary':'ghost'),quote.missing.length?'شراء المجموعة':'تجهيز المجموعة');button.type='button';button.disabled=pending;
  if(quote.price>p.coins)button.textContent='ينقصك '+fmt(quote.price-p.coins)+' عملة · رصيدي';
  button.onclick=()=>quote.price>p.coins?openWallet(quote.price,set.name):confirmSpend(set.name,quote.price,()=>operate(()=>api().bundle(set.id,{expectedPrice:quote.price}),'تم تجهيز '+set.name+'.'),set.items);
  footer.append(price,button);
  const copy=make('div','sx-set-copy');copy.append(make('span','sx-eyebrow',(set.collection==='regalia'?'طقم ملكي · ':set.collection==='studio'?'جديد · ':'')+set.items.length+' قطع · خصم 25%'),make('h3',null,set.name),make('p',null,set.description));
  card.append(art,copy,footer);(set.collection==='regalia'?royal:target).append(card);
 }
 target.shelfVersion=version;
 $('setsSection').hidden=view!=='shop'||!target.children.length;
 $('royalSets').hidden=view!=='shop'||!royal.children.length;
}
const MISSION_GAMES={baloot:{name:'بلوت',href:'/baloot'},snakes:{name:'الثعابين والسلالم',href:'/snakes'},zahra:{name:'لودو',href:'/ludo'},quiz:{name:'تحدي الأسئلة',href:'/quiz'},jackaroo:{name:'جاكارو',href:'/jackaroo'},dice:{name:'تحدي النرد',href:'/dice'},serpent:{name:'حلبة الثعابين',href:'/serpent'},sudoku:{name:'سودوكو',href:'/sudoku'},hockey:{name:'هوكي الهواء',href:'/hockey'},focus:{name:'مواجهة التركيز',href:'/focus'},chaos:{name:'أونو',href:'/chaos'},wordbomb:{name:'صيد الكلمات',href:'/wordbomb'},cipher:{name:'ساحة الشفرات',href:'/cipher'},billiards:{name:'بلياردو',href:'/billiards'}};
function renderRewards(p){
 const status=core.dailyStatus(p,{now:now()}),gift=$('dailyGift');gift.replaceChildren();
 const head=make('div','sx-daily-head'),copy=make('div');copy.append(make('span','sx-eyebrow','سلسلة الحضور · اليوم '+status.streak+' من 7'),make('h3',null,status.claimed?'هدية اليوم في رصيدك.':'هدية اليوم: '+status.coins+' عملة'),make('p',null,'ادخل كل يوم لترتفع الهدية حتى 120 عملة.'));
 const claim=make('button','sx-button primary',status.claimed?'تم الاستلام':'استلم هديتك');claim.type='button';claim.disabled=pending||status.claimed;claim.onclick=()=>{const from=claim.getBoundingClientRect?.();return operate(()=>api().daily(),'أُضيفت هدية اليوم إلى رصيدك.').then(ok=>{if(ok&&from)flyCoins(from,14);return ok;});};
 head.append(copy,claim);const days=make('ol','sx-days');status.gifts.forEach((coins,i)=>{const d=make('li','sx-day'+(i+1<status.streak||i+1===status.streak&&status.claimed?' is-done':'')+(i+1===status.streak&&!status.claimed?' is-today':''));d.append(make('small',null,'يوم '+(i+1)),make('b',null,coins));days.append(d);});
 gift.append(head,days);
 const grid=$('objectivesGrid');grid.replaceChildren();const tabs=document.createElement('div');tabs.className='club-mission-tabs';tabs.setAttribute('role','tablist');for(const [kind,label]of[['daily','اليوم'],['weekly','الأسبوع'],['achievement','الإنجازات']]){const b=make('button','sx-button ghost',label);b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',String(kind===missionKind));b.onclick=()=>{missionKind=kind;renderRewards(profile());};tabs.append(b);}grid.append(tabs);
 for(const objective of core.objectives(p,{now:now()}).filter(o=>o.kind===missionKind)){
  const tile=make('article','atelier-objective sx-objective'+(objective.ready?' is-ready':'')+(objective.claimed?' is-claimed':''));tile.dataset.objective=objective.id;
  const footer=make('div','sx-objective-footer'),button=make('button','sx-button '+(objective.ready?'primary':'ghost'),objective.claimed?'مستلمة':objective.ready?'استلام':Math.min(objective.current,objective.goal)+' / '+objective.goal);button.type='button';button.disabled=pending||!objective.ready;button.onclick=()=>{const from=button.getBoundingClientRect?.();return operate(()=>api().claim(objective.id),'استلمت مكافأة '+objective.name+'.').then(ok=>{if(ok&&from)flyCoins(from,10);return ok;});};
  // 33.2.0: a game mission opens its game until it is done
  const game=objective.game&&MISSION_GAMES[objective.game];let action=button;
  if(game&&!objective.ready&&!objective.claimed){action=make('a','sx-button ghost sx-mission-play','العب · '+Math.min(objective.current,objective.goal)+' / '+objective.goal);action.href=game.href;}
  const reward=make('b','sx-objective-reward');reward.append(coin(),make('span',null,'+'+objective.coins));footer.append(reward,action);
  tile.append(make('span','sx-eyebrow',game?'مهمّة اليوم · '+game.name:{daily:'مهمّة يومية',weekly:'تحدٍّ أسبوعي',achievement:'إنجاز دائم'}[objective.kind]),make('h3',null,objective.name),make('p',null,objective.description));
  if(game)tile.classList.add('is-game-mission');
  const meter=make('div','sx-meter'),fill=make('i');fill.style.width=Math.min(100,objective.current/objective.goal*100)+'%';meter.append(fill);tile.append(meter);
  tile.append(footer);grid.append(tile);
 }
}
function renderLoadout(p){
 const target=$('atelierLoadout'),me=window.BS_SOCIAL?.profile?.();
 // Keep the equipped shelf across tab changes. Its player portrait and art
 // must still refresh on an account, outfit, display name or photo change.
 const version=JSON.stringify([accountKey,p.equipped,p.name,me?.username,me?.displayName,me?.photo]);
 if(target.shelfVersion===version)return;
 clearArt(target);
 for(const type of SLOTS){
  const id=p.equipped[type],item=core.CATALOG.find(i=>i.id===id);if(!item)continue;
  const button=make('button','sx-slot-card');button.type='button';button.dataset.loadout=type;const art=make('div','sx-slot-art');lazyArt(art,item);
  const text=make('span');text.append(make('small',null,TYPE_LABEL[type]),make('b',null,item.name));button.append(art,text);button.onclick=()=>openPreview(item);target.append(button);
 }
 target.shelfVersion=version;
}

/* ---------- render ---------- */
// The boutique shares the canonical catalogue, basket and server clock.
// Direct access to collections keeps the same filters, cart and purchase flow.
const faces=core.REACTIONS.filter(it=>isFace(it)&&onShelf.has(it.id)).sort((a,b)=>a.face-b.face);
const sandals=core.REACTIONS.filter(it=>it.sandal&&onShelf.has(it.id));
const featuredFaces=['cinema','onyx','glacier','detective','masque','molten','sip','eyeroll','sweat','gotcha','gent','specs']
 .map(key=>indexed.get('emote-'+key)).filter(it=>it&&faces.includes(it));
const seals=core.REACTIONS.filter(it=>it.seal).sort((a,b)=>a.seal-b.seal);
function selectShelf(next){
 if(pending)return;
 resetTools();query='';$('collectionSearch').value='';
 filter=next;updateFilterUrl();
 // Switching shelves leaves the wallet, featured carousel and loadout intact.
 const p=profile();renderRail(p);renderCollection(p);jump('collection');
}
for(const button of document.querySelectorAll('[data-shelf]')){
 button.onclick=()=>selectShelf(button.dataset.shelf);
}
function selectSeal(it,button){
 openPreview(it,button);
 $('previewDialog').scrollTop=0;
}
function sealPreview(it,options,art){
 const rx=window.BS_REACTIONS;
 const button=deskButton('أعد التأثير',()=>playSticker(it,art),'sx-try-button seal-replay');
 function setPin(replaceId){
   const result=rx.pin(it.id,replaceId);
   options.querySelector('.pin-replace')?.remove();
   if(result==='full'){
     $('previewMessage').textContent='اختر ردًّا لاستبداله';
     const row=make('div','pin-replace');
     for(const id of rx.pinned()){
       const old=indexed.get(id);if(!old)continue;
       const choose=deskButton('',()=>setPin(id),'replace-choice');
       choose.setAttribute('aria-label','استبدال '+old.name);
       choose.append(sticker(old)||make('span',null,old.glyph),make('small',null,old.name));
       row.append(choose);
     }
     options.append(row);
     return;
   }
   $('previewMessage').textContent=rx.pinMessages[result];
   const pins=rx.pinned();
   for(const id of [it.id,replaceId].filter(Boolean)){
     const entry=indexed.get(id),trigger=document.querySelector('[data-item="'+id+'"] [data-control="buy"]');
     if(trigger&&entry&&isSpecial(entry)){
       trigger.textContent=pins.includes(id)?'مثبّت ✓':'جرّب وثبّت';
       trigger.setAttribute('aria-label',trigger.textContent+' · '+entry.name);
     }
   }
   updatePreviewControls();
 }
 const pin=deskButton('',()=>setPin(),'sx-try-button seal-pin');
 pin.id='sealPin';pin.hidden=true;
 const tools=make('div','seal-controls');tools.append(button,pin);
 options.append(tools);
 if(!isSpecial(it)&&!it.sandal){
   button.onclick=()=>rx?.preview?.(it.id,$('previewDialog'));
   button.textContent='جرّب على الشاشة';return;
 }
 const rail=make('div','seal-rail');
 rail.setAttribute('aria-label',it.sandal?'رميات النعال':it.face?'فيسات التحدّي':'ردود الحسم');
 const list=it.sandal?sandals:it.face?faces:seals;
 if(it.sandal){
   rail.classList.add('sandal-rail');button.textContent='جرّب الرمية بالصوت';
 }
 const group=list.some(i=>i.id===it.id)?list:[it,...list],position=group.findIndex(i=>i.id===it.id);
 for(const direction of [-1,1]){
   const next=group[(position+direction+group.length)%group.length];
   const navigate=deskButton(direction===1?'‹':'›',()=>{
     selectSeal(next);
     art.querySelector('[data-step="'+direction+'"]')?.focus?.({preventScroll:true});
   },'reaction-step');
   navigate.dataset.step=String(direction);
   navigate.setAttribute('aria-label',(direction===1?'التالي، ':'السابق، ')+next.name);
   art.append(navigate);
 }
 for(const other of group){
   const active=other.id===it.id;
   const pick=deskButton('',()=>{
     if(active){button.click();return;}
     selectSeal(other);
     $('previewDialog').querySelector('.seal-rail [aria-pressed="true"]')?.focus?.({preventScroll:true});
   },'seal-sample');
   pick.setAttribute('aria-label',other.name);pick.setAttribute('aria-pressed',String(active));
   pick.dataset.seal=other.id;
   pick.append(sticker(other)||make('span',null,other.glyph));
   // updatePreviewControls fills paid prices and ownership from one wallet snapshot.
   pick.append(make('small',null,other.price?'':'مجاني'));
   rail.append(pick);
 }
 options.prepend(rail);
 const caption=make('span','seal-label',it.sandal?'معاينة الرمية · '+it.name:'أنت · '+it.name);
 caption.setAttribute('aria-live','polite');
 art.append(caption);
 window.requestAnimationFrame?.(()=>{
  if(!rail.isConnected||previewId!==it.id||!$('previewDialog').open)return;
  const active=rail.querySelector('[aria-pressed="true"]');
  if(active&&rail.scrollWidth>rail.clientWidth){
   const pick=active.getBoundingClientRect(),track=rail.getBoundingClientRect();
   rail.scrollLeft+=pick.left+pick.width/2-track.left-track.width/2;
  }
  playSticker(it,art);
 });
}

let boutiqueTab=featuredFaces.length?'faces':seals.length?'emote':'dice',sealPage=0;
const availableNow=item=>core.forSale(item.id,now());
function showcase(p){
 const area=$('treasury');if(!area)return;
 area.hidden=view!=='shop';if(area.hidden)return;
 const edition=core.edition(now()),season=boutiqueTab==='month';
 const signature=[boutiqueTab,sealPage,edition.key,p.owned.join(','),p.coins,pending].join('|');
 if(area.dataset.content===signature)return;
 area.dataset.content=signature;area.dataset.month=edition.key;
 for(const tab of area.querySelectorAll('[data-chamber]')){
   tab.setAttribute('aria-pressed',String(tab.dataset.chamber===boutiqueTab));
   tab.onclick=()=>{sealPage=0;boutiqueTab=tab.dataset.chamber;showcase(profile());};
 }
 const grid=$('jewelsGrid'),label=$('treasuryLabel'),foot=$('treasuryFoot');
 grid.replaceChildren();foot.replaceChildren();grid.dataset.category=boutiqueTab;
 const all=core.CATALOG.filter(i=>i.jewel!=null).sort((a,b)=>a.jewel-b.jewel);
 const facial=boutiqueTab==='faces',special=facial||boutiqueTab==='emote';
 const items=facial?featuredFaces.slice(sealPage*3,sealPage*3+3):special?[1,0,4,3,5,8,6,2,7].slice(sealPage*3,sealPage*3+3).map(i=>seals[i]):season?edition.items.map(id=>indexed.get(id)):all.filter(i=>i.type===boutiqueTab);
 label.textContent=facial?'فيسات التحدّي':special?'ردود الحسم':season?edition.name:boutiqueTab==='dice'?'النرد الأسطوري':'هدايا النخبة';
 const explore=$('vaultExplore');
 if(explore){
   $('vaultKicker').textContent=facial?faces.length+' فيس  ·  '+faces.filter(it=>!it.price).length+' مجانية':special?'٩ إيموجيات  ·  ٣ مجانية':season?'مجموعة الشهر':boutiqueTab==='dice'?'مختارات المتجر':'لأصدقائك';
   explore.textContent=facial?'جرّب الفيسات  ‹':special?'جرّب المجموعة  ‹':season?'شاهد القطع  ‹':boutiqueTab==='dice'?'كل النرد  ‹':'أرسل هدية  ‹';
   explore.onclick=()=>special?selectSeal(items[0],explore):season?jump('jewelsGrid'):boutiqueTab==='dice'?selectShelf('dice'):openGifts();
 }
 for(const it of items){
  const button=make('button','vault-item');button.type='button';button.dataset.luxe=it.id;
  const owned=p.owned.includes(it.id),closed=!availableNow(it);
  const art=make('span','vault-art');
  if(special)art.append(sticker(it)||make('span',null,it.glyph));
  else if(it.id.startsWith('move-tribute-')&&window.BS_MAJLIS){art.classList.add('mg-vault-gift');art.append(window.BS_MAJLIS.art(it.id));}
  else art.dataset.jewel=it.jewel;
  button.style.setProperty('--accent',it.color);
  const price=make('span','vault-price');
  if(!owned&&!closed)price.append(coin(),make('b',null,fmt(cost(it))));
  else price.textContent=special&&!it.price?'مجاني':owned?'في خزانتك':'الشهر القادم';
  button.append(art,make('strong',null,it.name),price);button.onclick=()=>openPreview(it,button);
  grid.append(button);
 }
 if(special){
   const pages=make('div','seal-pages');
   const pageCount=facial?Math.ceil(featuredFaces.length/3):3;
   for(let i=0;i<pageCount;i++){
    const page=deskButton('',()=>{sealPage=i;showcase(profile());});
    page.setAttribute('aria-label','مجموعة '+(i+1)+' من '+pageCount);
    page.setAttribute('aria-pressed',String(i===sealPage));
    pages.append(page);
   }
   foot.append(deskButton(facial?'كل الفيسات  ‹':'كل الإيموجيات  ‹',()=>selectShelf(facial?'faces':'emote'),'vault-action'),pages);
 }else if(season){
   const q=core.bundleQuote(p,edition.id,{now:now()});
   const date=new Intl.DateTimeFormat('ar-EG',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Riyadh'}).format(edition.endsAt-1);
   foot.append(make('small',null,'حتى نهاية '+date+' بتوقيت الرياض · خصم ١٢٪ على الناقص'));
   const buySet=deskButton(!q.missing.length?'المجموعة في خزانتك':'شراء المجموعة · '+fmt(q.price)+' عملة',()=>{
     if(core.edition(now()).key!==edition.key){showcase(profile());return message('تغيّرت مجموعة الشهر، راجع العرض الجديد.',true);}
     if(q.price>profile().coins)return openWallet(q.price,edition.name);
     confirmSpend(edition.name,q.price,()=>operate(()=>api().bundle(edition.id,{expectedPrice:q.price}),'وصلت هدايا الموسم لخزانتك.'),edition.items);
   },'vault-main');
   buySet.disabled=!q.missing.length||pending;buySet.dataset.edition=edition.id;foot.append(buySet);
 }else{
   foot.append(make('small',null,boutiqueTab==='dice'?'اضغط على النرد وجرّب رميته':'اختر هدية للمعاينة أو الإهداء'));
   const look=deskButton(boutiqueTab==='dice'?'جرّب إطلالتك ‹':'سجل الهدايا ‹',()=>boutiqueTab==='dice'?openLooks():openGifts(null,'inbox'),'vault-action');
   foot.append(look);
 }
}
function clearExpired(){
 const active=bag.filter(id=>core.forSale(id,now()));
 if(active.length===bag.length)return false;
 bag=active;checkout=null;saveLists();
 message('انتهى عرض إحدى القطع. راجع السلة بعد تحديثها.',true);
 return true;
}

function render(){
 if(key()!==accountKey){
  dismissNotice();
  closePanel('storeServices');closePanel('catalogMenu');
  $('fitRoom')?.close();if($('giftRoom')?.dataset.owner!==key())$('giftRoom')?.close();
  for(const id of ['previewDialog','priceDialog','bagDialog','coinRoom','banterRoom'])if($(id)?.open)$(id).close();
  accountKey=key();bag=readList('bag');favorites=readList('favorites');checkout=null;}
 if($('fitRoom')?.open)$('fitRoom').refreshQuote();
 clearExpired();const p=profile(),rewards=view==='rewards';showcase(p);
 const priceDialog=$('priceDialog');
 if(priceDialog.open&&(priceDialog.dataset.balance!==String(p.coins)||priceDialog.dataset.gems!==String(p.gems))){
  priceDialog.close();
  message('تغيّر رصيدك. راجع المبلغ قبل التأكيد.',true);
 }
 $('collection').hidden=rewards;$('rewardsSection').hidden=!rewards;
 $('collectionTitle').textContent=view==='inventory'?'خزانتي':'المجموعة';$('collectionEyebrow').textContent=view==='inventory'?'كل ما تملكه، جاهز للتجهيز':'كل ما يظهر داخل اللعب';
 document.querySelectorAll('[data-view]').forEach(button=>{const selected=button.dataset.view===view;button.classList.toggle('active',selected);button.setAttribute('aria-pressed',String(selected));button.disabled=pending;});
 syncTools();
 renderHero(p);renderGoal(p);renderShowcase(p);
 if(!rewards){renderRail(p);renderCollection(p);}
 if(view==='shop')renderSets(p);
 else{
  $('setsSection').hidden=true;$('royalSets').hidden=true;
  if($('gemShelf'))$('gemShelf').hidden=true;
 }
 renderLoadout(p);if(rewards)renderRewards(p);
 $('bagCount').textContent=String(bag.length);$('bagCount').hidden=!bag.length;
 if($('previewDialog').open)updatePreviewControls();if($('bagDialog').open)renderBag();
}

/* ---------- 33.59.0: هدفي — the one piece you are saving for ---------- */
const goalKey=()=>'atelier30:goal:'+key();
function goalId(){try{return localStorage.getItem(goalKey())||'';}catch{return '';}}
function setGoal(id){try{if(id)localStorage.setItem(goalKey(),id);else localStorage.removeItem(goalKey());}catch{}}
function renderGoal(p){
 let bar=$('shopGoal');
 const item=indexed.get(goalId());
 if(goalId()&&(!item||p.owned.includes(item.id)||locked(item)))setGoal('');
 if(!item||p.owned.includes(item.id)||locked(item)||view!=='shop'){if(bar)bar.hidden=true;return;}
 if(!bar){bar=make('section','sx-goal');bar.id='shopGoal';bar.setAttribute('aria-label','هدفي في المتجر');(document.querySelector('.sx-main')||$('shopHero').parentElement).prepend(bar);}
 const price=cost(item),have=Math.min(p.coins,price),short=Math.max(0,price-p.coins),pct=Math.round(100*have/Math.max(1,price));
 bar.hidden=false;bar.classList.toggle('ready',!short);
 const head=make('div','sx-goal-head');head.append(make('small',null,'هدفي 🎯 · '+pct+'%'),make('b',null,item.name));
 const meter=make('div','sx-goal-meter'),fill=make('i');meter.append(fill);
 meter.setAttribute('role','progressbar');meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax',String(price));meter.setAttribute('aria-valuenow',String(have));
 const before=Number(bar.dataset.pct);fill.style.width=(Number.isFinite(before)?before:pct)+'%';requestAnimationFrame(()=>requestAnimationFrame(()=>{fill.style.width=pct+'%';}));bar.dataset.pct=String(pct);
 const note=make('p',null,short?fmt(have)+' من '+fmt(price)+' · باقي لك '+fmt(short)+' عملة. اجمعها من الفوز والمهام وهدية اليوم.':'جمعت المبلغ! تقدر تشتريه الحين ✨');
 const open=make('button','sx-goal-open',short?'شوف القطعة':'اشترِه الحين');open.type='button';open.onclick=()=>openPreview(item,open);
 const drop=make('button','sx-goal-drop','×');drop.type='button';drop.setAttribute('aria-label','إلغاء الهدف');drop.onclick=()=>{setGoal('');renderGoal(profile());};
 bar.replaceChildren(head,open,meter,note,drop);
}

/* ---------- preview ---------- */
function updatePreviewControls(){
 const item=core.CATALOG.find(item=>item.id===previewId);if(!item)return;
 if($('previewGift')){
  $('previewGift').hidden=!canGift(item);
  $('previewGift').textContent=isSpecial(item)?'إهداء':'أهدِ هذه القطعة';
 }
 const p=profile(),s=state(item,p),isReaction=REACTION.has(item.type);
 $('previewOwnership').textContent=locked(item)&&!s.owned?lockText(item):s.equipped?'مجهّزة الآن':s.owned?(isReaction?'متاح لك في قائمة التفاعل داخل اللعب':'ضمن خزانتك'):fmt(s.price)+' عملة · رصيدك '+fmt(p.coins)+(p.coins>=s.price?' · يتبقى '+fmt(p.coins-s.price):'');
 if($('previewFunds')){
  $('previewFunds').hidden=s.owned||locked(item)||p.coins>=s.price;
  $('previewFunds').onclick=()=>openWallet(s.price,item.name);
 }
 const pin=$('sealPin');
 if(pin){
   const rx=window.BS_REACTIONS,active=rx?.pinned?.().includes(item.id);
   pin.hidden=item.type!=='emote'||!s.owned||!rx?.pin;
   pin.setAttribute('aria-pressed',String(!!active));
   pin.textContent=active?'إزالة التثبيت':'ثبّت في اللعب';
   for(const entry of $('previewOptions').querySelectorAll('.seal-sample')){
     const other=indexed.get(entry.dataset.seal);
     if(other?.price)entry.querySelector('small').textContent=p.owned.includes(other.id)?'مملوك':fmt(cost(other));
   }
 }
 const action=$('previewAction');action.textContent=locked(item)&&!s.owned?lockText(item):s.equipped?'مجهّزة داخل اللعب':s.owned?(isReaction?'مملوك':'جهّز القطعة'):p.coins<s.price?'تحتاج '+fmt(s.price-p.coins)+' عملة إضافية':'شراء'+(isReaction?'':' وتجهيز')+' · '+fmt(s.price)+' 🪙';
 action.disabled=pending||s.equipped||isReaction&&s.owned||locked(item)&&!s.owned||!s.owned&&p.coins<s.price;action.onclick=()=>buy(item,s.price,!isSpecial(item)&&!item.sandal&&tier(item)!=='legendary');
 $('previewBag').hidden=s.owned||locked(item);$('previewBag').disabled=pending;$('previewBag').textContent=bag.includes(item.id)?'فتح السلة':isSpecial(item)?'أضف للسلة':'أضف إلى السلة';$('previewBag').onclick=()=>{addToBag(item);};
 // 33.59.0: save up for one piece and watch the wallet fill toward it
 let goal=$('previewGoal');
 if(!goal){goal=make('button',$('previewBag').className);goal.id='previewGoal';goal.type='button';$('previewBag').after(goal);}
 const aimed=goalId()===item.id;goal.hidden=s.owned||locked(item);goal.disabled=pending;
 goal.textContent=aimed?'هدفك 🎯 · إلغاء':'حطه هدفي 🎯';goal.setAttribute('aria-pressed',String(aimed));
 goal.onclick=()=>{setGoal(aimed?'':item.id);message(aimed?'ألغيت الهدف.':'صار «'+item.name+'» هدفك. تقدّمك يظهر أعلى المتجر.');updatePreviewControls();renderGoal(profile());};
}
function characterShowcase(item){
 if(item.type!=='character'||!window.BS_HERO_FX)return;
 const panel=make('section','hero-signature-panel'),spec=core.HERO_SIGNATURES[item.id.slice(10)],buttons=make('div','hero-signature-controls'),note=make('p','hero-signature-note','نجهّز عرض الشخصية…');
 panel.style.setProperty('--hero-color',spec.color);let cleanup=()=>{};
 const actor=$('previewArt').querySelector('.character-actor');
 for(const [pose,label]of [['entry','الدخول'],['move',window.BS_CHARACTERS?'المشي':'أثر الحركة'],['win','احتفال الفوز']]){
  const button=make('button',null,label);button.type='button';button.setAttribute('aria-pressed','false');
  button.disabled=Boolean(actor);
  button.onclick=()=>{window.BS_HERO_FX.unlock();cleanup();buttons.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));cleanup=window.BS_HERO_FX.preview($('previewArt'),item.id,pose,{artwork:true});note.textContent=pose==='entry'?spec.entry:pose==='move'?spec.trail:spec.victory;};buttons.append(button);
 }
 if(actor)actor.ready.then(()=>{if(!panel.isConnected)return;const loaded=actor.dataset.loaded==='true';buttons.querySelectorAll('button').forEach(b=>b.disabled=!loaded);note.textContent=loaded?'اختر الحركة واسمع توقيع الشخصية.':'تعذّر تحميل الحركات. أغلق العرض وافتحه وأنت متصل.';});
 else note.textContent='اختر الحركة لتجربتها.';
 const listen=make('button','hero-signature-sound'),caption=make('span',null,'اسمع صوت الشخصية'),hint=make('small',null,'مؤثر قصير');listen.type='button';listen.append(caption,hint);
 listen.onclick=()=>{const settings=window.BS_AUDIO?.getSettings?.()||{};if(settings.muted||settings.effects===false||Number(settings.volume??.72)===0){note.textContent='الصوت مكتوم في إعداداتك؛ فعّله ثم جرّب.';return;}const result=window.BS_HERO_FX.sample(item.id,'win');if(!result){note.textContent='تعذر بدء الصوت. اضغط مرة ثانية.';return;}note.textContent='تشغيل مؤثر '+item.name;result.played.then(()=>{if(panel.isConnected)note.textContent='هذا صوت '+item.name+' عند الفوز.';}).catch(()=>{if(panel.isConnected)note.textContent='المتصفح منع الصوت. اضغط تشغيل مرة ثانية.';});};
 panel.append(buttons,listen,note);$('previewOptions').append(panel);
 const oldCleanup=previewCleanup;previewCleanup=()=>{cleanup();window.BS_HERO_FX.cancel();panel.remove();oldCleanup();};
}

function signatureShowcase(item){
 const element=item.collection==='elements-33-28';if(item.collection!=='signature-33-11-4'&&!element)return;
 const panel=make('section','signature-panel'),list=make('ul','signature-features');
 panel.append(make('small','signature-kicker',element?'نرود العناصر':'إصدار التواقيع'),make('h3',null,'تفاصيل القطعة'));
 for(const feature of item.features||[])list.append(make('li',null,feature));panel.append(list);
 const sound=make('button','sx-try-button','اسمع التوقيع الصوتي');sound.type='button';
 sound.onclick=()=>{const settings=window.BS_AUDIO?.getSettings?.()||{};if(settings.muted||settings.effects===false||Number(settings.volume??1)===0){message('الصوت مكتوم في إعداداتك. فعّله ثم جرّب.');return;}if(element){$('previewOptions').querySelector('[data-trial="random"]')?.click();return;}window.BS_AUDIO?.play?.(item.sound,{volume:.65});};panel.append(sound);
 panel.append(make('p','signature-fair','الشكل والصوت لك؛ احتمالات النرد وقواعد اللعب متساوية للجميع.'));
 $('previewOptions').append(panel);
}

function legendShowcase(item){
 if(item.collection!=='legend-frames-33-11-5')return;
 const panel=make('section','legend-shop-details'),features=make('ul'),controls=make('div','legend-preview-controls'),note=make('p','legend-preview-note','إطار مستقل؛ جرّب دخوله وفوزه قبل الشراء.');
 panel.append(make('small','legend-kicker','هوية مستقلة'),make('h3',null,'مميزات '+item.name));
 for(const feature of item.features||[])features.append(make('li',null,feature));panel.append(features);let scene=null;
 for(const[pose,label]of[['entry','دخول اللعبة'],['win','احتفال الفوز']]){const button=make('button','sx-try-button',label);button.type='button';button.dataset.legendPreview=pose;button.onclick=()=>{scene?.destroy?.();scene=window.BS_LEGEND_FRAMES?.play(item.id,pose,{name:profile().name||'أنت',container:$('previewArt'),preview:true});note.textContent=pose==='entry'?'هذا دخول إطارك، باسمه وصوته.':'هذا احتفال إطارك عند الفوز.';};controls.append(button);}
 const stop=make('button','sx-try-button','المظهر فقط');stop.type='button';stop.onclick=()=>{scene?.destroy?.();note.textContent='الإطار والاسم فقط، دون مشهد.';};controls.append(stop);panel.append(controls,note,make('p','signature-fair','المؤثرات تجميلية وتحترم الكتم وتقليل الحركة.'));$('previewOptions').append(panel);
 const old=previewCleanup;previewCleanup=()=>{scene?.destroy?.();old();};
}

// Stay inside the active search / ownership filter. Previewing never equips an item.
function browseLooks(item,art){
 if(item.type!=='frame'&&item.type!=='dice')return;
 const shelf=visibleItems(profile()).filter(row=>row.type===item.type);
 const at=shelf.findIndex(row=>item.id===row.id);
 if(at<0||shelf.length<2)return;
 const count=make('span','sx-look-index',(at+1)+' / '+shelf.length);count.dir='ltr';
 art.append(count);
 // Five local thumbnails, one active 3D renderer. Keep the current catalogue order.
 if(item.type==='dice'){
  const rail=make('div','sx-die-picks'),p=profile();
  rail.setAttribute('role','group');rail.setAttribute('aria-label','معاينة النرود والأسعار');
  const start=Math.max(0,Math.min(at-2,shelf.length-5));
  for(const row of shelf.slice(start,start+5)){
   const pick=make('button'),frame=stillDice.indexOf(row.id),s=state(row,p);
   const label=s.owned?'مملوك':locked(row)?'مقفل':fmt(s.price);
   pick.type='button';pick.dataset.sample=row.id;
   pick.setAttribute('aria-pressed',String(row.id===item.id));
   pick.setAttribute('aria-label',row.name+'، '+label+(s.owned||locked(row)?'':' عملة'));
   const image=make('span',frame<0?'sx-die-name':'vault-die',frame<0?row.name:'');
   if(frame>=0)image.style.backgroundPosition=(frame%6)*20+'% '+(Math.floor(frame/6)*100/6)+'%';
   pick.append(image,make('small',null,label));
   pick.onclick=()=>{
    if(pending||row.id===previewId)return;
    openPreview(row);
    $('previewDialog').scrollTop=0;
    $('previewOptions').querySelector('[aria-pressed="true"]')?.focus?.({preventScroll:true});
   };
   rail.append(pick);
  }
  $('previewOptions').append(rail);
 }
 for(const [step,label] of [[-1,'السابق'],[1,'التالي']]){
  const target=shelf[(at+step+shelf.length)%shelf.length];
  const button=make('button','sx-look-step',step===1?'‹':'›');
  button.type='button';button.dir='ltr';button.dataset.step=String(step);
  button.setAttribute('aria-label',label+'، '+target.name);
  button.onclick=()=>{
   if(pending)return;
   openPreview(target);
   $('previewDialog').scrollTop=0;
   art.querySelector('[data-step="'+step+'"]')?.focus?.({preventScroll:true});
  };
  art.append(button);
 }
}

function tryDice(stage,options){
 const controls=make('div','sx-look-row'),result=make('output','sx-roll-note');
 result.setAttribute('aria-live','polite');
 for(const [mode,label] of [['random','ارمِ النرد للتجربة'],['six','جرّب الستة']]){
  const button=make('button','sx-try-button',label);button.type='button';button.dataset.trial=mode;
  button.onclick=async()=>{
   const buttons=controls.querySelectorAll('button');
   buttons.forEach(b=>b.disabled=true);
   try{
    const face=mode==='six'?6:window.BS_DICE.random();
    const audio=window.BS_AUDIO?.getSettings?.()||{};
    result.textContent='جاري الرمي…';
    await stage.roll(face);
    result.textContent=(mode==='six'?'معاينة الستة':'نتيجة التجربة '+face)+
     (audio.muted||audio.effects===false||audio.volume===0?' · الصوت مكتوم':'');
   }finally{buttons.forEach(b=>b.disabled=false);}
  };
  controls.append(button);
 }
 options.append(controls,result);
}

function tryFrame(stage,options){
 const row=make('div','sx-look-row');
 for(const [size,label] of [['full','الصورة الكبيرة'],['seat','بحجم اللعب']]){
  const button=make('button','sx-try-button',label);button.type='button';button.dataset.scale=size;
  button.setAttribute('aria-pressed',String(size==='full'));
  button.onclick=()=>{
   stage.classList.toggle('sx-seat-size',size==='seat');
   row.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  };
  row.append(button);
 }
 options.append(row);
}

let previewOrigin=null;
function openPreview(item,source){
 if(!$('previewDialog').open)previewOrigin=source||document.activeElement?.closest?.('button')||null;
 if($('previewGift'))$('previewGift').hidden=!canGift(item);
 if($('bagDialog').open)$('bagDialog').close();previewCleanup();previewId=item.id;$('previewMessage').textContent='';
 $('previewDialog').classList.toggle('seal-preview',isSpecial(item)||isSandal(item));
 $('previewDialog').classList.toggle('reply-preview',item.type==='emote');
 const t=tier(item);$('previewType').textContent=(isFace(item)?'فيسات التحدّي':TYPE_LABEL[item.type])+' · '+TIER[t];$('previewType').className='sx-chip tier-'+t;$('previewName').textContent=item.name;$('previewMaterial').textContent=item.type==='emote'?item.glyph+' إيموجي متحرك':item.type==='phrase'?'عبارة جاهزة':item.type==='move'?item.glyph+' حركة على اللوحة':subtitle(item);$('previewDescription').textContent=item.description;
 if(item.majlis){
  $('previewMaterial').textContent='تفاعل مع لاعب';
  $('previewDescription').textContent=item.description;
 }
 if(isSpecial(item)){
  $('previewMaterial').textContent=isFace(item)?'فيسات التحدّي':'ردود الحسم';
  $('previewDescription').textContent='';
 }
 const art=$('previewArt'),options=$('previewOptions');art.replaceChildren();art.className='sx-preview-stage tier-'+t;options.replaceChildren();let mounted=mountCollectible(art,item,{live:true}),boardGame=item.type==='table'&&window.BS_BALOOT_TABLES?'baloot':'jackaroo',seats=4;
 const replace=extra=>{mounted.dispose();art.replaceChildren();mounted=mountCollectible(art,item,{live:true,...extra});};
 if(item.type==='pawn'&&item.id!=='pawn-character')(window.BS_PIECES?.COLORS||[]).forEach((color,i)=>{const button=make('button','sx-swatch');button.type='button';button.style.setProperty('--swatch',color);button.setAttribute('aria-label','معاينة بلون اللاعب '+(i+1));button.onclick=()=>{options.querySelectorAll('.sx-swatch').forEach(b=>b.classList.toggle('active',b===button));replace({playerColor:color});};options.append(button);});
 /* 33.10.6: a table dresses the Baloot table only (الزهرة is gone) */
 if(item.type==='dice'){
  tryDice(mounted,options);
  if(item.jewel!=null)options.append(deskButton('عاينه مع شخصيتك',()=>{$('previewDialog').close();openLooks(item.id);},'sx-try-button'));
 }
 browseLooks(item,art);
 if(item.type==='frame')tryFrame(mounted,options);
 if(item.type==='emote'||item.sandal)sealPreview(item,options,art);
 else if(REACTION.has(item.type)){const play=make('button','sx-try-button',item.type==='move'?'شغّل الحركة':'جرّب على الشاشة');play.type='button';play.onclick=()=>window.BS_REACTIONS?.preview?.(item.id,$('previewDialog'));options.append(play);if(!window.BS_REACTIONS?.preview)play.hidden=true;}
 if(item.type==='entry'&&item.price>0){
  window.BS_MAJLIS?.warm?.(item.id);
  const tryIt=dual=>window.BS_MAJLIS?.previewEntry?.(item.id,profile().name,dual);
  const again=deskButton('جرّب دخولك',()=>tryIt(false),'sx-try-button');
  const duel=deskButton('معاينة مواجهة',()=>tryIt(true),'sx-try-button');
  options.append(again,duel);
 }
 if(item.type==='victory'){const play=make('button','sx-try-button','أعد الاحتفال');play.type='button';play.onclick=()=>replace({});options.append(play);}
 $('previewTry').hidden=item.type==='blockset';
 const [href,label]=item.id==='pawn-character'?TRY.character:TRY[item.type]||TRY.pawn;$('previewTry').href=href;$('previewTry').textContent=label;
 updatePreviewControls();previewCleanup=()=>mounted.dispose();if(!$('previewDialog').open)$('previewDialog').showModal();characterShowcase(item);signatureShowcase(item);legendShowcase(item);window.dispatchEvent(new CustomEvent('bs-shop-preview',{detail:item}));
}

/* ---------- bag ---------- */
// A fitting room never purchases or equips. The usual bag owns confirmation.
/* Gifts are a separate purchase. Display names are labels, usernames identify the recipient. */
const canGift=item=>item&&availableNow(item)&&item.price>0&&!item.retired&&!item.source&&onShelf.has(item.id);
const giftError=code=>({
 season_closed:'انتهت إتاحة الهدية هذا الشهر.',
 self_gift:'اختر لاعبًا غير حسابك',unavailable:'تعذّر الإهداء لهذا الحساب',invalid_gift:'هذه القطعة غير متاحة للإهداء',
 insufficient_coins:'رصيدك ما يكفي لهذه الهدية',already_owned:'القطعة موجودة عند اللاعب. رجّعنا لك العملات',
 price_changed:'تغيّر السعر. راجع الإجمالي الجديد',gift_limit:'انتظر قليلًا قبل إرسال هدية ثانية',
 unauthorized:'سجّل الدخول لإرسال الهدايا',gift_mismatch:'راجع سجل الهدايا قبل إعادة المحاولة'
}[code]||'تعذّر الاتصال. راجع سجل الهدايا عند رجوع الشبكة');
const giftsApi=async(session,order)=>{
 if(order&&window.BS_CAREER?.sendGift){
   if(session!==window.BS_SOCIAL?.sessionToken?.())throw Error('unauthorized');
   return window.BS_CAREER.sendGift(order);
 }
 const options={cache:'no-store',headers:{authorization:'Bearer '+session}};
 if(order){options.method='POST';options.headers['content-type']='application/json';options.body=JSON.stringify(order);}
 const response=await fetch('/api/social/gifts',options),data=await response.json();
 if(!response.ok||!data.ok)throw new Error(data.error||'network');
 if(session!==window.BS_SOCIAL?.sessionToken?.())throw new Error('unauthorized');
 return data;
};
function openGifts(selected,initial='send',recipient=''){
 if($('giftRoom')||pending)return;
 const S=window.BS_SOCIAL,session=S?.sessionToken?.(),dialog=make('dialog');
 const items=[...onShelf].map(id=>indexed.get(id)).filter(canGift);
 if(!items.length)return;
 let item=canGift(selected)?selected:items.find(i=>i.id==='move-tribute-rose')||items.find(i=>i.id==='dice-sapphire')||items[0];
 const current=()=>dialog.open&&S?.sessionToken?.()===session;
 let stage,order,version=0,working=false;
 dialog.id='giftRoom';dialog.dataset.owner=session?.split('.')[0]||'guest';dialog.setAttribute('aria-labelledby','giftTitle');
 dialog.innerHTML=`<header><div><small>متجر العباقرة</small><h2 id="giftTitle">الهدايا</h2></div>
  <button type="button" data-exit aria-label="إغلاق">×</button></header>
  <nav><button data-viewgift="send">أرسل هدية</button><button data-viewgift="inbox">سجل الهدايا</button></nav>
  <section data-send>
   <div class="gift-card"><div data-artgift></div><div><small>هدية من رصيدك</small><b data-name></b><strong data-amount></strong></div></div>
   <div class="gift-choices"><label>القسم<select data-kind></select></label><label>القطعة<select data-pick></select></label></div><div data-gift-gallery class="mg-shop-gallery" hidden aria-label="هدايا المجموعة"></div>
   <label data-buddies hidden>اختر من أصدقائك<select data-friend><option value="">اختر صديقًا</option></select></label>
   <label>اسم المستخدم لأي لاعب<input data-to dir="ltr" autocapitalize="none" autocomplete="off" spellcheck="false" maxlength="21" placeholder="@username"></label>
   <div data-confirm hidden><b></b><span dir="ltr"></span><p></p></div>
   <button data-submit type="button">تحقّق من اللاعب</button>
  </section>
  <section data-inbox hidden></section><output aria-live="polite"></output>`;
 document.body.append(dialog);
 const q=s=>dialog.querySelector(s),kind=q('[data-kind]'),pick=q('[data-pick]'),to=q('[data-to]'),buddy=q('[data-friend]'),send=q('[data-submit]'),note=q('output'),confirm=q('[data-confirm]'),inbox=q('[data-inbox]');
 function setBusy(flag){
   working=flag;
   for(const el of dialog.querySelectorAll('select,input,button:not([data-exit])'))if(!inbox.contains(el)||el.onclick)el.disabled=flag;
 }
 function reset(){
   version++;order=null;note.textContent='';confirm.hidden=true;
   send.textContent=session?'تحقّق من اللاعب':'سجّل الدخول للإهداء';
 }
 function draw(){
   reset();const target=q('[data-artgift]');stage?.dispose();target.replaceChildren();
   stage=mountCollectible(target,item,{live:item.fx?.startsWith('tribute-')||item.type==='entry'});
   q('[data-name]').textContent=item.name;q('[data-amount]').textContent=fmt(cost(item))+' عملة';
   const gallery=q('[data-gift-gallery]'),tributes=items.filter(i=>i.id.startsWith('move-tribute-')&&i.type===kind.value);
   gallery.replaceChildren();gallery.hidden=!tributes.length;
   if(tributes.length)for(const it of tributes){
    const b=make('button','mg-shop-tile');b.type='button';b.dataset.pickGift=it.id;b.setAttribute('aria-pressed',String(item.id===it.id));b.style.setProperty('--gift-color',it.color);
    const amount=make('small','mg-coin-value');amount.append(coin(),make('span',null,fmt(cost(it))));b.append(window.BS_MAJLIS?.art(it.id)||make('span',null,it.glyph),make('b',null,it.name),amount);
    b.onclick=()=>{pick.value=it.id;item=it;draw();};gallery.append(b);
   }

 }
 function fill(){
   pick.replaceChildren();
   for(const i of items.filter(row=>row.type===kind.value))pick.add(new Option(i.name,i.id));
   if(item.type===kind.value)pick.value=item.id;
   item=indexed.get(pick.value);draw();
 }
 for(const [type,name] of CATS)if(items.some(i=>i.type===type))kind.add(new Option(name,type));
 kind.value=item.type;
 kind.onchange=fill;pick.onchange=()=>{item=indexed.get(pick.value);draw();};
 buddy.onchange=()=>{to.value=buddy.value;reset();};
 to.oninput=()=>{buddy.value='';reset();};
 to.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(!order&&!working)send.click();}};
 const receipt=gift=>{
   const name=indexed.get(gift.item)?.name||'قطعة';
   if(gift.state==='refunded')return gift.error==='already_owned'?giftError(gift.error):'تعذّر التسليم، رجّعنا لك العملات';
   if(gift.state==='pending')return 'جاري التحقق من التسليم. تابعها في سجل الهدايا';
   return 'وصلت «'+name+'» إلى @'+gift.to;
 };
 async function history(){
   const ticket=++version;
   inbox.replaceChildren();note.textContent='جارٍ تحميل السجل…';
   if(!session){note.textContent='سجّل الدخول لعرض هدايا حسابك';return;}
   try{
     const rows=await giftsApi(session);
     if(!current()||ticket!==version)return;
     note.textContent='';
     for(const [key,title] of [['pending','بانتظار التأكيد'],['received','وصلتك'],['sent','أرسلتها']]){
       if(!rows[key].length)continue;
       inbox.append(make('h3',null,title));
       for(const gift of rows[key]){
         const incoming=key==='received',data=indexed.get(gift.item),el=make('div','gift-entry'),info=make('div');
         const when=new Date(gift.at).toLocaleDateString('ar-SA-u-ca-gregory',{day:'numeric',month:'short'});
         info.append(make('b',null,data?.name||'هدية'),make('small',null,(incoming?'من @'+gift.from:'إلى @'+gift.to)+' · '+when));
         el.append(info);const action=make('button');
         if(incoming&&data){
           action.textContent='اعرضها';
           action.onclick=()=>{dialog.close();openPreview(data);
            if(data.fx?.startsWith('tribute-'))window.BS_MAJLIS?.show(data.id,'هدية من @'+gift.from,data.name,$('previewArt'));
           };
         }else if(key==='pending'){
           action.textContent='تحقّق';
           action.onclick=()=>submit({id:gift.id,resume:true});
         }else{
           action.textContent=gift.state==='refunded'?'رجع المبلغ':'وصلت';action.disabled=true;
         }
         el.append(action);inbox.append(el);
       }
     }
     if(!inbox.children.length)note.textContent='هنا تظهر الهدايا اللي ترسلها وتوصلك';
   }catch(e){if(current()&&ticket===version)note.textContent=giftError(e.message);}
 }
 function tab(name){
   const show=name==='send';q('[data-send]').hidden=!show;inbox.hidden=show;
   for(const b of dialog.querySelectorAll('[data-viewgift]'))b.setAttribute('aria-pressed',String(b.dataset.viewgift===name));
   if(show){reset();return;}return history();
 }
 for(const b of dialog.querySelectorAll('[data-viewgift]'))b.onclick=()=>tab(b.dataset.viewgift);
 async function submit(body){
   setBusy(true);note.textContent='نتحقق من وصول الهدية…';
   try{
     const data=await giftsApi(session,body);
     if(!current()){await api().refresh().catch(()=>{});return;}
     if(body.resume||data.gift.state==='pending'||data.gift.state==='delivered'){
       await Promise.all([tab('inbox'),data.walletUpdated?Promise.resolve():api().refresh().catch(()=>{})]);
     }else reset();
     if(current()){note.textContent=receipt(data.gift);if(!body.resume&&data.gift.state==='delivered'){
       if(data.gift.item.startsWith('move-tribute-'))window.BS_MAJLIS?.show(data.gift.item,'وصلت الهدية','إلى @'+data.gift.to,dialog);
       else window.BS_AUDIO?.play?.('win',{volume:.24});
     }}
   }catch(error){
     if(!current())return;
     if(error.message==='price_changed')draw();
     note.textContent=giftError(error.message);
   }finally{if(current())setBusy(false);}
 }
 send.onclick=async()=>{
   if(!session){location.href='/social';return;}
   if(working||!current())return;
   if(order){
     if(order.price!==cost(item)){draw();note.textContent=giftError('price_changed');return;}
     await submit(order);return;
   }
   const username=to.value.trim().replace(/^@/,'').toLowerCase();
   if(!/^[a-z0-9_]{3,20}$/.test(username)){note.textContent='اكتب اسم المستخدم من 3 إلى 20 حرفًا إنجليزيًا أو رقمًا أو شرطة سفلية';return;}
   if(username===session.split('.')[0]){note.textContent=giftError('self_gift');return;}
   const ticket=++version;setBusy(true);note.textContent='نتحقق من الحساب…';
   try{
     const {profile:target}=await S.user(username);
     if(!current()||version!==ticket)return;
     if(!target||target.username!==username||!Number.isSafeInteger(target.createdAt))throw Error('unavailable');
     const price=cost(item);
     confirm.hidden=false;confirm.querySelector('b').textContent=target.displayName;
     confirm.querySelector('span').textContent='@'+target.username;
     confirm.querySelector('p').textContent='تهدي «'+item.name+'» بـ '+fmt(price)+' عملة؟';
     if(profile().coins<price){note.textContent=giftError('insufficient_coins');return;}
     order={id:crypto.randomUUID(),to:target.username,born:target.createdAt,item:item.id,price};
     note.textContent='سيبقى معك '+fmt(profile().coins-price)+' عملة';
     send.textContent='تأكيد وإرسال الهدية';
   }catch{if(current())note.textContent='ما قدرنا نتحقق من الحساب. راجع اسم المستخدم والاتصال';}
   finally{if(current())setBusy(false);}
 };
 q('[data-exit]').onclick=()=>dialog.close();
 dialog.onclose=()=>{version++;stage?.dispose();dialog.remove();};
 dialog.showModal();fill();tab(initial);if(recipient)to.value=recipient;
 if(session)S.me(true).then(data=>{
   if(!current()||!data?.friends?.length)return;
   for(const p of data.friends)buddy.add(new Option(p.displayName+' · @'+p.username,p.username));
   q('[data-buddies]').hidden=false;
 }).catch(()=>{});
}
function openRegalia(){
 const {dialog,body}=deskDialog('regaliaRoom','هدايا ودخول ملكي');
 const list=make('div','desk-list'),tabs=make('div','desk-tabs');
 const offers=core.CATALOG.filter(i=>i.type==='entry'||i.fx?.startsWith('tribute-'));
 function change(type){
   const collection=type==='princess',category=collection?'entry':type;
   list.replaceChildren();list.dataset.items=category;list.dataset.collection=type;list.scrollTop=0;
   for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.type===type));
   for(const it of offers.filter(i=>i.type===category&&(i.id==='entry-none'||(i.series==='princess')===collection)).sort((a,b)=>!a.price-!b.price)){
    const button=deskButton('',()=>{dialog.close();openPreview(it);});button.dataset.regalia=it.id;
    if(it.id===profile().equipped?.entry)button.dataset.active='yes';
    button.append(window.BS_MAJLIS?.art(it.id,true)||make('span',null,it.glyph||'♛'),make('b',null,it.name),make('small',null,it.id===profile().equipped?.entry?'مجهّز':profile().owned.includes(it.id)?'في خزانتك':fmt(cost(it))+' عملة'));
    list.append(button);
   }
   hint.textContent=collection?'جرّبي دخولك باسمك أو في مواجهة.':type==='entry'?'اختر مشهدك وجرّبه باسمك أو مع خصم.':'أهدِ الحركة للاعب، وتبقى معه عشان يشغّلها في الغرف.';
 }
 for(const [id,label] of [['princess','الأميرات'],['entry','الملكي'],['move','الهدايا']]){
   const tab=deskButton(label,()=>change(id));tab.dataset.type=id;tabs.append(tab);
 }
 const hint=make('p');body.append(tabs,hint,list);change('princess');
}
if($('regaliaOpen')){
 $('regaliaOpen').onclick=openRegalia;
 if(window.BS_MAJLIS)$('regaliaOpen').append(window.BS_MAJLIS.art('entry-rose'));
}
$('giftOpen')?.addEventListener('click',()=>openGifts());
$('giftLog')?.addEventListener('click',()=>openGifts(null,'inbox'));
$('previewGift')?.addEventListener('click',()=>{
 const item=indexed.get(previewId);if(!canGift(item))return;
 $('previewDialog').close();openGifts(item);
});
window.BS_SOCIAL?.events?.addEventListener?.('notification',e=>{
 if(e.detail?.type==='gift'&&$('giftLog'))$('giftLog').textContent='وصلتك هدية جديدة';
});
$('navyOpen')?.addEventListener('click',()=>openPreview(indexed.get('dice-sapphire'),$('navyOpen')));
function openLooks(focusId){
 if(pending||accountKey!==key()||$('fitRoom'))return;
 const owner=accountKey,store='atelier30:look:'+owner,dialog=make('dialog');
 const set=['frame','dice','character','ludoset','entry','victory'],stages={},fields={},initial=profile(),available=catalogue(initial).filter(item=>!item.source||initial.owned.includes(item.id));
 let remembered;
 try{remembered=JSON.parse(localStorage.getItem(store)||'null');}catch{}
 dialog.id='fitRoom';dialog.setAttribute('aria-labelledby','fitHeading');
 dialog.innerHTML=`<header><div><small>غرفة التجربة</small><h2 id="fitHeading">نسّق طقمك</h2></div>
  <button type="button" aria-label="إغلاق" data-exit>×</button></header>
  <div class="fit-scene"><div data-slot="frame"></div><div data-slot="character"></div><div data-slot="dice"></div><div data-slot="ludoset"></div><div data-slot="entry"></div><div data-slot="victory"></div></div>
  <div class="fit-actions fit-test"><button type="button" data-entry>جرّب الدخول</button><button type="button" data-win>جرّب الفوز</button></div>
  <div class="fit-picks"></div>
  <div class="fit-actions"><button type="button" data-roll>جرّب الرمية</button><button type="button" data-save>احفظ الطقم</button></div>
  <output aria-live="polite"></output>
  <div class="fit-kits"><button type="button" data-kit hidden></button><button type="button" data-rim hidden></button></div>
  <button type="button" data-add></button><small>تراجع السلة وتؤكد الشراء بنفسك</small>`;
 document.body.append(dialog);
 const get=s=>dialog.querySelector(s),note=get('output'),add=get('[data-add]');
 function current(){
  if(key()===owner&&accountKey===owner)return true;
  dialog.close();return false;
 }
 function selected(){return set.map(type=>fields[type].value);}
 function refresh(){
  if(!current())return;
  const p=profile(),ids=selected();
  const quote=core.cartQuote(p,ids,{now:now()});
  const missing=quote.missing.filter(id=>!bag.includes(id));
  const full=bag.length+missing.length>12;
  const price=quote.items.reduce((sum,item)=>sum+(missing.includes(item.id)?item.price:0),0);
  for(const line of quote.items){
    get('[data-cost="'+line.type+'"]').textContent=line.owned?'تملكها':bag.includes(line.id)?'في السلة':fmt(line.price)+' عملة';
  }
  note.textContent=full?'خفّف السلة أولًا، الحد 12 قطعة':quote.missing.length?'رصيدك '+fmt(p.coins)+' عملة':'تملك الطقم، تقدر تجهّزه من خزانتك';
  for(const [type,caption,selector] of [['dice','باقة النرد','[data-kit]'],['frame','باقة الإطار','[data-rim]']]){
   const chosen=fields[type].value;
   const kit=core.BUNDLES.find(b=>b.collection==='desk'&&b.items.includes(chosen));
   const offer=kit&&core.bundleQuote(p,kit.id,{now:now()});
   const bundle=get(selector);
   bundle.hidden=!offer?.missing.length||!quote.missing.includes(chosen);
   if(bundle.hidden)continue;
   bundle.disabled=pending;
   bundle.textContent=caption+' · '+fmt(offer.price);
   bundle.onclick=()=>{
    if(!current())return;
    if(profile().coins<offer.price)return openWallet(offer.price,kit.name);
    confirmSpend(kit.name,offer.price,()=>{dialog.close();return operate(()=>api().bundle(kit.id,{expectedPrice:offer.price}),'تم تجهيز '+kit.name+'.');},kit.items);
   };
  }
  add.disabled=full||pending;
  add.textContent=full?'السلة ممتلئة':missing.length?'أضف للسلة · '+fmt(price)+' عملة':quote.missing.length?'راجع السلة':'افتح خزانتي';
  return {missing,full,owned:!quote.missing.length};
 }
 function choose(type){
  const slot=get('[data-slot="'+type+'"]');
  stages[type]?.dispose();slot.replaceChildren();
  stages[type]=mountCollectible(slot,indexed.get(fields[type].value),{live:type!=='entry'&&type!=='victory'});
  if(type==='entry')get('[data-entry]').disabled=fields.entry.value==='entry-none';
 }
 for(const type of set){
  const label=make('label',null,type==='frame'?'إطار صورتك':TYPE_LABEL[type]);
  const field=fields[type]=make('select'),costLabel=make('b');
  field.id='fit-'+type;costLabel.dataset.cost=type;
  for(const item of available.filter(it=>it.type===type))field.add(new Option(item.name,item.id));
  if(!field.length){dialog.remove();return;}
  const saved=remembered?.[type];
  const pick=[type==='dice'&&typeof focusId==='string'?focusId:null,saved,typeof focusId==='string'?initial.equipped[type]:type==='frame'?'frame-burgundy':type==='dice'?'dice-burgundy':initial.equipped[type],type+'-pearl'].find(id=>Array.from(field.options).some(option=>option.value===id));
  if(pick)field.value=pick;
  label.append(field,costLabel);get('.fit-picks').append(label);
  field.onchange=()=>{if(current()){choose(type);refresh();}};
 }
 get('[data-exit]').onclick=()=>dialog.close();
 get('[data-entry]').onclick=()=>{if(current())window.BS_MAJLIS?.previewEntry?.(fields.entry.value,profile().name);};
 let winTimer;
 get('[data-win]').onclick=()=>{
  clearTimeout(winTimer);const slot=get('[data-slot="victory"]');
  stages.victory.dispose();slot.replaceChildren();slot.classList.add('fit-celebrate');
  stages.victory=mountCollectible(slot,indexed.get(fields.victory.value),{live:true});
  window.BS_AUDIO?.play?.('win',{volume:.23});
  winTimer=setTimeout(()=>{slot.classList.remove('fit-celebrate');if(dialog.open)choose('victory');},1800);
 };
 get('[data-roll]').onclick=async e=>{
  const button=e.currentTarget;button.disabled=true;
  try{await stages.dice.roll();}finally{button.disabled=false;}
 };
 get('[data-save]').onclick=()=>{
  if(!current())return;
  try{
   localStorage.setItem(store,JSON.stringify(Object.fromEntries(set.map(t=>[t,fields[t].value]))));
   note.textContent='حفظنا طقمك على هذا الجهاز للتجربة الجاية';
  }catch{note.textContent='تعذّر حفظ الطقم على هذا الجهاز';}
 };
 add.onclick=()=>{
  if(!current()||pending)return;
  const plan=refresh();if(!plan||plan.full)return;
  if(plan.owned){dialog.close();document.querySelector('[data-view="inventory"]').click();return;}
  if(plan.missing.length){bag.push(...plan.missing);checkout=null;saveLists();}
  dialog.close();render();openBag();
 };
 dialog.onclose=()=>{clearTimeout(winTimer);for(const stage of Object.values(stages))stage.dispose();dialog.remove();};
 dialog.refreshQuote=refresh;
 dialog.showModal();set.forEach(choose);refresh();
}
$('fitOpen')?.addEventListener('click',openLooks);
function openBag(){if($('previewDialog').open)$('previewDialog').close();renderBag();if(!$('bagDialog').open)$('bagDialog').showModal();}
function renderBag(){
 clearExpired();
 const target=$('bagItems'),scroll=target.scrollTop;clearArt(target);const p=profile();let quote={price:0,items:[]};
 if(bag.length)quote=core.cartQuote(p,bag,{now:now()});else target.append(make('p','sx-bag-empty','سلتك فارغة. اضغط + على أي قطعة لتضيفها هنا.'));
 for(const {id,owned,price} of quote.items){const item=indexed.get(id),row=make('div','atelier-bag-row sx-bag-row');row.dataset.bagItem=id;const art=make('div','sx-bag-art');mountCollectible(art,item);const copy=make('div');copy.append(make('h3',null,item.name),make('small',null,owned?'مملوكة · تجهيز دون تكلفة':TYPE_LABEL[item.type]+' · '+fmt(price)+' 🪙'));const remove=make('button','atelier-bag-remove','إزالة');remove.disabled=pending;remove.onclick=()=>{const at=bag.indexOf(id);bag=bag.filter(value=>value!==id);checkout=null;saveLists();render();($('bagItems').querySelectorAll('.atelier-bag-remove')[Math.min(at,bag.length-1)]||$('bagClose')).focus();};row.append(art,copy,remove);target.append(row);}
 if(Number.isFinite(scroll))target.scrollTop=scroll;
 $('bagTotal').textContent=String(quote.price);
 $('bagAfter').textContent=bag.length&&p.coins>=quote.price?'رصيدك بعد الشراء '+fmt(p.coins-quote.price)+' عملة':'';

 if(checkout&&checkout.price!==quote.price){
  checkout=null;
  $('bagMessage').textContent='تغيّر الإجمالي، راجع السعر الجديد قبل التأكيد.';
 }$('bagCheckout').disabled=pending||!bag.length;$('bagCheckout').textContent=pending?'جارٍ التأكيد…':p.coins<quote.price?'خيارات الرصيد · ينقصك '+fmt(quote.price-p.coins)+' عملة':'تأكيد الشراء والتجهيز';
}
$('bagCheckout').onclick=()=>{
 if(clearExpired()){renderBag();return;}
 if(!bag.length||pending)return;
 const quote=core.cartQuote(profile(),bag,{now:now()});
 if(quote.price!==Number($('bagTotal').textContent)){
  checkout=null;renderBag();
  return message('تغيّر سعر السلة. راجع الإجمالي الجديد ثم أكّد الشراء.',true);
 }
 if(profile().coins<quote.price)return openWallet(quote.price,'سلة المشتريات');
 checkout??={ids:[...bag],price:quote.price,id:crypto.randomUUID().replaceAll('-','')};
 const transaction=checkout,account=key();
 return operate(async()=>{
  await api().cart(transaction.ids,{expectedPrice:transaction.price,requestId:transaction.id});
  if(account!==key())throw Error('account_changed');
  bag=bag.filter(id=>!transaction.ids.includes(id));
  checkout=null;saveLists();$('bagDialog').close();
 },'أُضيفت مقتنيات السلة وتجهّزت داخل ألعابك.');
};

/* ---------- wiring ---------- */
function resetTools(){
 clearTimeout(searchTimer);rarity='';
 budgetOnly=false;unownedOnly=false;likedOnly=false;
 sort='featured';$('collectionSort').value=sort;
}
function updateFilterUrl(){
 try{
  const url=new URL(location.href);
  if(filter==='all')url.searchParams.delete('filter');else url.searchParams.set('filter',filter);
  history.replaceState({},'',url.pathname+url.search+url.hash);
 }catch{}
}
function setView(next){view=next;closePanel('storeServices');closePanel('catalogMenu');resetTools();window.scrollTo?.(0,0);filter='all';query='';$('collectionSearch').value='';render();try{const url=new URL(location.href);url.searchParams.set('view',view);url.searchParams.delete('filter');history.replaceState({},'',url.pathname+url.search);}catch{}}
document.querySelectorAll('[data-view]').forEach(button=>button.onclick=()=>setView(button.dataset.view));
$('walletButton').onclick=()=>setView('rewards');
$('collectionFilters').onclick=event=>{const button=event.target?.closest?.('[data-filter]')||(event.target?.dataset?.filter?event.target:null);if(!button)return;const id=button.dataset.filter;closePanel('catalogMenu');if(id==='favorites'||id==='all')likedOnly=false;filter=id;renderRail(profile());renderCollection(profile());$('collectionFilters').querySelector('[data-filter="'+id+'"]')?.focus?.();try{const url=new URL(location.href);if(id==='all')url.searchParams.delete('filter');else url.searchParams.set('filter',id);history.replaceState({},'',url.pathname+url.search+url.hash);}catch{}};
function searchNow(){
 clearTimeout(searchTimer);searchTimer=null;query=$('collectionSearch').value;renderCollection(profile());
}
$('collectionSearch').oninput=event=>{
 query=event.target.value;clearTimeout(searchTimer);
 // Coalesce rapid keyboard events, including Arabic predictive input.
 if(!query||typeof IntersectionObserver!=='function'){renderCollection(profile());return;}
 searchTimer=setTimeout(searchNow,120);
};
$('collectionSearch').addEventListener('search',searchNow);
$('collectionSearch').addEventListener('keydown',e=>{
 if(e.key==='Enter'){searchNow();$('collectionSearch').blur?.();}
});
$('shopTier').onchange=e=>{rarity=e.target.value;renderCollection(profile());};
$('removePicks').onclick=()=>selectShelf('all');
function closePanel(id){
 const panel=$(id);if(panel.open)panel.close();
}
function openPanel(id){
 const panel=$(id);if(panel.open)return;
 panel.showModal();panel.scrollTop=0;
}
$('openServices').onclick=()=>openPanel('storeServices');
$('browseCatalog').onclick=()=>{if(searchTimer||query!==$('collectionSearch').value)searchNow();openPanel('catalogMenu');};
for(const b of document.querySelectorAll('[data-dismiss]'))b.onclick=()=>closePanel(b.dataset.dismiss);
for(const id of ['catalogMenu','storeServices']){
 const panel=$(id);
 panel.addEventListener('click',e=>{if(e.target===panel)closePanel(id);});
}
$('catalogMenu').addEventListener('close',()=>{
 if(!$('collection').hidden&&!document.querySelector('dialog[open]'))jump('collection');
});
// Close before the original button handler opens its purchase/preview dialog.
$('shopJump').addEventListener('click',e=>{if(e.target.closest?.('button'))closePanel('storeServices');},true);
$('collectionSort').onchange=event=>{sort=event.target.value;renderCollection(profile());};
$('shopBudget').onclick=()=>{budgetOnly=!budgetOnly;renderCollection(profile());};
$('shopFresh').onclick=()=>{unownedOnly=!unownedOnly;renderCollection(profile());};
$('shopLikes').onclick=()=>{
 if(filter==='favorites'){filter='all';likedOnly=false;updateFilterUrl();renderRail(profile());}
 else likedOnly=!likedOnly;
 renderCollection(profile());
};
for(const pick of document.querySelectorAll('#quickPicks [data-pick]'))pick.onclick=()=>{
 $(pick.dataset.pick).click();
 jump('collection');
};
$('clearFilters').onclick=()=>{selectShelf('all');$('collectionSearch').focus();};
function jump(id){
 const section=$(id);
 if(!section||section.hidden)return;
 section.scrollIntoView?.({block:'start'});
}
for(const button of document.querySelectorAll('[data-jump]'))button.onclick=()=>jump(button.dataset.jump);
$('bagOpen').onclick=openBag;$('bagClose').onclick=()=>$('bagDialog').close();$('previewClose').onclick=()=>$('previewDialog').close();
$('previewDialog').addEventListener('close',()=>{
 if($('previewDialog').open)return;
 const origin=previewOrigin,id=previewId;
 previewCleanup();previewId=null;previewOrigin=null;
 // The same item can appear several screens below its feature tile. Keep the current scroll position.
 if($('bagDialog').open||document.querySelector('dialog[open]'))return;
 const tile=origin?.dataset?.luxe;
 const trigger=origin?.isConnected?origin:tile?document.querySelector('[data-luxe="'+tile+'"]'):null;
 const target=trigger||document.querySelector('[data-item="'+id+'"] [data-control="inspect"]')||$('collectionSearch');
 target?.focus({preventScroll:true});
});
$('bagDialog').addEventListener('close',()=>{$('bagMessage').textContent='';if(!$('previewDialog').open)$('bagOpen').focus({preventScroll:true});});
for(const dialog of [$('previewDialog'),$('bagDialog')]){
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
 dialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();dialog.close();return;}if(event.key!=='Tab')return;const controls=[...dialog.querySelectorAll('button,a,input,select')].filter(el=>!el.disabled&&!el.hidden&&!el.closest?.('[hidden]')),first=controls[0],last=controls.at(-1);if(!dialog.contains(document.activeElement)){event.preventDefault();first?.focus();}else if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}});
}
// A purchase may have completed in another signed-in browser. The server is
// authoritative. Combine focus + visibility + BFCache events into one refresh.
let resumeTimer=null,resuming=false;
function queueShopSync(){
 if(document.hidden||resuming||!api()?.account?.()||typeof api().refresh!=='function')return;
 clearTimeout(resumeTimer);
 resumeTimer=setTimeout(async()=>{
  resumeTimer=null;
  if(document.hidden||resuming||pending||!api()?.account?.())return;
  resuming=true;
  const account=key();
  try{await api().refresh();}
  catch{if(key()===account)message('تعذّر تحديث الخزانة. تأكّد من اتصالك ثم أعد فتح المتجر.',true);}
  finally{resuming=false;}
 },160);
}
window.addEventListener('focus',queueShopSync);
document.addEventListener('visibilitychange',queueShopSync);
window.addEventListener('pageshow',e=>{if(e.persisted)queueShopSync();});
window.addEventListener('pagehide',()=>{clearTimeout(resumeTimer);resumeTimer=null;});
window.addEventListener('bs-career-change',()=>{if(!pending||accountKey!==key())render();});window.addEventListener('storage',event=>{if(event.key?.startsWith('atelier30:')){bag=readList('bag');favorites=readList('favorites');checkout=null;render();}});
{const params=new URLSearchParams(location.search),initialView=params.get('view'),initialFilter=params.get('filter');if(['shop','inventory','rewards'].includes(initialView))view=initialView;else if(initialView==='missions')view='rewards';/* 33.2.0: the home and winner cards link to «مهماتك ومكافآتك» with view=missions */if(initialFilter&&(initialFilter==='favorites'||Object.hasOwn(TYPE_LABEL,initialFilter)))filter=initialFilter;}
function measure(){const h=document.querySelector('.sx-top')?.offsetHeight;if(h)document.body.style.setProperty('--sx-head',h+'px');}
window.addEventListener('resize',measure,{passive:true});measure();
$('banterOpen')?.addEventListener('click',openBanter);
$('walletOpen')?.addEventListener('click',()=>openWallet());
metalCollection();
accountKey=key();bag=readList('bag');favorites=readList('favorites');render();

const request=new URLSearchParams(location.search);
if(request.get('gifts')==='inbox')openGifts(null,'inbox');
else if(/^[a-z0-9_]{3,20}$/i.test(request.get('giftTo')||''))openGifts(indexed.get('move-tribute-falcon'),'send',request.get('giftTo'));
else if(request.has('regalia'))openRegalia();
if(view==='shop'&&location.hash==='#royalSets')window.requestAnimationFrame?.(()=>jump('royalSets'));
else if(view==='shop'&&location.hash==='#gems')window.requestAnimationFrame?.(()=>jump('gemShelf'));
else if(view==='shop'&&filter!=='all')window.requestAnimationFrame?.(()=>jump('collection'));
