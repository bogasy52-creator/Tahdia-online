// Local browser smoke against the same Worker harness and real tournament API.
// Requires npm ci and Chromium (CHROMIUM_PATH can select a system binary).
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {environment,api,signup} from '../test/worker-harness.mjs';
const Worker=await import('../src/index.js');
const env=environment();env.ROOMS=new env.BOARD_ROOMS.constructor(Worker.GameRoom,env);
const users=['alice','bobby','cathy','david'],accounts=new Map();for(const u of users){const x=await signup(env,u);assert.equal(x.response.status,201);accounts.set(u,x.data);}
const pub=resolve('public');
const types={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{
 const u=new URL(req.url,'https://game.test');
 if(u.pathname.startsWith('/api/')){const chunks=[];for await(const c of req)chunks.push(c);const body=Buffer.concat(chunks);const r=await Worker.default.fetch(new Request(u,{method:req.method,headers:{...req.headers,origin:u.origin},...(body.length?{body}:{})}),env);res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));return;}
 const name=u.pathname==='/'?'index.html':u.pathname.replace(/^\//,'');let path=resolve(pub,name);if(!extname(path))path+='.html';if(!path.startsWith(pub+'/'))throw Error('path');const body=await readFile(path);res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'});res.end(body);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
try{
 for(const [width,height] of [[320,568],[390,844],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const account=accounts.get('alice');await page.addInitScript(a=>{localStorage.setItem('bs_social_session',a.token);localStorage.setItem('bs_social_profile',JSON.stringify(a.profile));},account);
  await page.goto(base+'/tournament?league=ludo');
  await page.waitForFunction(()=>document.querySelector('#llWeek').textContent.includes('حتى'));
  assert.equal(await page.locator('#cupGame').inputValue(),'ludo');assert.ok(await page.locator('#cupGame').isDisabled());
  await page.locator('#llDetails summary').tap();await page.locator('#llRefresh').tap();assert.ok(await page.locator('#llDetails').evaluate(el=>el.open));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'no horizontal overflow');
  await page.locator('#cupCreate button').tap();await page.waitForFunction(()=>!document.querySelector('#cupRoom').hidden);
  const code=await page.locator('#cupRoomCode').innerText();assert.match(code,/^06\d{4}$/);
  for(const u of users.slice(1)){const out=await api(env,'/api/tournament/rooms/'+code+'/join',{},accounts.get(u).token);assert.equal(out.response.status,200);}
  await page.locator('#cupRefresh').tap();await page.waitForFunction(()=>!document.querySelector('#cupStart').disabled);await page.locator('#cupStart').tap();
  await page.waitForFunction(()=>!!document.querySelector('#cupBracket a[href^="/ludo?room="]'));
  assert.match(await page.locator('#cupBracket a[href^="/ludo?room="]').first().getAttribute('href'),new RegExp('&cup='+code+'$'));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);
  console.log(width+'x'+height+' passed: create, join, draw, real Ludo room link, scroll width, touch');await page.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
