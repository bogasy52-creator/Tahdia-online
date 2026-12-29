// Run with BROWSER_BINARY pointing to Chromium. Optional arguments select routes.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';

const routes=process.argv.slice(2);
if(!routes.length) routes.push(...'memory puzzle logic reaction wordbomb cipher focus hockey ten ludo monopoly sudoku jackaroo snakes baloot dice billiards carrom jewels pegs tanks picture uno domino paths-online online serpent tower'.split(' '));
const viewports=[[320,568],[375,667],[390,844],[430,932],[568,320],[667,375],[844,390],[393,852]];
const runtime=await createRuntime();
const engine=process.env.TAHDIA_TEST_WEBKIT?webkit:chromium;
const browser=await engine.launch({executablePath:process.env.BROWSER_BINARY,args:engine===chromium?['--no-sandbox','--enable-unsafe-swiftshader']:[]});
const failures=[];
async function check(page,label,selector){
  const errors=await page.evaluate(selector=>{
    const errors=[];
    if(document.documentElement.scrollWidth>innerWidth+1||Math.abs(scrollX)>1||Math.abs(scrollY)>1)errors.push('page offset');
    if(!document.querySelector('.ip-sheet')&&document.documentElement.scrollHeight>innerHeight+1)errors.push('page height');
    if(!document.querySelector('.ip-sheet') && document.body.matches('.game-snakes.game-running')){
      for(const el of document.querySelectorAll('.table-heading>b,#players')){
        if(el.clientWidth && el.scrollWidth > el.clientWidth+1) errors.push('clipped '+(el.id||el.textContent));
      }
      for(const el of document.querySelectorAll('.duel-die small')){
        if(el.clientHeight && el.scrollHeight > el.clientHeight+1) errors.push('clipped die caption');
      }
    }
    const lobby=document.querySelector('.ip-sheet.lb-v34');
    if(lobby && !lobby.querySelector('dialog[open]') && (lobby.scrollHeight>lobby.clientHeight+2 || Math.abs(lobby.scrollTop)>1)) errors.push('lobby scroll height '+lobby.scrollHeight+'/'+lobby.clientHeight);
    for(const el of document.querySelectorAll(selector)){
      const rect=el.getBoundingClientRect();
      if(!rect.width||!rect.height||el.closest('[hidden],[inert],.hidden,[aria-hidden=true],dialog:not([open]),details:not([open])'))continue;
      const css=getComputedStyle(el);
      if(css.visibility==='hidden'||css.opacity==='0'||css.pointerEvents==='none')continue;
      const name=el.id||el.className||el.localName;
      if(rect.top < -2||rect.left < -2||rect.bottom>innerHeight+2||rect.right>innerWidth+2){
        errors.push(name+' outside');continue;
      }
      const top=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
      if(!el.disabled&&top&&!el.contains(top)&&!top.contains(el))errors.push(name+' blocked by '+(top.closest('button')?.className||top.id||top.getAttribute('class')||top.localName));
    }
    return [...new Set(errors)].slice(0,5);
  },selector);
  if(errors.length)failures.push([label,errors]);
}
async function rotate(page,width,height){
  await page.setViewportSize({width,height});
  // Keep the resize event, media queries and canvas observers on the same frame.
  await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h&&
    matchMedia('(orientation: '+(w>h?'landscape':'portrait')+')').matches,[width,height]);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))));
}
// Check the actual Tower race controls without starting a WebGL renderer in CI.
// Script requests are blocked so the simulated two-player HUD stays on screen through rotation.
async function verifyTowerHud(page){
  await page.route('**/*',r=>r.request().resourceType()==='script'?r.abort():r.continue());
  await page.goto(new URL('tower',runtime.url).href);
  await page.evaluate(async()=>{
    document.querySelectorAll('main > section').forEach(s=>s.hidden=s.id!=='twHud');
    document.body.classList.add('tw-has-dash');
    for(const [id,text] of Object.entries({
      twTitle:'إقصاء · الجولة ٣',twCheckpoint:'7 / 7 · مدارات القمة',twTime:'113.6',twFalls:'2/2 وصلوا',
      twToast:'الممر المزدوج · المسار العريض ينهار، اقفز بسرعة ولا توقف'
    })) document.getElementById(id).textContent=text;
    document.getElementById('twToast').classList.add('on');
    await document.fonts.ready;
  });
  for(const [width,height] of [...viewports,[360,575],[740,332],[683,284],[820,1180]]){
    await rotate(page,width,height);
    const label='tower '+width+'x'+height;
    await check(page,label,'#twHud button');
    const errors=await page.evaluate(()=>{
      const ids=['.tw-hud-top','.tw-prog','.tw-emotes','#twStick','#twJump','#twDash','#twToast'];
      const rects=ids.map(selector=>document.querySelector(selector).getBoundingClientRect());
      const errors=[];
      for(const [i,b] of rects.entries()){
        if(!b.width||!b.height||b.top<0||b.left<0||b.right>innerWidth+1||b.bottom>innerHeight+1)errors.push('clipped '+ids[i]);
        for(let j=0;j<i;j++){
          const a=rects[j];
          if(b.left<a.right&&a.left<b.right&&b.top<a.bottom&&a.top<b.bottom)errors.push(ids[i]+' overlaps '+ids[j]);
        }
      }
      return errors;
    });
    if(errors.length)failures.push([label,errors]);
  }
  console.log('tower checked');
}
async function verify(game){
  const context=await browser.newContext({viewport:{width:375,height:667},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce',locale:'ar-SA'});
  const page=await context.newPage();page.setDefaultTimeout(engine===webkit?35000:18000);
  if(engine===webkit)await page.bringToFront();
  await page.addInitScript(()=>window.addEventListener('error',event=>{
    if(event.message?.includes('ResizeObserver loop')) console.error(event.message);
  }));
  page.on('console',message=>{if(message.type()==='error'&&message.text().startsWith('ResizeObserver loop'))failures.push([game,message.text()])});
  page.on('pageerror',err=>failures.push([game,err.message]));
  try{
    if(game==='tower')return await verifyTowerHud(page);
    await page.goto(new URL(game,runtime.url).href,{waitUntil:'domcontentloaded'});
    const play=page.locator('.ip-play');
    await play.waitFor({state:'visible'});
    const lobbySizes=process.env.TAHDIA_ALL_LOBBY_SIZES?viewports:[[320,568],[568,320]];
    for(const [width,height] of lobbySizes){
      const label=game+' '+width;
      await rotate(page,width,height);await page.waitForTimeout(400);
      await check(page,label+' lobby','.lb-v34 :is(button,a,input)');
      const adjust=page.locator('.lb-adjust');
      if(await adjust.isVisible()){
        await adjust.tap();await page.locator('.lb-prefs-done').waitFor();
        await check(page,label+' settings','.lb-prefs :is(button,a)');
        await page.locator('.lb-prefs-done').tap();
      }
      await page.locator('.lbx-tab').last().tap();
      await check(page,label+' modes','.lb-v34 :is(button,a,input)');
      await page.locator('.lbx-tab').first().tap();
    }
    if(process.env.TAHDIA_LOBBY_ONLY){console.log(game,'lobby checked');return;}
    await page.setViewportSize({width:375,height:667});await page.waitForTimeout(500);
    await play.tap();await play.waitFor({state:'detached'});
    await page.locator('.lb-connect').waitFor({state:'hidden',timeout:25000});
    await page.waitForTimeout(['jackaroo','snakes','baloot','dice'].includes(game)?12000:game==='ten'?2800:900);
    if(game==='baloot')await page.locator('body.bl-playing #table').waitFor();
    // Include the gap between small landscape phones and tablet layouts.
    const extra=['sudoku','dice','cipher','focus','reaction','wordbomb','picture','domino','paths-online','monopoly','carrom'].includes(game)
      ? [[412,740],[428,820],[768,1024],[812,550],[900,640],[1024,768]]:[];
    for(const [width,height] of [...viewports,...extra]){
      await rotate(page,width,height);await page.waitForTimeout(550);
      await check(page,game+' '+width+' match','button,input,select,canvas');
    }
    console.log(game,'checked');
  }catch(e){failures.push([game,e.message.slice(0,180)])}
  finally{await context.close()}
}
try{
  await Promise.all(Array.from({length:engine===webkit?1:3},async()=>{while(routes.length)await verify(routes.shift())}));
  assert.deepEqual(failures,[]);
}finally{await browser.close();await runtime.dispose()}
