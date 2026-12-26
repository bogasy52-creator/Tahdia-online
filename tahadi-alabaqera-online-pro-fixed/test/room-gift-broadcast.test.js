import test from 'node:test';
import assert from 'node:assert/strict';
import {environment,api,signup} from './worker-harness.mjs';
import {Career} from '../src/career/core.js';
const giftId='move-tribute-rose',price=Career.itemPrice(giftId,Date.now());
test('delivered match gifts reach sender, receiver and spectators once without changing game state or inflating wallet',async()=>{
 const env=environment(),accounts=await Promise.all(['giftalice','giftbob','giftcharlie','giftdavid'].map(async n=>(await signup(env,n)).data));
 const [a,b,c,d]=accounts;
 await env.BOARD_ROOMS.peek('social:user:'+a.profile.username).ctx.storage.put('career',Career.normalize({coins:price+300}));
 const all=await api(env,'/api/board/rooms',{game:'zahra',variant:'ludo',seats:4,name:'A'});
 const {instance:board,ctx}=env.BOARD_ROOMS.peek(all.data.code);await ctx.ready;
 const messages=accounts.map(()=>[]);
 const players=accounts.map((acct,i)=>{const p=board.addPlayer(acct.profile.displayName,i?'guest':'host');p.username=acct.profile.username;p.accountBirth=acct.profile.createdAt;ctx.sockets.push({deserializeAttachment:()=>({playerId:p.id}),send:s=>messages[i].push(JSON.parse(s))});return p;});
 await board.webSocketMessage(ctx.sockets[0],JSON.stringify({type:'start'}));
 const r=board.room;assert.equal(r.status,'playing');
 const version=r.version,order={id:crypto.randomUUID(),item:giftId,price,to:b.profile.username,born:b.profile.createdAt,room:{code:r.code,startedAt:r.startedAt}};
 const send=()=>api(env,'/api/social/gifts',order,a.token);
 for(let i=0;i<2;i++){const res=await send();assert.equal(res.data.gift.state,'delivered');assert.equal(res.data.announced,true);assert.equal(res.data.wallet.username,a.profile.username);assert.equal(res.data.wallet.career.coins,300);}
 for(const packets of messages){const got=packets.filter(p=>p.type==='room-gift');assert.equal(got.length,1);assert.equal(got[0].fromName,players[0].name);assert.equal(got[0].toName,players[1].name);assert.equal(got[0].item,giftId);assert.equal(got[0].price,undefined);assert.equal(got[0].wallet,undefined);}
 assert.equal(r.version,version);
 const ac=(await api(env,'/api/social/career',undefined,a.token)).data.career,bc=(await api(env,'/api/social/career',undefined,b.token)).data.career;
 assert.equal(ac.coins,300);assert.equal(bc.owned.filter(x=>x===giftId).length,1);assert.equal(bc.coins,100);
 const duplicate=await api(env,'/api/social/gifts',{...order,id:crypto.randomUUID()},a.token);assert.notEqual(duplicate.data.gift?.state,'delivered');
 assert.ok(messages.every(m=>m.filter(p=>p.type==='room-gift').length===1));
 // A public caller can't deliver arbitrary room packets.
 await WorkerFetch(env,r.code,order);assert.ok(messages.every(m=>m.filter(p=>p.type==='room-gift').length===1));
});
async function WorkerFetch(env,code,order){const {default:worker}=await import('../src/index.js');return worker.fetch(new Request('https://game.test/api/board/rooms/'+code+'/gift-announcement',{method:'POST',body:JSON.stringify({gift:order})}),env)}
