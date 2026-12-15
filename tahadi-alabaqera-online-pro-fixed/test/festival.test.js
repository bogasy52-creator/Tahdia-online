import test from 'node:test';
import assert from 'node:assert/strict';
import {environment,api,signup} from './worker-harness.mjs';
import {Career as C} from '../src/career/core.js';
import {LEADERBOARD_OBJECT,periodBounds} from '../src/leaderboard/leaderboard.js';
import {start,view,move,tick} from '../src/festival/game.js';
const make=(mode,n=2)=>{
 const r={mode,step:1,seats:Array.from({length:n},(_,i)=>({name:'user'+i,key:crypto.randomUUID()}))};
 start(r,1000);return r;
};
const act=(r,i,type,fields={})=>move(r,i,{step:r.step,type,...fields},r.until?r.until-1:1001);
const expire=r=>assert.equal(tick(r,r.until),true);
const peek=(r,i=0)=>view(r,i,999);
const post=(env,b,token)=>api(env,'/api/festival',b,token);

test('a secret bid, a bluff and a private estimate stay sealed until both bids are in',()=>{
 const r=make('auction'),seen=peek(r);
 assert(!('value' in seen)&&!('change'in seen.lot)&&!('key'in seen.seats[1]));
 assert(r.value>=seen.hint[0]&&r.value<=seen.hint[1]);
 act(r,0,'signal',{signal:2});
 assert.throws(()=>act(r,0,'signal',{signal:1}));
 assert.throws(()=>act(r,1,'bid',{amount:301}));
 act(r,1,'bid',{amount:9});assert.equal(peek(r).ownBid,undefined);
 assert(!('inputs'in peek(r)));assert.equal(peek(r).count,1);
 assert.throws(()=>act(r,1,'bid',{amount:7}));
 act(r,0,'bid',{amount:9});assert.equal(peek(r).result.winner,1);
 assert.equal(r.wallet[1],291);assert.equal(r.scores[1],r.value-9);
 assert.throws(()=>move(r,1,{step:seen.step,type:'bid',amount:0},1002));
 expire(r);assert.equal(r.round,2);
 while(r.stage!=='end')expire(r);
 assert.deepEqual(peek(r).winners,[1]);
 act(r,0,'again');assert.equal(r.stage,'end');act(r,1,'again');assert.equal(r.round,1);
});
test('the market supports private counteroffers, acceptance once, sale to bank and ownership checks',()=>{
 const r=make('market',3);
 for(const i of [0,1,2])act(r,i,'bid',{amount:i?0:22});
 expire(r);assert.equal(r.stage,'trade');
 assert.throws(()=>act(r,2,'sell',{property:1}));
 act(r,0,'offer',{property:1,to:1,price:190});assert.deepEqual(peek(r,2).offers,[]);
 assert.throws(()=>act(r,0,'accept',{id:1}));
 act(r,1,'offer',{property:1,to:0,price:115});
 assert.throws(()=>act(r,1,'accept',{id:1}));
 act(r,0,'accept',{id:2});assert.deepEqual(r.wallet,[593,385,500]);
 assert.equal(r.properties[0].owner,1);assert.throws(()=>act(r,0,'accept',{id:2}));
 assert.throws(()=>act(r,0,'offer',{property:1,to:1,price:940}));
 const value=r.properties[0].value;
 act(r,1,'sell',{property:1});assert.equal(r.wallet[1],385+Math.floor(.9*value));
 for(const i of [0,1,2])act(r,i,'done');assert.equal(r.round,2);
});
test('a spy sees only the category, secret ballots and the final escape choice',()=>{
 const r=make('spy',3),spy=r.spy,other=(spy+1)%3;
 assert(!peek(r,spy).word);assert(peek(r,other).word);
 for(const i of [0,1,2])act(r,i,'clue',{text:'دليل '+i});
 assert.equal(peek(r,spy).clues[other],'دليل '+other);
 assert.throws(()=>act(r,spy,'vote',{seat:spy}));
 for(const i of [0,1,2])act(r,i,'vote',{seat:i===spy?other:spy});
 assert.equal(r.stage,'escape');assert.equal(peek(r,other).options,undefined);
 assert.throws(()=>act(r,other,'escape',{word:r.word}));
 act(r,spy,'escape',{word:r.word});assert.deepEqual(peek(r).winners,[spy]);
});
test('the drawing canvas conceals the answer, validates coordinates and rotates the artist',()=>{
 const r=make('sketch'),a=r.artist,i=1-a,stroke={color:0,size:2,points:[0,2,45,57]};
 assert.equal(peek(r,i).word,undefined);assert(peek(r,a).word);
 assert.throws(()=>act(r,i,'stroke',stroke));
 assert.throws(()=>act(r,a,'stroke',{...stroke,points:[0,1001]}));
 act(r,a,'stroke',stroke);assert.deepEqual(peek(r,i).lines,[stroke]);
 act(r,a,'undo');assert.deepEqual(r.lines,[]);
 act(r,a,'stroke',stroke);act(r,i,'guess',{text:'ال'+r.word});
 assert.equal(r.scores[i],3);assert.equal(r.scores[a],2);expire(r);
 assert.equal(r.artist,i);assert.deepEqual(r.lines,[]);
});
test('a derby is best of three, the loser picks next and a tied round preserves its original identity',()=>{
 const r=make('derby');
 assert.throws(()=>act(r,1,'pick',{game:'auction'}));
 act(r,0,'pick',{game:'auction'});
 for(let j=0;j<2;j++){act(r,0,'bid',{amount:0});act(r,1,'bid',{amount:0});expire(r);}
 assert(r.tie);expire(r);expire(r);assert(r.tie);
 act(r,0,'answer',{value:r.answer});expire(r);expire(r);
 assert.equal(r.chooser,1);assert.equal(r.history[0].game,'auction');assert(!peek(r,1).choices.includes('auction'));
 assert.throws(()=>act(r,1,'pick',{game:'auction'}));
 act(r,1,'pick',{game:'flash'});
 for(let j=0;j<3;j++){act(r,0,'answer',{value:r.answer});expire(r);expire(r);}
 assert.equal(r.stage,'end');assert.deepEqual(r.series,[2,0]);assert.deepEqual(r.outcome.winners,[0]);
});
test('every full look has five different slots and charges once only for missing pieces',()=>{
 assert.equal(C.REGALIA.length,8);
 for(const set of C.REGALIA){
  assert(set.items.every(id=>C.STOREFRONT.includes(id)));
  assert.deepEqual(set.items.map(id=>C.CATALOG.find(i=>i.id===id).type),['entry','dice','frame','ludoset','victory']);
  const initial=C.purchase(C.normalize({coins:200000}),set.items[0]),q=C.bundleQuote(initial,set.id);
  assert.deepEqual(q.missing,set.items.filter(id=>!initial.owned.includes(id)));assert.equal(q.price,Math.floor(q.originalPrice*.75));
  assert.throws(()=>C.purchaseBundle(initial,set.id,{expectedPrice:q.price+1}));
  const c=C.purchaseBundle(initial,set.id,{expectedPrice:q.price});assert.equal(c.coins,initial.coins-q.price);
  assert(set.items.every(id=>Object.values(c.equipped).includes(id)));assert.equal(C.bundleQuote(c,set.id).price,0);
 }
 for(const id of ['title-festival','title-podium'])assert.throws(()=>C.purchase({},id),/item_locked/);
});
test('room tokens are personal and a guest can never start the host’s room or overfill the derby',async()=>{
 const env=environment(),a=(await post(env,{type:'create',mode:'derby',name:'ريم'})).data;
 const {code}=a.state;
 const b=(await post(env,{type:'join',code,name:'هند'})).data;
 assert.notEqual(a.key,b.key);
 assert.equal((await post(env,{type:'join',code,name:'فهد'})).response.status,409);
 assert.equal((await post(env,{type:'state',code,key:'invalid'})).response.status,401);
 assert.equal((await post(env,{type:'start',step:1,code,key:b.key})).response.status,409);
 await post(env,{type:'leave',code,key:a.key});
 const r=(await post(env,{type:'state',code,key:b.key})).data.state;
 assert.equal(r.me,0);assert.deepEqual(r.seats,[{name:'هند',username:''}]);
});
test('an authenticated completed match reports one server score per player across repeated polls',async()=>{
 const env=environment(),a=(await signup(env,'playfirst')).data,b=(await signup(env,'playsecond')).data;
 const host=(await post(env,{type:'create',mode:'auction',name:'ignore'},a.token)).data;
 const code=host.state.code;
 const guest=(await post(env,{type:'join',code},b.token)).data;
 const cmd=async(key,type,fields={})=>(await post(env,{key,type,code,...fields})).data.state;
 let v=await cmd(host.key,'start',{step:1});
 const object=env.BOARD_ROOMS.peek('festival:v1:'+code).instance;
 object.festivalState.started-=35000;
 for(let i=0;i<4;i++){
  await cmd(host.key,'bid',{step:v.step,amount:1});await cmd(guest.key,'bid',{step:v.step,amount:0});
  object.festivalState.until=Date.now()-1;
  v=await cmd(host.key,'state');
 }
 assert.equal(v.stage,'end');assert(v.ranked);assert.deepEqual(v.winners,[0]);await cmd(guest.key,'state');
 for(const user of [a,b]){
  const response=await api(env,'/api/festival/season',null,user.token);
  assert.equal(response.data.table.me.points,user===a?250:80);
  assert.equal(response.data.table.me.games,1);
 }
});
test('server-owned monthly rankings and a durable receipt guard against duplicate and forged awards',async()=>{
 const env=environment(),a=(await signup(env,'playerali')).data,season='/api/festival/season';
 const {key}=periodBounds('season'),db=env.BOARD_ROOMS.peek('social:user:playerali').ctx.storage;
 assert.equal((await api(env,season,{key,claim:'badge',coins:99999,points:2500},a.token)).response.status,409);
 await env.BOARD_ROOMS.peek(LEADERBOARD_OBJECT).ctx.storage.put('season:'+key+':p:playerali',{u:'playerali',p:1500,g:6,w:6});
 const before=C.normalize(await db.get('career')||{}).coins;
 const claim=()=>api(env,season,{key,claim:'badge',coins:5000},a.token);
 const results=await Promise.all([claim(),claim()]);assert(results.every(r=>r.data.rewards.find(x=>x.id==='badge').claimed));
 const c=await db.get('career');assert(c.owned.includes('title-festival'));assert.equal(c.coins,before+150);
 await db.put('career',{...c,receipts:[]});await claim();assert.equal((await db.get('career')).coins,c.coins);
 assert.equal((await api(env,season,{key:'2020-01',claim:'badge'},a.token)).response.status,409);
});
test('only the previous three podium places qualify, and only during the next month',async()=>{
 const env=environment(),a=(await signup(env,'champion')).data,season='/api/festival/season';
 const {key,previous,startsAt}=periodBounds('season');
 const account=env.BOARD_ROOMS.peek('social:user:champion'),db=account.ctx.storage;
 const board=env.BOARD_ROOMS.peek(LEADERBOARD_OBJECT).ctx.storage;
 const row={u:'champion',p:2300,w:9,g:10};
 await board.put('season:'+previous+':top',[row]);
 const claim=()=>api(env,season,{key,claim:'podium'},a.token);
 assert.equal((await claim()).response.status,409);
 account.instance.social.profile.createdAt=startsAt-86400000;
 const before=C.normalize(await db.get('career')||{}).coins;
 const response=await claim();assert.equal(response.response.status,200);
 assert.equal(response.data.rewards.at(-1).coins,1000);await claim();
 const c=await db.get('career');assert.equal(c.coins,before+1000);assert(c.owned.includes('title-podium'));
});
