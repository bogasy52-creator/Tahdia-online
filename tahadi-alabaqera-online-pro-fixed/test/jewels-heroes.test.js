import test from 'node:test';
import assert from 'node:assert/strict';
import {createJewelsRace,playJewelsRaceBooster,playJewelsRaceSwap,legalRaceSwaps,JEWELS_HEROES,heroChargeColor,chooseJewelsRaceMove,publicJewelsRace} from '../public/assets/js/engines/jewels-race-engine.js';
import {heroWavePlan} from '../public/assets/js/engines/jewels-duel-engine.js';
const ids=Object.keys(JEWELS_HEROES);
function bestSwap(s,seat,now){
 return legalRaceSwaps(s,seat).map(pair=>({pair,state:playJewelsRaceSwap(s,seat,...pair,{now,expectedSeq:s.players[seat].seq})})).sort((a,b)=>b.state.players[seat].heroCharge-a.state.players[seat].heroCharge||b.state.players[seat].score-a.state.players[seat].score)[0]?.state;
}
test('seven blue stars or red circles charge a repeatable booster; two perks stay single-use',()=>{
 for(const seat of [0,1])for(const id of ids){
 let s=createJewelsRace(['a','b'],{seed:110,heroes:[id,id],loadouts:[['pick','cross'],['pick','cross']],now:1000});
 const p=()=>s.players[seat],other=structuredClone(s.players[1-seat]);
 assert.equal(p().heroCharge,0);assert.throws(()=>playJewelsRaceBooster(s,seat,'hero',27,{now:1001}),/hero_not_ready/);
 s=playJewelsRaceBooster(s,seat,'pick',27,{now:1001,expectedSeq:0});assert.equal(p().heroCharge,0);
 for(let use=0;use<2;use++){
  for(let k=0;k<16&&p().heroCharge<7;k++){const prev=p().heroCharge;s=bestSwap(s,seat,1002+k+use*20);assert.ok(p().heroCharge>=prev);}
  assert.equal(p().heroCharge,7,id);const before=p(),moves=before.remaining,tools=before.usedTools.slice();
  s=playJewelsRaceBooster(s,seat,'hero',27,{now:1050+use,expectedSeq:before.seq});
  assert.equal(p().heroUses,use+1);assert.ok(p().heroCharge>=0&&p().heroCharge<=7);assert.equal(p().remaining,moves);assert.deepEqual(p().usedTools,tools);
  assert.equal(p().last.hero,id);assert.equal(p().last.heroWaves.length,JEWELS_HEROES[id].waves);assert.ok(p().last.total>0);assert.deepEqual(s.players[1-seat],other);
  if(p().heroCharge<7)assert.throws(()=>playJewelsRaceBooster(s,seat,'hero',27,{now:1060,expectedSeq:p().seq}),/hero_not_ready/);
 }
 }
 assert.equal(heroChargeColor(0),3);assert.equal(heroChargeColor(1),0);
});
test('real energy can immediately fully recharge once; consecutive third action requires an actual match',()=>{
 let s;for(let seed=1;seed<=30;seed++){const q=createJewelsRace(['a','b'],{seed,heroes:['phantom','titan'],now:1000});q.players[0].heroCharge=7;const n=playJewelsRaceBooster(q,0,'hero',27,{now:1001});if(n.players[0].heroCharge===7){s=n;break;}}assert.ok(s,'actual recharge opportunity exists');
 assert.equal(s.players[0].heroCharge,7);assert.equal(s.players[0].heroChain,1);
 s=playJewelsRaceBooster(s,0,'hero',27,{now:1002});assert.equal(s.players[0].heroUses,2);assert.equal(s.players[0].heroChain,2);assert.ok(s.players[0].heroCharge<7);
 assert.throws(()=>playJewelsRaceBooster(s,0,'hero',27,{now:1003}),/hero_not_ready/);
 s=bestSwap(s,0,1004);assert.equal(s.players[0].heroChain,0);
});
for(const id of ids)test(id+' applies its own operation sequence to the newly settled board, with real scores and synchronized opponents',()=>{
 for(let seed=1;seed<=25;seed++){
 const s=createJewelsRace(['a','b'],{seed,heroes:[id,id],loadouts:[['pick','cross'],['hammer','storm']],variant:'duel',now:1000});
 const seat=s.turn;s.players[seat].heroCharge=7;const p=s.players[seat];
 assert.throws(()=>playJewelsRaceBooster(s,1-seat,'hero',27,{now:1001}),/wrong_turn/);
 assert.throws(()=>playJewelsRaceBooster(s,seat,'hero',99,{now:1001}),/bad_cell/);
 const a=playJewelsRaceBooster(s,seat,'hero',0,{now:1001,expectedSeq:p.seq}),b=playJewelsRaceBooster(s,seat,'hero',63,{now:1001,expectedSeq:p.seq});assert.deepEqual(a,b);
 const last=a.players[seat].last,waves=last.heroWaves;assert.equal(waves.length,JEWELS_HEROES[id].waves);assert.equal(new Set(waves.map(w=>w.name)).size,JEWELS_HEROES[id].waves);
 let board=p.board,previous=[];for(const [i,w] of waves.entries()){
  assert.equal(w.index,i+1);const plan=heroWavePlan(board,id,heroChargeColor(seat),i,previous);assert.deepEqual(w.targets,plan.clear);assert.deepEqual(w.origins,plan.origins);
  const phases=last.phases.slice(w.firstPhase,w.lastPhase+1);assert.ok(phases.length&&phases[0].heroWaveStart);assert.ok(phases.every(x=>x.heroWave===i+1));
  assert.ok(w.points>0||w.mechanic==='drop');assert.equal(w.points,phases.reduce((n,x)=>n+x.pts,0));assert.notDeepEqual(phases.at(-1).board,board);board=phases.at(-1).board;previous.push(...w.origins);
 }
 assert.equal(last.total,waves.reduce((n,x)=>n+x.points,0));assert.deepEqual(board,a.players[seat].board);
 assert.equal(a.turn,s.turn);assert.equal(a.turnMoves,s.turnMoves);assert.equal(a.players[seat].remaining,p.remaining);assert.equal(a.players[seat].heroUses,1);
 assert.deepEqual(a.players[0].board,a.players[1].board);assert.equal(a.players[seat].board.length,64);assert.equal(a.players[seat].last.hero,id);
 assert.equal(a.players[1-seat].score,s.players[1-seat].score);assert.equal(a.players[1-seat].heroCharge,s.players[1-seat].heroCharge);assert.deepEqual(a.players[seat].usedTools,p.usedTools);
 assert.equal(publicJewelsRace(a,1-seat).players[seat].hero,id);assert.ok(!publicJewelsRace(a,1-seat).players[seat].board);assert.equal(chooseJewelsRaceMove(s,seat).id,'hero');
 }
});
test('legacy games remain unchanged and reject hero action',()=>{
 const s=createJewelsRace(['a','b'],{seed:4,now:1000});assert.equal(s.players[0].hero,undefined);
 assert.throws(()=>playJewelsRaceBooster(s,0,'hero',27,{now:1001}),/hero_not_ready/);
});
test('wrong-color swaps do not charge the booster; workshop tools do not charge it',()=>{
 for(const seat of [0,1]){
 let checked=false;
 for(let seed=1;seed<=20&&!checked;seed++){
 const s=createJewelsRace(['a','b'],{seed,heroes:['volt','phantom'],loadouts:[['pick','cross'],['pick','cross']],now:1000});
 for(const pair of legalRaceSwaps(s,seat)){
 const n=playJewelsRaceSwap(s,seat,...pair,{now:1001,expectedSeq:0});
 if(n.players[seat].score>0&&n.players[seat].last.phases.every(p=>!p.heroEnergy)){assert.equal(n.players[seat].heroCharge,0);checked=true;break;}
 }
 const tool=playJewelsRaceBooster(s,seat,'cross',27,{now:1001,expectedSeq:0});assert.equal(tool.players[seat].heroCharge,0);
 }
 assert.equal(checked,true);
 }
});
test('wave point totals remain exact under chain scoring and the shared-board finale multiplier',()=>{
 for(const variant of ['chain','duel']){
  const s=createJewelsRace(['a','b'],{seed:20,variant,heroes:['shadow','shadow'],now:1000}),seat=variant==='duel'?s.turn:0;
  s.players[seat].heroCharge=7;if(variant==='duel'){s.players[seat].remaining=2;s.turnMoves=2;}
  const n=playJewelsRaceBooster(s,seat,'hero',27,{now:1001}),last=n.players[seat].last;
  assert.equal(last.total,n.players[seat].score);assert.equal(last.total,last.heroWaves.reduce((sum,w)=>sum+w.points,0));
  for(const w of last.heroWaves)assert.equal(w.points,last.phases.slice(w.firstPhase,w.lastPhase+1).reduce((sum,phase)=>sum+phase.pts,0));
 }
});
test('the four characters have mechanically distinct abilities: collection, bomb planting, recolor, special relay',()=>{
 for(let seed=1;seed<=40;seed++){
  for(const id of ids){
   let s=createJewelsRace(['a','b'],{seed,heroes:[id,id],now:1000});s.players[0].heroCharge=7;
   const before=s.players[0].board,n=playJewelsRaceBooster(s,0,'hero',27,{now:1001}),last=n.players[0].last,w=last.heroWaves;
   assert.equal(last.total,n.players[0].score);
   if(id==='phantom'){assert.deepEqual(w.map(x=>x.mechanic),['collect','collect']);assert.ok(w[0].targets.every(i=>before[i].c===3));}
   if(id==='titan'){const created=last.phases[0];assert.equal(w[0].points,0);assert.equal(created.made.length,3);assert.ok(created.made.every(([i,sp])=>sp==='bomb'&&created.board[i].s==='bomb'&&created.board[i].c===before[i].c));assert.ok(w[1].targets.every(i=>created.board[i].s==='bomb'));assert.ok(last.phases.slice(w[1].firstPhase).some(p=>p.fx.some(f=>f[0]==='bomb')));}
   if(id==='shadow'){const converted=last.phases[0];assert.ok(converted.recolored.length>=4);assert.ok(converted.recolored.every(i=>converted.board[i].c===3));assert.ok(last.phases.some(p=>p.made.length));}
   if(id==='volt'){assert.equal(w[0].mechanic,'relay');assert.ok(last.phases.some(p=>p.fx.some(f=>['rh','rv','bolt','bomb','crystal'].includes(f[0]))));}
   assert.equal(new Set(n.players[0].board.map(t=>t.i)).size,64);
  }
 }
});
test('hero clash starts equally charged and target hunt grants actual color bonus with rotating target',()=>{
 const b=createJewelsRace(['a','b'],{seed:10,variant:'heroes',now:1000});
 assert.equal(b.sharedBoard,true);assert.deepEqual(b.players.map(p=>p.heroCharge),[7,7]);
 assert.equal(b.turnMoves,2);assert.equal(b.moves,10);
 const s=createJewelsRace(['a','b'],{seed:10,variant:'hunt',durationMs:0,now:1000});
 const move=legalRaceSwaps(s,0).find(pair=>{const q=playJewelsRaceSwap(s,0,...pair,{now:1001});return q.players[0].last.huntBonus>0&&!q.players[0].last.extra;});
 assert.ok(move);
 const n=playJewelsRaceSwap(s,0,...move,{now:1001}),p=n.players[0];
 assert.equal(p.last.huntBonus,p.last.phases.reduce((sum,ph)=>sum+(ph.colors?.[s.players[0].huntColor]||0)*2,0));
 assert.equal(p.score,p.last.phases.reduce((sum,ph)=>sum+ph.pts,0));
 assert.equal(p.huntColor,(s.players[0].huntColor+1)%6);
 assert.deepEqual(n.players[1],s.players[1]);
});
