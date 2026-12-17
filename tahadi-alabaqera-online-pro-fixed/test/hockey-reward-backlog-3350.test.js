import test from 'node:test';
import assert from 'node:assert/strict';
import {HockeyRoom} from '../src/hockey/hockey-room.js';

test('a failed Hockey receipt survives ready/rematch and a persisted room snapshot',async()=>{
 const room=Object.create(HockeyRoom.prototype),snapshots=[],deliveries=[];
 const now=Date.now();let fail=true;
 room.ready=Promise.resolve();room.chain=Promise.resolve();
 room.r={code:'950123',status:'finished',round:2,startedAt:now-30000,expiresAt:now+60000,g:{winner:0},
  players:[{id:'a',username:'alice',name:'Alice',connected:true,ready:true,connection:'a-conn'},{id:'b',username:'bob',name:'Bob',connected:true,ready:false,connection:'b-conn'}],target:5};
 room.ctx={storage:{put:async(_key,x)=>{snapshots.push(structuredClone(x))},setAlarm:async()=>{}},getWebSockets:()=>[]};
 room.env={BOARD_ROOMS:{idFromName:id=>id,get:username=>({fetch:async(_url,options)=>{
  const body=JSON.parse(options.body);deliveries.push({username,...body});
  return {ok:username!=='social:user:alice'||!fail};
 }})}};
 room.run=()=>{};
 await room.save();
 assert.equal(snapshots.at(-1).rewardBacklog.length,2);
 await room.retryRewards(now+1000);
 assert.deepEqual(room.r.rewardBacklog.map(j=>j.body.id),['hockey:950123:2:a']);
 await room.webSocketMessage({deserializeAttachment:()=>({id:'b',connection:'b-conn'})},JSON.stringify({type:'ready'}));
 const persisted=snapshots.at(-1);
 assert.equal(persisted.round,3);assert.equal(persisted.status,'playing');
 assert.deepEqual(persisted.rewardBacklog.map(j=>j.body.id),['hockey:950123:2:a']);
 room.r=structuredClone(persisted);fail=false;
 await room.retryRewards(now+30000);
 assert.equal(room.r.rewardBacklog.length,0);
 assert.deepEqual(deliveries.map(j=>[j.id,j.win]),[['hockey:950123:2:a',true],['hockey:950123:2:b',false],['hockey:950123:2:a',true]]);
});
