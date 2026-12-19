import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HockeyOnline} from '../public/assets/js/hockey/online.js';

test('hockey delivers every new frame, but only publishes room changes, and removes tick wait from RTT', async t=>{
 let now=1000;
 const frames=[],rooms=[],sent=[];
 class Socket {
  readyState=1;
  bufferedAmount=0;
  send(data){sent.push(JSON.parse(data));}
  close(){}
 }
 for(const [key,value] of Object.entries({
  location:{protocol:'https:',host:'localhost'},
  WebSocket:Socket,
  window:{dispatchEvent:e=>{if(e.type==='bs-board-room'&&e.detail)rooms.push(e.detail);}},
  performance:{now:()=>now}
 })){
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{value,configurable:true});
  t.after(()=>descriptor?Object.defineProperty(globalThis,key,descriptor):delete globalThis[key]);
 }
 const client=new HockeyOnline({onState:p=>frames.push(p.frame)});
 try{
  const ready=client.enter('join',{code:'950001'});
  const state={players:[{id:'a'},{id:'b'}],status:'playing',me:0,round:1,frame:0,seq:0};
  function emit(type,patch={}){
   Object.assign(state,patch);
   client.ws.onmessage({data:JSON.stringify({type,state})});
  }
  emit('welcome');
  await ready;
  client.input(50,50);
  now+=20;
  client.input(80,80);
  assert.equal(sent.filter(m=>m.type==='input').length,2);
  now+=130;
  emit('state',{frame:1,seq:2,inputWait:30});
  assert.equal(client.rtt,100);
  assert.equal(client.sentAt.size,0);
  for(let frame=2;frame<=30;frame++)emit('state',{frame});
  emit('state',{frame:29});
  assert.equal(rooms.length,1);
  assert.equal(frames.length,31);
  emit('state',{frame:31,players:[{id:'a'},{id:'b',connected:false}],paused:true});
  assert.equal(rooms.length,2);
  client.input(12,88);
  assert.equal(client.sentAt.size,0);
  emit('state',{frame:0,round:2,seq:0,paused:false});
  assert.equal(client.rtt,0);
  assert.equal(client.seq,0);
  assert.equal(rooms.length,3);
 }finally{client.close();}
});
