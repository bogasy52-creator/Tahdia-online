import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {environment} from '../test/worker-harness.mjs';
const Worker=await import('../src/index.js'),env=environment();env.ROOMS=new env.BOARD_ROOMS.constructor(Worker.GameRoom,env);
const pub=resolve('public'),types={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'};
const server=createServer(async(req,res)=>{try{
 const u=new URL(req.url,'https://game.test');if(u.pathname.startsWith('/api/')){const chunks=[];for await(const c of req)chunks.push(c);const body=Buffer.concat(chunks);const r=await Worker.default.fetch(new Request(u,{method:req.method,headers:{...req.headers,origin:u.origin},...(body.length?{body}:{})}),env);res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));return;}
 let path=resolve(pub,u.pathname.replace(/^\//,''));if(!extname(path))path+='.html';if(!path.startsWith(pub+'/'))throw Error('path');res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'});res.end(await readFile(path));
}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
try {
 for(const [width,height] of [[320,568],[390,844],[667,375],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true, reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/ludo');
  await page.locator('.ip-group[data-group="2"] button').nth(2).tap();
  const league=page.locator('.lb-league-open');assert.equal(await league.getAttribute('href'),'/tournament?league=ludo');
  await page.locator('.lb-adjust').tap();const prefs=page.locator('.lb-prefs');
  await prefs.locator('.ip-group[data-group="0"] button').nth(1).tap(); // hotseat
  await prefs.locator('.ip-group[data-group="1"] button').first().tap();
  await prefs.locator('.ip-group[data-group="3"] button').nth(1).tap();
  assert.equal(await prefs.locator('.ip-group[data-group="1"] button').first().isDisabled(),true);
  assert.equal(await prefs.locator('.ip-group[data-group="1"] button').nth(2).getAttribute('aria-checked'),'true');
  await prefs.locator('.lb-prefs-done').tap();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(process.env.LUDO_SCREENSHOTS)await page.screenshot({path:process.env.LUDO_SCREENSHOTS+'/lobby-'+width+'.png'});
  await page.locator('.lb-go').tap();
  await page.waitForFunction(()=>document.body.classList.contains('game-running')&&window.BS_TABLE?.players.length===4);
  assert.equal(await page.locator('#ludoQuickTag').getAttribute('data-phase'),'shield');
  assert.equal(await page.locator('.ludo-plate[data-team="0"]:visible').count(),2);
  assert.equal(await page.locator('.ludo-plate[data-team="1"]:visible').count(),2);
  const roll=page.locator('#roll');await roll.waitFor({state:'visible'});
  // Deterministic practice roll (6 then 3); all other Web Crypto calls remain native.
  await page.evaluate(()=>{
    const native=crypto.getRandomValues.bind(crypto), dice=[0xf0000000,0x60000000];
    crypto.getRandomValues=view=>{if(view instanceof Uint32Array&&view.length===1&&dice.length){view[0]=dice.shift();return view;}return native(view);};
  });
  await roll.tap();await roll.filter({hasText:'ارمِ مرة ثانية'}).tap();
  const stone=page.locator('#board .can-pick[data-seat="0"][data-token="1"]');
  await stone.waitFor({state:'visible'});
  const before=await stone.getAttribute('transform');
  assert.equal(await page.locator('#board .ludo-target, #board .lp-sight').count(),0);
  await stone.locator('.ludo-hit').tap({force:true});
  await page.waitForFunction(before=>document.querySelector('#board [data-seat="0"][data-token="1"]')?.getAttribute('transform')!==before,before);
  assert.equal(await page.locator('#board .ludo-target, #board .lp-sight').count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const rect=await roll.boundingBox();assert.ok(rect&&rect.y>=0&&rect.y+rect.height<=height+2,JSON.stringify(rect));
  if(process.env.LUDO_SCREENSHOTS)await page.screenshot({path:process.env.LUDO_SCREENSHOTS+'/game-'+width+'.png'});
  assert.deepEqual(errors,[]);console.log(width+'x'+height+': real lobby taps, team seat constraint, chaos round, four seats, roll and no overflow');await page.close();
 }
 // The lobby link carries the selected mode/count to the existing create endpoint.
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
 await p.routeWebSocket('**/api/board/rooms/**/ws?**',()=>{});await p.goto(base+'/ludo');await p.locator('.ip-group[data-group="2"] button').nth(2).tap();await p.locator('.lb-adjust').tap();
 await p.locator('.lb-prefs .ip-group[data-group="3"] button').nth(1).tap();await p.locator('.lb-prefs .ip-group[data-group="1"] button').nth(2).tap();await p.locator('.lb-prefs-done').tap();
 const response=p.waitForResponse(r=>r.url().endsWith('/api/board/rooms')&&r.request().method()==='POST');
 await p.locator('.lb-invite-open').tap();const r=await response,body=r.request().postDataJSON(),data=await r.json();assert.equal(body.variant,'ludo-chaos-team');assert.equal(body.seats,4);assert.equal(data.variant,'ludo-chaos-team');assert.equal(data.playerLimit,4);console.log('Selected online room variant and seat count verified through real Worker creation API.');await p.close();
} finally{await browser.close();await new Promise(r=>server.close(r));}
