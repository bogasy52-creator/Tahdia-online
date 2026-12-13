// Launch every home entry against the project's own isolated local Worker.
// BROWSER_BINARY=/path/to/chromium node scripts/test-studio-mobile.mjs
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';

const checks={
 ludo:'body.game-running',tower:'body.tw-playing',monopoly:'body.mp-playing',ten:'body.ts-running',
 jackaroo:'body.game-running',baloot:'body.bl-playing',uno:'body.ch-in-match',pegs:'body.pegs-running',
 snakes:'body.game-running',dice:'body.game-running',billiards:'body.bi-playing',carrom:'body.carrom-running',
 hockey:'body.hockey-running',quiz:'#question:visible,#qmQuestion:visible',wordbomb:'body.ch-in-match',
 cipher:'body.ch-in-match',reaction:'body.ch-in-match',memory:'body.memory-live .memory-tile-v30',
 logic:'.logic-options button',sudoku:'body.sudoku-playing',puzzle:'.puzzle-grid .puzzle-tile',
 'paths-online':'#pathCommit:visible',picture:'body.picture-playing',jewels:'body.game-running',
 serpent:'body.serpent-active',tanks:'body.game-running',party:'#roomCode:visible'
};
const runtime=await createRuntime();
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY||chromium.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const mobile={viewport:{width:+process.env.MOBILE_WIDTH||390,height:+process.env.MOBILE_HEIGHT||844},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'};
 const home=await browser.newPage(mobile);
 await home.goto(runtime.url);
 const routes=await home.locator('.home-game').evaluateAll(links=>links.map(a=>a.pathname.slice(1)));
 assert.deepEqual([...routes].sort(),Object.keys(checks).sort());
 await home.locator('#gameSearch').fill('الذَاكـرة');
 assert.equal(await home.locator('.home-game:visible').count(),2);
 await home.locator('#gameSearch').fill('xyz-missing');
 assert.equal(await home.locator('.home-game:visible').count(),0);
 await home.locator('#gameReset').click();
 assert.equal(await home.locator('.home-game:visible').count(),routes.length);
 await home.close();
 if(!process.argv.slice(2).length){
  const shop=await browser.newPage(mobile);
  await shop.goto(new URL('shop',runtime.url).href);
  await shop.locator('[data-jump=collection]').click();
  await shop.locator('#shopBudget').click();
  const item=shop.locator('[data-item="title-fazaa"] [data-control="buy"]').first();
  await item.click();
  await shop.locator('#cancelPrice').click();
  assert.equal(await shop.evaluate(()=>BS_CAREER.get().coins),100);
  await item.click();
  await shop.locator('#confirmPrice').click();
  await shop.waitForFunction(()=>BS_CAREER.get().coins===50);
  await shop.reload();
  await shop.waitForFunction(()=>window.BS_CAREER?.get?.()?.equipped?.title==='title-fazaa');
  assert.equal(await shop.evaluate(()=>BS_CAREER.get().coins),50);
  assert.ok(await shop.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  console.log('Shop: guest cancellation, purchase, reload and equipment OK');
  await shop.close();
 }
 const failures=[];
 async function launch(route){
  const page=await browser.newPage(mobile);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(runtime.url+'assets/'))errors.push(r.url());});
  page.setDefaultTimeout(35000);
  try{
   await page.goto(new URL(route,runtime.url).href,{waitUntil:'domcontentloaded'}).catch(e=>{if(route!=='quiz'||!e.message.includes('interrupted'))throw e;});
   if(route==='party'){
    await page.locator('#rmTwentyTab').click();
    await page.locator('#name').fill('فحص الغرفة');
    await page.locator('#create').click();
   }else if(route==='monopoly'||route==='tower'){
    await page.locator(route==='tower'?'#twContinue':'#mpPlay').click();
   }else if(await page.evaluate(()=>document.querySelector('.ip-sheet')!==null||document.documentElement.classList.contains('ip-asking'))){
    if(route==='pegs')await page.locator('.ip-group[aria-label="المستوى"] button').last().click();
    await page.locator('.ip-play').click();
   }
   await page.locator(checks[route]).first().waitFor({state:'visible'});
   await page.locator('.ip-sheet').waitFor({state:'detached'});
   if(route==='party')assert.match(await page.locator('#roomCode').innerText(),/[0-9]{6}/);
   if(route==='pegs')assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('bs-pegs-v33-10-1')).level),'hard');
   if(route==='memory'){
    const first=page.locator('.memory-tile-v30').first();
    await first.click();
    const front=first.locator('.memory-front-v30[data-face]');
    await front.waitFor();
    const paint=await front.evaluate(el=>{
     const css=getComputedStyle(el);
     return [css.backgroundImage,css.backgroundSize,css.backgroundPosition];
    });
    assert.match(paint[0],/\/studio\/heritage\.webp/);
    assert.equal(paint[1],'400% 400%');
    assert.ok(await page.evaluate(()=>[...performance.getEntriesByType('resource')].some(r=>r.name.includes('heritage.webp'))));
   }
   if(route==='quiz')await page.waitForFunction(()=>[...document.querySelectorAll('#question,#qmQuestion')].some(q=>q.offsetHeight&&q.textContent.trim().length>5&&!q.textContent.includes('تجهيز')));
   // Check the final paint, including when the OS disables animations.
   if(route==='puzzle'){
    for(let step=0;step<31&&await page.locator('#puzzleHint').isVisible();step++){
     await page.locator('#puzzleHint').click();
     await page.locator('#arena .is-hint').click();
    }
    const card=page.locator('#bsVictory .bs-victory-card.is-ready');
    await card.waitFor({timeout:3000});
    assert.equal(await card.evaluate(el=>getComputedStyle(el).opacity),'1');
    await card.locator('button').click();
    assert.match(await page.locator('#arcadeSummary').innerText(),/تدريب/);
   }
   await page.waitForTimeout(300);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   assert.ok(overflow<=2,'horizontal overflow '+overflow);
   assert.deepEqual(errors,[]);
   console.log('PASS',route);
  }catch(e){
   failures.push(route);
   console.log('FAIL',route,e.message.slice(0,230),errors.slice(0,3),await page.locator('body').innerText({timeout:2000}).then(s=>s.slice(0,110)).catch(()=>''));
  }finally{await page.close();}
 }
 const requested=process.argv.slice(2);
 const queue=requested.length?requested:routes;
 await Promise.all([0,1].map(async()=>{while(queue.length)await launch(queue.shift());}));
 assert.deepEqual(failures,[]);
}finally{
 await browser?.close();
 await runtime.dispose();
}
