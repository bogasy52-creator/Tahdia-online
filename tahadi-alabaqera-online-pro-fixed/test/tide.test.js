import assert from 'node:assert/strict';
import test from 'node:test';
import {newTide,newJelly,stepRing,onDeck,standings,coreAt,fieldScale,padAt,golden,available,bridgeX} from '../public/assets/js/tower/ring.js';
const seats=Array.from({length:8},(_,i)=>({id:String(i),bot:true,skin:0}));
const play=(s,n)=>{for(let j=0;j<n&&!s.done;j++)stepRing(s);};
const duel=(event,map=6)=>newTide([{id:'a'},{id:'b'}],6,0,map,event);
test('Expanded arenas use the same scale for the deck, train bridge and edge catches',()=>{
 for(let map=0;map<8;map++){
  const s=duel(0,map),old=newJelly(seats,6,0,map);
  assert.equal(fieldScale(s),1.6);
  assert.ok(s.roster.every(p=>onDeck(s,p.x,p.z)));
  assert.ok(onDeck(s,...coreAt(s)));
  for(const x of [-4.9,-3,-1,0,3,4.9])for(const z of [-4.6,-1,0,2,4.6]){
   if(![0,1,2,5].includes(map))assert.equal(onDeck(s,x*1.6,z*1.6),onDeck(old,x,z));
  }
 }
 const s=duel(1,7),p=s.roster[0];
 p.x=p.z=0;play(s,50);assert.ok(Math.abs(p.x-bridgeX(s.t)*1.6)<1e-6);
 Object.assign(p,{x:8.07,z:3});stepRing(s);assert.ok(p.hang>0);
 stepRing(s,{a:{action:'jump'}});assert.ok(!p.hang&&onDeck(s,p.x,p.z));
});
test('The mixed cup draws three distinct games. A host selection stays fixed for three maps',()=>{
 for(let seed=0;seed<300;seed++){
  const events=new Set(),maps=new Set();
  for(let i=0;i<3;i++){
   const s=newTide(seats,seed,i,-1,9988);
   events.add(s.event);maps.add(s.map);
   assert.equal(new Set(s.roster.map(p=>p.ink)).size,8);
   assert.equal(newTide(seats,seed,i,0,4).event,4);
  }
  assert.equal(events.size,3);assert.equal(maps.size,3);
 }
});
test('A paint pad pays the occupant once a second and changes owner on contact',()=>{
 const s=duel(3),[a,b]=s.roster;
 [a.x,a.z]=padAt(s,2);b.x=0;b.z=0;
 play(s,60);assert.equal(s.pads[2],0);assert.equal(a.score,1);
 a.x=0;a.z=2;[b.x,b.z]=padAt(s,2);play(s,60);
 assert.equal(s.pads[2],1);assert.equal(a.score,1);assert.equal(b.score,1);
});
test('Gate order is personal, and camping on a completed gate cannot farm points',()=>{
 const s=duel(4),[a,b]=s.roster;
 const start=a.gate;b.x=b.z=0;
 [a.x,a.z]=padAt(s,(start+1)%8);play(s,12);assert.equal(a.score,0);
 [a.x,a.z]=padAt(s,start);play(s,60);assert.equal(a.score,1);assert.notEqual(a.gate,start);
 assert.equal(standings(s)[0],a);
});
test('A golden crystal pays three once, cools down, then comes back',()=>{
 const s=duel(5),[a,b]=s.roster;
 const index=s.pads.findIndex((_,j)=>golden(s,j));
 [a.x,a.z]=padAt(s,index);b.x=b.z=0;
 play(s,168);assert.equal(a.score,3);stepRing(s);assert.equal(a.score,6);
});
test('Elastic grabs can reach across a lane, and unheld opponents separate at rest',()=>{
 const s=duel(1),[a,b]=s.roster;
 Object.assign(a,{x:0,z:0});Object.assign(b,{x:4.41,z:0});
 stepRing(s,{a:{action:'grab',x:1}});assert.equal(a.hold,'b');
 play(s,30);assert.ok(b.x<1.5&&b.y>1);
 stepRing(s,{a:{action:'grab',x:1}});assert.ok(b.vx>12);play(s,58);
 assert.ok(b.falls===1&&b.guard>0);assert.ok(onDeck(s,b.x,b.z));
 Object.assign(a,{x:0,z:0});Object.assign(b,{x:.2,z:0,y:0});stepRing(s);
 assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=1.77);
});
test('Eight-player sessions stay distributed and replay identically across every event and map',()=>{
 let samples=0,groups=0;
 for(let m=0;m<6;m++)for(let map=0;map<8;map++){
  const s=newTide(seats,4786+map,0,map,m);
  for(let j=0;j<690&&!s.done;j++){
   stepRing(s);
   if(j%12)continue;
   const a=s.roster.filter(p=>!p.out&&!p.hang&&p.y<.9);
   for(const p of a){
    samples++;if(a.filter(q=>q!==p&&Math.hypot(q.x-p.x,q.z-p.z)<2).length>=2)groups++;
   }
   if(m===4)assert.ok(a.every(p=>available(s,p.gate)));
  }
  const saved=JSON.parse(JSON.stringify(s));play(s,2190);play(saved,2190);
  assert.deepEqual(standings(saved),standings(s));assert.ok(s.done);
  if(s.pads)assert.ok(s.roster.some(p=>p.score>0),'event '+m+' map '+map);
  assert.ok(s.roster.every(p=>Number.isFinite(p.x+p.y+p.z+p.score+p.kos)));
 }
 assert.ok(groups/samples<.05);
});
