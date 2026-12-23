import assert from 'node:assert/strict';
import test from 'node:test';
import {newTide,stepRing,standings} from '../public/assets/js/tower/ring.js';
import {gelTarget,gelDrive,gelImpact} from '../public/assets/js/tower/gel-physics.js';
const duel=(mode=1,physics=2)=>newTide([{id:'a'},{id:'b'}],27,0,6,mode,physics);
test('new engine must be explicitly negotiated; old snapshots remain valid',()=>{
 const old=duel(1,1),modern=duel();assert.equal(old.gelPhysics,undefined);assert.equal(modern.gelPhysics,2);
 for(let i=0;i<120;i++)stepRing(old);
 assert.equal(old.roster[0].elastic,undefined);
});
test('Directional punch ignores a nearer enemy behind the fighter, chooses target ahead',()=>{
 const p={x:0,z:0,y:0,angle:0};
 const behind={x:0,z:-.6,y:0},ahead={x:0,z:1.7,y:0};
 assert.equal(gelTarget(p,[behind,ahead],2.26,true),ahead);
 ahead.dodge=.1;assert.equal(gelTarget(p,[behind,ahead],2.26,true),null);
 assert.equal(gelTarget(p,[behind,ahead],2.26,false),behind);
});
test('Momentum and accumulated gel strain affect impact; state stays bounded',()=>{
 const q={vx:8,vz:0,stun:.2},p={vx:6,vz:0};
 gelImpact(q,p);const first=q.vx;assert.ok(first>8);assert.equal(q.impactSeq,1);
 q.vx=8;gelImpact(q,p);assert.ok(q.vx>first);assert.equal(q.impactSeq,2);
 for(let i=0;i<100;i++){q.vx=8;gelImpact(q,p)}
 assert.equal(q.elastic,1);assert.ok(q.impactForce<=1);
});
test('V2 real step uses impact sequence, movement, timed dodge and directional attacks',()=>{
 const s=duel(),[a,b]=s.roster;
 Object.assign(a,{x:0,z:0,angle:0});Object.assign(b,{x:0,z:1.9});
 stepRing(s,{a:{x:0,z:1,action:'push'}});
 assert.equal(b.impactSeq,1);assert.ok(b.elastic>0&&b.vz>6);
 a.charge=0;stepRing(s,{a:{x:1,z:0,action:'dash'}});assert.ok(a.dodge>0&&a.dash>0);
 for(let i=0;i<15;i++)stepRing(s);
 assert.equal(a.dodge,0);
 const car={vx:5,vz:0,y:0};gelDrive(car,-1,0,1,1/60,false);assert.ok(car.vx>0&&car.vx<5);
});
test('V2 8-bot rounds remain deterministic after JSON resume in all six modes and eight arenas',()=>{
 const seats=Array.from({length:8},(_,i)=>({id:'p'+i,bot:true,skin:i}));
 for(let mode=0;mode<6;mode++)for(let map=0;map<8;map++){
  const a=newTide(seats,23,0,map,mode,2);
  for(let i=0;i<180;i++)stepRing(a);
  const b=JSON.parse(JSON.stringify(a));
  for(let i=0;i<2160&&!a.done;i++){stepRing(a);stepRing(b)}
  assert.equal(a.done,true);assert.deepEqual(a,b);
  assert.ok(a.roster.every(p=>Number.isFinite(p.x+p.y+p.z+p.elastic+p.score)));
  assert.ok(standings(a)[0].points>0);
 }
});
test('All ten characters have distinct server-authoritative skills and cannot spam them', async()=>{
 const {GEL_SKILLS}=await import('../public/assets/js/tower/gel-physics.js');
 assert.equal(new Set(GEL_SKILLS.map(s=>s.name)).size,10);
 for(let skin=0;skin<10;skin++){
  const s=newTide([{id:'a',skin},{id:'b',skin:(skin+1)%10}],77,0,6,1,2),[a,b]=s.roster;
  Object.assign(a,{x:0,z:0,y:0,angle:0,skillCd:0});
  Object.assign(b,{x:0,z:skin===9?3.3:2.02,y:0});
  stepRing(s,{a:{x:0,z:1,action:'special'}});
  assert.equal(a.skillSeq,1,'skin '+skin);assert.equal(a.skillKind,skin);assert.ok(a.skillCd>=8);
  if(skin===2)assert.ok(a.skillShield>1.7);
  if(skin===4)assert.ok(a.vy>8&&a.skillSlam>1.1);
  if(skin===1)assert.ok(a.dash>0);
  if([3,7,8,9].includes(skin))assert.ok(b.skillSlow>0);
  if([6,8,9].includes(skin))assert.ok(b.vz<0);
  stepRing(s,{a:{action:'special'}});
  assert.equal(a.skillSeq,1);
 }
 const old=duel(1,1);stepRing(old,{a:{action:'special'}});assert.equal(old.roster[0].skillSeq,undefined);
});
test('New bank mode awards only after delivering the core, changes target, rejects repeated score', async()=>{
 const {gelZone}=await import('../public/assets/js/tower/ring.js');
 const s=duel(6),[a,b]=s.roster;
 Object.assign(a,{x:0,z:0});Object.assign(b,{x:4,z:3});stepRing(s);
 assert.equal(s.carrier,'a');assert.equal(a.score,0);
 let [x,z]=gelZone(s);Object.assign(a,{x,z});stepRing(s);
 assert.equal(a.score,3);assert.equal(s.carrier,null);assert.equal(s.bankSeq,1);
 stepRing(s);assert.equal(a.score,3);assert.notDeepEqual(gelZone(s),[x,z]);
 assert.notEqual(duel(6,1).event,6);
});
test('Pulse mode scores only grounded safe survivors and rotates objective',async()=>{
 const {gelZone}=await import('../public/assets/js/tower/ring.js');
 const s=duel(7),[a,b]=s.roster;const [x,z]=gelZone(s);
 Object.assign(a,{x,z});Object.assign(b,{x:0,z:0});s.pulseTick=269;
 stepRing(s);assert.equal(a.score,2);assert.equal(b.score,0);assert.equal(s.bankSeq,1);
 assert.notDeepEqual(gelZone(s),[x,z]);assert.ok(b.hit>0);
 assert.notEqual(duel(7,1).event,7);
});
test('New modes finish and restore with 8 players across all venues',()=>{
 const seats=Array.from({length:8},(_,i)=>({id:'p'+i,bot:true,skin:i}));
 for(const mode of [6,7])for(let map=0;map<8;map++){
  const a=newTide(seats,447,0,map,mode,2);
  for(let i=0;i<270;i++)stepRing(a);
  const b=JSON.parse(JSON.stringify(a));
  for(let i=0;i<2160&&!a.done;i++){stepRing(a);stepRing(b)}
  assert.ok(a.done);assert.deepEqual(a,b);assert.ok(a.roster.every(p=>Number.isFinite(p.x+p.score+p.skillCd)));
  assert.ok(a.roster.some(p=>p.score>0),'mode '+mode+' map '+map);
 }
});
