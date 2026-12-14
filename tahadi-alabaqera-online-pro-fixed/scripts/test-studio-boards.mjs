// Browser checks with a local Worker only. No production players or accounts.
import {createRuntime} from './local-runtime-v26.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const server=await createRuntime();
const browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY||chromium.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader']});
const errors=[];
async function pageFor(width,height){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:width===320?'reduce':'no-preference'});
  page.setDefaultTimeout(14000);
  page.on('pageerror',e=>errors.push(e.message));
  return page;
}
async function snap(p,label){
  if(process.env.SCREEN_DIR)await p.screenshot({path:process.env.SCREEN_DIR+'/'+label+p.viewportSize().width+'.png'});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label);
}
const go=(p,url)=>p.goto(new URL(url,server.url).href,{waitUntil:'domcontentloaded'});
async function properties(p,muted){
  await go(p,'monopoly');
  await p.locator('#mpPlay').click();
  await p.locator('.mp-cell[data-sq="1"]').click();
  await p.locator('[data-district="3"]').waitFor();await p.waitForTimeout(380);await snap(p,'deed');
  await p.locator('[data-district="3"]').click();
  assert.equal(await p.locator('[data-district="3"]').getAttribute('aria-current'),'true');
  await p.locator('#mpSheetClose').click();
  if(muted)await p.locator('#mpSound').click();
  await p.waitForFunction(()=>!document.querySelector('#mpPrimary').disabled);
  await p.evaluate(()=>{
    window.cues=[];
    const play=window.BS_AUDIO.play;
    window.BS_AUDIO.play=(name,opts)=>{if(/^dice/.test(name))window.cues.push(name);return play(name,opts);};
    // One controlled local roll, 1+2, to reach a purchasable street.
    const native=crypto.getRandomValues.bind(crypto),draws=[.04,.22];
    crypto.getRandomValues=arr=>{
      if(arr instanceof Uint32Array&&arr.length===1&&draws.length){
        arr[0]=Math.floor(draws.shift()*2**32);return arr;
      }
      return native(arr);
    };
    document.querySelector('#mpPrimary').click();
    crypto.getRandomValues=native;
  });
  await p.locator('#mpLandBuy').waitFor();
  const cue=await p.evaluate(()=>window.cues);
  const cash=await p.locator('.mp-balance').textContent();
  const price=Number((await p.locator('#mpLandBuy').textContent()).replace(/\D/g,''));
  assert.ok(cash.includes((1500-price).toLocaleString('en-US')),cash);
  assert.deepEqual(cue,muted?[]:['dice','diceImpact']);
  await p.waitForTimeout(350);await snap(p,'offer');
  await p.locator('#mpLandBuy').click();
  await p.locator('#mpLandBuy').waitFor({state:'hidden'});
  console.log('Offer accepted',cash,cue);
}
async function snakes(p){
  await go(p,'snakes');await p.locator('.ip-play').click();
  await p.locator('body.game-running').waitFor({timeout:30000});
  await p.waitForTimeout(450);
  for(const [from,to,type] of [[28,84,'up'],[87,24,'down']]){
    await p.locator('.snake-cell[data-n="'+from+'"]').click();
    const spots=p.locator('.sn-route-spot.'+type);
    assert.deepEqual(await spots.allTextContents(),[String(from),String(to)]);
    await p.waitForTimeout(400);await snap(p,'path-'+type);
    const note=await p.locator('.sn-route-note').boundingBox(),roll=await p.locator('#roll').boundingBox();
    assert.ok(note.y+note.height<roll.y,'inspection stays above the roll button');
    const target=await p.locator('.snake-cell[data-n="'+to+'"]').boundingBox(),spot=await spots.last().boundingBox();
    assert.ok(Math.abs(target.x+target.width/2-spot.x-spot.width/2)<5);
    assert.ok(Math.abs(target.y+target.height/2-spot.y-spot.height/2)<5);
  }
  await p.locator('#roll').click();
  await p.locator('.sn-route-spot').first().waitFor({state:'detached'});
  await p.waitForFunction(()=>document.querySelector('#game').classList.contains('has-rolled'));
  console.log('Inspected both routes and completed a server roll');
}
async function shop(p){
  await p.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
      const result=original.call(this,kind,...args);
      if(kind==='webgl'&&args[0]?.preserveDrawingBuffer)window.testDieGL=result;
      return result;
    };
  });
  for(const type of ['dice','frame']){
    await go(p,'shop?filter='+type);
    await p.locator('[data-item="'+type+'-pearl"] [data-control="inspect"]').click();
    const before=await p.evaluate(()=>JSON.stringify(BS_CAREER.get().equipped));
    const art=p.locator('#previewArt');
    await snap(p,type);
    if(type==='dice'){
      const loseContext=await p.evaluate(()=>{
        const extension=window.testDieGL?.getExtension('WEBGL_lose_context');
        if(!extension||matchMedia('(prefers-reduced-motion: reduce)').matches)return false;
        document.querySelector('[data-trial=six]').addEventListener('click',()=>setTimeout(()=>extension.loseContext(),75),{once:true});
        return true;
      });
      await p.locator('[data-trial=six]').click();
      if(loseContext){
        await art.locator('.die3d-canvas').waitFor({state:'detached'});
        console.log('WebGL context lost during preview, recovered on CSS die');
      }
      await art.locator('.die[data-value="6"]').waitFor();
      await p.locator('[data-trial=random]').click();
    }else{
      await p.locator('[data-scale=seat]').click();
      assert.equal((await art.locator('.sx-frame-pic').boundingBox()).width,42);
    }
    await art.locator('[data-step="1"]').click();
    assert.equal(await art.locator('.sx-art').getAttribute('data-collectible'),type+'-dune');
    await p.locator('#previewClose').click();
    assert.equal(await p.evaluate(()=>JSON.stringify(BS_CAREER.get().equipped)),before);
    assert.ok(!await p.locator('#previewArt .die3d-canvas').count());
  }
  console.log('Previews leave equipment unchanged');
}
try{
 for(const [w,h] of [[390,844],[320,640]]){
   const page=await pageFor(w,h);
   try{await properties(page,w===320);await snakes(page);await shop(page);}
   catch(err){console.error((await page.locator('body').innerText()).slice(-460));throw err;}
   finally{await page.close();}
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();await server.dispose();}
