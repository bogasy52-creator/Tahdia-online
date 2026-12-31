import test from 'node:test';
import assert from 'node:assert/strict';
import {solve,occupancy,exitDoor,colorOf,makeBoard,initState,RAINBOW} from '../public/assets/js/jelly/engine.js';
import {createMatch,buildRounds,boardFor,act,tick,usePower,POWERS,FOG_MS,remaining,isFrozen,ROUNDS,WARN_MS,FREEZE_MS,SWAP_MS} from '../public/assets/js/jelly/duel-core.js';
import {LEVELS,EXTRA} from '../public/assets/js/jelly/levels.js';
import {JellyRoom} from '../src/jelly/jelly-room.js';

// Plays one seat with the solver; returns the events of the next move.
function step(match,seat,now){
 const p=match.players[seat],board=boardFor(match.rounds[p.round],match,now),first=solve(board,p.st,4,20000)?.first;
 if(!first||isFrozen(p,first.i,now))return null;
 const out=exitDoor(board,occupancy(board,p.st,first.i),first.i,first.x,first.y,colorOf(board,p.st,first.i))>=0;
 return act(match,seat,{round:p.round,i:first.i,x:first.x,y:first.y,out},now);
}

test('jelly: every level can be solved and no bomb is already lost',()=>{
 assert.equal(LEVELS.length,100);
 for(const level of [...LEVELS,...EXTRA]){const board=makeBoard(level);assert.ok(solve(board,initState(board),4,60000));}
});

test('jelly: a match is the same five boards for both players and can be finished',()=>{
 for(const seed of ['a','b','c','d']){
  assert.deepEqual(buildRounds(seed),buildRounds(seed));
  const match=createMatch(seed,['أ','ب'],0);let now=1,guard=0;
  while(!match.over&&guard++<600){if(!step(match,0,now))now+=SWAP_MS;else now+=100;tick(match,now);if(now>=match.endsAt-SWAP_MS)break;}
  assert.equal(match.players[0].round,ROUNDS,'seed '+seed+' stopped at round '+(match.players[0].round+1));
  assert.equal(match.winner,0);
 }
});

test('jelly: clearing earns energy, and ice costs it and freezes the other player',()=>{
 const match=createMatch('attack',['أ','ب'],0);let now=1,guard=0;
 assert.equal(usePower(match,0,{round:0,kind:'ice'},now),null,'no energy yet');
 while(match.players[0].energy<POWERS.ice&&guard++<60){step(match,0,now);now+=100;}
 const before=match.players[0].energy;
 assert.equal(usePower(match,0,{round:match.players[0].round,kind:'ice'},now)[0].type,'attack');
 assert.equal(match.players[0].energy,before-POWERS.ice);
 const foe=match.players[1];assert.ok(foe.incoming);
 const events=tick(match,now+WARN_MS);assert.equal(events[0].type,'hit');
 assert.ok(Object.values(foe.frozen).every(until=>until===now+WARN_MS+FREEZE_MS));
});

test('jelly: fog hides colours for a while, the hammer removes my own piece, bad requests are refused',()=>{
 const match=createMatch('f',['أ','ب'],0),p=match.players[0];p.energy=8;
 usePower(match,0,{round:0,kind:'fog'},1);assert.equal(usePower(match,0,{round:0,kind:'ice'},2),null,'one attack at a time');
 assert.equal(tick(match,1+WARN_MS)[0].type,'fog');assert.equal(match.players[1].fog,1+WARN_MS+FOG_MS);
 const count=remaining(p);
 for(const bad of [{kind:'__proto__'},{kind:'hammer',i:-1},{kind:'hammer',i:99},{kind:'hammer',i:'0'}])assert.equal(usePower(match,0,{round:0,...bad},3),null);
 assert.equal(usePower(match,0,{round:0,kind:'hammer',i:0},3)[0].type,'hammer');assert.equal(remaining(p),count-1);assert.equal(p.energy,0);
});

test('jelly: a move that the board does not allow is refused',()=>{
 const match=createMatch('x',['أ','ب'],1000);
 assert.equal(act(match,0,{round:0,i:0,x:0,y:0,out:true},1),null,'before the start');
 assert.equal(act(match,0,{round:1,i:0,x:0,y:0,out:false},2000),null,'wrong round');
 assert.equal(act(match,0,{round:0,i:99,x:0,y:0,out:false},2000),null,'no such piece');
 assert.equal(act(match,0,{round:0,i:0,x:-3,y:0,out:false},2000),null,'off the board');
});

test('jelly: the room seats two players only and only the host starts',async()=>{
 const store=new Map(),sockets=[];
 const room=new JellyRoom({storage:{get:async k=>store.get(k),put:async(k,v)=>store.set(k,v),setAlarm:async()=>{},deleteAll:async()=>store.clear()},getWebSockets:()=>sockets,acceptWebSocket:s=>sockets.push(s)});
 assert.equal((await room.fetch(new Request('https://jelly.internal/init',{method:'POST',body:'{"code":"123456"}'}))).status,201);
 assert.equal((await room.fetch(new Request('https://jelly.internal/init',{method:'POST',body:'{"code":"123456"}'}))).status,409);
 room.room.seats.push({key:'k1',name:'أ'},{key:'k2',name:'ب'});
 assert.equal((await room.fetch(new Request('https://jelly.internal/ws',{headers:{Upgrade:'websocket'}}))).status,409);
 const socket=seat=>({deserializeAttachment:()=>({jelly:true,seat}),send(){},readyState:1});
 await room.webSocketMessage(socket(1),'{"type":"start"}');assert.equal(room.room.match,null);
 await room.webSocketMessage(socket(0),'{"type":"start"}');assert.equal(room.room.match.players.length,2);
});
