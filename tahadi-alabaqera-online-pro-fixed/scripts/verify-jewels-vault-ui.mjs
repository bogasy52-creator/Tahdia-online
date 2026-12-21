import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const pub=resolve('public'),types={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/')){res.writeHead(503,{'content-type':'application/json'});res.end('{"ok":false,"error":"local preview"}');return;}let path=resolve(pub,u.pathname.replace(/^\//,''));if(!extname(path))path+='.html';if(!path.startsWith(pub+'/'))throw Error('path');const data=await readFile(path);res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'});res.end(data);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
const shots=process.env.JEWELS_SHOTS;if(shots)await mkdir(shots,{recursive:true});
try{
 for(const [width,height] of process.env.JEWELS_END?[[320,568],[390,844]]:process.env.BASELINE||process.env.JEWELS_MOTION?[[390,844]]:[[320,568],[360,640],[390,844],[568,320],[667,375],[768,1024],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:process.env.JEWELS_MOTION?'no-preference':'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/jewels');
  if(process.env.JEWELS_END){
    await page.locator('.lb-adjust').tap();await page.locator('.lb-prefs .ip-group[data-group="0"] button').nth(1).tap();await page.locator('.lb-prefs-done').tap();
  }
  await page.locator('.lb-go').tap();
  await page.waitForFunction(()=>document.body.classList.contains('game-running')&&window.BS_JEWELS?.state?.players?.[0]?.board?.length===64);
  await page.waitForTimeout(300);
  if(shots)await page.screenshot({path:shots+'/initial-'+width+'.png'});
  if(process.env.BASELINE){await page.close();continue;}
  const board=page.locator('#jwBoard'),rect=await board.boundingBox();assert.ok(rect&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width+1&&rect.y+rect.height<=height+1,JSON.stringify(rect));
  const bounds=await page.evaluate(()=>{const g=document.querySelector('#game');return {scroll:document.documentElement.scrollHeight,body:document.body.scrollHeight,game:g.getBoundingClientRect().bottom,width:document.documentElement.scrollWidth,viewport:innerHeight};});
  assert.ok(bounds.width<=width+1&&bounds.game<=height+2,JSON.stringify(bounds));
  const hit=await page.evaluate(()=>{const control=document.querySelector('#jwHint'),r=control.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom<=innerHeight+1&&control.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});assert.ok(hit,'hint accessible at '+width+'x'+height);
  await page.locator('#jwHint').tap();
  const [a,b]=await page.evaluate(()=>window.BS_JEWELS.legal()[0]);const geo=await page.evaluate(()=>window.BS_JEWELS.geometry);
  const pos=i=>[rect.x+(geo.pad+(i%8+.5)*geo.cell)*rect.width/geo.size,rect.y+(geo.pad+(Math.floor(i/8)+.5)*geo.cell)*rect.height/geo.size];
  await page.touchscreen.tap(...pos(a));await page.touchscreen.tap(...pos(b));
  await page.waitForFunction(()=>window.BS_JEWELS.state.players[0].used===1&&!window.BS_JEWELS.busy);
  assert.ok(await page.evaluate(()=>window.BS_JEWELS.state.players[0].score>0));assert.equal(await page.locator('#jwBestHit').innerText(),String(await page.evaluate(()=>window.BS_JEWELS.state.players[0].best)));assert.ok(await page.evaluate(()=>document.querySelector('#jwWrap').getAttribute('aria-busy')==='false'));
  if(shots)await page.screenshot({path:shots+'/after-'+width+'.png'});
  await page.locator('#jwSettingsOpen').tap();assert.ok(await page.locator('#jwSettings').isVisible());await page.locator('#jwSettingsClose').tap();assert.equal(await page.locator('#jwSettings').isVisible(),false);
  if(process.env.JEWELS_END){
    async function finishSeat(seat){
      for(let move=0;move<26;move++){
        const p=await page.evaluate(s=>({done:window.BS_JEWELS.state.players[s].done,remaining:window.BS_JEWELS.state.players[s].remaining}),seat);
        if(p.done)break;
        await page.evaluate(async()=>{const moves=window.BS_JEWELS.legal();if(!moves.length)throw Error('no swap');await window.BS_JEWELS.swap(...moves[0]);});
        await page.waitForFunction(()=>!window.BS_JEWELS.busy);
      }
    }
    await finishSeat(0);assert.ok(await page.locator('#jwHandover').isVisible());
    await page.locator('#jwHandoverStart').tap();await finishSeat(1);await page.locator('#jwEnd').waitFor({state:'visible'});
    if(shots)await page.screenshot({path:shots+'/result-'+width+'.png'});
    assert.ok(await page.locator('#jwEndTitle').innerText());console.log('Completed two full real local rounds, private handover and final result.');
  }
  assert.deepEqual(errors,[]);console.log(width+'x'+height+' PASS: entry, actual taps, score, HUD, hint, settings, screen fit');
  await page.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
