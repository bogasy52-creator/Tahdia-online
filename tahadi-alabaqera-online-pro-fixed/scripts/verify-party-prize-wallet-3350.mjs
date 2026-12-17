import assert from 'node:assert/strict';import {createRuntime}from'./local-runtime-v26.mjs';
const runtime=await createRuntime(),sockets=[],checks=[];
async function api(path,body,token){const res=await runtime.mf.dispatchFetch(new URL(path,runtime.url),{method:body?'POST':'GET',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const data=await res.json();assert.ok(res.ok,JSON.stringify(data));return data;}
async function connect(path,protocols){
 const response=await runtime.mf.dispatchFetch(new URL(path,runtime.url),{headers:{upgrade:'websocket','sec-websocket-protocol':protocols.join(',')}});assert.equal(response.status,101,response.status===101?'':await response.text());
 const socket=response.webSocket,p={socket,queue:[],waiters:[],latest:null,seats:new Map()};sockets.push(socket);
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.state)p.latest=m.state;if(m.type==='private'&&m.linkSeat)p.seats.set(m.roundId,m.linkSeat);const i=p.waiters.findIndex(w=>w.match(m));if(i>=0){const w=p.waiters.splice(i,1)[0];clearTimeout(w.timer);w.resolve(m);}else{p.queue.push(m);if(p.queue.length>250)p.queue.shift();}});socket.accept();
 p.next=match=>{const i=p.queue.findIndex(match);if(i>=0)return Promise.resolve(p.queue.splice(i,1)[0]);return new Promise((resolve,reject)=>{const w={match,resolve,timer:setTimeout(()=>{p.waiters.splice(p.waiters.indexOf(w),1);reject(Error('socket deadline; latest='+JSON.stringify(p.latest)?.slice(0,800)));},15000)};p.waiters.push(w);});};
 p.send=(type,body={})=>socket.send(JSON.stringify({type,...body}));p.wait=async pred=>pred(p.latest)?p.latest:(await p.next(m=>m.state&&pred(m.state))).state;
 const welcome=await p.next(m=>m.type==='welcome');p.id=welcome.playerId;p.token=welcome.token;return p;
}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
try{
 const mode={game:'memory',mode:'sequence',memoryMode:'sequence',duration:90,difficulty:1};
 const reg=async username=>(await api('/api/social/signup',{username,displayName:username,password:'Test-Local-Only-K90#'})).token;
 const tokens=[await reg('bosrag'),await reg('fridayplayer')];
 const balances=await Promise.all(tokens.map(t=>api('/api/social/career',undefined,t)));
 const room=await api('/api/party/rooms',{capacity:2,playlist:[mode]});
 const host=await connect('/api/party/rooms/'+room.code+'/ws',['tahdia-party-v29','hk.'+room.hostKey,'st.'+tokens[0]]);
 const friend=await connect('/api/party/rooms/'+room.code+'/ws',['tahdia-party-v29','st.'+tokens[1]]);
 host.send('prizes',{prizes:{on:true,amounts:[70,30,0]}});await host.wait(s=>s.prizes?.on);
 await wait(50);
 for(const p of [host,friend])p.send('ready',{ready:true});
 await host.wait(s=>s.players.length===2&&s.players.every(p=>p.ready));await wait(50);host.send('start');
 const live=await host.wait(s=>s.status==='playing'&&s.round?.game==='memory');assert.equal(live.round.local,undefined);
 const frame={sessionId:live.sessionId,roundId:live.round.id},game=[];
 for(const p of [host,friend]){game.push((await p.next(m=>m.type==='private'&&m.roundId===frame.roundId&&Array.isArray(m.me?.sequence))).me);}
 assert.deepEqual(game[0].sequence,game[1].sequence);
 const preview=game[0];await wait(Math.max(0,Math.max(...game.map(v=>v.previewUntil))-Date.now())+80);
 for(const p of [host,friend]){
  let seq=0;
  for(const n of preview.sequence){
   const cell=n;assert.ok(Number.isInteger(cell)&&cell>=0&&cell<preview.deck.length);
   p.send('action',{...frame,seq:++seq,action:{cell}});
   await p.next(m=>m.type==='ack'&&m.seq===seq);
   await wait(55);
  }
 }
 const finished=await host.wait(s=>s.status==='finished'&&s.prizesPaid?.done);
 const counted=await host.next(m=>m.state?.history?.length===1);assert.equal(counted.state.history[0].verified,true);
 assert.deepEqual(finished.prizesPaid.rows.map(row=>[row.id,row.coins]),[[host.id,70],[friend.id,30]]);
 const after=await Promise.all(tokens.map(t=>api('/api/social/career',undefined,t)));
 assert.deepEqual(after.map((v,i)=>v.career.coins-balances[i].career.coins),[70,30]);
 console.log('PASS official memory: two authenticated WebSockets, server-computed legal sequence, authoritative history, actual first/second coin balances.');
}finally{for(const socket of sockets)try{socket.close(1000,'verified');}catch{}await runtime.dispose();}
