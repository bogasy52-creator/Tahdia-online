import test from 'node:test';
import assert from 'node:assert/strict';
import {newFight,stepRing,onDeck,bridgeX,standings,gale,ARENAS} from '../public/assets/js/tower/ring.js';
const match=(map=6)=>newFight([{id:'a'},{id:'b'}],1234,0,map);
test('Knockout schedules give every player a safe start and never repeat an arena within a match',()=>{
 for(let count=2;count<=8;count++)for(let opening=0;opening<ARENAS.length;opening++){
  const seats=Array.from({length:count},(_,i)=>({id:'p'+i,skin:i,points:2*i}));
  const seen=new Set();
  for(let round=0;round<3;round++){
   const s=newFight(seats,1937*opening,round,opening);
   if(!round)assert.equal(s.map,opening);
   assert.equal(s.goal,0);assert.equal(s.brawl,true);
   seen.add(s.map);
   for(const p of s.roster){
    assert.ok(onDeck(s,p.x,p.z));
    assert.equal(p.points,p.skin*2);
    assert.ok(s.roster.every(other=>other===p||Math.hypot(p.x-other.x,p.z-other.z)>.96));
   }
  }
  assert.equal(seen.size,3);
 }
});
test('An edge catch gives one short recovery window, and ignoring it loses a life',()=>{
 const s=match(),[p,q]=s.roster;
 p.x=4.81;p.z=0;
 stepRing(s);assert.ok(p.hang>0);assert.equal(p.lives,2);
 const lost=structuredClone(s);
 stepRing(s,{a:{action:'jump'}});
 assert.equal(p.hang,0);assert.ok(p.vy>0);assert.ok(onDeck(s,p.x,p.z));
 for(let i=0;i<70;i++)stepRing(lost);
 assert.equal(lost.roster[0].lives,1);assert.equal(q.lives,2);
});
test('Air kicks, consecutive punches, and carrying over the shoulder affect actual state',()=>{
 const s=match(),[a,b]=s.roster;
 Object.assign(a,{x:0,z:0});Object.assign(b,{x:0,z:1.12});
 stepRing(s,{a:{action:'grab'}});
 for(let i=0;i<26;i++)stepRing(s);
 assert.equal(a.hold,b.id);assert.ok(b.y>1);
 const clone=JSON.parse(JSON.stringify(s));
 for(const round of [s,clone]){
  stepRing(round,{a:{x:1,z:0,action:'push'}});
  assert.ok(round.roster[1].vx>10);
  for(let i=0;i<85;i++)stepRing(round);
  assert.equal(round.roster[0].kos,1);
 }
 assert.deepEqual(s,clone);
 const punch=match(),[p,q]=punch.roster;
 for(let j=0;j<2;j++){
  Object.assign(p,{x:0,z:0,vx:0,vz:0});Object.assign(q,{x:0,z:1.16,vx:0,vz:0,y:0});
  stepRing(punch,{a:{action:'push'}});
  if(!j)for(let k=0;k<32;k++)stepRing(punch);
 }
 assert.ok(q.stun>.5);
 const kick=match();Object.assign(kick.roster[0],{z:1.03,y:.38});kick.roster[1].z=0;
 stepRing(kick,{a:{action:'push'}});assert.ok(kick.roster[0].kick>0&&kick.roster[1].vz< -9);
});
test('The train bridge carries a grounded fighter. The gap stays open and wind reverses',()=>{
 const s=match(7),a=s.roster[0];Object.assign(a,{x:0,z:0});
 assert.ok(!onDeck(s,2.5,0));
 for(let i=0;i<57;i++)stepRing(s);
 assert.ok(Math.abs(a.x-bridgeX(s.t))<1e-6);assert.equal(a.falls,0);
 assert.ok(gale(5)>0&&gale(11)<0);assert.equal(gale(2),0);
});
test('Eight fighters finish in all eight arenas and resume without changing the final order',()=>{
 for(let i=0;i<ARENAS.length;i++){
  const s=newFight(Array.from({length:8},(_,id)=>({id:String(id),bot:true})),842,0,i);
  for(let tick=0;tick<139;tick++)stepRing(s);
  const restored=JSON.parse(JSON.stringify(s));
  for(let tick=0;tick<2170&&!s.done;tick++){stepRing(s);stepRing(restored);}
  assert.ok(s.done);assert.deepEqual(standings(s),standings(restored));
  assert.ok(s.roster.every(p=>Number.isFinite(p.x+p.y+p.z+p.kos)&&p.lives>=0));
 }
});
