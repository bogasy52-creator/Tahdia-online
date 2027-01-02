import test from 'node:test';
import assert from 'node:assert/strict';
import {createTankBattle, stepTankBattle, setTankInput, publicTankState, forfeitTank, circleTankWall} from '../public/assets/js/tanks/core.js';
import {STAGES, CHAPTERS, PER_CHAPTER} from '../public/assets/js/tanks/campaign.js';
import {tankResult} from '../src/tanks/tank-results.js';
const make=(options={})=>createTankBattle({names:['أ','ب'],mode:'royale',...options});
const step=g=>stepTankBattle(g,.05);
const move={mx:0,my:0,fire:false,aim:0};
test('Royale spawns ten separated seats and a reachable final circle on all maps',()=>{
 const seen=new Set();
 for(let seed=1;seed<=140;seed++){
  const g=make({seed});seen.add(g.map);
  assert.equal(g.players.length,10);assert.equal(g.players.filter(p=>p.bot).length,8);
  const spots=[...g.players,g.zone];
  for(const p of spots){
   assert.ok(Number.isFinite(p.x+p.y)&&!g.walls.some(w=>circleTankWall(p.x,p.y,27,w)));
   if(p!==g.zone)assert.ok(Math.hypot(p.x-g.zone.x,p.y-g.zone.y)<g.zone.r);
   for(const other of spots)if(p!==other)assert.ok(Math.hypot(p.x-other.x,p.y-other.y)>=150);
  }
 }
 assert.equal(seen.size,10);
});
test('Only whitelisted equipment crosses into the online simulation',()=>{
 const g=make({kits:[{model:1,paint:700,mark:[],hp:99999},{model:2}],rank:10000,mod:2});
 const [a,b]=g.players;
 assert.deepEqual(a.kit,{model:1,paint:0,mark:0});assert.equal(a.maxHp,205);assert.equal(b.maxHp,165);
 g.phase='battle';g.roundTime=3;
 setTankInput(g,0,{...move,power:true,dash:true,hp:20000});setTankInput(g,1,{...move,power:true});
 step(g);assert.equal(a.shield,90);assert.ok(a.turbo>g.time);assert.ok(b.burst>g.time);
 const first=a.dashAt;a.shield=0;
 setTankInput(g,0,{...move,dash:true,power:true});step(g);
 assert.equal(a.shield,0);assert.equal(a.dashAt,first);
 assert.equal(publicTankState(g).players[0].input,undefined);
 assert.equal(setTankInput(g,2,move),false);
});
test('Air drops, salvage, ring damage, placement and single round finish',()=>{
 // Pin the original layout so a bot does not collect the drop before the observation.
 const g=make({map:2});g.phase='battle';g.roundTime=3;
 const p=g.players[0];g.pickups.push({kind:'salvage',x:p.x,y:p.y,born:0});step(g);
 assert.equal(p.tier,2);assert.ok(g.drop);
 const zone=g.zone.r;g.roundTime=50;
 for(let i=0;i<12;i++)step(g);
 assert.ok(g.zone.r<zone&&p.shield<70);
 assert.ok(g.pickups.some(o=>o.id>0));
 for(let i=1;i<10;i++)forfeitTank(g,i);
 for(let i=0;i<70;i++)step(g);
 assert.equal(g.phase,'finished');assert.equal(g.round,1);assert.deepEqual(g.winners,[0]);assert.equal(p.place,1);
 const result=tankResult({mode:'royale',g,code:'071111',players:[{username:'a'},{username:'b'}],startedAt:1});
 assert.equal(result.skill,null);assert.deepEqual(result.rewards,[]);
});
test('All seven layouts finish deterministically without player input',()=>{
 for(let seed=1;seed<=7;seed++){
  const run=()=>{const g=make({names:['أ'],seed});for(let i=0;i<2300&&g.phase!=='finished';i++)step(g);
   assert.equal(g.phase,'finished');assert.ok(g.players.every(p=>Number.isFinite(p.place)));
   return [g.winner,g.roundTime,g.players.map(p=>p.place)];};
  assert.deepEqual(run(),run());
 }
});
test('Eclipse campaign expands stages without reordering earlier unlocks',()=>{
 assert.equal(STAGES.length,CHAPTERS.length*PER_CHAPTER);assert.equal(STAGES[23].name,'القائد الأخير');assert.equal(STAGES.length,30);
 const load=mod=>createTankBattle({mode:'solo',kits:[{model:1}],mod,rank:10}).players[0];
 assert.equal(load(0).maxHp,235);assert.ok(load(1).speedMul>load(0).speedMul);assert.equal(load(2).dmgMul,1.1);
});
