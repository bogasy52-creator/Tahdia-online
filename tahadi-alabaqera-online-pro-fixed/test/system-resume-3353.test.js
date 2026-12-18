import test from 'node:test';
import assert from 'node:assert/strict';
import {BoardOnlineClient} from '../public/assets/js/board-online.js';
import {createDOM} from './dom-harness.mjs';

function room(t){
  const keys=['WebSocket','location','localStorage','BS_BOARD_ROOM'];
  const old=keys.map(k=>Object.getOwnPropertyDescriptor(globalThis,k));
  const sockets=[],states=[];
  globalThis.location={protocol:'https:',host:'test.invalid'};
  globalThis.localStorage={getItem(){throw Error('private storage')},setItem(){}};
  globalThis.WebSocket=class {
    static OPEN=1;
    constructor(url,protocols){this.protocols=protocols;this.readyState=0;this.sent=[];sockets.push(this);}
    receive(type,state){this.onmessage({data:JSON.stringify({type,state,token:'seat'})});}
    welcome(version){this.readyState=1;this.onopen();this.receive('welcome',{version});}
    send(packet){this.sent.push(JSON.parse(packet));}
    close(){this.readyState=3;}
  };
  const c=new BoardOnlineClient('ludo',{onState:s=>states.push(s)});
  t.after(()=>{
    c.close();
    keys.forEach((k,i)=>old[i]?Object.defineProperty(globalThis,k,old[i]):delete globalThis[k]);
  });
  return {c,sockets,states};
}

test('a resumed room requests one snapshot and ignores stale versions even during recovery',async t=>{
  const {c,sockets,states}=room(t);
  const opening=c.connect('123456','نور'),ws=sockets[0];
  ws.readyState=1;c.resume();assert.equal(ws.sent.length,0);
  ws.welcome(9);await opening;
  c.resume();c.pageShow({persisted:true});c.visibility();
  assert.deepEqual(ws.sent,[{type:'resync',expectedVersion:9}]);
  ws.receive('state',{version:8});
  assert.equal(states.length,1);assert.equal(c.version,9);assert.ok(c.awaitingResync);
  ws.receive('state',{version:9});
  assert.equal(states.length,2);assert.equal(states.at(-1).resync,true);
  assert.equal(c.syncTimer,null);
  ws.receive('state',{version:9});
  assert.equal(states.length,2);
});

test('changing tables with storage disabled isolates the seat and heartbeat from delayed close events',async t=>{
  const {c,sockets}=room(t);
  let joining=c.connect('123456','نور');
  sockets[0].welcome(12);await joining;
  const oldClose=sockets[0].onclose;
  c.resume();
  joining=c.connect('654321','نور');
  assert.equal(c.version,null);assert.equal(c.syncTimer,null);
  assert.deepEqual(sockets[1].protocols,['busraj-v1']);
  sockets[1].welcome(1);await joining;
  const heartbeat=c.heartbeat;assert.ok(heartbeat);
  oldClose({code:4001});
  assert.equal(c.heartbeat,heartbeat);assert.equal(c.terminal,false);
  assert.equal(c.ws,sockets[1]);
});

test('a silent socket is replaced once after resume without repeating a move, leaving stops retries',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {c,sockets}=room(t);
  const joining=c.connect('123456','نور');
  sockets[0].welcome(1);await joining;
  c.send('roll');c.resume();sockets[0].receive('pong');
  t.mock.timers.tick(7600);
  assert.equal(sockets[0].readyState,3);
  t.mock.timers.tick(1100);
  assert.equal(sockets.length,2);assert.ok(sockets[1].protocols.includes('rt.seat'));
  sockets[1].welcome(2);assert.equal(sockets[1].sent.length,0);
  c.resume();c.close();t.mock.timers.tick(30000);
  assert.equal(sockets.length,2);
});

const snapshot=(index=0,extra={})=>({
  phase:'question',index,total:3,updatedAt:1000+index*16000,serverNow:1000+index*16000,
  deadline:16000+index*16000,players:[{id:'me',name:'نور'}],scores:{me:0},
  question:{text:'سؤال '+index,options:['أ','ب'],category:'تاريخ',value:100},answered:false,...extra
});
async function quiz(){
  const env=await createDOM('online.html'),requests=[];
  env.context.location.search='?quickMatch=game';
  env.context.TahdiaMatchmaking={session:()=>({id:'me',secret:'secret',matchId:'game'}),
    request:(path,body)=>new Promise((resolve,reject)=>requests.push({path,body,resolve:state=>resolve({state}),reject}))};
  await env.runFile('assets/js/quick-match-game.js');
  const next=async state=>{requests.shift().resolve(state);await new Promise(setImmediate)};
  await next(snapshot());
  const poll=()=>{
    const [id,timer]=[...env.timers][0];
    env.timers.delete(id);timer.fn();
  };
  const el=id=>env.doc.getElementById(id);
  return {env,requests,next,poll,el,choice:()=>el('qmChoices').children[0]};
}

test('a late answer cannot block, overwrite or release the next question',async()=>{
  const {requests,next,poll,el,choice}=await quiz();
  const oldChoice=choice(),first=oldChoice.onclick(),delayed=requests.shift();
  poll();await next(snapshot(1));
  assert.equal(choice().disabled,false);
  await oldChoice.onclick();assert.equal(requests.length,0);
  const second=choice().onclick();
  assert.equal(requests[0].body.index,1);
  delayed.resolve(snapshot(0,{answered:true}));await first;
  assert.equal(choice().disabled,true);assert.equal(el('qmQuestion').textContent,'سؤال 1');
  await next(snapshot(1,{answered:true}));await second;
  poll();await next(snapshot(1,{answered:false}));
  assert.equal(choice().disabled,true);
});

test('retrying a failed answer does not rewind the deadline',async()=>{
  const {env,requests,el,choice}=await quiz();
  env.setTime(1500);const submit=choice().onclick();
  env.setTime(5000);requests.shift().reject(Error('offline'));await submit;
  assert.equal(el('qmTimer').textContent,'10.0 ث');assert.equal(choice().disabled,false);
  const retry=choice().onclick();env.setTime(15500);
  requests.shift().reject(Error('offline'));await retry;
  assert.equal(el('qmTimer').textContent,'0.0 ث');assert.equal(choice().disabled,true);
});

test('returning from page history discards stale submissions and resumes the current phase',async()=>{
  const {env,requests,next,el,choice}=await quiz();
  const submit=choice().onclick(),old=requests.shift();
  env.context.dispatchEvent({type:'pagehide'});
  env.context.dispatchEvent({type:'pageshow',persisted:true});
  await next(snapshot(1,{phase:'reveal',result:{correct:0,answer:'أ',results:{}}}));
  old.resolve(snapshot(0,{answered:true}));await submit;
  assert.equal(el('qmReveal').textContent,'الإجابة: أ');
  assert.equal(el('qmQuestion').textContent,'سؤال 1');
});
