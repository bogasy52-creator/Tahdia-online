import test from 'node:test';
import assert from 'node:assert/strict';
import {environment,api} from './worker-harness.mjs';
import * as M from '../public/assets/js/engines/monopoly-engine.js';
import {tableVariant} from '../src/games/board-tables.js';
const send=(board,ws,msg)=>board.webSocketMessage(ws,JSON.stringify(msg));
async function room(variant='quick'){
 const env=environment(),made=await api(env,'/api/board/rooms',{game:'monopoly',name:'مضيف',variant,seats:2});
 assert.equal(made.response.status,200);
 const entry=env.BOARD_ROOMS.peek(made.data.code);await entry.ctx.ready;
 const board=entry.instance;
 const add=(role)=>{const player=board.addPlayer(role,role),sent=[],ws={readyState:1,deserializeAttachment:()=>({playerId:player.id}),send:raw=>sent.push(JSON.parse(raw)),close(){this.readyState=3;}};entry.ctx.sockets.push(ws);return{player,sent,ws};};
 return{board,entry,host:add('host'),guest:add('guest')};
}
test('private Monopoly host changes mode in the waiting room, guests cannot, start uses the same room and mode',async()=>{
 const {board,host,guest}=await room();const code=board.room.code;
 assert.equal(board.room.variant,'quick');
 await send(board,guest.ws,{type:'monopoly_mode',variant:'classic'});
 assert.equal(board.room.variant,'quick');assert.equal(guest.sent.at(-1).type,'error');
 await send(board,host.ws,{type:'monopoly_mode',variant:'bogus'});
 assert.equal(board.room.variant,'quick');
 await send(board,host.ws,{type:'monopoly_mode',variant:'classic'});
 assert.equal(board.room.variant,'classic');assert.equal(board.room.code,code);
 assert.equal(guest.sent.filter(x=>x.type==='state').at(-1).state.variant,'classic');
 await send(board,host.ws,{type:'start'});
 assert.equal(board.room.state.rounds,0);
 await send(board,host.ws,{type:'monopoly_mode',variant:'quick'});
 assert.equal(board.room.variant,'classic');
 assert.equal(board.room.state.rounds,0);assert.equal(host.sent.at(-1).type,'error');
});
test('public matchmaking and party rooms cannot change their configured Monopoly variant',async()=>{
 const {board,host}=await room('quick');board.room.publicMatch=true;
 await send(board,host.ws,{type:'monopoly_mode',variant:'classic'});assert.equal(board.room.variant,'quick');
 board.room.publicMatch=false;board.room.partyLink={code:'123456'};
 await send(board,host.ws,{type:'monopoly_mode',variant:'classic'});assert.equal(board.room.variant,'quick');
});
test('classic continues beyond old 80-round limit and quick finishes at exactly its selected limit',()=>{
 assert.equal(tableVariant('monopoly','classic'),'classic');
 assert.equal(tableVariant('monopoly',null),'quick','legacy tournament/public caller without a choice keeps its prior limited rules');
 for(const limit of [0,20]){
  const s=M.createGame({names:['A','B'],rounds:limit});s.round=limit||80;s.maxRounds=80;s.turn=1;s.phase='end';
  M.endTurn(s);
  assert.equal(s.round,(limit||80)+1);
  assert.equal(s.winner!==null,Boolean(limit));
  if(!limit){s.debt={player:0,to:'bank',amount:999999,reason:'test'};s.phase='debt';M.bankrupt(s,0);assert.equal(s.winner,1);assert.equal(s.endedBy,'last');}
  else assert.equal(s.endedBy,'rounds');
 }
});
test('server builds houses evenly and converts four houses to hotels, rejects other players, debt and unequal building',async()=>{
 const {board,host,guest}=await room('classic');
 await send(board,host.ws,{type:'start'});
 const s=board.room.state,i=board.playerIndex(host.player.id);s.turn=i;s.phase='end';s.players[i].cash=10000;
 const group=M.groupSquares(M.BOARD[1].group);
 assert.ok(group.length>=2);
 for(const sq of group)s.owners[sq]=i;
 const move=(who,sq)=>send(board,who.ws,{type:'mono',action:'build',sq,expectedVersion:board.room.version});
 await move(guest,group[0]);assert.equal(M.housesOf(s,group[0]),0);
 await move(host,group[0]);assert.equal(M.housesOf(s,group[0]),1);
 await move(host,group[0]);assert.equal(M.housesOf(s,group[0]),1,'must build evenly');
 for(let level=1;level<=5;level++)for(const sq of group)if(M.housesOf(s,sq)<level)await move(host,sq);
 assert.ok(group.every(sq=>M.housesOf(s,sq)===5));
 assert.equal(s.bank.hotels,12-group.length);
 assert.equal(s.bank.houses,32);
 assert.equal(s.phase,'end');
 s.phase='debt';s.debt={player:i,to:'bank',amount:1};await move(host,group[0]);assert.equal(host.sent.at(-1).type,'error');
});
