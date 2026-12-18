// Isolated local Worker and disposable accounts, never a production URL.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime();
const browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const errors=[];
const url=path=>new URL(path,runtime.url).href;
async function account(username){
 const resp=await fetch(url('/api/social/signup'),{method:'POST',headers:{origin:new URL(runtime.url).origin,'content-type':'application/json'},body:JSON.stringify({username,displayName:username==='bosrag'?'مدير اللعبة':'سالم',password:'Test-'+crypto.randomUUID()})});
 assert.ok(resp.ok,'signup '+resp.status);return (await resp.json()).token;
}
async function open(path,session,force=false){
 const p=await browser.newPage({locale:'ar-SA',isMobile:true,hasTouch:true,viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
 p.setDefaultTimeout(25000);
 p.on('pageerror',err=>errors.push(err.message));
 await p.addInitScript(({session,force})=>{if(session)localStorage.setItem('bs_social_session',session);window.__BS_PRESENCE_FORCE=force;},{session,force});
 const beat=force?p.waitForResponse(r=>new URL(r.url()).pathname==='/api/presence'&&r.status()===200):null;
 await p.goto(url(path),{waitUntil:'domcontentloaded'});await beat;return p;
}
async function layout(p,selector,name){
 await p.locator(selector).scrollIntoViewIfNeeded();
 for(const [width,height] of [[320,568],[390,844],[667,375]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(220);
  const bad=await p.locator(selector).evaluate(el=>[el,...el.querySelectorAll('.ops-row,.ops-tools,button')].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+2).map(x=>x.id||x.className));
  assert.deepEqual(bad,[],name+' '+width);
  if(process.env.SHOT_DIR)await p.locator(selector).screenshot({path:process.env.SHOT_DIR+'/'+name+width+'.png'});
 }
}
try{
 const owner=await account('bosrag'),player=await account('salem_7');
 const guest=await open('domino','',true);
 const member=await open('ludo',player,true);
 const admin=await open('admin',owner);
 await admin.locator('[data-admin-tab=visits]').tap();
 const rows=admin.locator('#visitRows');
 await rows.getByText('@salem_7').waitFor();
 await rows.getByText(/ضيف /).first().waitFor();
 await guest.locator('.ip-play').tap();
 await guest.locator('.ip-sheet').waitFor({state:'detached'});
 await admin.waitForFunction(async()=>{const r=await fetch('/api/social/admin/daily',{headers:{authorization:'Bearer '+localStorage.bs_social_session},cache:'no-store'});return (await r.json()).days[0].games.some(g=>g.label==='دومينو'&&g.played===1);},null,{timeout:17000,polling:1100});
 await guest.goto(url('offline.html'),{waitUntil:'domcontentloaded'});
 // Beacon request bodies are not consistently exposed to DevTools. Check delivery at the owner API.
 await admin.waitForFunction(async()=>{const res=await fetch('/api/social/admin/visits?filter=guest',{headers:{authorization:'Bearer '+localStorage.bs_social_session},cache:'no-store'});return (await res.json()).rows.some(v=>v.reason==='left');},null,{polling:800,timeout:11000});
 await admin.locator('#visitsRefresh').tap();await rows.locator('.left').first().waitFor();
 await layout(admin,'#visitsPanel','visits');
 await admin.locator('#visitFilter').selectOption('guest');
 await rows.getByText('@salem_7').waitFor({state:'detached'});
 await admin.locator('#visitFilter').selectOption('signed');
 await rows.getByText('@salem_7').waitFor();
 await admin.locator('#visitQuery').fill('nonmatchingname');
 await admin.locator('#visitRows>li').waitFor({state:'detached'});
 await admin.locator('[data-admin-tab=daily]').tap();
 await admin.locator('#dailyGames').getByText('دومينو').waitFor();
 assert.equal(await admin.locator('#dailyDates button').count(),7);
 await admin.locator('#dailyDates button').nth(1).tap();
 assert.equal(await admin.locator('#dailyGames li').count(),0);
 await admin.locator('#dailyDates button').first().tap();
 await layout(admin,'#dailyPanel','daily');
 const order=await fetch(url('api/social/career/purchase'),{method:'POST',headers:{origin:new URL(runtime.url).origin,'content-type':'application/json',authorization:'Bearer '+player},body:JSON.stringify({id:'phrase-falk'})});
 assert.ok(order.ok,'test purchase '+order.status);
 await admin.locator('[data-admin-tab=sales]').tap();
 await admin.waitForFunction(async()=>{const r=await fetch('/api/social/admin/sales',{headers:{authorization:'Bearer '+localStorage.bs_social_session},cache:'no-store'});return (await r.json()).rows.some(s=>s.kind==='purchase'&&s.user==='salem_7');},null,{timeout:13000,polling:900});
 await admin.locator('#salesRefresh').tap();
 await admin.locator('#saleRows').getByText('@salem_7').waitFor();
 await layout(admin,'#salesPanel','sales');
 await admin.locator('#saleFilter').selectOption('gift');
 await admin.locator('#saleRows li').waitFor({state:'detached'});
 await admin.locator('#saleFilter').selectOption('purchase');
 await admin.locator('#saleRows .paid').waitFor();
 const report=member.waitForResponse(r=>r.url().endsWith('/api/client-errors')&&r.status()===202);
 await member.evaluate(()=>window.BS_REPORT_HEALTH('entry'));await report;
 await admin.locator('[data-admin-tab=stability]').tap();
 await admin.locator('#issueRows').getByText('تعذّر الدخول').first().waitFor();
 await layout(admin,'#stabilityPanel','stability');
 await admin.evaluate(()=>{localStorage.removeItem('bs_social_session');window.dispatchEvent(new Event('bs-social-session'));});
 assert.equal(await admin.locator('.ops-row,#dailyDates button,#dailyGames li').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS guest play and exit, daily report, stored purchase, member, owner search/filters, stability, sign-out reset, mobile layout');
}finally{await browser.close();await runtime.dispose();}
