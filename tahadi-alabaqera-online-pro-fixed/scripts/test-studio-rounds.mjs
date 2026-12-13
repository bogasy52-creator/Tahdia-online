// Isolated Workerd and two independent Chromium sessions. No real accounts.
// The memory player uses only revealed cards and visible sequence highlights.
import {createRuntime} from './local-runtime-v26.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const rt=await createRuntime(),browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY||chromium.executablePath(),args:['--no-sandbox']});
const errs=[];
async function page(width=390,height=844,reduce=true){
 let p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:reduce?'reduce':'no-preference',serviceWorkers:'block'});
 p.setDefaultTimeout(5500);p.on('pageerror',e=>errs.push(e.message));return p;
}
const go=(p,url)=>p.goto(new URL(url,rt.url).href,{waitUntil:'domcontentloaded'});
const access=async(path,data)=>{const res=await rt.mf.dispatchFetch(new URL('api/social/'+path,rt.url),{method:'POST',headers:{Origin:new URL(rt.url).origin,'content-type':'application/json'},body:JSON.stringify(data)});const obj=await res.json();assert.ok(res.ok,JSON.stringify(obj.error));return obj.token;};
async function shop(){
 const u={username:'shopmobilecheck',password:crypto.randomUUID()+'F5#',displayName:'QA'};
 const tabs=[await page(),await page(320,640)];
 for(const [i,p]of tabs.entries()){
  const token=await access(i?'login':'signup',u);
  await p.addInitScript(t=>localStorage.setItem('bs_social_session',t),token);
  await go(p,'shop');await p.waitForFunction(()=>window.BS_CAREER?.account?.()==='shopmobilecheck');
  await p.locator('[data-jump=collection]').click();await p.locator('#shopBudget').click();
 }
 const [a,b]=tabs;
 const item='[data-item="title-fazaa"] [data-control="buy"]';
 await b.locator(item).first().click();await a.locator(item).first().click();await a.locator('#confirmPrice').click();
 await a.waitForFunction(()=>BS_CAREER.get().coins===50);
 console.log('shop session A purchase',await a.evaluate(()=>BS_CAREER.get().coins));
 await b.bringToFront();await b.evaluate(()=>window.dispatchEvent(new Event('focus')));await b.waitForFunction(()=>BS_CAREER.get().coins===50);
 console.log('shop session B after return',await b.evaluate(()=>[BS_CAREER.get().coins,BS_CAREER.get().equipped.title]));
 assert.equal(await b.evaluate(()=>BS_CAREER.get().coins),50);assert.equal(await b.locator('#priceDialog').isVisible(),false);await b.reload();await b.waitForFunction(()=>BS_CAREER.get().equipped.title==='title-fazaa');
 assert.equal(await b.evaluate(()=>BS_CAREER.get().coins),50);
 console.log('shop session B after reload OK');for(const p of tabs)await p.close();
}
async function memory(){
 const p=await page(320,640,true);await go(p,'memory');
 const option=(title,n)=>p.locator('.ip-group[aria-label="'+title+'"] button').nth(n).click();
 await option('الطريقة',1);await option('المستوى',0);await p.locator('.ip-play').click();
 const tiles=p.locator('.memory-tile-v30');await tiles.first().waitFor();
 const count=await tiles.count();assert.equal(count,12);await p.locator('#arcadePause').click();await p.locator('#arcadeContinue').click();
 const map=new Map(),cleared=new Set(),seen=new Set();
 async function flip(i){
   await tiles.nth(i).click();
   const id=await tiles.nth(i).locator('.memory-front-v30').getAttribute('data-face');
   assert.ok(id!=null);seen.add(i);if(!map.has(id))map.set(id,new Set());map.get(id).add(i);return id;
 }
 for(let trial=0;trial<20&&cleared.size<count;trial++){
   let pair=[...map.values()].map(s=>[...s]).find(s=>s.length===2&&!cleared.has(s[0]));
   const fresh=()=>Array.from({length:count},(_,i)=>i).find(i=>!seen.has(i));
   const first=pair?.[0]??fresh();const id=await flip(first);
   const second=[...map.get(id)].find(v=>v!==first)??fresh();const val=await flip(second);
   if(id===val){cleared.add(first);cleared.add(second);}
   else await p.waitForTimeout(900);
 }
 assert.equal(cleared.size,count);
 const done=p.locator('.bs-victory-card.is-ready button');await done.waitFor();await done.click();
 const box=await p.locator('#start').boundingBox();
 assert.ok(box.y+box.height<=640,'rematch fits on the small screen');
 console.log('memory calm completed',await p.locator('#arcadeSummary').innerText());
 await p.locator('#start').click();assert.equal(await p.locator('.matched.memory-tile').count(),0);assert.equal(await p.locator('.memory-tile.open').count(),0);
 console.log('memory rematch clean');await p.close();
}
async function sequence(){
 const p=await page(390,844,false);await go(p,'memory');
 await p.locator('.ip-group[aria-label="الطريقة"] button').last().click();await p.locator('.ip-group[aria-label="المستوى"] button').first().click();
 await p.locator('.ip-play').click();await p.locator('.sequence-lit').first().waitFor();await p.waitForTimeout(250);
 const marker=await p.locator('.sequence-lit').evaluate(el=>getComputedStyle(el,'::after').content);
 assert.ok(marker.includes('1'));
 const order=[];const until=Date.now()+4800;
 while(Date.now()<until){
  const pos=await p.evaluate(()=>[...document.querySelectorAll('.memory-tile')].findIndex(x=>x.classList.contains('sequence-lit')));
  if(pos<0)break;if(order.at(-1)!==pos)order.push(pos);await p.waitForTimeout(60);
 }
 assert.equal(order.length,4);
 assert.equal(await p.locator('#arena [data-step]').count(),0);
 for(const i of order)await p.locator('.memory-tile').nth(i).click();
 await p.locator('.bs-victory-card.is-ready').waitFor();await p.waitForTimeout(800);
 assert.equal(await p.locator('#bsVictory .bs-victory-card').evaluate(el=>getComputedStyle(el).opacity),'1');
 console.log('sequence win',order.length);await p.close();
}
try{
 for(const f of [shop,memory,sequence]){if(process.argv.length>2&&!process.argv.includes(f.name))continue;
 try{await f();console.log('PASS',f.name)}catch(e){console.log('FAIL',f.name,e.message.slice(0,320),e.stack.split('\n').find(t=>t.includes('test-studio-rounds.mjs')));process.exitCode=1}}
 console.log('Page errors',errs);assert.deepEqual(errs,[]);
}finally{await browser.close();await rt.dispose()}
