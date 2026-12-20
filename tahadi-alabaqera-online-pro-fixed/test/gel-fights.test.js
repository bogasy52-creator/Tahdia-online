import test from 'node:test';
import assert from 'node:assert/strict';
import {newJelly,newFight,standings,stepRing,coreAt,onDeck} from '../public/assets/js/tower/ring.js';
const duel=(round=0)=>newJelly([{id:'a',skin:9},{id:'b',skin:8}],55,round,(6-round+8)%8);
const run=(s,n)=>{for(let i=0;i<n;i++)stepRing(s);};

test('Energy is held for time, stolen on impact after the lock and dropped when falling',()=>{
 const s=duel(),[a,b]=s.roster;
 Object.assign(a,{x:0,z:0});Object.assign(b,{x:0,z:1.41});
 stepRing(s);assert.equal(s.carrier,'a');assert.equal(a.score,1);
 run(s,28);stepRing(s,{b:{action:'push'}});
 assert.equal(s.carrier,'b');assert.equal(a.score,29);assert.equal(b.score,1);
 assert.equal(standings(s)[0],a);
 b.x=8;b.vy=0;b.y=0;stepRing(s);
 assert.equal(s.carrier,null);assert.equal(b.falls,1);assert.equal(b.lives,2);
});
test('Directed elastic pull, charged throw and evasive jump are server actions',()=>{
 const s=duel(1),[a,b]=s.roster;
 Object.assign(a,{x:0,z:0});Object.assign(b,{x:3.25,z:0});
 stepRing(s,{a:{action:'grab',x:-1}});assert.equal(a.hold,null);
 a.cool=0;stepRing(s,{a:{action:'grab',x:1}});assert.equal(a.hold,b.id);
 const escape=structuredClone(s);
 stepRing(escape,{b:{action:'jump'}});assert.equal(escape.roster[0].hold,null);
 run(s,46);assert.equal(a.windup,1);assert.ok(b.y>1);assert.ok(b.x<1.65);
 stepRing(s,{a:{action:'grab',x:1}});assert.ok(b.vx>14);
 run(s,62);assert.equal(a.kos,1);assert.equal(b.lives,2);
 assert.equal(standings(s)[0],a);
});
test('A landing wave hits nearby grounded fighters and can be dodged by jumping',()=>{
 const s=newJelly([{id:'a'},{id:'b'},{id:'c'}],5,0,6);
 const [a,b,c]=s.roster;
 Object.assign(a,{x:0,z:0});Object.assign(b,{x:1.78,z:0});Object.assign(c,{x:-1.72,z:0});
 stepRing(s,{a:{action:'jump'}});run(s,10);
 Object.assign(c,{y:1.3,vy:1});
 stepRing(s,{a:{action:'push'}});run(s,6);
 assert.ok(a.wave>0&&a.y===0);assert.ok(b.hit>0&&b.vx>0);assert.equal(c.hit,0);
});
test('Only the last round eliminates players. Its second fall ends the duel',()=>{
 for(let round=0;round<3;round++){
  const s=duel(round),b=s.roster[1];
  for(let i=0;i<2;i++){Object.assign(b,{x:10,y:0,vy:0});stepRing(s);}
  assert.equal(s.done,round===2);assert.equal(b.lives,round===2?0:2);
 }
});
test('All ten skins, mobile bridge spawn and eight-player replay stay deterministic',()=>{
 const seats=Array.from({length:8},(_,i)=>({id:String(i),bot:true,skin:i===0?9:i===1?8:undefined}));
 assert.equal(newFight(seats,31).jelly,undefined);
 for(let round=0;round<3;round++)for(let first=0;first<8;first++){
  const s=newJelly(seats,31,round,first);
  assert.equal(new Set(s.roster.map(p=>p.skin)).size,8);
  assert.equal(s.roster[0].skin,9);assert.equal(s.roster[1].skin,8);
  assert.ok(onDeck(s,...coreAt(s)));
  run(s,144);const resume=JSON.parse(JSON.stringify(s));run(s,2180);run(resume,2180);
  assert.equal(s.done,true);assert.deepEqual(standings(s),standings(resume));
  assert.ok(s.roster.every(p=>Number.isFinite(p.x+p.y+p.z+p.score+p.kos)));
  if(!round)assert.ok(s.roster.some(p=>p.score>0),'energy not claimed in venue '+first);
 }
});
