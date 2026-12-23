import test from 'node:test';
import assert from 'node:assert/strict';
import {environment,api,signup} from './worker-harness.mjs';
import {PRESENCE_OBJECT,PresenceRegistry,cleanBeat,PRESENCE_TTL_MS} from '../src/presence/presence-registry.js';
import {StabilityReport,incident} from '../src/diagnostics/stability.js';
import {readFile} from 'node:fs/promises';

const body={cid:'tabgame12345',did:'device123456',path:'/domino?room=202422',room:'202422',seq:1};
const request=(r,params='')=>r.fetch(new Request('https://presence.internal/visits'+params)).then(x=>x.json());
test('only the owner sees visit history including guests, a confirmed leave, and dashboard reports',async()=>{
 const env=environment(),owner=(await signup(env,'bosrag')).data.token, user=(await signup(env,'tayf_7')).data.token;
 for(const path of ['/api/social/admin/visits','/api/social/admin/stability']){
  assert.equal((await api(env,path)).response.status,401);
  assert.equal((await api(env,path,null,user)).response.status,403);
 }
 const beat=(x,token)=>api(env,'/api/presence',{...body,...x},token);
 await beat({name:'private',user:'bosrag'});
 await beat({vis:'hidden',seq:2});
 const active=await api(env,'/api/social/admin/visits?filter=online',null,owner);
 assert.equal(active.data.rows[0].signed,false);
 assert.equal(active.data.rows[0].reason,'background');
 await beat({vis:'leave',seq:3});
 await beat({seq:2});
 await beat({cid:'tabsecond012',path:'/ten'},user);
 const visits=await api(env,'/api/social/admin/visits',null,owner);
 assert.equal(visits.data.total,2);
 assert.equal(visits.data.left+visits.data.online,visits.data.total,'33.58.0: who came in = who left + who is still here');
 assert.match(visits.response.headers.get('cache-control'),/no-store/);
 assert.equal(visits.data.rows.find(v=>v.signed).user,'tayf_7');
 assert.equal(visits.data.rows.find(v=>!v.signed).reason,'left');
 assert.doesNotMatch(JSON.stringify(visits.data),/device123456|tabgame|private|202422|bosrag/);
 assert.equal((await api(env,'/api/social/admin/visits?filter=guest',null,owner)).data.total,1);
 assert.equal((await api(env,'/api/social/admin/visits?q=tayf',null,owner)).data.total,1);
 const fault={type:'entry',width:390,height:844,route:'/domino?room=202422',message:'private',user:'bosrag'};
 const worker=(await import('../src/index.js')).default;
 for(let i=0;i<2;i++)assert.equal((await worker.fetch(new Request('https://game.test/api/client-errors',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(fault)}),env)).status,202);
 const health=await api(env,'/api/social/admin/stability',null,owner);
 assert.equal(health.data.rows[0].count,2);assert.equal(health.data.rows[0].size,'390 × 844');
 assert.doesNotMatch(JSON.stringify(health.data),/202422|private|bosrag/);
 const live=(await api(env,'/api/presence/live')).data;
 assert.doesNotMatch(JSON.stringify(live),/tayf_7|tabgame|device123|entered|visit/);
});
test('visits persist across restarts, change on account switch, expire by last heartbeat and are pruned',async()=>{
 const ctx=environment().BOARD_ROOMS.peek(PRESENCE_OBJECT).ctx,now=Date.now();
 const a=new PresenceRegistry(ctx);await a.load();
 const beat=(seq,extra={})=>cleanBeat({...body,seq,...extra});
 a.beat(beat(1),null,now);
 a.beat(beat(2),{user:'tayf',name:'طيف'},now+2000);
 a.beat(beat(3,{room:'311011'}),null,now+3000);
 a.beat(beat(4,{user:''}),null,now+4000);
 await a.save(now+4000);
 const b=new PresenceRegistry(ctx);await b.load();
 const data=await request(b);assert.equal(data.total,3);
 assert.equal(data.rows[1].entered,now+2000);assert.equal(data.rows[1].end,now+4000);
 assert.equal(data.rows[0].signed,false);
 const stale=b.visits(new URLSearchParams(),now+4000+PRESENCE_TTL_MS);
 assert.equal(stale.rows[0].reason,'timeout');assert.equal(stale.rows[0].end,now+4000);
 b.prune(now+8*86400000);await b.save(now+8*86400000);
 const again=new PresenceRegistry(ctx);await again.load();assert.equal((await request(again)).total,0);
});
test('fast exits, delayed login, multiple tabs and repeated exit signals never reopen a departed player',async()=>{
 const r=new PresenceRegistry({}),now=Date.now();
 r.beat(cleanBeat({...body,vis:'leave',seq:2}),null,now+500);
 r.beat(cleanBeat(body),{user:'sama',name:'سما'},now);
 r.beat(cleanBeat(body),null,now);
 const view=r.visits(new URLSearchParams(),now+1000);
 assert.equal(view.total,1);assert.equal(view.rows[0].reason,'left');assert.equal(view.rows[0].user,'sama');
 assert.equal(view.rows[0].end-view.rows[0].entered,500);
 for(let i=1;i<=27;i++)r.beat(cleanBeat({...body,cid:'another00'+i}),null,now+i);
 assert.equal(r.visits(new URLSearchParams('filter=online&offset=25'),now+120).rows.length,2);
 assert.equal(r.live(now+120).people,1);
});
test('only current reports, dimensions within bounds, and known pages appear in stability summary',async()=>{
 const ctx=environment().BOARD_ROOMS.peek('test').ctx,r=new StabilityReport(ctx);
 const fault=incident({route:'/unlisted',type:'entry',width:88888,height:400},'33.53.0');
 assert.equal(fault.size,'—');assert.equal(fault.page,'other');
 const now=Date.now();
 await r.fetch(new Request('https://health.internal/record',{method:'POST',body:JSON.stringify(fault)}),now);
 const reopened=new StabilityReport(ctx);
 const read=async time=>(await reopened.fetch(new Request('https://health.internal/summary'),time)).json();
 assert.equal((await read(now)).rows.length,1);assert.equal((await read(now+3600000)).rows.length,0);
});
test('one visitor script on every game page and the shop',async()=>{
 for(const game of 'index shop memory puzzle logic reaction wordbomb cipher focus hockey ten ludo monopoly sudoku jackaroo snakes baloot dice race billiards jewels pegs tanks picture chaos domino paths-online online serpent tower party tournament quiz'.split(' ')){
  const html=await readFile(new URL('../public/'+game+'.html',import.meta.url),'utf8');
  assert.equal((html.match(/client-health\.js/g)||[]).length,1,game);
 }
});
test('bound completed history, restore all pages of storage, keep live players and expire on alarm',async()=>{
 const ctx=environment().BOARD_ROOMS.peek(PRESENCE_OBJECT).ctx;
 const r=new PresenceRegistry(ctx),now=Date.now()-5000;await r.load();
 for(let i=0;i<2002;i++){
  const t=now+2*i,cid='visitor'+String(i).padStart(5,'0');
  r.beat(cleanBeat({...body,cid}),null,t);
  r.beat(cleanBeat({...body,cid,seq:2,vis:'leave'}),null,t+1);
 }
 r.beat(cleanBeat({...body,path:'/characters'}),null,now+4010);
 await r.save(now+4010);
 const cold=new PresenceRegistry(ctx);await cold.load();
 const view=params=>cold.visits(new URLSearchParams(params),now+4020);
 assert.equal(view('').total,2001);
 assert.equal(view('filter=online').rows[0].label,'معرض الشخصيات');
 const oldest=view('filter=left&offset=1975');
 assert.equal(oldest.total,2000);
 assert.equal(oldest.rows.at(-1).entered,now+4);
 const t=Date.now()+PRESENCE_TTL_MS+1000;
 const clock=Date.now;Date.now=()=>t;
 try{await cold.alarm();}finally{Date.now=clock;}
 const restored=new PresenceRegistry(ctx);await restored.load();
 const closed=restored.visits(new URLSearchParams(),t);
 assert.equal(closed.total,2000);
 assert.equal(closed.rows[0].reason,'timeout');
 assert.equal(closed.rows[0].end,now+4010);
});
test('a rejected revalidation ends the signed-in visit even if the client still reports a username',async()=>{
 const env=environment(),owner=(await signup(env,'bosrag')).data.token,token=(await signup(env,'testvisit')).data.token;
 await api(env,'/api/presence',body,token);
 await api(env,'/api/presence',{...body,seq:2,user:'testvisit'},token+'x');
 const active=await api(env,'/api/social/admin/visits?filter=online',null,owner);
 assert.equal(active.data.rows[0].signed,false);
 const ended=await api(env,'/api/social/admin/visits?filter=left',null,owner);
 assert.equal(ended.data.rows[0].user,'testvisit');
 assert.equal(ended.data.rows[0].reason,'account');
});
test('visitor labels match the current home cards and lobby names',async()=>{
 const {presencePage}=await import('../src/presence/presence-registry.js');
 for(const [route,label] of Object.entries({
  pegs:'سر الألوان',online:'تحدي الأسئلة',quiz:'تحدي الأسئلة',reaction:'مواجهة التركيز',
  party:'غرفة الأصدقاء',memory:'الذاكرة',logic:'المنطق',serpent:'حلبة الثعابين',
  race:'كيرم',carrom:'كيرم',baloot:'بلوت',chaos:'أونو',uno:'أونو',domino:'دومينو'
 })){
  assert.equal(presencePage('/'+route+'.html?room=123456').label,label);
  assert.equal(incident({route:'/'+route,type:'entry'},'33.53.0').label,label);
 }
});
