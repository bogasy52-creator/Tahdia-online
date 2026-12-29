import test from 'node:test';
import assert from 'node:assert/strict';
import {createJewelsRenderer} from '../public/assets/js/jewels/studio-renderer.js';
import {createJewelsRace,legalRaceSwaps,playJewelsRaceSwap} from '../public/assets/js/engines/jewels-race-engine.js';
function examples(){
 let extra,ordinary;
 for(let seed=1;seed<100&&(!extra||!ordinary);seed++){
  const s=createJewelsRace(['A','B'],{seed,durationMs:0,variant:'power'});
  for(const pair of legalRaceSwaps(s,0)){
   const last=playJewelsRaceSwap(s,0,...pair).players[0].last;
   if(last.extra&&!extra&&last.phases.length>=2)extra=last;
   if(!last.extra&&!ordinary)ordinary=last;
  }
 }
 assert.ok(extra&&ordinary,'actual engine fixtures, including a multi-phase extra');
 return{extra,ordinary};
}
test('confirmed extra announces at first impact, before ANY cascade and only once',async()=>{
 const {extra,ordinary}=examples();
 const drawing=new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 const canvas={width:0,height:0,style:{},getContext:()=>drawing};
 const events=[];
 const r=createJewelsRenderer({canvas,reduceMotion:()=>true,raf:()=>1,caf:()=>{},onExtra:last=>events.push(['extra',last.seq]),onSound:(name,k)=>events.push(['sound',name,k]),onPhase:({depth})=>events.push(['phase',depth]),onScore:()=>events.push(['score'])});
 await r.animate(extra);
 const e=events.findIndex(x=>x[0]==='extra'),p=events.findIndex(x=>x[0]==='phase'),score=events.findIndex(x=>x[0]==='score'),hit=events.findIndex(x=>x[0]==='sound'&&x[1]!=='swap');
 assert.equal(events.filter(x=>x[0]==='extra').length,1);
 assert.equal(events[0][1],'swap');
 assert.ok(e>=1&&e<hit&&hit<p&&p<score,JSON.stringify(events));
 events.length=0;await r.animate(ordinary);assert.equal(events.filter(x=>x[0]==='extra').length,0);
});
