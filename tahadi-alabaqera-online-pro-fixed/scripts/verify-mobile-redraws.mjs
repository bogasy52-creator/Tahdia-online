// Regression checks count real nodes and layout reads instead of timing CI hardware.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(14000);
  await page.goto(runtime.url+'privacy');
  const boards=await page.evaluate(async()=>{
    const {createLudoGame,ludoGeometry}=await import('/assets/js/engines/ludo-engine.js');
    const {renderLudoBoard}=await import('/assets/js/ludo/board.js');
    const host=document.createElement('div');
    document.body.append(host);
    const results=[];
    for(const players of [2,4,6]){
      const state=createLudoGame(Array.from({length:players},(_,i)=>'P'+i),{layout:'classic'});
      const options={viewer:0,active:0,sapphire:true};
      await renderLudoBoard(host,state,options);
      const svg=host.firstChild,defs=svg.querySelector('defs');
      const firstDisc=host.querySelector('[data-seat="0"][data-token="0"] .ludo-disc');
      let builds=0,wrongSeat=0,picks=0,allocated=0;
      const make=document.createElementNS;
      document.createElementNS=function(...args){allocated++;return make.apply(this,args);};
      const start=performance.now();
      try{
        for(let i=0;i<12;i++){
          const active=i%players;
          await renderLudoBoard(host,state,{...options,active,legal:[0],onPick:()=>picks++});
          if(host.firstChild!==svg||host.querySelector('defs')!==defs)builds++;
          if(!firstDisc || !host.contains(firstDisc))throw Error('Stationary Ludo disc replaced');
          const yard=host.querySelector('.ludo-yard.on');
          if(!yard||Number(yard.getAttribute('data-yard'))!==ludoGeometry(state).corners[active]||
            yard.querySelector('.lw-yard-glow')?.getAttribute('display')==='none')wrongSeat++;
          host.querySelector('.ludo-hit').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:0}));
        }
      }finally{document.createElementNS=make;}
      const ms=Math.round(performance.now()-start);
      await renderLudoBoard(host,state,{...options,viewer:1});
      results.push({players,builds,wrongSeat,picks,allocated,ms,flipped:host.firstChild!==svg});
    }
    return results;
  });
  console.log('Ludo',JSON.stringify(boards));
  for(const b of boards){assert.equal(b.builds,0);assert.equal(b.picks,12);assert.equal(b.wrongSeat,0);assert.ok(b.flipped);}
  await page.addScriptTag({url:runtime.url+'assets/js/room-clock-v33-7.js'});
  await page.addStyleTag({url:runtime.url+'assets/css/room-clock-v33-7.css'});
  await page.evaluate(()=>{
    const host=document.createElement('div');
    document.body.append(host);host.id='fixtureClock';
    Object.assign(host.style,{position:'fixed',top:'20px',left:'0'});
    const c=BS_CLOCK.attach(host);
    window.geometryReads=0;
    for(const el of [host,c.el])for(const name of ['getClientRects','getBoundingClientRect']){
      const get=el[name].bind(el);
      el[name]=()=>{window.geometryReads++;return get();};
    }
    c.set({end:Date.now()+60000,total:60000,key:'turn',label:'Countdown'});
  });
  const float=page.locator('.bs-clock-float.show');
  await page.locator('#fixtureClock').evaluate(el=>el.style.top='-300px');
  await float.waitFor({state:'attached'});
  await page.locator('#fixtureClock').evaluate(el=>el.style.top='50px');
  await float.waitFor({state:'detached'});
  const reads=await page.evaluate(()=>{document.querySelector('#fixtureClock').__bsClock.destroy();return geometryReads;});
  console.log('Clock geometry reads',reads);assert.equal(reads,0);
  await page.goto(runtime.url+'domino');
  await page.waitForFunction(()=>!!window.BS_DOMINO);
  const rack=await page.evaluate(()=>{
    document.querySelector('#dmPlay').click();
    const hand=document.querySelector('#dmHand'),sort=document.querySelector('#dmSort');
    const original=Array.from(hand.querySelectorAll('.dm-tile'));
    let replaced=0;
    for(let i=0;i<12;i++){
      sort.click();
      replaced+=original.filter(el=>!hand.contains(el)).length;
    }
    return {size:original.length,replaced,order:original.every((el,i)=>el===hand.querySelectorAll('.dm-tile')[i])};
  });
  console.log('Domino',JSON.stringify(rack));assert.ok(rack.size>0);assert.equal(rack.replaced,0);assert.ok(rack.order);
  await page.goto(runtime.url+'shop');
  const shelf=page.locator('#collectionGrid [data-section=emote]');
  await shelf.waitFor({state:'attached'});
  await shelf.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await shelf.locator('.sx-row .sx-card').first().waitFor({state:'attached'});
  const total=Number(await shelf.locator('.sx-see-all small').textContent());
  const row=shelf.locator('.sx-row');
  const mounted=await row.locator('.sx-card').count();
  assert.ok(total>6&&mounted<total);
  for(let i=0;i<Math.ceil(total/6);i++){
    const old=await row.locator('.sx-card').count();
    if(old===total)break;
    await row.evaluate(el=>el.lastElementChild.scrollIntoView({block:'center',inline:'end',behavior:'instant'}));
    await row.locator('.sx-card').nth(old).waitFor({state:'attached'});
  }
  const ids=await row.evaluate(el=>Array.from(el.children,c=>c.dataset.item));
  console.log('Shop',JSON.stringify({mounted,total,reached:ids.length}));
  assert.equal(ids.length,total);assert.equal(new Set(ids).size,total);
  // Tool selection precedes joining. Waiting past the nine-second connection
  // deadline must not report a broken invite or trap the guest on cancellation.
  await page.goto(runtime.url+'jewels?room=012345');
  const cancel=page.locator('.jw-tool-dialog[open] .jw-tool-cancel');
  await cancel.waitFor();
  await page.locator('.lb-connect').waitFor({state:'attached'});
  await page.waitForTimeout(10000);
  assert.equal(await page.locator('.lb-connect.is-failed').count(),0);
  await cancel.tap();
  await page.locator('.ip-sheet .lb-invite-open').first().waitFor();
  assert.equal(new URL(page.url()).searchParams.has('room'),false);
  assert.equal(await page.locator('.lb-connect, .jw-tool-dialog').count(),0);
  console.log('Jewels: delayed tool choice and return to lobby PASS');
  assert.deepEqual(errors,[]);
}finally{await browser?.close();await runtime.dispose();}
