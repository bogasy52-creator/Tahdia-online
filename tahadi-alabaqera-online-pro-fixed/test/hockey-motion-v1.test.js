import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HockeyRoom} from '../src/hockey/hockey-room.js';
import {createGame,step} from '../public/assets/js/hockey/core.js';
import {expandMotion} from '../public/assets/js/hockey/motion.js';
import {hockeyPerspective} from '../public/assets/js/hockey/online.js';

function setup(){
 const players=['a','b'].map(id=>({id,connection:id,connected:true,ready:true,name:'لاعب '+id,seq:2}));
 const sockets=players.map(({id},i)=>({
   deserializeAttachment:()=>({id,connection:id,motion:i===0}),
   send(text){ this.last=JSON.parse(text).state;this.bytes=Buffer.byteLength(text); }
 }));
 const room=Object.create(HockeyRoom.prototype);
 room.ctx={getWebSockets:()=>sockets};
 room.r={players,g:createGame({mode:'two'}),status:'playing',code:'950000',round:1,frame:0,hits:[1,2]};
 room.broadcast();
 return {room,sockets};
}
test('opted-in hockey motion preserves scores, strikes and both perspectives after dropped updates',()=>{
 const {room,sockets:[a,b]}=setup();
 let base=a.last,full=0,small=0;
 for(let i=1;i<=150;i++){
  room.r.frame=i;
  const g=room.r.g;
  g.strikers[0].tx=300+150*Math.sin(i/6);
  if(i===57){g.puck.x=300;g.puck.y=3;g.puck.vy=-720;}
  step(g,1/30);
  room.broadcast(true);
  full+=b.bytes;small+=a.bytes;
  assert.ok(b.last.players);
  assert.equal(Boolean(a.last.motion),i%30!==0);
  if(i>39&&i<68)continue;
  const s=expandMotion(a.last,base);
  assert.deepEqual(s.g.score,g.score);
  assert.deepEqual(s.g.events,g.events);
  assert.deepEqual(s.hits,room.r.hits);
  assert.equal(s.g.phase,g.phase);
  for(const seat of [0,1]){
   const own=hockeyPerspective(s.g,seat),expected=hockeyPerspective(b.last.g,seat);
   for(const key of ['x','y','vx','vy']){
    assert.ok(Math.abs(own.puck[key]-expected.puck[key])<.006);
    assert.ok(Math.abs(own.strikers[0][key]-expected.strikers[0][key])<.006);
   }
  }
  base=s;
 }
 assert.equal(base.g.score[0],1);
 assert.ok(small<full*.55);
 console.log('150 frames, full and compact UTF-8 bytes',full,small);
});
test('pause, reconnect, round changes and final scores require full snapshots',()=>{
 const {room,sockets:[a]}=setup();
 room.r.frame=7;
 room.broadcast(true);
 const frame=a.last;
 assert.equal(expandMotion(frame,null),null);
 room.r.players[1].connected=false;room.broadcast(true);
 assert.equal(a.last.paused,true);
 assert.equal(expandMotion(frame,a.last),null);
 room.r.players[1].connected=true;room.broadcast();
 assert.equal(a.last.paused,false);
 room.r.round++;room.broadcast();
 assert.equal(expandMotion(frame,a.last),null);
 room.r.status='finished';room.r.g.winner=1;room.broadcast(true);
 assert.equal(a.last.g.winner,1);
});
