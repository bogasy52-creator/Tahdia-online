import test from 'node:test';
import assert from 'node:assert/strict';
import {assignArenaSeat,claimArenaSeat,liveArenaHolds,reserveArenaSeat} from '../src/rooms/arena-seat-holds.js';

function table(overrides={}){return{capacity:2,players:[],quick:true,status:'lobby',...overrides};}

test('the destination room counts outstanding holds, and only the matching modern join claims one',()=>{
 const r=table(),first=reserveArenaSeat(r,true,0),second=reserveArenaSeat(r,true,1);
 assert.ok(first.ticket&&second.ticket&&first.ticket!==second.ticket);
 assert.equal(reserveArenaSeat(r,true,2),null);
 assert.equal(claimArenaSeat(r,'',3),false);
 assert.equal(claimArenaSeat(r,second.ticket,4),true);
 r.players.push('second');
 assert.equal(claimArenaSeat(r,second.ticket,5),false);
 assert.equal(claimArenaSeat(r,first.ticket,6),true);
});

test('older players can use legacy allocations without taking a newer client’s held seat',()=>{
 const r=table(),first=reserveArenaSeat(r,true,0);
 reserveArenaSeat(r,false,1);
 assert.equal(claimArenaSeat(r,'',2),true);
 r.players.push('legacy');
 assert.equal(claimArenaSeat(r,'',3),false);
 assert.equal(claimArenaSeat(r,first.ticket,4),true);
});

test('an expired hold is recyclable, and private or linked rooms are never enrolled',()=>{
 const r=table(),hold=reserveArenaSeat(r,true,0);
 assert.equal(claimArenaSeat(r,hold.ticket,hold.until+1),false);
 assert.equal(liveArenaHolds(r,hold.until+1).length,0);
 assert.ok(reserveArenaSeat(r,false,hold.until+2));
 for(const overrides of [{quick:false},{partyLink:{}},{tournament:{}},{status:'playing'}])
  assert.equal(reserveArenaSeat(table(overrides),true,0),null);
});

test('matchmaking returns to the oldest waiting table after an abandoned hold',async()=>{
 let now=0,stored,sequence=0;const rooms=new Map();
 const storage={get:async()=>stored,put:async(_key,value)=>{stored=structuredClone(value);}};
 const take=()=>assignArenaSeat({storage,key:'queue',ticketed:true,now,unavailable:'not available',
  code:()=>String(++sequence),
  initialize:async code=>{rooms.set(code,table());return new Response(null,{status:201});},
  reserve:async(code,ticketed)=>{const r=rooms.get(code),hold=r&&reserveArenaSeat(r,ticketed,now);return Response.json(hold||{}, {status:hold?201:409});}
 }).then(res=>res.json());
 const first=await take(),abandoned=await take(),third=await take();
 assert.equal(first.code,abandoned.code);
 assert.notEqual(third.code,first.code);
 const r=rooms.get(first.code);
 assert.ok(claimArenaSeat(r,first.ticket,now));
 r.players.push('waiting');
 now=abandoned.expiresAt+1;
 const replacement=await take();
 assert.equal(replacement.code,first.code);
 assert.equal(r.players.length,1);
});
