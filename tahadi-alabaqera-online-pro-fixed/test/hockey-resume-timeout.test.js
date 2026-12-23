import test from 'node:test';
import assert from 'node:assert/strict';
import {HockeyOnline} from '../public/assets/js/hockey/online.js';

test('hockey reconnection uses the same room and seat and blocks stale play',async t=>{
 t.mock.timers.enable({apis:['setTimeout','setInterval','Date'],now:1000});
 const sockets=[],saved=new Map(),statuses=[];
 class Socket{
  readyState=1; messages=[];
  constructor(url,protocols){this.url=url;this.protocols=protocols;sockets.push(this);}
  send(data){this.messages.push(JSON.parse(data));}
  close(){this.readyState=3;}
  emit(message){this.onmessage?.({data:JSON.stringify(message)});}
  drop(code=1006){this.readyState=3;this.onclose?.({code});}
 }
 for(const [key,value] of Object.entries({
  WebSocket:Socket,location:{protocol:'https:',host:'tahdia.test'},document:{hidden:false},
  window:{dispatchEvent(){}}, localStorage:{getItem:()=>''},sessionStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)}
 })){
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{configurable:true,value});t.after(()=>descriptor?Object.defineProperty(globalThis,key,descriptor):delete globalThis[key]);
 }
 const statusesClient=()=>new HockeyOnline({onStatus:s=>statuses.push(s)});
 const client=statusesClient();
 const state={players:[{id:'me'},{id:'other'}],me:0,status:'playing',round:2,frame:30,hits:[0,0],seq:0,g:{score:[2,1]}};
 const enter=client.enter('join',{code:'950001'});
 sockets[0].emit({type:'welcome',token:'same-seat',state});
 await enter;
 assert.equal(client.canPlay(),true);
 t.mock.timers.tick(610);
 assert.equal(client.canPlay(),false);
 client.input(10,20);assert.equal(client.hit({x:10,y:20}),0);
 assert.ok(sockets[0].messages.every(m=>!['input','hit'].includes(m.type)));
 sockets[0].drop();t.mock.timers.tick(350);
 assert.equal(sockets.length,2);
 assert.ok(sockets[1].protocols.includes('rt.same-seat'));
 assert.equal(client.resume({force:true}),undefined,'button must not replace an in-flight handshake');
 sockets[1].emit({type:'state',state:{...state,frame:99,g:{score:[9,9]}}});
 assert.deepEqual(client.state.g.score,[2,1],'no state accepted before same-seat welcome');
 t.mock.timers.tick(2400);
 assert.equal(sockets[1].readyState,3);
 assert.equal(statuses.at(-1),'نعيد الاتصال بمواجهتك…');
 t.mock.timers.tick(550);
 assert.equal(sockets.length,3,'a silent handshake must not stop the retry loop');
 assert.equal(sockets[2].url,sockets[0].url);
 assert.ok(sockets[2].protocols.includes('rt.same-seat'));
 sockets[2].emit({type:'welcome',token:'same-seat',state:{...state,frame:50,g:{score:[2,2]}}});
 assert.equal(client.canPlay(),true);
 assert.equal(client.state.round,2);
 assert.deepEqual(client.state.g.score,[2,2]);
 assert.equal(statuses.at(-1),'متصل');
 client.close({leave:false});
 const resumed=client.resume();
 sockets[3].emit({type:'welcome',token:'same-seat',state:{...state,status:'finished'}});
 await resumed;
 assert.ok(!sockets[3].messages.some(m=>m.type==='ready'),'returning to the result cannot start an unrequested rematch');
 sockets[3].drop(4002);
 assert.equal(saved.has('hockey:950001'),false);
 assert.equal(client.resume(),undefined);
 t.mock.timers.tick(4000);
 assert.equal(sockets.length,4,'an expired seat must not retry');
});
