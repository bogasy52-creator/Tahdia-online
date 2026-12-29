import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const rt=await createRuntime(),browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox']});
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const workers=[],errors=[];p.on('worker',w=>workers.push(w.url()));p.on('pageerror',e=>errors.push(e.message));
 await p.goto(new URL('jewels',rt.url).href);await p.locator('.lb-pane [data-jw-variant="classic"]').first().tap();await p.locator('.lb-go').tap();
 await p.waitForFunction(()=>window.BS_JEWELS?.state?.variant==='classic'&&!window.BS_JEWELS.busy);
 await p.waitForFunction(()=>window.BS_JEWELS.state.players[1].used===0);
 await p.evaluate(()=>{window.BS_JEWELS.state.endsAt=Date.now()-10;});
 await p.waitForFunction(()=>window.BS_JEWELS.state.finished,{},{timeout:35000});
 const result=await p.evaluate(()=>{const s=window.BS_JEWELS.state;return{winner:s.winner,score:s.players.map(p=>p.score),remaining:s.players.map(p=>p.remaining),done:s.players.map(p=>p.done),view:document.querySelector('#plateTop .jw-score').textContent};});
 assert.ok(workers.some(x=>x.includes('bot-worker.js')),'real worker must execute the practice calculation');
 assert.equal(result.remaining[1],0);assert.deepEqual(result.done,[true,true]);assert.equal(result.winner,result.score[0]===result.score[1]?-1:result.score[0]>result.score[1]?0:1);assert.equal(result.view,String(result.score[1]));assert.deepEqual(errors,[]);
 console.log('PASS actual worker computes the complete equal-budget rival result without blocking foreground expiry',result);
}finally{await browser.close();await rt.dispose();}
