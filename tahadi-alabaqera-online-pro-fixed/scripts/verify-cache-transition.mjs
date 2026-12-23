import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
const source=await readFile(new URL('./service-worker-runtime.txt',import.meta.url),'utf8');
let revision=1,server;
const paths=['/','/offline.html','/assets/game.js'];
server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 const send=(body,type='text/html')=>{res.writeHead(200,{'content-type':type,'cache-control':'no-store'});res.end(body);};
 if(path==='/service-worker.js')return send('const CACHE_NAME="busraj-transition-'+revision+'",RUNTIME_CACHE=CACHE_NAME+"-visited",MEDIA_CACHE="busraj-quiz-media-v4",APP_SHELL='+JSON.stringify(paths)+',ON_DEMAND='+JSON.stringify(paths)+';\n'+source,'text/javascript');
 if(path==='/assets/game.js')return send('window.gameRelease='+revision+';','text/javascript');
 if(path==='/offline.html')return send('<h1>Offline</h1>');
 if(path==='/')return send('<!doctype html><script src="/assets/game.js"></script><h1>Version '+revision+'</h1>');
 res.writeHead(404);res.end();
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
const engine=process.env.TAHDIA_TEST_WEBKIT?webkit:chromium;
let browser;
try{
 browser=await engine.launch({executablePath:process.env.BROWSER_BINARY||undefined,args:engine===chromium?['--no-sandbox']:[]});
 const context=await browser.newContext({serviceWorkers:'allow'});
 const page=await context.newPage();
 await page.goto(base);
 await page.evaluate(async()=>{await navigator.serviceWorker.register('/service-worker.js');await navigator.serviceWorker.ready;});
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.reload();assert.equal(await page.evaluate(()=>window.gameRelease),1);
 revision=2;
 await page.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update();});
 await page.waitForFunction(async()=>{const names=await caches.keys();return names.includes('busraj-transition-2')&&!names.includes('busraj-transition-1');});
 await page.reload();assert.equal(await page.evaluate(()=>window.gameRelease),2);
 // Test a stale cache temporarily present (including a versionless module URL).
 await page.evaluate(async()=>{const stale=await caches.open('busraj-leftover-previous');await stale.put('/assets/game.js',new Response('window.gameRelease=999;',{headers:{'content-type':'text/javascript'}}));});
 await context.setOffline(true);
 await page.reload();
 assert.equal(await page.evaluate(()=>window.gameRelease),2);
 assert.match(await page.locator('h1').innerText(),/Version 2/);
 await context.setOffline(false);
 await page.reload();assert.equal(await page.evaluate(()=>window.gameRelease),2);
 console.log(engine.name()+': active service worker transition 1→2, stale-cache isolation, offline reload and online recovery PASS');
 await context.close();
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
