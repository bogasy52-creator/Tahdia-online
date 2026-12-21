import test from 'node:test';
import assert from 'node:assert/strict';
import { createDOM, MiniElement } from './dom-harness.mjs';
import * as Ludo from '../public/assets/js/engines/ludo-engine.js';
import * as Six from '../public/assets/js/ludo/six-layout.js';
import { createJewelsRace, playJewelsRaceSwap } from '../public/assets/js/engines/jewels-race-engine.js';
import { createJewelsRenderer } from '../public/assets/js/jewels/studio-renderer.js';
import { crystalNotes, playBoardCue, stopBoardCues } from '../public/assets/js/board-instruments.js';

test('board instruments share a clock, cache PCM, respect volume, cap and stop scheduled tails', () => {
  const starts=[], buffers=[], stopped=new Set();
  const wire = { connect(next){return next;}, disconnect(){} };
  const context = {
    state:'running', currentTime:10, destination:{}, sampleRate:44100,
    createBuffer(n,length,rate){
      const data=new Float32Array(length);
      buffers.push(data); return {getChannelData:()=>data};
    },
    createGain(){ return {...wire,gain:{setValueAtTime(value){this.value=value;}}}; },
    createBufferSource(){
      return {...wire,playbackRate:{},start(t){starts.push({t,rate:this.playbackRate.value});},
        stop(){stopped.add(this);}};
    },
  };
  let settings={volume:.7};
  const old=globalThis.BS_AUDIO;
  globalThis.BS_AUDIO={context:()=>context,getSettings:()=>settings};
  try {
    assert.ok(playBoardCue(crystalNotes('match')));
    assert.deepEqual(starts.map(n=>n.t),[10,10.005,10.058]);
    const normal=starts[0].rate;
    assert.ok(playBoardCue(crystalNotes('match',2)));
    assert.ok(starts[3].rate>normal);
    assert.equal(buffers.length,2);
    for(const name of ['cross','bomb','storm','pick']) playBoardCue(crystalNotes('special',4,name));
    assert.equal(buffers.length,6);
    assert.ok(buffers.every(b=>b.some(v=>Math.abs(v)>.01)&&b.every(Number.isFinite)));
    assert.equal(stopped.size,starts.length-18);
    stopBoardCues();
    assert.equal(stopped.size,starts.length);
    const n=starts.length;
    for (settings of [{muted:true},{effects:false},{volume:0}]) {
      assert.equal(playBoardCue(crystalNotes('match')),false);
    }
    assert.equal(starts.length,n);
  } finally {
    stopBoardCues();
    if(old) globalThis.BS_AUDIO=old; else delete globalThis.BS_AUDIO;
  }
});

test('a Ludo hold previews without playing, a new tap plays, a redraw retires the preview',async()=>{
  for (const seats of [2,4,6]) {
    const h=await createDOM('ludo.html',{...Ludo,...Six});
    h.doc.createTextNode=text=>{const n=new MiniElement('#text');n.textContent=text;return n;};
    await h.runFile('assets/js/ludo/board.js');
    const state=Ludo.createLudoGame(Array.from({length:seats},(_,i)=>'P'+i),{layout:'classic'});
    state.players[0].tokens=[2,5,-1,-1];
    const host=h.doc.getElementById('board'),picks=[],previews=[];
    const options={viewer:0,active:0,legal:[0,1],onPick:t=>picks.push(t),onPreview:t=>previews.push(t),
      inspect:token=>({token,progress:state.players[0].tokens[token]+3})};
    await h.context.renderLudoBoard(host,state,options);
    const svg=host.querySelector('svg');
    svg.createSVGPoint=()=>({matrixTransform(){return this;}});
    svg.getScreenCTM=()=>({inverse:()=>({})});
    const pawn=host.querySelector('.can-pick[data-token="0"]');
    const [clientX,clientY]=pawn.getAttribute('transform').match(/-?[\d.]+/g).map(Number);
    const event={pointerId:3,button:0,isPrimary:true,detail:1,clientX,clientY,target:pawn,preventDefault(){},stopImmediatePropagation(){this.stopped=true;}};
    svg.dispatchEvent({...event,type:'pointerdown'});
    const timer=[...h.timers.values()].find(t=>t.ms===260);assert.ok(timer);timer.fn();
    assert.ok(host.querySelector('.lp-sight'));assert.equal(previews[0].progress,5);
    svg.dispatchEvent({...event,type:'pointerup'});
    assert.equal(previews.at(-1),null);assert.equal(host.querySelector('.lp-sight'),null);
    assert.deepEqual(picks,[]);
    svg.dispatchEvent({...event,type:'pointerdown'});
    svg.dispatchEvent({...event,type:'pointerup'});
    svg.dispatchEvent({...event,type:'click'});
    assert.deepEqual(picks,[0]);
    svg.dispatchEvent({...event,type:'pointerdown'});
    await h.context.renderLudoBoard(host,state,{});
    assert.equal([...h.timers.values()].filter(t=>t.ms===260).length,0);
  }
});

test('crystal charges follow the swapped tiles and actual clears, including a created rocket and a chain',async()=>{
  let state=createJewelsRace(['A','B'],{durationMs:0,seed:1});
  const phases=[],sounds=[],scored=[];
  const r=createJewelsRenderer({canvas:{getContext:()=>({})},raf:()=>1,reduceMotion:()=>true,
    onPhase:({gone,depth,effect})=>phases.push({ids:gone.map(t=>t.id),depth,effect}),
    onSound:(...args)=>sounds.push(args),onScore:(seat,pts)=>scored.push(pts)});
  for(const [a,b] of [[28,36],[35,36],[17,25]]){
    const before=structuredClone(state.players[0].board);
    r.setBoard(before);r.showPull(a,b,.7);r.showPull(-1,-1,0);
    assert.deepEqual(r.board,state.players[0].board);
    state=playJewelsRaceSwap(state,0,a,b);
    const last=state.players[0].last;
    [before[a],before[b]]=[before[b],before[a]];
    const start=phases.length;
    assert.equal(await r.animate(last),true);
    const played=phases.slice(start);
    assert.equal(played.length,last.phases.length);
    played.forEach(({ids,depth},k)=>{
      const current=k?last.phases[k-1].board:before;
      assert.deepEqual(ids,last.phases[k].clear.map(i=>current[i].i));
      assert.equal(depth,k);
    });
    assert.deepEqual(r.board,state.players[0].board);
  }
  assert.ok(phases.some(p=>p.effect==='rh'));
  assert.ok(sounds.some(([kind])=>kind==='made'));
  assert.equal(sounds.filter(([kind])=>['match','special'].includes(kind)).length,3);
  assert.equal(scored.reduce((a,b)=>a+b,0),state.players[0].score);
});

test('aborting a swap cannot award points, spawn new effects or replay its next sound',async()=>{
  const frames=new Map(),calls=[];let id=0;
  const r=createJewelsRenderer({canvas:{getContext:()=>({})},raf:fn=>{frames.set(++id,fn);return id;},caf:id=>frames.delete(id),
    onPhase:()=>calls.push('fx'),onSound:kind=>calls.push(kind),onScore:()=>calls.push('score')});
  const game=playJewelsRaceSwap(createJewelsRace(['A','B'],{seed:1,durationMs:0}),0,28,36);
  const task=r.animate(game.players[0].last); r.cancel();
  assert.equal(await task,false);assert.deepEqual(calls,['swap']);
});
