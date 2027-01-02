import { TANKS } from "../public/assets/js/tanks/core.js";
import {build} from 'esbuild';import {Miniflare,convertV4MiniflareOptions,Log,LogLevel} from 'miniflare';import assert from 'node:assert/strict';import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join,dirname,resolve} from 'node:path';import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),config=JSON.parse(await readFile(join(root,'wrangler.jsonc'),'utf8')),temp=await mkdtemp(join(tmpdir(),'tanks-workerd-')),sockets=[],checks=[];let mf;
async function api(path,body){const r=await mf.dispatchFetch('https://game.test'+path,{method:body?'POST':'GET',headers:{Origin:'https://game.test','content-type':'application/json'},body:body?JSON.stringify(body):undefined});return{status:r.status,data:await r.json()};}
function feed(ws){const queue=[],waiting=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data),i=waiting.findIndex(w=>w.match(m));if(i>=0){const w=waiting.splice(i,1)[0];clearTimeout(w.timer);w.resolve(m);}else{queue.push(m);if(queue.length>160)queue.shift();}});ws.accept();sockets.push(ws);return{ws,next(type,predicate=()=>true){const match=m=>m.type===type&&predicate(m),i=queue.findIndex(match);if(i>=0)return Promise.resolve(queue.splice(i,1)[0]);return new Promise((resolve,reject)=>{const w={match,resolve,timer:setTimeout(()=>{waiting.splice(waiting.indexOf(w),1);reject(Error('Timed out: '+type));},8000)};waiting.push(w);});}};}
async function connect(code,protocols,extra={}){const r=await mf.dispatchFetch('https://game.test/api/tanks/rooms/'+code+'/ws?name=Guest',{headers:{Upgrade:'websocket',Origin:'https://game.test','sec-websocket-protocol':protocols.join(','),...extra}});assert.equal(r.status,101);const p=feed(r.webSocket);p.welcome=await p.next('welcome');return p;}
try{const bundle=join(temp,'worker.mjs');await build({entryPoints:[join(root,'src/index.js')],outfile:bundle,bundle:true,format:'esm',platform:'browser',target:'es2022',external:['cloudflare:workers'],logLevel:'silent'});mf=new Miniflare(convertV4MiniflareOptions({name:config.name,modules:true,modulesRoot:temp,scriptPath:bundle,compatibilityDate:config.compatibility_date,cf:false,log:new Log(LogLevel.ERROR),durableObjects:Object.fromEntries(config.durable_objects.bindings.map(b=>[b.name,{className:b.class_name,useSQLite:true}])),serviceBindings:{ASSETS:()=>new Response('asset')}}));await mf.ready;
 assert.equal((await api('/api/tanks/rooms',{capacity:2,mode:'teams'})).status,400);const room=await api('/api/tanks/rooms',{capacity:4,mode:'teams'});assert.equal(room.status,200);assert.match(room.data.code,/^07\d{4}$/);const peers=[];
 for(let i=0;i<4;i++)peers.push(await connect(room.data.code,['bs-tanks-v1',...(i===0?['hk.'+room.data.hostKey]:[])],{'x-bs-account':'spoofed-account','x-bs-name':'spoofed-name'}));for(const p of peers){assert.equal(p.welcome.state.players.at(-1).username,null);p.ws.send(JSON.stringify({type:'ready',ready:true}));}
 await peers[0].next('state',m=>m.state.players.length===4&&m.state.players.every(p=>p.ready));peers[1].ws.send(JSON.stringify({type:'start'}));peers[0].ws.send(JSON.stringify({type:'start'}));const starts=await Promise.all(peers.map(p=>p.next('state',m=>m.state.status==='playing')));for(const m of starts){assert.equal(m.state.g.mode,'teams');assert.equal(m.state.g.players.length,4);}checks.push({check:'create-four-human-sockets-ready-and-start-2v2',passed:true});
 for(let i=1;i<=90;i++){peers[0].ws.send(JSON.stringify({type:'input',seq:i,mx:.4,my:0,aim:0,fire:true,hp:9999,score:900,seat:1}));await new Promise(r=>setTimeout(r,50));}
 const first=await peers[0].next('state',m=>m.state.g?.players[0].shots>0),frame=first.state.frame;const same=await Promise.all(peers.slice(1).map(p=>p.next('state',m=>m.state.frame===frame)));for(const m of same)assert.deepEqual(m.state.g,first.state.g);assert.equal(first.state.g.players[0].hp,TANKS.HP);assert.equal(first.state.g.players[0].score,0);assert.ok(first.state.g.events.some(e=>e.type==='shot'));checks.push({check:'authoritative-input-projectiles-and-identical-four-client-snapshots',passed:true,frame});
 const token=peers[1].welcome.token,resumed=await connect(room.data.code,['bs-tanks-v1','rt.'+token]);assert.equal(resumed.welcome.state.me,1);assert.equal(resumed.welcome.state.players.length,4);assert.equal(resumed.welcome.state.status,'playing');checks.push({check:'token-reconnect-keeps-seat-and-running-match',passed:true});
 const guestRoom=await api('/api/tanks/rooms',{capacity:2,mode:'ffa'}),expired=await connect(guestRoom.data.code,['bs-tanks-v1','hk.'+guestRoom.data.hostKey,'st.expired-session']);assert.equal(expired.welcome.state.players[0].username,null);checks.push({check:'expired-session-joins-as-guest-without-claiming-an-account',passed:true});
 const quick1=await api('/api/tanks/quick',{}),quick2=await api('/api/tanks/quick',{});assert.equal(quick1.data.code,quick2.data.code);const q1=await connect(quick1.data.code,['bs-tanks-v1']),q2=await connect(quick1.data.code,['bs-tanks-v1']);const quick=await q1.next('state',m=>m.state.status==='playing');assert.equal(quick.state.g.players.length,2);assert.ok(quick.state.g.players.every(p=>!p.bot));checks.push({check:'quick-match-pairs-two-real-connections-without-bots',passed:true});

 const royalRoom=await api('/api/tanks/rooms',{capacity:2,mode:'royale'});assert.equal(royalRoom.status,200);
 const royalA=await connect(royalRoom.data.code,['bs-tanks-v1','hk.'+royalRoom.data.hostKey]),royalB=await connect(royalRoom.data.code,['bs-tanks-v1']);
 royalA.ws.send(JSON.stringify({type:'ready',ready:true,kit:{model:0,gun:3,engine:1,skin:5,hp:9999}}));
 royalB.ws.send(JSON.stringify({type:'ready',ready:true,kit:{model:1,gun:1,engine:2,skin:9999}}));
 await royalA.next('state',m=>m.state.players.length===2&&m.state.players.every(p=>p.ready));royalA.ws.send(JSON.stringify({type:'start'}));
 const [ra,rb]=await Promise.all([royalA.next('state',m=>m.state.status==='playing'),royalB.next('state',m=>m.state.status==='playing')]);
 for(const r of [ra,rb]){const [a,b]=r.state.g.players;assert.equal(r.state.g.players.length,10);assert.equal(a.weapon,'heavy');assert.equal(a.maxHp,127);assert.equal(a.kit.skin,5);assert.equal(b.weapon,'rapid');assert.equal(b.maxHp,229);assert.equal(b.kit.skin||0,0);assert.equal(a.kit.hp,undefined);}
 checks.push({check:'royale-two-real-sockets-authoritative-custom-loadouts-and-whitelisted-cosmetics',passed:true});
 assert.equal((await api('/api/tanks/rooms',{capacity:2,mode:'blitz',map:10})).status,400);
 for(const mode of ['control','blitz']){
  const map=mode==='control'?8:9;
  const room=await api('/api/tanks/rooms',{capacity:2,mode,map});
  assert.equal(room.status,200);
  const host=await connect(room.data.code,['bs-tanks-v1','hk.'+room.data.hostKey]);
  const guest=await connect(room.data.code,['bs-tanks-v1']);
  host.ws.send(JSON.stringify({type:'ready',ready:true,kit:{model:3,skin:10,engine:1,tuning:3}}));
  guest.ws.send(JSON.stringify({type:'ready',ready:true,kit:{model:4,skin:9}}));
  await host.next('state',m=>m.state.players.length===2&&m.state.players.every(p=>p.ready));
  host.ws.send(JSON.stringify({type:'start'}));
  const pair=await Promise.all([host,guest].map(client=>client.next('state',m=>m.state.status==='playing')));
  for(const {state:{g}} of pair){
   assert.equal(g.mode,mode);assert.equal(g.map,map);assert.equal(g.operation.goal,mode==='control'?18:5);
   assert.equal(g.players[0].kit.model,3);assert.equal(g.players[0].kit.skin,10);assert.equal(g.players[0].maxHp,137);
   assert.equal(g.players[0].trainingUpgrade,undefined);
   assert.equal(g.players[1].kit.skin,9);assert.equal(g.players[1].maxHp,182);
  }
  assert.deepEqual(pair[0].state.g.point,pair[1].state.g.point);
  checks.push({check:mode+'-two-sockets-shared-objective-and-kits',passed:true});
 }
 const result={kind:'real local workerd/SQLite/WebSocket integration',checks,passed:checks.length};const out=process.argv[2];if(out)await writeFile(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
}finally{for(const ws of sockets)try{ws.close(1000,'test-complete');}catch{}await mf?.dispose();await rm(temp,{recursive:true,force:true});}
