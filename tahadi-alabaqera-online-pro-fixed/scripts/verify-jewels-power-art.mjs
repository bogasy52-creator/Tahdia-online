/* Browser-rendered checks of original full-piece powers and engine-driven effects.
   Run on a local static server with Playwright; screenshots are actual Canvas pixels. */
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
const root=resolve('public'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost'),p=resolve(root,u.pathname.slice(1));if(!p.startsWith(root+'/'))throw Error('path');res.writeHead(200,{'content-type':types[extname(p)]||'application/octet-stream'});res.end(await readFile(p));}catch{res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await (process.env.JEWELS_WEBKIT?webkit:chromium).launch({headless:true,...(!process.env.JEWELS_WEBKIT&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),...(!process.env.JEWELS_WEBKIT?{args:['--no-sandbox']}:{})});
const out=process.env.JEWELS_SHOTS;if(out)await mkdir(out,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:638},deviceScaleFactor:2,hasTouch:true});
 await page.route('**/power-qa.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0;background:#1a1536;color:white;font-family:system-ui;text-align:center"><h2>ماستر الجواهر · القوى الجديدة</h2><canvas id="palette"></canvas><canvas id="board"></canvas><div id="note"></div></body>'}));
 await page.goto(base+'/power-qa.html');
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='warning'&&msg.text().includes('jewels frame skipped'))errors.push(msg.text());});
 const result=await page.evaluate(async()=>{
  const {drawStudioGem,createJewelsRenderer,loadJewelsArt,jewelsPowerArtReady}=await import('/assets/js/jewels/studio-renderer.js');
  const {createJewelsRace,playJewelsRaceSwap}=await import('/assets/js/engines/jewels-race-engine.js');
  if(!await loadJewelsArt()||!jewelsPowerArtReady())throw Error('new power art failed to load');
  const p=document.querySelector('#palette');p.width=720;p.height=240;p.style.width='360px';p.style.height='120px';
  const g=p.getContext('2d'),kinds=['rh','rv','bomb','ball'];let silhouettes=[];
  for(let i=0;i<4;i++){
    const c=document.createElement('canvas');c.width=c.height=224;const cctx=c.getContext('2d');drawStudioGem(cctx,112,108,224,i,kinds[i],0);
    const d=cctx.getImageData(0,0,224,224).data;let count=0,minX=224,minY=224,maxX=-1,maxY=-1;
    for(let y=0;y<224;y++)for(let x=0;x<224;x++){if(d[(y*224+x)*4+3]>150){count++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}}
    silhouettes.push({kind:kinds[i],count,w:maxX-minX+1,h:maxY-minY+1});g.drawImage(c,15+i*180,6,152,152);
    g.fillStyle='#fff3bd';g.font='bold 22px system-ui';g.textAlign='center';g.fillText(['أفقي','عمودي','انفجار','منشور'][i],91+i*180,199);
  }
  const canvas=document.querySelector('#board'),renderer=createJewelsRenderer({canvas});renderer.resize(366,2);
  const state=createJewelsRace(['You','Rival'],{seed:7823,durationMs:0});[9,14,42,54].forEach((i,j)=>{state.players[0].board[i].s=kinds[j];});
  renderer.setBoard(state.players[0].board);renderer.render();window.__powerQA={renderer,createJewelsRace,playJewelsRaceSwap,kinds};
  function colorStats(c,sp){
   const cv=document.createElement('canvas');cv.width=cv.height=160;const ctx=cv.getContext('2d');drawStudioGem(ctx,80,80,160,c,sp,0);
   const data=ctx.getImageData(0,0,160,160).data,ss=[],vv=[];let x=0,y=0;
   for(let i=0;i<data.length;i+=4){if(data[i+3]<200)continue;const r=data[i]/255,g=data[i+1]/255,b=data[i+2]/255,m=Math.max(r,g,b),n=Math.min(r,g,b),d=m-n,s=m?d/m:0;if(s<.18||m<.30)continue;let h=(m===r?(g-b)/d:m===g?(b-r)/d+2:(r-g)/d+4)/6;h=(h+1)%1;x+=Math.cos(h*Math.PI*2);y+=Math.sin(h*Math.PI*2);ss.push(s);vv.push(m);}
   const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
   return{h:(Math.atan2(y,x)/(2*Math.PI)+1)%1,s:median(ss),v:median(vv)};
  }
  const palette=[];
  for(let c=0;c<6;c++){const base=colorStats(c,'');for(const sp of ['rh','rv','bomb','crystal','bolt']){const q=colorStats(c,sp);palette.push({c,sp,h:Math.abs((q.h-base.h+1.5)%1-.5),s:Math.abs(q.s-base.s),v:Math.abs(q.v-base.v)});}}
  return {silhouettes,palette};
 });
 const silhouettes=result.silhouettes;assert.ok(silhouettes[0].w>silhouettes[0].h*1.24,JSON.stringify(silhouettes));assert.ok(silhouettes[1].h>silhouettes[1].w*1.24,JSON.stringify(silhouettes));assert.ok(silhouettes.every(r=>r.count>4000&&r.count<42000),JSON.stringify(silhouettes));
 assert.equal(result.palette.length,30);assert.ok(result.palette.every(p=>p.h<.045&&p.s<.11&&p.v<.14),JSON.stringify(result.palette));console.log('30 power sprites match their original six gem palettes PASS');
 if(out)await page.screenshot({path:out+'/powers-in-board.png'});
 const cases=[['rh','rv','cross'],['bomb','bomb','bomb2'],['bomb','rh','bombline'],['ball','ball','all'],['ball','', 'ball'],['crystal','', 'crystal'],['bolt','', 'bolt'],['bolt','bomb','bolt']];
 for(const [first,second,kind] of cases){
  const promise=page.evaluate(async({first,second,kind})=>{
    const {renderer,createJewelsRace,playJewelsRaceSwap}=window.__powerQA;
    const state=createJewelsRace(['You','Rival'],{seed:7823,durationMs:0});
    const a=27,b=28;state.players[0].board[a].s=first;state.players[0].board[b].s=second;
    const after=playJewelsRaceSwap(state,0,a,b),last=after.players[0].last;
    if(!last.phases.some(p=>p.fx.some(f=>f[0]===kind)))throw Error('Missing engine effect '+kind);
    document.querySelector('#note').textContent=({cross:'ضربة متقاطعة',bomb2:'انفجار مزدوج',bombline:'موجة الصواريخ',all:'عاصفة المنشور',ball:'طيف الجواهر'}[kind])+' · +'+after.players[0].score;
    renderer.cancel();const ok=await renderer.animate(last);return {ok,board:JSON.stringify(renderer.board)===JSON.stringify(after.players[0].board),points:after.players[0].score};
  },{first,second,kind});
  await page.waitForTimeout(210);
  if(out)await page.screenshot({path:out+'/'+kind+'.png'});
  const res=await promise;assert.ok(res.ok&&res.board&&res.points>0,JSON.stringify(res));console.log(kind,res);
 }
 assert.deepEqual(errors,[]);console.log('Power silhouettes and eight real engine special replays PASS',JSON.stringify(silhouettes));
}finally{await browser.close();await new Promise(r=>server.close(r));}
