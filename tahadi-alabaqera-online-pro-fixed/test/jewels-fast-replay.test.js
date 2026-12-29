import test from 'node:test';
import assert from 'node:assert/strict';
import {createJewelsRenderer} from '../public/assets/js/jewels/studio-renderer.js';
import {createJewelsRace,legalRaceSwaps,playJewelsRaceSwap} from '../public/assets/js/engines/jewels-race-engine.js';
test('fast cosmetic replay still applies every confirmed cascade point and final board',async()=>{
 let last,expected;
 for(let seed=1;seed<500&&!last;seed++){
   const s=createJewelsRace(['A','B'],{seed,durationMs:0,variant:'power'});
   for(const pair of legalRaceSwaps(s,0)){
      const p=playJewelsRaceSwap(s,0,...pair).players[0];
      if(p.last.phases.length>=7&&!p.last.hero){last=p.last;expected=p.board;break;}
   }
 }
 assert.ok(last,'real seven phase cascade fixture');
 const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)}),canvas={width:0,height:0,style:{},getContext:()=>ctx};
 const seen=[],points=[];
 const r=createJewelsRenderer({canvas,reduceMotion:()=>true,raf:()=>1,caf:()=>{},onPhase:({phase,instant})=>seen.push({pts:phase.pts||0,instant:!!instant}),onScore:(_,pts)=>points.push(pts)});
 await r.animate(last);
 assert.deepEqual(points,last.phases.filter(p=>!p.shuffle&&!p.heroForge).map(p=>p.pts||0));
 assert.equal(seen.length,points.length);assert.ok(seen.some(p=>p.instant));
 assert.deepEqual(r.board,expected);
});
