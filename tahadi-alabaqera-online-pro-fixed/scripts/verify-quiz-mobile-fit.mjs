import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { createRuntime } from './local-runtime-v26.mjs';
const runtime=await createRuntime();
const base=runtime.url.replace(/\/$/,'');
const dimensions=[[320,480],[320,568],[360,640],[390,844],[430,932],[667,375],[844,390]];
const browser=(process.env.TAHDIA_TEST_WEBKIT?webkit:chromium);
const b=await browser.launch({executablePath:process.env.BROWSER_BINARY||undefined,args:process.env.TAHDIA_TEST_WEBKIT?[]:['--no-sandbox']});
const post=async(path,body)=>{const res=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});assert.ok(res.ok,await res.clone().text());return res.json();};
const show=async(page,sel)=>{await page.locator(sel).first().waitFor({state:'visible'});};
const check=async(page,selector,label,min=44)=>{
 const fit=await page.locator(selector).evaluateAll((buttons,min)=>({elements:buttons.map(button=>{
  const r=button.getBoundingClientRect(),center=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return {text:button.innerText,w:r.width,h:r.height,bottom:r.bottom,top:r.top,left:r.left,right:r.right,hit:button.contains(center),size:r.height>=min&&r.width>=min};
 }), width:innerWidth,height:innerHeight, scrollY, doc:document.documentElement.scrollHeight, wide:document.documentElement.scrollWidth}),min);
 console.log(label,JSON.stringify(fit));
 assert.ok(fit.elements.length>0,label+' missing');
 assert.equal(fit.scrollY,0);
 if(fit.doc>fit.height+1||fit.wide>fit.width+1)console.log('overflow',await page.evaluate(()=>[...document.querySelectorAll('body, body *')].filter(x=>x.getBoundingClientRect().bottom>innerHeight+1).slice(0,25).map(x=>[x.tagName,x.id,x.className,x.getBoundingClientRect().top,x.getBoundingClientRect().bottom])));
 if(fit.doc>fit.height+1)console.log('card',await page.evaluate(()=>['#qmGameCard','#qmQuestion','.qm-topline','.qm-timer-row','#qmStatus','#qmChoices','.questionCard','#question','#action','#powers'].map(k=>{const e=document.querySelector(k),c=getComputedStyle(e),r=e.getBoundingClientRect();return [k,r.top,r.bottom,c.fontSize,c.margin,c.padding,c.display,c.gridTemplateRows,e.innerText.slice(0,120)];})));
 assert.ok(fit.doc<=fit.height+1&&fit.wide<=fit.width+1,label+' document overflow');
 assert.ok(fit.elements.every(r=>r.size&&r.hit&&r.top>=0&&r.bottom<=fit.height+1&&r.left>=0&&r.right<=fit.width+1),label+' button not fully on screen/touchable');
};
async function open(w,h,params={},session={}){
 const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
 await ctx.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
 await ctx.addInitScript(s=>{for(const [k,v] of Object.entries(s))localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));},session);
 const p=await ctx.newPage();await p.goto(base+'/online?'+new URLSearchParams(params));return {p,ctx};
}
try{
 for(const [w,h] of (process.env.QA_PRIVATE_ONLY?[]:dimensions)){
  // Real match creation, both competitors join the local Worker.
  const a=await post('/api/quick/join',{name:'متسابق أ'}), c=await post('/api/quick/join',{name:'متسابق ب'});
  const paired=await post('/api/quick/ticket',{id:a.id,secret:a.secret});
  const matchId=paired.matchId||c.matchId;
  assert.ok(matchId);
  const {p,ctx}=await open(w,h,{quickMatch:matchId},{'busraj-quick-session-v6':{id:a.id,secret:a.secret,matchId}});
  await show(p,'#qmChoices .choice');
  assert.equal(await p.locator('.ip-sheet,.lb-connect').count(),0,'the live match link must not reopen the lobby');
  const firstChoice=await p.locator('#qmChoices .choice').first().elementHandle();
  await p.waitForResponse(r=>r.url().endsWith('/state')&&r.ok());
  await p.waitForFunction(button=>button.isConnected,firstChoice);
  if(w===320&&h===480){
   await p.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));});
   const resume=p.waitForResponse(r=>r.url().endsWith('/state')&&r.ok());
   await p.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});
   await resume;
  }
  await check(p,'#qmChoices .choice',`quick ${w}×${h}`);
  const answer=p.waitForResponse(r=>r.url().includes('/answer')&&r.request().method()==='POST');
  await p.locator('#qmChoices .choice').last().tap();
  assert.ok((await answer).ok());
  await p.locator('#qmStatus').filter({hasText:'تم تسجيل إجابتك'}).waitFor();
  await ctx.close();
 }
 for(const [w,h] of [[320,480],[320,568],[390,844],[667,375]]){
  const room=await post('/api/rooms',{playerLimit:4});
  const {p,ctx}=await open(w,h,{room:room.code},{['hostKey:'+room.code]:room.hostKey});
  await show(p,'#startBtn');
  await p.locator('[data-mode=free]:visible').tap();
  await p.locator('#startBtn:enabled').waitFor();
  await p.locator('[data-room-panel=cats]').tap();
  await check(p,'#saveCats,#randomCats,#startBtn',`category tools ${w}×${h}`);
  await p.locator('[data-room-panel=setup]').tap();
  await check(p,'#startBtn',`private lobby ${w}×${h}`);
  await p.locator('#startBtn').tap();
  await show(p,'.qb-tile:not(:disabled)');
  await check(p,'.qb-tile:not(:disabled)',`category board ${w}×${h}`);
  await p.locator('.qb-tile:not(:disabled)').last().tap();
  await show(p,'#action .choice');
  await check(p,'#action .choice,#powers .power',`room answer ${w}×${h}`);
  if(w>h){
   // Regression fixture: a long question used to force the powers below the viewport.
   const prompt=p.locator('#question');
   const original=await prompt.textContent();
   const media=p.locator('#media');
   // Detach media only for the layout fixture, then restore actual question
   // nodes unchanged before sending the original answer to the Worker.
   await media.evaluate(e=>{window.__qaQuizMedia=[...e.childNodes];e.replaceChildren()});
   await prompt.evaluate(e=>{e.textContent='في سورة الأعلى: «سبّح اسم ربك الأعلى»: سبّح بمعنى؟ ومن بين الإجابات التالية اختر المعنى الصحيح للكلمة كما وردت في سياق السؤال.'});
   for(const [width,height] of [[667,375],[844,390],[568,320]]){
    await p.setViewportSize({width,height});
    await check(p,'#action .choice,#powers .power','long question '+width+'×'+height);
   }
   await p.setViewportSize({width:w,height:h});
   await prompt.evaluate((e,old)=>{e.textContent=old},original);
   await media.evaluate(e=>{e.replaceChildren(...window.__qaQuizMedia);delete window.__qaQuizMedia});
  }
  await p.locator('#action .choice').last().tap();
  await p.locator('#action').filter({hasText:/تم إرسال إجابتك|الإجابة الصحيحة/}).waitFor();
  await ctx.close();
 }
}finally{await b.close();await runtime.dispose()}
