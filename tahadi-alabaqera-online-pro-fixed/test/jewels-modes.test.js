import test from 'node:test';
import assert from 'node:assert/strict';
import {createJewelsRace,playJewelsRaceSwap,playJewelsRaceBooster,legalRaceSwaps,finishJewelsRace,jewelsModeRules,publicJewelsRace,normalizeJewelsVariant} from '../public/assets/js/engines/jewels-race-engine.js';
import {tableVariant,startTable} from '../src/games/board-tables.js';
test('seven modes use different budgets, equal private openings and bounded deadlines',()=>{
 for(const variant of ['classic','rush','power','chain','hunt','heroes']){
  const rules=jewelsModeRules(variant),s=createJewelsRace(['A','B'],{seed:431,now:1000,variant,loadouts:[['hammer','cross'],['storm','pick']]});
  assert.equal(s.variant,variant);assert.equal(s.moves,rules.moves);assert.equal(s.endsAt,1000+rules.durationMs);
  assert.deepEqual(s.players[0].board,s.players[1].board);
  assert.notEqual(s.players[0].board,s.players[1].board);
  assert.ok(legalRaceSwaps(s,s.sharedBoard?s.turn:0).length>0);assert.equal(publicJewelsRace(s,0).players[1].board,undefined);
  assert.equal(tableVariant('jewels',variant),variant);
  const end=finishJewelsRace(s,{now:s.endsAt});assert.equal(end.finished,true);
  if(variant==='power'){assert.deepEqual(s.players[0].board.filter(t=>t.s).map(t=>t.s).sort(),['bolt','bomb','crystal','rh','rv']);}
  else assert.deepEqual(s.players[0].board.filter(t=>t.s).map(t=>t.s),['bolt']);
 }
 assert.equal(normalizeJewelsVariant('__proto__'),'classic');
});
test('power mode begins with legal adjacent combo; both players independently get the same score',()=>{
 for(let seed=1;seed<=24;seed++){
  const s=createJewelsRace(['A','B'],{seed,variant:'power',durationMs:0});
  const pair=legalRaceSwaps(s,0).find(([a,b])=>s.players[0].board[a].s&&s.players[0].board[b].s&&[s.players[0].board[a].s,s.players[0].board[b].s].includes('bomb'));
  assert.ok(pair);const p1=playJewelsRaceSwap(s,0,...pair),p2=playJewelsRaceSwap(p1,1,...pair);
  assert.ok(p1.players[0].last.phases.some(p=>p.fx.some(f=>f[0]==='bombline')));
  assert.equal(p2.players[0].score,p2.players[1].score);
  assert.equal(p2.players[0].remaining,17);
 }
});
test('chain scoring is authoritative and matches all animated phase points without touching legal boards',()=>{
 let found=false;
 for(let seed=1;seed<80&&!found;seed++){
  const classic=createJewelsRace(['A','B'],{seed,variant:'classic',durationMs:0});
  const chain=createJewelsRace(['A','B'],{seed,variant:'chain',durationMs:0});
  for(const pair of legalRaceSwaps(classic,0)){
    const a=playJewelsRaceSwap(classic,0,...pair),b=playJewelsRaceSwap(chain,0,...pair);
    const phases=a.players[0].last.phases;if(!phases.some((p,k)=>k>0&&p.pts>0))continue;
    const expected=phases.reduce((n,p,k)=>n+(p.pts||0)*Math.min(k+1,3),0);
    assert.equal(b.players[0].score,expected);assert.equal(b.players[0].last.total,expected);assert.equal(b.players[0].last.phases.reduce((n,p)=>n+p.pts,0),expected);
    assert.deepEqual(b.players[0].board,a.players[0].board);assert.ok(b.players[0].score>a.players[0].score);found=true;break;
  }
 }assert.ok(found,'cascade found');
});
test('server table initializes mode from authoritative room settings, not player message',()=>{
 const r={game:'jewels',variant:'power',order:['a','b'],players:{a:{id:'a',name:'A',bot:false,jewelsTools:['hammer','cross']},b:{id:'b',name:'B',bot:false,jewelsTools:['pick','storm']}},status:'lobby',playerLimit:2,tableSeats:2};
 startTable(r,{now:1000,rng:()=>.23});
 assert.equal(r.state.variant,'power');assert.equal(r.state.moves,18);assert.deepEqual(r.state.players[0].loadout,['hammer','cross']);
 const next=playJewelsRaceBooster(r.state,0,'hammer',27,{now:1001,expectedSeq:0});
 assert.equal(next.players[0].remaining,18);assert.deepEqual(next.players[0].usedTools,['hammer']);
});
test('actual API keeps each quick matchmaking pool separate and private rooms preserve mode',async()=>{
 const {environment,api}=await import('./worker-harness.mjs');const env=environment(),seen=new Set();
 for(const variant of ['classic','rush','power','chain','hunt','heroes']){
   const q=await api(env,'/api/board/quick',{game:'jewels',variant,seats:2,humansOnly:true});
   assert.equal(q.data.ok,true);assert.equal(q.data.variant,variant);assert.ok(!seen.has(q.data.code));seen.add(q.data.code);
   const r=await api(env,'/api/board/rooms',{game:'jewels',variant,name:'Host'});
   assert.equal(r.data.ok,true);assert.equal(r.data.variant,variant);
   const status=await api(env,'/api/board/rooms/'+r.data.code+'/status');
   assert.equal(status.data.variant,variant);
 }
});
