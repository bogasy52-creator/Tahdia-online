import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';

const runtime=await createRuntime(),browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
 for(const [width,height] of [[320,568],[390,844],[667,375]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,locale:'ar-SA',serviceWorkers:'block',reducedMotion:'reduce'}),p=await ctx.newPage();
  p.setDefaultTimeout(12000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL('ludo',runtime.url).href);
  await p.locator('.ip-group[data-group="2"] button').first().tap();
  await p.locator('.lb-adjust').tap();
  await p.locator('.lb-prefs .ip-group[data-group="0"] button').first().tap(); // local AI; gems are allowed
  await p.locator('.lb-prefs .ip-group[data-group="1"] button').first().tap(); // 2 players
  await p.locator('.lb-prefs-done').tap();
  await p.locator('.lb-go').tap();
  await p.waitForFunction(()=>document.body.classList.contains('game-running')&&window.BS_TABLE?.mode==='ai'&&window.BS_TABLE.players.length===2);
  await p.evaluate(()=>{
   const original=crypto.getRandomValues.bind(crypto);
   crypto.getRandomValues=view=>{if(view instanceof Uint32Array&&view.length===1){view[0]=0x60000000;return view;}return original(view);};
  });
  const roll=p.locator('#roll'),reroll=p.locator('#reroll');
  await reroll.waitFor({state:'visible'});
  const balance=await p.evaluate(()=>window.BS_CAREER.get().gems);
  assert.ok(balance>=1);assert.equal(await reroll.getAttribute('aria-pressed'),'false');
  await reroll.tap({trial:true});
  const r=await reroll.boundingBox();assert.ok(r&&r.x>=0&&r.y>=0&&r.x+r.width<=width+1&&r.y+r.height<=height+1,JSON.stringify(r));

  // Ordinary non-six, despite a positive gem balance: next seat becomes active;
  // no countdown badge, no pending reroll offer, no charge.
  const t=Date.now();await roll.tap();
  await p.waitForFunction(()=>document.querySelector('.ludo-plate.is-turn')?.dataset.seat==='1',{},{timeout:2500});
  assert.ok(Date.now()-t<3000,'ordinary pass took three seconds');
  assert.equal(await p.locator('#reroll.is-offer, #reroll[data-left]').count(),0);
  assert.equal(await p.evaluate(()=>window.BS_CAREER.get().gems),balance);
  await p.waitForFunction(()=>document.querySelector('.ludo-plate.is-turn')?.dataset.seat==='0'&&!document.querySelector('#roll')?.disabled,{},{timeout:8000});

  // One-shot explicit toggle and manual skip: no debit.
  await reroll.tap();assert.equal(await reroll.getAttribute('aria-pressed'),'true');
  assert.equal(await p.evaluate(()=>window.BS_CAREER.get().gems),balance);
  await roll.tap();await roll.filter({hasText:'مرّر الدور'}).waitFor();
  await p.waitForFunction(()=>!document.querySelector('#roll')?.disabled);
  assert.match(await reroll.innerText(),/أعد الرمية/);
  assert.equal(await p.locator('#reroll.is-offer, #reroll[data-left]').count(),0);
  await roll.tap();await p.waitForFunction(()=>document.querySelector('.ludo-plate.is-turn')?.dataset.seat==='0'&&!document.querySelector('#roll')?.disabled,{},{timeout:8000});
  assert.equal(await reroll.getAttribute('aria-pressed'),'false','intent is one-shot');
  assert.equal(await p.evaluate(()=>window.BS_CAREER.get().gems),balance);

  // Explicit opt-in + confirmed paid reroll, exactly one gem and immediate handoff if it is dead too.
  await reroll.tap();await roll.tap();await roll.filter({hasText:'مرّر الدور'}).waitFor();
  await reroll.tap();await p.waitForFunction(()=>document.querySelector('#reroll')?.textContent.includes('تأكيد'));
  assert.equal(await p.evaluate(()=>window.BS_CAREER.get().gems),balance);
  await reroll.tap();
  await p.waitForFunction(expected=>window.BS_CAREER.get().gems===expected,balance-1);
  await p.waitForFunction(()=>document.querySelector('.ludo-plate.is-turn')?.dataset.seat==='0'&&!document.querySelector('#roll')?.disabled,{},{timeout:8000});
  assert.equal(await reroll.getAttribute('aria-pressed'),'false');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.deepEqual(errors,[]);
  console.log(width+'×'+height+': touch, no automatic 3s hold, explicit reservation & skip, paid double-confirm and one gem only');
  await ctx.close();
 }
}finally{await browser.close();await runtime.dispose();}
