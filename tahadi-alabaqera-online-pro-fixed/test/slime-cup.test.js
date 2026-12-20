import assert from 'node:assert/strict';
import test from 'node:test';
import {newRing,stepRing,standings,slab,belt,zoneAt,gemAt,onDeck,OBJECTIVES,VENUES} from '../public/assets/js/tower/ring.js';

const players=[{id:'a',skin:7},{id:'b',skin:4}];
const atMap=i=>newRing(players,(i+3)%6);
test('Every opening has three distinct goals. Clients without the new assets stay on classic courses',()=>{
 const courses=new Set();
 for(let seed=0;seed<4096;seed+=7){
  const goals=new Set();
  for(let round=0;round<3;round++){
   const s=newRing(players,seed,round);
   courses.add(s.map);goals.add(s.goal);
   assert.equal(OBJECTIVES[s.map],s.goal);
   assert.equal(s.roster[0].skin,7);
   const classic=newRing(players,seed,round,true);
   assert.equal(classic.map,(seed+round)%3);assert.equal(classic.goal,0);
  }
  assert.equal(goals.size,3);
 }
 assert.equal(courses.size,VENUES.length);
});
test('The moving circle pays for grounded time, and a fall returns the player to the match',()=>{
 const s=atMap(1),[a,b]=s.roster;
 const [x,z]=zoneAt(s);Object.assign(a,{x,z});Object.assign(b,{x,z,y:2});
 stepRing(s);
 assert.equal(a.score,1);assert.equal(b.score,0);
 a.x=7;stepRing(s);assert.equal(a.falls,1);assert.equal(a.lives,2);assert.ok(a.y>0);assert.ok(!s.done);
 assert.equal(standings(s)[0],a);
});
test('A shared gem pays once, then moves, with impact from the mushroom caps',()=>{
 const s=atMap(5),[a,b]=s.roster;
 const [x,z]=gemAt(s);
 Object.assign(a,{x,z});Object.assign(b,{x:x+.18,z});stepRing(s);
 assert.equal(a.score+b.score,1);assert.equal(s.gems,1);assert.notDeepEqual(gemAt(s),[x,z]);
 Object.assign(a,{x:2.45,z:1.96});s.t=2;stepRing(s);assert.ok(a.hit&&a.vy>0);
});
test('Slab warning precedes the gap, and a jumped fighter clears it. Conveyor directions switch',()=>{
 const s=atMap(3),a=s.roster[0];
 assert.equal(slab(3,0),1);assert.equal(slab(3.9,0),2);assert.equal(slab(6.2,0),0);
 Object.assign(a,{x:-3.84,z:-3.84,y:1});s.t=3.9;
 assert.ok(!onDeck(s,a.x,a.z));stepRing(s);assert.equal(a.falls,0);
 a.y=0;stepRing(s);assert.equal(a.falls,1);
 assert.ok(onDeck(s,0,0));assert.equal(belt(3,2),-belt(4,2));assert.equal(belt(0,0),0);
});
test('Dash has a recovery period and breaks through to a nearby player',()=>{
 const s=atMap(0),[a,b]=s.roster;
 Object.assign(a,{x:0,z:0});Object.assign(b,{x:0,z:1.02});
 stepRing(s,{a:{x:0,z:1,action:'dash'}});
 assert.ok(a.charge>2&&b.hit>0&&b.vz>7);
 const before=a.charge;
 stepRing(s,{a:{action:'dash'}});assert.ok(a.charge<before);assert.equal(a.dash,0);
});
test('Escaping a hold costs dash charge, and repeated jumps cannot cancel a second grab',()=>{
 const s=atMap(0),[a,b]=s.roster;
 Object.assign(a,{x:0,z:0});Object.assign(b,{x:0,z:1.16});
 stepRing(s,{a:{action:'grab'}});assert.equal(a.hold,'b');
 stepRing(s,{b:{action:'jump'}});assert.equal(a.hold,null);assert.ok(b.charge>2&&b.vy>0);
 Object.assign(a,{hold:'b',grip:.7,stun:0});
 stepRing(s,{b:{action:'jump'}});assert.equal(a.hold,'b');
});
test('All six stages support 8 players and resume from a serialized mid-round snapshot',()=>{
 for(let i=0;i<6;i++){
  const s=newRing(Array.from({length:8},(_,id)=>({id:String(id),bot:true})),(i+3)%6);
  assert.equal(s.map,i);
  for(let n=0;n<83;n++)stepRing(s);
  const resumed=JSON.parse(JSON.stringify(s));
  for(let n=0;n<2170&&!s.done;n++){stepRing(s);stepRing(resumed);}
  assert.ok(s.done);assert.deepEqual(s,resumed);
  assert.equal(new Set(s.roster.map(p=>p.skin)).size,8);
  assert.ok(s.roster.every(p=>p.points>0&&Number.isFinite(p.x+p.y+p.z)));
 }
});
