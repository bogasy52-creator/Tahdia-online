import test from 'node:test';
import assert from 'node:assert/strict';
import {environment,api,signup} from './worker-harness.mjs';
import {Career} from '../src/career/core.js';
const giftId='move-tribute-rose',price=Career.itemPrice(giftId,Date.now());
test('delivered match gifts reach sender, receiver and spectators once without changing game state or inflating wallet',async()=>{
 const env=environment(),accounts=await Promise.all(['giftalice','giftbob','giftcharlie','giftdavid'].map(async n=>(await signup(env,n)).data));
 const [a,b,c,d]=accounts;
 await env.BOARD_ROOMS.peek('social:user:'+a.profile.username).ctx.storage.put('career',Career.normalize({coins:price*2+300}));
 const all=await api(env,'/api/board/rooms',{game:'zahra',variant:'ludo',seats:4,name:'A'});
 const {instance:board,ctx}=env.BOARD_ROOMS.peek(all.data.code);await ctx.ready;
 const messages=accounts.map(()=>[]);
 const players=accounts.map((acct,i)=>{const p=board.addPlayer(acct.profile.displayName,i?'guest':'host');p.username=acct.profile.username;p.accountBirth=acct.profile.createdAt;ctx.sockets.push({deserializeAttachment:()=>({playerId:p.id}),send:s=>messages[i].push(JSON.parse(s))});return p;});
 await board.webSocketMessage(ctx.sockets[0],JSON.stringify({type:'start'}));
 const r=board.room;assert.equal(r.status,'playing');
 const version=r.version,order={id:crypto.randomUUID(),item:giftId,price,to:b.profile.username,born:b.profile.createdAt,room:{code:r.code,startedAt:r.startedAt}};
 const send=()=>api(env,'/api/social/gifts',order,a.token);
 for(let i=0;i<2;i++){const res=await send();assert.equal(res.data.gift.state,'delivered');assert.equal(res.data.announced,true);assert.equal(res.data.wallet.username,a.profile.username);assert.equal(res.data.wallet.career.coins,price+300);}
 for(const packets of messages){const got=packets.filter(p=>p.type==='room-gift');assert.equal(got.length,1);assert.equal(got[0].fromName,players[0].name);assert.equal(got[0].toName,players[1].name);assert.equal(got[0].item,giftId);assert.equal(got[0].price,undefined);assert.equal(got[0].wallet,undefined);}
 assert.equal(r.version,version);
 const ac=(await api(env,'/api/social/career',undefined,a.token)).data.career,bc=(await api(env,'/api/social/career',undefined,b.token)).data.career;
 assert.equal(ac.coins,price+300);assert.equal(bc.owned.filter(x=>x===giftId).length,1);assert.equal(bc.coins,100);
 const repeatOrder={...order,id:crypto.randomUUID()};
 const repeat=await api(env,'/api/social/gifts',repeatOrder,a.token);assert.equal(repeat.data.gift?.state,'delivered');
 assert.equal(repeat.data.wallet.career.coins,300);assert.equal(repeat.data.gift.charged,price);
 assert.ok(messages.every(m=>m.filter(p=>p.type==='room-gift').length===2));
 assert.equal(new Set(messages[0].filter(p=>p.type==='room-gift').map(p=>p.ref)).size,2);
 const again=await api(env,'/api/social/gifts',{id:repeatOrder.id,resume:true},a.token);assert.equal(again.data.gift.ref,repeat.data.gift.ref);
 assert.equal(again.data.wallet.career.coins,300);
 assert.ok(messages.every(m=>m.filter(p=>p.type==='room-gift').length===2));
 const receiver=(await api(env,'/api/social/career',undefined,b.token)).data.career;
 assert.equal(receiver.owned.filter(x=>x===giftId).length,1);assert.equal(receiver.coins,100);
 // A reconnect gets the last confirmations, and never an old match.
 const replay=[];await board.replayRoomGifts({send:x=>replay.push(JSON.parse(x))});
 assert.deepEqual(replay,messages[0].filter(p=>p.type==='room-gift'));r.startedAt+=1;
 const stale=[];await board.replayRoomGifts({send:x=>stale.push(JSON.parse(x))});assert.equal(stale.length,0);
 const invalid=await api(env,'/api/social/gifts',{...order,id:crypto.randomUUID()},a.token);
 assert.equal(invalid.data.error,'room_unavailable');
 assert.equal((await api(env,'/api/social/career',undefined,a.token)).data.career.coins,300);
 // A public caller can't deliver arbitrary room packets.
 await WorkerFetch(env,r.code,order);assert.ok(messages.every(m=>m.filter(p=>p.type==='room-gift').length===2));
});
async function WorkerFetch(env,code,order){const {default:worker}=await import('../src/index.js');return worker.fetch(new Request('https://game.test/api/board/rooms/'+code+'/gift-announcement',{method:'POST',body:JSON.stringify({gift:order})}),env)}
