/* Capture real game UI and actual engine effects; no synthetic replacement board.
   Playwright video is silent and timing is the actual game's live replay. */
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const root=resolve('public'),types={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/')){res.writeHead(503,{'content-type':'application/json'});res.end('{}');return;}let p=resolve(root,u.pathname.slice(1));if(!extname(p))p+='.html';if(!p.startsWith(root+'/'))throw Error('path');res.writeHead(200,{'content-type':types[extname(p)]||'application/octet-stream'});res.end(await readFile(p));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
const folder=resolve(process.env.JEWELS_RECORD_DIR||'../../cinematic-video-raw');await mkdir(folder,{recursive:true});
let context;
try{
 context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:1,recordVideo:{dir:folder,size:{width:390,height:844}}});
 const page=await context.newPage();const started=Date.now(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('console',msg=>{if(msg.type()==='warning'&&msg.text().includes('jewels frame skipped'))errors.push(msg.text());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/jewels');
 const pick=page.locator('.lb-pane .jw-loadout-picker').first();
 await pick.locator('[data-jw-variant="power"]').tap();await pick.locator('[data-tool="storm"]').tap();await pick.locator('[data-tool="hammer"]').tap();
 await page.locator('.lb-go').tap();
 await page.waitForFunction(()=>window.BS_JEWELS?.state?.variant==='power'&&window.BS_JEWELS.artReady&&!window.BS_JEWELS.busy);
 await page.waitForTimeout(350);
 const startSeconds=(Date.now()-started)/1000;console.log('CLIP_START',startSeconds.toFixed(3));
 await page.screenshot({path:folder+'/before.png'});await page.waitForTimeout(650);
 const pair=await page.evaluate(()=>{const api=window.BS_JEWELS,b=api.state.players[0].board;return api.legal().find(([a,c])=>b[a].s&&b[c].s&&(b[a].s==='bomb'||b[c].s==='bomb'));});assert.ok(pair);
 const position=async i=>{const rect=await page.locator('#jwBoard').boundingBox(),g=await page.evaluate(()=>window.BS_JEWELS.geometry);return [rect.x+(g.pad+(i%8+.5)*g.cell)*rect.width/g.size,rect.y+(g.pad+(Math.floor(i/8)+.5)*g.cell)*rect.height/g.size];};
 const [sx,sy]=await position(pair[0]),[tx,ty]=await position(pair[1]);const cdp=await page.context().newCDPSession(page);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:(sx+tx)/2,y:(sy+ty)/2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
 await page.waitForTimeout(205);await page.screenshot({path:folder+'/volley.png'});
 await page.waitForFunction(()=>!window.BS_JEWELS.busy&&window.BS_JEWELS.state.players[0].used===1);
 assert.ok(await page.evaluate(()=>window.BS_JEWELS.state.players[0].last.phases.some(p=>p.fx.some(f=>f[0]==='bombline'))));
 await page.waitForTimeout(550);
 const cell=await page.evaluate(()=>{const b=window.BS_JEWELS.state.players[0].board,counts=Array(6).fill(0);for(const t of b)if(t.c>=0&&!t.s)counts[t.c]++;const c=counts.indexOf(Math.max(...counts));return b.findIndex(t=>t.c===c&&!t.s);});
 await page.locator('#jwBoostBar .jw-boost[data-id="storm"]').tap();await page.touchscreen.tap(...await position(cell));
 await page.waitForTimeout(180);await page.screenshot({path:folder+'/lightning.png'});
 await page.waitForFunction(()=>!window.BS_JEWELS.busy&&window.BS_JEWELS.state.players[0].usedTools.includes('storm'));
 assert.ok(await page.evaluate(()=>window.BS_JEWELS.state.players[0].last.phases.some(p=>p.fx.some(f=>f[0]==='storm'))));
 await page.waitForTimeout(600);
 await page.locator('#jwBoostBar .jw-boost[data-id="hammer"]').tap();await page.touchscreen.tap(...await position(28));
 await page.waitForTimeout(160);await page.screenshot({path:folder+'/blast.png'});
 await page.waitForFunction(()=>!window.BS_JEWELS.busy&&window.BS_JEWELS.state.players[0].usedTools.includes('hammer'));
 assert.equal(await page.evaluate(()=>window.BS_JEWELS.state.players[0].used),1);assert.deepEqual(errors,[]);
 await page.waitForTimeout(950);
 console.log('CLIP_END',((Date.now()-started)/1000).toFixed(3),'actual score and two one-shot tools verified');
 const video=page.video();await context.close();context=null;await video.saveAs(folder+'/actual-game.webm');
}finally{await context?.close();await browser.close();await new Promise(r=>server.close(r));}
