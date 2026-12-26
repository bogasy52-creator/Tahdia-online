import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import * as Ludo from '../public/assets/js/engines/ludo-engine.js';
import * as Six from '../public/assets/js/ludo/six-layout.js';
import {createDOM,MiniElement} from './dom-harness.mjs';
const names=['A','B','C','D','E','F'],make=options=>Ludo.createLudoGame(names,{layout:'classic',...options});
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),near=(a,b,eps=.075)=>assert.ok(d(a,b)<eps,JSON.stringify({a,b}));
const point=el=>{const m=el.getAttribute('transform').match(/^translate\(([-.\d]+) ([-.\d]+)\)/);return{x:+m[1],y:+m[2]};};
const angles=el=>Number(el.getAttribute('transform').match(/rotate\(([-.\de+]+)\)/)[1]);
const dir=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
function angleNear(a,b){assert.ok(Math.abs(Math.atan2(Math.sin((a-b)*Math.PI/180),Math.cos((a-b)*Math.PI/180)))<1e-6);}
async function render(s,viewer=0,legal=[]){
 const h=await createDOM('ludo.html',{...Ludo,...Six});h.doc.createTextNode=t=>{const n=new MiniElement('#text');n.textContent=t;return n;};await h.runFile('assets/js/ludo/board.js');
 h.context.args={host:h.doc.getElementById('board'),state:s,options:{viewer,active:viewer,legal,onPick(){}}};await vm.runInContext('renderLudoBoard(args.host,args.state,args.options)',h.context);return h.doc.getElementById('board').querySelector('svg');
}
test('every consecutive route tile, gate, lane and finish are a single equal step; all seats share the same ring',()=>{
 const s=make({teams:true}),g=Ludo.ludoGeometry(s);
 assert.equal(Six.SIX_TRACK.length,g.track);assert.equal(g.track,78);
 for(let i=0;i<g.track;i++)assert.ok(Math.abs(d(Six.SIX_TRACK[i],Six.SIX_TRACK[(i+1)%g.track])-Six.SIX_CELL)<1e-8);
 for(let seat=0;seat<6;seat++){
  const gate=(g.starts[seat]+g.lane-1)%g.track;assert.equal(gate,(seat*13+76)%78);
  const route=Array.from({length:g.finish+1},(_,p)=>Six.sixSpot(s,seat,0,p));
  for(let p=0;p<route.length-1;p++)assert.ok(Math.abs(d(route[p],route[p+1])-Six.SIX_CELL)<1e-8,'seat '+seat+' progress '+p);
  for(let p=0;p<g.lane;p++)near(route[p],Six.SIX_TRACK[Ludo.globalLudoPosition(seat,p,s)],1e-8);
  for(let p=g.lane;p<g.finish;p++)near(route[p],Six.SIX_LANES[seat][p-g.lane],1e-8);
  near(route[g.finish],Six.SIX_FINISH[seat],1e-8);
 }
});
test('actual SVG marks exactly the 12 engine safe tiles and all six gates and start arrows face the intended route for every viewer',async()=>{
 const s=make({teams:true}),g=Ludo.ludoGeometry(s);
 for(let viewer=0;viewer<6;viewer++){
  const board=await render(s,viewer),P=p=>Six.sixRotate(p,viewer);
  assert.equal(board.querySelectorAll('[data-track]').length,78);assert.equal(board.querySelectorAll('[data-home]').length,30);
  assert.deepEqual(board.querySelectorAll('[data-safe]').map(el=>+el.getAttribute('data-safe')).sort((a,b)=>a-b),[...g.safe].sort((a,b)=>a-b));
  for(let i=0;i<78;i++)near(point(board.querySelector('[data-track="'+i+'"]')),P(Six.SIX_TRACK[i]));
  for(let seat=0;seat<6;seat++){
   const start=g.starts[seat],gate=(start+76)%78,entry=board.querySelector('[data-gate-arrow="'+seat+'"]'),exit=board.querySelector('[data-start-arrow="'+seat+'"]');
   assert.equal(+board.querySelector('[data-start="'+seat+'"]').getAttribute('data-track'),start);
   assert.equal(+board.querySelector('[data-gate="'+seat+'"]').getAttribute('data-track'),gate);
   near(point(exit),P(Six.SIX_TRACK[start]));angleNear(angles(exit),dir(P(Six.SIX_TRACK[start]),P(Six.SIX_TRACK[(start+1)%78])));
   near(point(entry),P(Six.SIX_TRACK[gate]));angleNear(angles(entry),dir(P(Six.SIX_TRACK[gate]),P(Six.SIX_LANES[seat][0])));
   for(let h=0;h<5;h++)near(point(board.querySelector('[data-home="'+seat+':'+h+'"]')),P(Six.SIX_LANES[seat][h]));
   const finish=board.querySelector('[data-finish-spot="'+seat+'"]');near({x:+finish.getAttribute('cx'),y:+finish.getAttribute('cy')},P(Six.SIX_FINISH[seat]));
   for(let token=0;token<4;token++)near(point(board.querySelector('[data-seat="'+seat+'"][data-token="'+token+'"]')),P(Six.SIX_YARDS[seat].slots[token]));
  }
 }
});
test('a fully occupied safe tile keeps all 24 stones physically inside its own cell on every rotation, shows a count and preserves state',async()=>{
 const s=make({teams:true}),g=Ludo.ludoGeometry(s);
 for(let seat=0;seat<6;seat++)s.players[seat].tokens.fill((g.track-g.starts[seat])%g.track);
 const before=structuredClone(s);
 for(let viewer=0;viewer<6;viewer++){
  const board=await render(s,viewer,[0,1,2,3]),at=Six.sixRotate(Six.SIX_TRACK[0],viewer);
  const nodes=board.querySelectorAll('[data-pawns] [data-token]');assert.equal(nodes.length,24);
  assert.equal(board.querySelectorAll('[data-track-stack="24"]').length,1);
  for(const n of nodes){
   const center=point(n);assert.ok(d(center,at)<4.6,'pawn is not in a neighbouring cell');
   const scale=Number(n.querySelector('.ludo-disc').getAttribute('transform').match(/scale\(([-.\d]+)\)/)[1]);
   assert.ok(d(center,at)+14*scale<12,'entire disc fits within the square radius');
  }
  assert.equal(board.querySelectorAll('.ludo-hit').length,4);
 }
 assert.deepEqual(s,before);
});
test('actual home pawns coincide with their rendered goal; locked quick six shows all locks until capture',async()=>{
 const s=make({teams:true,quick:true}),g=Ludo.ludoGeometry(s);
 s.players[0].kills=1;s.players[0].tokens=[g.lane,g.lane+1,g.finish-1,g.finish];
 for(let viewer=0;viewer<6;viewer++){
  const board=await render(s,viewer);
  assert.equal(board.querySelectorAll('.ludo-lock').length,5);
  for(let t=0;t<4;t++)near(point(board.querySelector('[data-seat="0"][data-token="'+t+'"]')),Six.sixRotate(Six.sixSpot(s,0,t,s.players[0].tokens[t]),viewer));
 }
});
test('every six-seat team track landing follows the same safety and opponent-capture map',()=>{
 for(let actor=0;actor<6;actor++)for(let progress=0;progress<77;progress++){
  const s=make({teams:true}),g=Ludo.ludoGeometry(s),cell=(g.starts[actor]+progress)%g.track;
  s.turn=actor;s.players[actor].tokens[0]=progress===0?-1:progress-1;
  const expected=[];
  for(let peer=0;peer<6;peer++)if(peer!==actor){
   const at=(cell-g.starts[peer]+g.track)%g.track;if(at>=g.lane)continue;
   s.players[peer].tokens[0]=at;if(!g.safe.has(cell)&&!Ludo.ludoAllied(s,actor,peer))expected.push(peer);
  }
  const next=Ludo.applyLudoMove(s,0,progress===0?6:1);
  assert.equal(next.players[actor].tokens[0],progress);
  assert.deepEqual(next.lastEvent.captured.map(v=>v.player),expected);
  for(let peer=0;peer<6;peer++)if(peer!==actor)assert.equal(next.players[peer].tokens[0],expected.includes(peer)?-1:s.players[peer].tokens[0]);
 }
});
