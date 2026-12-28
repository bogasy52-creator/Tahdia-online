import assert from 'node:assert/strict';
import {Career} from '../src/career/core.js';
import {createRuntime} from './local-runtime-v26.mjs';
const rt=await createRuntime(),sockets=[];
const call=async(path,body,token)=>{
 const res=await rt.mf.dispatchFetch('https://game.test'+path,{method:body?'POST':'GET',headers:{origin:'https://game.test','content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
 const data=await res.json();return {status:res.status,...data};
};
const signup=async username=>{
 const res=await call('/api/social/signup',{username,displayName:username,password:crypto.randomUUID()+'X5!'});
 assert.equal(res.status,201);return res;
};
const wallet=async p=>(await call('/api/social/career',null,p.token)).career;
const give=(p,body)=>call('/api/social/gifts',body,p.token);
const connect=async(room,account,{host=false,reconnect}={})=>{
 const protocol=['busraj-v1','st.'+account.token,...(host?['hk.'+room.hostKey]:[]),...(reconnect?['rt.'+reconnect]:[])];
 const response=await rt.mf.dispatchFetch('https://game.test/api/board/rooms/'+room.code+'/ws?game=zahra&name=GiftQA',{headers:{upgrade:'websocket','sec-websocket-protocol':protocol.join(',')}});
 assert.equal(response.status,101,response.status===101?'':await response.text());
 const socket=response.webSocket,p={socket,messages:[],latest:null};sockets.push(socket);
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data);p.messages.push(m);if(m.state)p.latest=m.state;});socket.accept();
 p.wait=async predicate=>{for(let i=0;i<150;i++){const found=p.messages.find(predicate);if(found)return found;await new Promise(r=>setTimeout(r,100));}throw Error('WebSocket timed out '+JSON.stringify(p.latest));};
 const welcome=await p.wait(m=>m.type==='welcome');p.id=welcome.playerId;p.reconnect=welcome.token;return p;
};
try{
 const [owner,normal,target,spectator]=await Promise.all(['bosrag','giftother','giftreceiver','giftwatcher'].map(signup));
 const giftItem='move-tribute-rose',price=Career.itemPrice(giftItem);
 const admin=(acct,amount)=>call('/api/social/admin/action',{username:acct.profile.username,action:'coins',amount,requestId:crypto.randomUUID()},owner.token);
 assert.equal((await admin(owner,-100)).ok,true);
 assert.equal((await admin(normal,price*2)).ok,true);
 assert.equal((await wallet(owner)).coins,0);
 const room=await call('/api/board/rooms',{game:'zahra',variant:'ludo',name:'GiftQA',seats:4});assert(room.ok);
 const players=[await connect(room,owner,{host:true})];
 for(const acct of [normal,target,spectator])players.push(await connect(room,acct));
 players[0].socket.send(JSON.stringify({type:'start'}));
 const match=(await players[0].wait(m=>m.state?.status==='playing')).state;
 const order=(acct=target,extra={})=>({to:acct.profile.username,born:acct.profile.createdAt,price,item:giftItem,id:crypto.randomUUID(),room:{code:room.code,startedAt:match.startedAt},...extra});
 const g=order(),dups=await Promise.all([give(owner,g),give(owner,g)]);
 assert(dups.every(x=>x.gift?.state==='delivered'&&x.gift.charged===0&&x.gift.adminFree));
 assert.equal(dups[0].gift.ref,dups[1].gift.ref);assert.equal((await wallet(owner)).coins,0);
 const paid=order(),paidRes=await give(normal,{...paid,adminFree:true,charged:0,role:'owner'});
 assert.equal(paidRes.gift?.state,'delivered');assert.equal(paidRes.gift.charged,price);assert.equal((await wallet(normal)).coins,price+100);
 const free=await give(owner,order());assert.equal(free.gift.state,'delivered');assert.notEqual(free.gift.ref,dups[0].gift.ref);
 for(const p of players){
  await p.wait(m=>m.type==='room-gift'&&m.ref===free.gift.ref);
  const gifts=p.messages.filter(m=>m.type==='room-gift');assert.equal(gifts.length,3);assert.equal(new Set(gifts.map(m=>m.ref)).size,3);
  assert(gifts.every(m=>m.fromName&&m.toName&&!m.wallet&&m.price==null));
 }
 players[3].socket.close(1000,'test reconnect');
 const off=await give(owner,order());assert.equal(off.gift.state,'delivered');
 const recovered=await connect(room,spectator,{reconnect:players[3].reconnect});
 await recovered.wait(m=>m.type==='room-gift'&&m.ref===off.gift.ref);
 assert.equal(recovered.messages[0].type,'welcome');
 const stale=await give(owner,order(target,{room:{code:room.code,startedAt:match.startedAt+1}}));assert.equal(stale.error,'room_unavailable');
 assert.equal((await wallet(owner)).coins,0);
 const history=await call('/api/social/gifts',null,target.token);assert.equal(history.received.length,4);
 const received=await wallet(target);assert.equal(received.coins,100);assert.equal(received.owned.filter(x=>x===giftItem).length,1);
 await call('/api/social/block',{username:owner.profile.username},target.token);
 const reject=await give(owner,order());assert.equal(reject.gift?.state,'refunded');assert.equal(reject.gift.charged,0);assert.equal((await wallet(owner)).coins,0);
 console.log('PASS: real workerd / SQLite / WebSockets, owner zero-balance, spoof rejection/debit, concurrent duplicate, repeat tribute, all four seats, disconnect/reconnect replay, stale room refusal, blocked recipient no inflation, unique inventory.');
}finally{for(const socket of sockets)try{socket.close(1000,'done');}catch{} await rt.dispose();}
