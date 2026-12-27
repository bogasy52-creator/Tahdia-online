import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {environment,api} from './worker-harness.mjs';
import {createDOM} from './dom-harness.mjs';
import {Career} from '../src/career/core.js';
// 33.24.0: pieces taken off the shelves (owners keep them)
const OFF_SHELF=new Set(['dice-porcelain','dice-smoke','dice-milled','phrase-club-1','phrase-club-2','phrase-club-3','phrase-club-4','phrase-club-5','phrase-club-6','phrase-shock','move-tomato','emote-devil']);

async function boardRoom(game='zahra'){
 const env=environment(),created=await api(env,'/api/board/rooms',{game,name:'A',playerLimit:2});
 assert.equal(created.response.status,200,JSON.stringify(created.data));
 const {instance,ctx}=env.BOARD_ROOMS.peek(created.data.code);await ctx.ready;
 const host=instance.addPlayer('مضيف','host'),guest=instance.addPlayer('ضيف','guest'),inbox={[host.id]:[],[guest.id]:[]};
 const sockets=new Map();for(const p of [host,guest]){const socket={deserializeAttachment:()=>({playerId:p.id}),send:raw=>inbox[p.id].push(JSON.parse(raw))};sockets.set(p.id,socket);ctx.sockets.push(socket);}
 return {instance,ctx,host,guest,inbox,send:(p,msg)=>instance.webSocketMessage(sockets.get(p.id),JSON.stringify(msg))};
}

test('emoji, phrases and moves are owned with coins but never take an equipment slot',()=>{
 assert.deepEqual([...new Set(Career.REACTIONS.map(i=>i.type))].sort(),['emote','move','phrase']);
 for(const item of Career.REACTIONS){assert.ok(Career.CATALOG.includes(item));assert.ok(item.glyph,item.id);if(item.type==='phrase')assert.ok(item.text,item.id);assert.ok(Career.STOREFRONT.includes(item.id)||OFF_SHELF.has(item.id),item.id);}
 assert.equal(new Set(Career.CATALOG.map(i=>i.id)).size,Career.CATALOG.length);
 let p=Career.normalize({coins:50000});
 for(const item of Career.REACTIONS.filter(i=>i.price===0&&!i.source))assert.ok(p.owned.includes(item.id),item.id);
 assert.ok(!p.owned.includes('move-sovereign'));
 p=Career.purchase(p,'emote-crown');assert.ok(p.owned.includes('emote-crown'));assert.deepEqual(Object.keys(p.equipped).sort(),[...Career.SLOTS].sort());
 p=Career.equip(p,'emote-crown');assert.equal(p.equipped.emote,undefined);
 const quote=Career.bundleQuote(p,'react-show');p=Career.purchaseBundle(p,'react-show',{expectedPrice:quote.price});
 assert.ok(['move-fireworks','move-lightning','move-goldrain'].every(id=>p.owned.includes(id)));assert.equal(p.equipped.move,undefined);
 const cart=Career.cartQuote(p,['phrase-genius','pawn-orb']);p=Career.purchaseCart(p,['phrase-genius','pawn-orb'],{expectedPrice:cart.price,requestId:'reactions-cart-0001'});
 assert.equal(p.equipped.pawn,'pawn-orb');assert.equal(p.equipped.phrase,undefined);
 assert.deepEqual(Object.keys(Career.normalize({equipped:{emote:'emote-clap',pawn:'pawn-classic'}}).equipped).sort(),[...Career.SLOTS].sort());
 assert.throws(()=>Career.purchase(Career.normalize({coins:9999}),'move-sovereign'),/item_locked/);
 for(let day=0;day<120;day++)assert.ok(Career.STOREFRONT.includes(Career.dailyOffer(Date.UTC(2026,9,1)+day*864e5).id));
 assert.equal(Career.reactionOf('clap').id,'emote-clap');assert.equal(Career.reactionOf('gg').id,'phrase-gg');assert.equal(Career.reactionOf('<b>hi</b>'),null);
});

test('a room relays a bought reaction only for the account that owns it, and keeps short ids for older pages',async t=>{
 const r=await boardRoom();let now=5_000_000;t.mock.method(Date,'now',()=>now);
 await r.send(r.guest,{type:'emote',emote:'emote-crown'});
 assert.equal(r.inbox[r.host.id].length,0,'a locked reaction is not relayed');assert.deepEqual(r.inbox[r.guest.id],[{type:'emote-locked',emote:'emote-crown'}]);
 r.guest.reactions=['emote-crown'];now+=2000;await r.send(r.guest,{type:'emote',emote:'emote-crown'});
 assert.deepEqual({...r.inbox[r.host.id][0],at:0},{type:'emote',from:r.guest.id,name:'ضيف',emote:'emote-crown',at:0});
 now+=2000;await r.send(r.guest,{type:'emote',emote:'emote-clap'});assert.equal(r.inbox[r.host.id].at(-1).emote,'clap');
 now+=2000;await r.send(r.guest,{type:'emote',emote:'phrase-hello'});assert.equal(r.inbox[r.host.id].at(-1).emote,'phrase-hello');
});

test('board-wide moves have their own slower limit and never pass for free when bought ones are missing',async t=>{
 const r=await boardRoom('jackaroo');let now=7_000_000;t.mock.method(Date,'now',()=>now);r.host.reactions=['move-fireworks'];
 await r.send(r.host,{type:'emote',emote:'move-confetti'});now+=1000;await r.send(r.host,{type:'emote',emote:'move-fireworks'});
 assert.equal(r.inbox[r.guest.id].length,1,'33.9.0: a second move within 1.4 seconds is dropped');
 now+=2000;await r.send(r.host,{type:'emote',emote:'emote-wow'});assert.equal(r.inbox[r.guest.id].length,2,'emoji are not slowed by moves');
 for(let i=0;i<40;i++){now+=1500;await r.send(r.host,{type:'emote',emote:'move-confetti'});}
 const recent=r.inbox[r.guest.id].filter(m=>m.emote==='move-confetti'&&m.at>now-60000).length;assert.ok(recent<=20,'at most twenty moves a minute');
 now+=10000;await r.send(r.guest,{type:'emote',emote:'move-goldrain'});assert.equal(r.inbox[r.host.id].filter(m=>m.emote==='move-goldrain').length,0);
});

test('the reactions an account bought arrive with the room connection, never from the page',async t=>{
 const originalPair=globalThis.WebSocketPair,OriginalResponse=globalThis.Response;
 globalThis.WebSocketPair=class{constructor(){for(let i=0;i<2;i++)this[i]={send(){},serializeAttachment(v){this.attachment=v},deserializeAttachment(){return this.attachment},close(){}};}};
 globalThis.Response=class extends OriginalResponse{constructor(body,init){if(init?.status===101){super(null,{status:200,headers:init.headers});Object.defineProperty(this,'status',{value:101});this.webSocket=init.webSocket;}else super(body,init);}};
 t.after(()=>{globalThis.WebSocketPair=originalPair;globalThis.Response=OriginalResponse;});
 const env=environment(),created=await api(env,'/api/board/rooms',{game:'jackaroo',name:'A',playerLimit:4}),{instance,ctx}=env.BOARD_ROOMS.peek(created.data.code);await ctx.ready;
 const host=instance.addPlayer('A','host');
 const first=await instance.fetch(new Request('https://board.internal/ws?name=A',{headers:{upgrade:'websocket','sec-websocket-protocol':'busraj-v1, rt.'+host.token,'x-bs-reactions':'["emote-crown","pawn-orb","<x>","emote-crown","emote-clap"]'}}));
 assert.equal(first.status,101);assert.deepEqual(instance.room.players[host.id].reactions,['emote-crown'],'only paid reactions are kept, once');
 await instance.fetch(new Request('https://board.internal/ws?name=A',{headers:{upgrade:'websocket','sec-websocket-protocol':'busraj-v1, rt.'+host.token}}));
 assert.deepEqual(instance.room.players[host.id].reactions,[],'a connection without an account keeps only the free reactions');
 const edge=await readFile(new URL('../src/index.js',import.meta.url),'utf8');
 assert.match(edge,/headers\.delete\('x-bs-reactions'\)/,'the Worker drops a page-supplied list before it adds the verified one');
});

async function page({owned=[],signed=false}={}){
 const h=await createDOM('zahra.html');await h.runFile('assets/js/profile-core.js');
 const p=h.context.BS_CAREER_CORE.normalize({coins:500,owned});h.context.BS_CAREER={get:()=>p,account:()=>signed?'reem22':null,refresh:async()=>p};
 await h.runFile('assets/js/reactions-v31.js');
 return {h,$:id=>h.doc.getElementById(id),q:s=>h.doc.querySelector(s),all:s=>h.doc.querySelectorAll(s)};
}
const local=h=>{h.context.BS_TABLE={active:true,mode:'local',bots:[1],players:[{index:0,name:'أنت'},{index:1,name:'سالم'}]};h.doc.body.classList.add('game-running');};

test('a local table shows the reaction button on the board, free reactions first and locked ones with a shop link',async()=>{
 const {h,q,all}=await page();
 assert.equal(q('.rx-fab').hidden,true,'nothing shows before a game starts');
 local(h);h.context.BS_REACTIONS.open();
 assert.equal(q('.rx-fab').hidden,false);assert.equal(q('.rx-fab').parentElement,h.doc.getElementById('board').parentElement);
 assert.equal(q('#rxSheet').hidden,false);assert.equal(all('.rx-tab').length,3);
 assert.ok(!q('[data-reaction="emote-clap"]').classList.contains('is-locked'));assert.ok(q('[data-reaction="emote-crown"]').classList.contains('is-locked'));
 assert.ok(!q('[data-reaction="move-sovereign"]'),'the manager move is not offered to players');
 q('[data-reaction="emote-crown"]').click();const note=q('.rx-lock-note');assert.ok(note);assert.match(note.textContent,new RegExp(String(Career.CATALOG.find(i=>i.id==='emote-crown').price)));const link=note.querySelector('a');assert.match(String(link.getAttribute('href')||link.href),/\/shop\?filter=emote/);
 q('.rx-tab[data-tab="phrase"]').click();assert.ok(q('[data-reaction="phrase-hello"]'));assert.ok(q('[data-reaction="phrase-genius"].is-locked'));
});

test('sending on a local table shows it at once, starts the cool-down and a bot may answer',async t=>{
 const {h,q,all}=await page();local(h);t.mock.method(Math,'random',()=>.1);
 h.context.BS_REACTIONS.open();q('[data-reaction="emote-laugh"]').click();
 assert.equal(q('#rxSheet').hidden,true,'33.9.8: the sheet closes so the reaction is seen');assert.ok(q('.rx-fab').classList.contains('is-cooling'));
 assert.equal(all('.rx-emote').length,1);assert.match(q('.rx-emote').textContent,/😂/);assert.match(q('.rx-emote').textContent,/أنت/);
 assert.equal(h.context.BS_REACTIONS.send('emote-fire'),false,'a second reaction inside the cool-down is ignored');
 for(const timer of [...h.timers.values()].filter(t=>t.ms>=1100&&t.ms<=2400))timer.fn();
 assert.ok([...all('.rx-emote'),...all('.rx-phrase')].some(e=>/سالم/.test(e.textContent)),'the bot answered with its name');
});

test('online rooms send the short id for old reactions, ask paid ones to sign in, and show incoming moves',async()=>{
 const {h,q,all}=await page({owned:['emote-crown']}),sent=[];
 h.context.dispatchEvent({type:'bs-board-room',detail:{client:{react:id=>{sent.push(id);return true}},state:{me:{id:'p1'}}}});
 h.context.BS_REACTIONS.open();q('[data-reaction="emote-clap"]').click();assert.deepEqual(sent,['clap']);
 h.context.BS_REACTIONS.open();q('[data-reaction="emote-crown"]').click();assert.deepEqual(sent,['clap'],'a guest cannot use a bought reaction online');assert.match(q('.rx-lock-note').textContent,/سجّل الدخول/);
 h.context.dispatchEvent({type:'bs-board-emote',detail:{from:'p2',name:'فهد',emote:'move-fireworks'}});
 assert.match(q('.rx-banner').textContent,/فهد/);assert.match(q('.rx-banner').textContent,/ألعاب نارية/);
 h.context.dispatchEvent({type:'bs-board-emote',detail:{from:'p2',name:'فهد',emote:'bogus'}});assert.equal(all('.rx-banner').length,1);
 h.context.dispatchEvent({type:'bs-board-emote',detail:{from:'p1',name:'أنا',emote:'gg'}});assert.match(q('.rx-phrase').textContent,/أنت/);
});

test('a signed-in owner of a paid reaction can send it online',async()=>{
 const {h,q}=await page({owned:['emote-crown'],signed:true}),sent=[];
 h.context.dispatchEvent({type:'bs-board-room',detail:{client:{react:id=>{sent.push(id);return true}},state:{me:{id:'p1'}}}});
 h.context.BS_REACTIONS.open();q('[data-reaction="emote-crown"]').click();assert.deepEqual(sent,['emote-crown']);
});

test('the nine club emotes include three free seals, and buying a seal twice charges once',()=>{
 const seals=Career.REACTIONS.filter(it=>it.seal);
 assert.deepEqual(seals.map(it=>it.seal).sort(),[1,2,3,4,5,6,7,8,9]);
 const p=Career.normalize({coins:70000,owned:['emote-crown']});
 assert.equal(seals.filter(i=>!i.price).length,3);
 for(const it of seals){
  assert.equal(it.type,'emote');
  assert.equal(p.owned.includes(it.id),!it.price);
  const acquired=Career.purchase(p,it.id,{expectedPrice:it.price});
  const repeated=Career.purchase(acquired,it.id);
  assert.equal(repeated.coins,p.coins-it.price);
  assert.ok(repeated.owned.includes(it.id)&&repeated.owned.includes('emote-crown'));
  assert.deepEqual(repeated.equipped,p.equipped);
 }
 assert.throws(()=>Career.purchase(Career.normalize({coins:100}),'emote-mate'),/insufficient_coins/);
});

test('quick emotes are local to the account, capped at four and rechecked against ownership',async()=>{
 const {h,q,all}=await page({signed:true,owned:['emote-mate']});
 const c=h.context,rx=c.BS_REACTIONS,store=new Map();
 c.localStorage={getItem:key=>store.get(key),setItem:(key,v)=>store.set(key,v)};
 local(h);rx.open();
 assert.equal(rx.pin('phrase-gg'),'locked');
 assert.equal(rx.pin('emote-throne'),'locked');
 assert.equal(rx.pin('emote-mate'),'added');
 assert.equal(rx.pin('emote-read'),'added');
 q('.rx-pin-edit').click();
 q('[data-reaction="emote-lastreply"]').click();
 assert.equal(all('.rx-emote').length,0,'editing must not send any reaction');
 assert.equal(q('[data-reaction="emote-throne"]').disabled,true);
 assert.equal(rx.pin('emote-crack'),'added');
 assert.equal(rx.pin('emote-clap'),'full');
 assert.deepEqual([...rx.pinned()],['emote-crack','emote-lastreply','emote-read','emote-mate']);
 assert.equal(q('.rx-item').dataset.reaction,'emote-crack');
 assert.equal(rx.pin('emote-crack'),'removed');
 c.BS_CAREER.account=()=>null;
 assert.deepEqual([...rx.pinned()],[]);
 assert.equal(rx.pin('emote-clap'),'added');
 c.BS_CAREER.account=()=>'reem22';
 c.BS_CAREER.get=()=>Career.normalize({});
 assert.deepEqual([...rx.pinned()],['emote-lastreply','emote-read']);
 assert.equal(rx.send('emote-mate'),false);
 assert.equal(all('.rx-emote').length,0);
 rx.close();rx.open();
 q('[data-reaction="emote-lastreply"]').click();
 assert.ok(q('.rx-emote').classList.contains('rx-seal'));
 assert.match(q('.rx-emote').textContent,/الضحكة لي/);
 c.localStorage={getItem:()=>'{',setItem:()=>{throw Error('unavailable')}};
 assert.deepEqual([...rx.pinned()],[]);
 assert.equal(rx.pin('emote-read'),'storage');
});

test('rooms relay free club emotes and reject a paid one until it is owned',async t=>{
 const r=await boardRoom();let now=8_000_000;t.mock.method(Date,'now',()=>now);
 const send=async emote=>{now+=5000;await r.send(r.guest,{type:'emote',emote});};
 await send('emote-mate');
 assert.equal(r.inbox[r.host.id].length,0);
 assert.equal(r.inbox[r.guest.id].at(-1).type,'emote-locked');
 await send('emote-read');
 assert.equal(r.inbox[r.host.id].at(-1).emote,'emote-read');
 r.guest.reactions=['emote-mate'];
 await send('emote-mate');
 assert.equal(r.inbox[r.host.id].at(-1).emote,'emote-mate');
});

test('face artwork is unique, old faces keep their visibility and the free wink works without a purchase',async()=>{
 const {h,q,all}=await page();
 const faces=Career.REACTIONS.filter(it=>it.face),rx=h.context.BS_REACTIONS;
 assert.equal(faces.length,36);
 assert.equal(new Set(faces.map(it=>it.face)).size,faces.length);
 const sprites=new Set();
 for(const it of faces){
  assert.ok(it.face>=1&&it.face<=36);
  const icon=rx.faceArt(it),image=icon.querySelector('img');
  assert.ok(icon.dataset.mood);
  assert.match(image.src,/\/faces-[012]\.webp$/);
  sprites.add([image.src,image.style.left,image.style.top].join('/'));
  assert.equal(icon.querySelector('.rx-fallback').textContent,it.glyph);
 }
 assert.equal(sprites.size,faces.length);
 assert.ok(Career.normalize({}).owned.includes('emote-wink'));
 local(h);rx.open();q('[data-scope="faces"]').click();
 assert.equal(all('.rx-item').length,faces.filter(it=>Career.STOREFRONT.includes(it.id)).length);
 assert.ok(!q('[data-reaction="emote-devil"]'));
 assert.ok(q('[data-reaction="emote-wink"]'));
 q('[data-scope="ready"]').click();
 assert.ok(all('.rx-item').every(button=>rx.access(button.dataset.reaction).ok));
 assert.ok(!q('[data-reaction="emote-cool"]'));
});

test('replacing a full shortcut list is explicit and cannot grant an unowned face',async()=>{
 const {h}=await page(),rx=h.context.BS_REACTIONS,store=new Map();
 h.context.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 for(const key of ['wow','laugh','wink','angry'])assert.equal(rx.pin('emote-'+key),'added');
 const before=[...rx.pinned()];
 assert.equal(rx.pin('emote-cool','emote-wink'),'locked');
 assert.equal(rx.pin('emote-cackle','emote-grumpy'),'changed');
 assert.equal(rx.pin('emote-cackle'),'full');
 assert.deepEqual([...rx.pinned()],before);
 assert.equal(rx.pin('emote-cackle','emote-wink'),'replaced');
 assert.deepEqual([...rx.pinned()],['emote-angry','emote-cackle','emote-laugh','emote-wow']);
});

test('simultaneous faces use different positions, avoid generic board effects and replace only the same sender',async()=>{
 const {h,q,all}=await page(),rx=h.context.BS_REACTIONS;local(h);
 h.context.matchMedia=()=>({matches:false});
 const send=(from,face)=>rx.show({emote:'emote-'+face,from,name:from});
 send('a','laugh');send('b','rage');send('c','wow');
 assert.equal(all('.rx-emote').length,3);
 assert.equal(new Set(all('.rx-emote').map(n=>n.style.left)).size,3);
 assert.equal(all('.fx-pop').length,0,'board reward animation would hide the wow face');
 assert.ok(q('.rx-accent'));
 send('a','wink');
 assert.equal(all('.rx-emote').length,3);
 assert.equal(all('.rx-emote').filter(n=>n.dataset.author==='id-a').length,1);
 const node=rx.faceArt(Career.reactionOf('emote-cool'));
 let played=0;h.context.BS_AUDIO={getSettings:()=>({muted:true}),tone:()=>{played++}};
 h.context.matchMedia=()=>({matches:true});
 rx.previewFace('emote-cool',node);
 assert.equal(node.querySelector('.rx-accent'),null);assert.equal(played,0);
});

test('table moves preserve prior purchases, free coffee is independent of the gift, and replies address the sender',async()=>{
 const {h,q}=await page(),rx=h.context.BS_REACTIONS;
 const moves=Career.REACTIONS.filter(it=>it.majlis);
 assert.equal(moves.length,8);
 for(const [id,price] of [['move-pour-coffee',0],['move-hit-slipper',0],['move-crown',Career.CATALOG.find(i=>i.id==='move-crown').price],['move-slow-clap',Career.CATALOG.find(i=>i.id==='move-slow-clap').price]]){
  const it=Career.reactionOf(id);
  assert.ok(it.target&&it.majlis&&Career.STOREFRONT.includes(id));
  assert.equal(it.price,price);
  assert.equal(rx.moveArt(it).dataset.move,it.majlis);
 }
 assert.ok(Career.reactionOf('move-tribute-coffee').price>0);
 const normalized=Career.normalize({owned:['move-slow-clap','move-crown']});
 assert.ok(moves.every(it=>normalized.owned.includes(it.id)===(it.drop!=='banter')));
 const sent=[];
 h.context.BS_BOARD_ROOM={client:{react:(id,to)=>{sent.push([id,to]);return true}},state:{me:{id:'host'},players:[{id:'host',name:'أنت'},{id:'guest',name:'بدر'}]}};
 rx.open();
 rx.show({from:'guest',name:'بدر',to:'host',emote:'move-pour-coffee'});
 q('.rx-reply-line').click();
 assert.deepEqual(sent,[['move-pour-coffee','guest']]);
});

test('a directed move is addressed to the exact room ID, never another player or the sender',async t=>{
 const r=await boardRoom();let now=8_000_000;t.mock.method(Date,'now',()=>now);
 const third=r.instance.addPlayer('ضيف ثانٍ','guest'),thirdInbox=[];
 r.ctx.sockets.push({deserializeAttachment:()=>({playerId:third.id}),send:raw=>thirdInbox.push(JSON.parse(raw))});
 await r.send(r.host,{type:'emote',emote:'move-hit-slipper',to:'foreign-seat'});
 await r.send(r.host,{type:'emote',emote:'move-hit-slipper',to:r.host.id});
 assert.equal(thirdInbox.length,0);
 await r.send(r.host,{type:'emote',emote:'move-hit-slipper',to:third.id});
 assert.equal(thirdInbox.at(-1).to,third.id);
 assert.equal(r.inbox[r.guest.id].at(-1).to,third.id);
 assert.equal(r.inbox[r.host.id].at(-1).to,third.id);
});
test('visual target uses stable ID and local card index even when names repeat or the bottom row is chosen',async()=>{
 const {h,q}=await page(),rx=h.context.BS_REACTIONS;
 const list=[{id:'host',index:0,name:'مضيف'},{id:'top',index:1,name:'اسم مكرر'},{id:'bottom',index:2,name:'اسم مكرر'}];h.context.BS_BOARD_ROOM={client:{react:()=>true},state:{me:{id:'host'},players:list}};
 const rect=(x,y)=>({left:x-25,top:y-20,right:x+25,bottom:y+20,width:50,height:40});
 for(const [index,x,y] of [[0,200,620],[1,56,120],[2,330,640]]){
  const card=h.doc.createElement('div');card.dataset.playerTag=String(index);card.setAttribute('data-player-tag',String(index));card.getBoundingClientRect=()=>rect(x,y);h.doc.body.append(card);
 }
 rx.open();rx.show({from:'host',name:'مضيف',to:'bottom',emote:'move-hit-slipper'});
 const foot=q('.rx-toss');assert.ok(foot);assert.equal(foot.dataset.destination,'bottom');assert.equal(foot.style.left,'330px');assert.equal(foot.style.top,'640px');
 rx.show({from:'host',name:'مضيف',to:'top',emote:'move-hit-tomato'});
 const tomato=q('.rx-toss');assert.equal(tomato.dataset.destination,'top');assert.equal(tomato.style.left,'56px');assert.equal(tomato.style.top,'120px');
});

test('the table collection grants four freebies and only charges once per new piece',()=>{
 const drop=Career.REACTIONS.filter(it=>it.drop==='banter');
 assert.equal(drop.length,20);
 assert.equal(drop.filter(it=>it.face).length,12);
 assert.equal(drop.filter(it=>it.type==='phrase').length,4);
 assert.equal(drop.filter(it=>it.sandal).length,4);
 assert.equal(drop.filter(it=>!it.price).length,4);
 const fresh=Career.normalize({coins:16000});
 for(const it of drop){
  assert.ok(Career.STOREFRONT.includes(it.id),it.id);
  assert.equal(fresh.owned.includes(it.id),!it.price,it.id);
  if(!it.price)continue;
  assert.throws(()=>Career.purchase(fresh,it.id,{expectedPrice:it.price+1}),/price_changed/);
  assert.throws(()=>Career.purchase({coins:0},it.id),/insufficient_coins/);
  const bought=Career.purchase(fresh,it.id,{expectedPrice:it.price});
  assert.equal(bought.coins,16000-it.price);
  assert.ok(bought.owned.includes(it.id));
  assert.equal(Career.purchase(bought,it.id).coins,bought.coins);
  assert.deepEqual(fresh.equipped,bought.equipped);
 }
});

test('all five sandals keep their own art and target and require server ownership',async t=>{
 const r=await boardRoom(),{h}=await page(),rx=h.context.BS_REACTIONS;
 let now=9_000_000;t.mock.method(Date,'now',()=>now);
 const styles=new Set();
 for(const it of Career.REACTIONS.filter(it=>it.sandal)){
  const art=rx.moveArt(it);
  assert.equal(art.dataset.move,it.majlis);
  styles.add(art.dataset.move);
  const send=()=>r.send(r.host,{type:'emote',emote:it.id,to:r.guest.id});
  if(it.price){
   const before=r.inbox[r.guest.id].length;
   await send();
   assert.equal(r.inbox[r.guest.id].length,before);
   assert.equal(r.inbox[r.host.id].at(-1).type,'emote-locked');
   r.host.reactions=[it.id];now+=2000;
  }
  await send();
  const received=r.inbox[r.guest.id].at(-1);
  assert.equal(received.emote,it.id);
  assert.equal(received.to,r.guest.id);
  now+=2000;
 }
 assert.equal(styles.size,5);
});

test('a reply to a premium throw uses the free sandal unless the recipient owns that throw',async()=>{
 for(const [owns,signed] of [[false,true],[true,false],[true,true]]){
  const {h,q}=await page({signed,owned:owns?['move-sultan']:[]}),rx=h.context.BS_REACTIONS,sent=[];
  h.context.BS_BOARD_ROOM={client:{react:(id,to)=>{sent.push([id,to]);return true}},state:{me:{id:'host'},players:[{id:'host',name:'أنت'},{id:'guest',name:'بدر'}]}};
  rx.open();
  rx.show({from:'guest',name:'بدر',to:'host',emote:'move-sultan'});
  q('.rx-reply-line').click();
  assert.deepEqual(sent,[[owns&&signed?'move-sultan':'move-hit-slipper','guest']]);
 }
});
