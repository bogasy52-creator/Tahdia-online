import test from 'node:test';
import assert from 'node:assert/strict';
import {newLeague,stepLeague,leagueRows,altars,LIMIT} from '../public/assets/js/tower/league.js';
const seats=['a','b','c','d'].map(id=>({id}));
const run=(s,n=1,controls={})=>{for(let i=0;i<n;i++)stepLeague(s,controls);};

test('Cup groups friends or alternates, fills both sides and rotates each venue exactly once',()=>{
 for(const size of [2,3,4])for(const split of [true,false]){
  let s=newLeague(seats.slice(0,2),45,0,2,size,split);
  assert.equal(s.roster.filter(p=>p.bot).length,2*size-2);
  assert.equal(s.roster.filter(p=>p.team===0).length,size);
  assert.equal(s.roster[1].team,Number(split));
  for(let round=1;round<=2;round++){
   s.wins[0]++;s.roster[0].points+=2;
   s=newLeague(seats.slice(0,2),45,round,2,size,split,s);
   assert.equal(s.map,round-1);assert.equal(s.wins[0],round);assert.equal(s.roster[0].points,round*2);
  }
 }
});
test('Cup preserves deterministic replay across a serialized room restore and always finishes',()=>{
 for(const map of [0,1,2]){
  const s=newLeague([],12,0,map,3);run(s,137);
  const restored=JSON.parse(JSON.stringify(s));
  run(s,3000);run(restored,3000);assert.deepEqual(s,restored);assert.ok(s.done);
  assert.ok(s.t<=LIMIT+10);
  assert.ok(s.roster.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=3.44&&Math.abs(p.z)<=5.47));
 }
});
test('Reef pass, reception, shot and assist give a two-point goal, then a neutral ball',()=>{
 const s=newLeague(seats,5);
 Object.assign(s.roster[0],{x:-1,z:0});Object.assign(s.roster[1],{x:1,z:-2});
 Object.assign(s.roster[2],{x:3,z:-5});Object.assign(s.roster[3],{x:-3,z:-5});
 s.ball.owner='a';s.ball.team=0;run(s);
 run(s,1,{a:{x:1,z:-1,action:'grab'}});run(s,18);
 assert.equal(s.ball.owner,'b');assert.ok(s.ball.chain);
 run(s,1,{b:{x:0,z:-1,action:'push'}});run(s,18);
 assert.deepEqual(s.scores,[2,0]);assert.equal(s.roster[0].assists,1);
 run(s,76);assert.equal(s.ball.owner,null);assert.equal(s.ball.z,0);
});
test('Temple requires two distinct occupied plates, then relocates the pair',()=>{
 const s=newLeague(seats,0,0,1),pads=altars(s);
 Object.assign(s.roster[0],pads[0]);run(s,100);assert.equal(s.banks[0],0);
 Object.assign(s.roster[1],pads[1]);run(s,88);assert.equal(s.scores[0],1);
 assert.notDeepEqual(altars(s),pads);assert.equal(s.roster[1].score,1);
});
test('Polar requires a numerical advantage, only rewards first crossing and resolves the golden point',()=>{
 const s=newLeague(seats,0,0,2);
 Object.assign(s.roster[0],{x:-.8,z:0});Object.assign(s.roster[2],{x:.8,z:0});
 run(s,120);assert.equal(s.cart,0);
 s.roster[2].x=3.4;s.roster[2].z=-4;
 s.tick=LIMIT*60-1;run(s);assert.ok(!s.done);
 s.cart=-1.749;run(s);assert.equal(s.scores[0],1);assert.ok(s.done);assert.equal(s.winner,0);
 run(s,60);assert.equal(s.wins[0],1);assert.equal(leagueRows(s,true)[0].team,0);
});
test('Support protects the ally, shield repels tackles, no friendly fire',()=>{
 const s=newLeague(seats,0,0,1);
 Object.assign(s.roster[0],{x:0,z:0});Object.assign(s.roster[1],{x:1.2,z:0});
 Object.assign(s.roster[2],{x:2.4,z:0});
 run(s,1,{a:{x:1,z:0,action:'grab'}});assert.ok(s.roster[1].guard&&s.roster[1].boost);
 run(s,1,{c:{x:-1,z:0,action:'push'}});assert.ok(!s.roster[1].hit&&s.roster[2].hit);
 run(s,1,{b:{x:-1,z:0,action:'push'}});assert.equal(s.roster[0].hit,0);
});
