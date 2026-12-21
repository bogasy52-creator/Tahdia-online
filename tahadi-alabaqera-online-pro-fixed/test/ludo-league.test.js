import test from 'node:test';
import assert from 'node:assert/strict';
import {environment,api,signup} from './worker-harness.mjs';
const {GameRoom}=await import('../src/index.js');
import {ludoWeek,LudoLeagueStore,LUDO_LEAGUE_OBJECT,leagueRows} from '../src/competition/ludo-league.js';
import {reportTournament} from '../src/competition/tournament-room.js';

const fixture=()=>{const env=environment();env.ROOMS=new env.BOARD_ROOMS.constructor(GameRoom,env);return env;};
const data=(at=Date.now())=>({code:'061234',capacity:4,receipt:crypto.randomUUID(),completedAt:at,players:['alice','bobby','cathy','david'].map(username=>({username,name:username})),rounds:[[{players:['alice','bobby'],winner:'alice'},{players:['cathy','david'],winner:'cathy'}],[{players:['alice','cathy'],winner:'alice'}]],winner:'alice'});

test('Ludo week follows Riyadh Monday midnight; validated elimination scores reject forged bracket',()=>{
 const sunday=Date.UTC(2026,11,20,20,59);
 assert.equal(ludoWeek(sunday).key,'2026-12-14');assert.equal(ludoWeek(sunday+60000).key,'2026-12-21');
 const d=data();assert.deepEqual(leagueRows(d).map(r=>r.wins),[2,0,1,0]);d.rounds[1][0].players[1]='david';assert.equal(leagueRows(d),null);
});

test('weekly scoreboard is atomic and idempotent; lost acknowledgements and previous champions',async()=>{
 const env=fixture(),entry=env.BOARD_ROOMS.peek(LUDO_LEAGUE_OBJECT),store=new LudoLeagueStore(entry.ctx),at=Date.UTC(2026,11,20,19),d=data(at);
 await Promise.all(Array.from({length:4},()=>store.record(d,at)));
 const v=await store.top('alice',at);assert.equal(v.me.points,6);assert.equal(v.me.cups,1);assert.equal(v.me.titles,1);assert.deepEqual(v.players.map(p=>p.username),['alice','cathy']);
 assert.equal((await store.top('alice',at+4*3600000)).champions.players[0].username,'alice');
 const bad=data(at);bad.winner='david';assert.equal((await store.record(bad,at)).ok,false);
 const before=await store.top('alice',at),original=entry.ctx.storage.put.bind(entry.ctx.storage);entry.ctx.storage.put=async(...args)=>{await original(...args);throw Error('lost write');};
 await assert.rejects(store.record(data(at),at));entry.ctx.storage.put=original;assert.deepEqual(await store.top('alice',at),before);
});

async function openCup(env,capacity=4){
 const users=['alice','bobby','cathy','david','ellie','faris','ghada','hadi'].slice(0,capacity);
 const tokens={};for(const u of users){const account=await signup(env,u);assert.equal(account.response.status,201);tokens[u]=account.data.token;}
 assert.equal((await api(env,'/api/tournament/rooms',{game:'ludo',capacity})).response.status,401);
 const opened=await api(env,'/api/tournament/rooms',{game:'ludo',capacity},tokens.alice);assert.equal(opened.response.status,201,JSON.stringify(opened.data));
 const code=opened.data.code,base='/api/tournament/rooms/'+code;assert.equal(opened.data.sport,'ludo');
 for(const u of users.slice(1)){assert.equal((await api(env,base+'/join',{},tokens[u])).response.status,200);}
 assert.equal((await api(env,base+'/start',{},tokens.bobby)).response.status,403);
 const started=await api(env,base+'/start',{},tokens.alice);assert.equal(started.response.status,200);assert.equal(started.data.rounds[0].length,capacity/2);
 const obj=env.ROOMS.peek('tournament:'+code);await obj.ctx.ready;
 return {obj,cup:obj.instance.tournamentRoom,base};
}
async function winBoard(env,m){
 const entry=env.BOARD_ROOMS.peek(m.roomCode);await entry.ctx.ready;const board=entry.instance,room=board.room;
 assert.equal(room.game,'zahra');assert.equal(room.variant,'ludo');assert.equal(room.tableSeats,2);assert.equal(room.poolStake,0);
 const ws=m.players.map((u,i)=>{const p=board.addPlayer(u,i?'guest':'host');p.username=u;p.connection=u;const socket={readyState:1,deserializeAttachment:()=>({playerId:p.id,connection:u}),send(){},close(){}};entry.ctx.sockets.push(socket);return socket;});
 await board.startGame();assert.equal(room.status,'playing');assert.equal(room.order.length,2);assert.ok(room.order.every(id=>!room.players[id].bot));
 room.state.players[0].tokens=[56,56,56,55];room.state.turn=0;board.randomDie=()=>1;
 await board.webSocketMessage(ws[0],JSON.stringify({type:'roll',expectedVersion:room.version}));
 await board.webSocketMessage(ws[0],JSON.stringify({type:'ludo_move',token:3,value:1,expectedVersion:room.version}));
 assert.equal(room.status,'finished');assert.equal(room.state.winner,0);assert.equal(room.tournamentReported,true);
}

test('real Worker creation, board-room legal game final, elimination and signed reporting reach weekly ladder once',async()=>{
 const env=fixture(),{cup,base}=await openCup(env);
 const first=cup.r.rounds[0][0];
 // Public API cannot submit a result, and a server message needs a secret.
 assert.equal((await api(env,base+'/result',{match:first.id,winner:first.players[0]})).response.status,404);
 await reportTournament(env,{code:cup.r.code,match:first.id,token:'wrong'},'zahra',first.players[0]);assert.equal(first.status,'ready');
 for(const m of [...cup.r.rounds[0]])await winBoard(env,m);
 let v=await api(env,'/api/tournament/ludo-league');assert.deepEqual(v.data.players,[]);
 await cup.alarm();const final=cup.r.rounds[1][0];assert.equal(final.status,'ready');
 await winBoard(env,final);assert.equal(cup.r.status,'finished');assert.ok(cup.r.leagueRecorded);
 v=await api(env,'/api/tournament/ludo-league?player='+cup.r.winner);assert.equal(v.response.status,200);assert.equal(v.data.me.points,6);assert.equal(v.data.players.length,2);
 const before=JSON.stringify(v.data.players);await reportTournament(env,{code:cup.r.code,token:final.token,match:final.id},'zahra',final.winner);assert.equal(JSON.stringify((await api(env,'/api/tournament/ludo-league')).data.players),before);
 assert.equal((await api(env,'/api/tournament/ludo-league',{players:[]})).response.status,404);
});

test('league pending survives restart when scoreboard acknowledgement is lost; no duplicate credit',async()=>{
 const env=fixture(),{cup,obj}=await openCup(env);const original=env.BOARD_ROOMS.get.bind(env.BOARD_ROOMS);
 env.BOARD_ROOMS.get=name=>{const stub=original(name);if(name!==LUDO_LEAGUE_OBJECT)return stub;return {fetch:async(...args)=>{await stub.fetch(...args);return new Response('{}',{status:503});}}};
 for(const m of [...cup.r.rounds[0]])await winBoard(env,m);await cup.alarm();await winBoard(env,cup.r.rounds[1][0]);assert.equal(cup.r.leaguePending,true);
 env.BOARD_ROOMS.get=original;
 const rebuilt=new cup.constructor(obj.ctx,env);await rebuilt.ready;assert.equal(rebuilt.r.leaguePending,true);rebuilt.r.leagueRetryAt=0;await rebuilt.alarm();assert.equal(rebuilt.r.leagueRecorded,true);assert.equal((await api(env,'/api/tournament/ludo-league?player='+rebuilt.r.winner)).data.me.points,6);
});
