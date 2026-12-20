import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newRing,stepRing,standings} from '../public/assets/js/tower/ring.js';
import {PresenceRegistry,cleanBeat} from '../src/presence/presence-registry.js';
import {environment} from './worker-harness.mjs';
const source=readFileSync(new URL('../public/assets/js/domino-v33-46.js',import.meta.url),'utf8');
const render=new Function('game','W','H',source.slice(source.indexOf('  function layout(W,H)'),source.indexOf('  function paintBoard()'))+';return layout(W,H);');
test('Domino keeps all 28 stone slots stationary, distinct and inside the felt for either arm',()=>{
 for(const [w,h] of [[260,150],[320,315],[340,412],[690,267],[240,550],[890,490]]){
  for(const split of [0,3,14,22,27]){
   const game={center:{a:6,b:6,d:true},left:[],right:[]};
   let last=new Map();
   for(let i=0;i<28;i++){
    if(i)game[i<=split?'left':'right'].push({near:0,far:i%4?1:0,d:i%4===0});
    const {out}=render(game,w,h);
    assert.equal(out.length,i+1);
    for(const [j,a] of out.entries()){
     if(last.has(a.key))assert.deepEqual(a,last.get(a.key));
     last.set(a.key,a);
     assert.ok(a.x>=0&&a.y>=0&&a.x+a.w<=w&&a.y+a.h<=h);
     for(const b of out.slice(j+1))assert.ok(a.x+a.w<=b.x+.01||b.x+b.w<=a.x+.01||a.y+a.h<=b.y+.01||b.y+b.h<=a.y+.01);
    }
   }
  }
 }
});
test('Riyadh afternoon includes 15:00, excludes 18:00 and filters before pagination',()=>{
 const reg=new PresenceRegistry(environment().BOARD_ROOMS.peek('visits-test').ctx);
 const now=Date.parse('2026-12-20T18:00:00Z');
 for(let i=0;i<32;i++){
  const base={cid:'island'+String(i).padStart(6,'0'),did:'device123456',path:'/domino',seq:1};
  const entered=i===0?now-86400000-6*3600000:i===1?now-3*3600000:now-4000+i;
  reg.beat(cleanBeat(base),null,entered);
  reg.beat(cleanBeat({...base,seq:2,vis:'leave'}),null,entered+1);
 }
 const results=reg.visits(new URLSearchParams('day=1&period=15'),now);
 assert.equal(results.total,1);assert.equal(results.rows[0].entered,now-30*3600000);
 assert.equal(reg.visits(new URLSearchParams('day=0&period=15'),now).total,0);
 assert.equal(reg.visits(new URLSearchParams('day=0&period=18'),now).total,31);
});
test('A grab holds a nearby fighter, a throw releases them, and a fall uses a life',()=>{
 const s=newRing([{id:'a'},{id:'b'}],1);
 const [a,b]=s.roster;Object.assign(a,{x:0,z:2.7});Object.assign(b,{x:0,z:3.8});
 stepRing(s,{a:{action:'grab'}});assert.equal(a.hold,'b');
 stepRing(s,{a:{action:'push'}});assert.equal(a.hold,null);assert.ok(b.vz>8);
 for(let i=0;i<48;i++)stepRing(s);
 assert.equal(b.lives,1);assert.equal(b.out,0);
 Object.assign(b,{x:9,y:0,vy:0});stepRing(s);assert.ok(s.done);
 assert.equal(standings(s,true)[0].id,'a');
});
test('All three venues complete for two to eight bots, retaining points and deterministic state',()=>{
 for(let n=2;n<=8;n++){
  let seats=Array.from({length:n},(_,i)=>({id:'a'+i,bot:true}));
  for(let r=0;r<3;r++){
   const s=newRing(seats,3,r),clone=structuredClone(s);
   assert.equal(s.map,r);
   for(let i=0;!s.done&&i<2200;i++){stepRing(s);stepRing(clone);}
   assert.ok(s.done);assert.deepEqual(s,clone);
   assert.ok(s.roster.every((f,i)=>Number.isFinite(f.x+f.z)&&f.points>(seats[i].points||0)));
   seats=s.roster;
  }
 }
});
