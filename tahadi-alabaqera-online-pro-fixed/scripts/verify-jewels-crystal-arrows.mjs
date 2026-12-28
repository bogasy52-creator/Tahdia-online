import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
import {mkdir} from 'node:fs/promises';
const runtime=await createRuntime(),folder=process.env.JEWELS_SHOTS||'/tmp/jewels22';
await mkdir(folder,{recursive:true});
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox']});
 for(const [width,height] of [[390,844],[320,568],[844,390]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',locale:'ar-SA'});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL('jewels',runtime.url).href);
  const mode=p.locator('.lb-pane .jw-loadout-picker [data-jw-variant="power"]').first();await mode.tap();
  const appearance=await p.evaluate(()=>{const hero=document.querySelector('.lb-wide .lb-wide-art'),shell=document.querySelector('.ip-sheet.lb-v34');return{opacity:getComputedStyle(hero).opacity,source:hero.getAttribute('src'),background:getComputedStyle(shell).backgroundImage,color:getComputedStyle(shell).backgroundColor};});
  assert.equal(appearance.opacity,'1','approved hero image is visible');assert.ok(appearance.source.includes('jewels.webp'));const [red,green,blue]=appearance.color.match(/\d+/g).map(Number);assert.ok(blue>red&&red>green,'shared purple lobby is restored');
  if(width===390)await p.screenshot({path:folder+'/purple-lobby.png'});
  await p.locator('.lb-go').tap();
  await p.waitForFunction(()=>window.BS_JEWELS?.state?.variant==='power'&&window.BS_JEWELS.artReady&&window.BS_JEWELS.powerArtReady&&!window.BS_JEWELS.busy);
  const opening=await p.evaluate(()=>window.BS_JEWELS.state.players[0].board.filter(t=>t.s));
  assert.ok(opening.some(t=>t.s==='rh'));assert.ok(opening.some(t=>t.s==='rv'));
  await p.waitForTimeout(200);
  await p.screenshot({path:folder+'/crystal-board-'+width+'.png'});
  const test=await p.evaluate(async()=>{
   const {drawStudioGem,loadJewelsArt}=await import('/assets/js/jewels/studio-renderer.js?v=33.59.22');await loadJewelsArt();
   const result=[];
   for(let c=0;c<6;c++)for(const kind of ['rh','rv']){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=160;const g=canvas.getContext('2d');
    drawStudioGem(g,80,80,130,c,kind);const image=g.getImageData(0,0,160,160).data;
    let minX=160,minY=160,maxX=0,maxY=0,count=0,sum=[0,0,0];
    for(let y=0;y<160;y++)for(let x=0;x<160;x++){const i=(y*160+x)*4;if(image[i+3]<100)continue;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);count++;for(let k=0;k<3;k++)sum[k]+=image[i+k];}
    result.push({color:c,kind,width:maxX-minX+1,height:maxY-minY+1,count,mean:sum.map(x=>Math.round(x/count))});
   }
   return result;
  });
  for(const a of test){assert.ok(a.count>1600&&a.count<15000);assert.ok(a.kind==='rh'?a.width>a.height:a.height>a.width,JSON.stringify(a));}
  assert.equal(new Set(test.filter(t=>t.kind==='rh').map(t=>t.mean.join(','))).size,6,'every arrow keeps its color');
  // Tap directly on a crystal arrow: an actual legal swap triggers the line.
  const pair=await p.evaluate(()=>{const w=window.BS_JEWELS,b=w.state.players[0].board;return w.legal().find(([a,z])=>['rh','rv'].includes(b[a].s)&&b[z].s==='bomb'||['rh','rv'].includes(b[z].s)&&b[a].s==='bomb');});assert.ok(pair);
  const r=await p.locator('#jwBoard').boundingBox(),geo=await p.evaluate(()=>window.BS_JEWELS.geometry),pt=i=>({x:r.x+(geo.pad+(i%8+.5)*geo.cell)*r.width/geo.size,y:r.y+(geo.pad+(Math.floor(i/8)+.5)*geo.cell)*r.height/geo.size});
  const a=pt(pair[0]),b=pt(pair[1]),cdp=await ctx.newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:(a.x+b.x)/2,y:(a.y+b.y)/2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForFunction(()=>!window.BS_JEWELS.busy&&window.BS_JEWELS.state.players[0].seq===1);assert.ok(await p.evaluate(()=>window.BS_JEWELS.state.players[0].last.phases.some(p=>p.fx.some(f=>f[0]==='bombline'))));
  assert.deepEqual(errors,[]);console.log('PASS',width,height,'purple lobby, 12 real crystal sprites, touch combo and no page errors');await ctx.close();
 }
}finally{await browser?.close();await runtime.dispose();}
