import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const runtime=await createRuntime();
const browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const errors=[];
const base=runtime.url;
async function entry(path){
 const p=await browser.newPage({viewport:{width:390,height:844},locale:'ar-SA',hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});
 p.setDefaultTimeout(16000);
 const shot=async name=>{if(process.env.SHOT_DIR)await p.screenshot({path:process.env.SHOT_DIR+'/'+name+'.jpg',quality:93});};
 p.on('pageerror',e=>errors.push([path,e.message.slice(0,110)]));
 p.on('request',r=>{if(/brand\/(lobby-v34\/|[^/]+-cover[^/]+)|game-cards-v27/.test(r.url()))errors.push([path,'retired image',r.url()]);});
 const goto=async url=>p.goto(new URL(url,base).href,{waitUntil:'domcontentloaded'});
 const room=path.includes('play=room');
 try{
  if(path.startsWith('static:')){
   // An asset-first host can serve the archived file instead of the Worker's redirect.
   const old=path.slice(7);
   const target={bridge:'/domino',zahra:'/ludo',colorbluff:'/pegs','reaction-classic':'/reaction',v5:'/',crowd:'/tanks',blocks:'/monopoly'}[old];
   const source=await readFile(new URL('../public/'+old+'.html',import.meta.url),'utf8');
   await p.route('**/'+old+'.html?*',r=>r.fulfill({contentType:'text/html',body:source}));
   const next=new URL(target+'?room=012345',base).href;
   await p.route(next,r=>r.fulfill({contentType:'text/html',body:'<main id="new-route">OK</main>'}));
   await p.goto(new URL(old+'.html?room=012345',base).href,{waitUntil:'commit'});
   await p.locator('#new-route').waitFor({state:'attached'});
   assert.equal(p.url(),next);
   console.log(path,'OK');return;
  }
  if(path==='cover'){
   await p.route('**/home-v34/ludo.webp',r=>r.abort());await goto('ludo');
   await p.locator('.lb-title-fallback').waitFor();await shot('fallback');
   assert.ok(await p.locator('.ip-play').isVisible());return;
  }
  await goto(path);
  if(path.includes('room=123456')){
   await p.locator('.lb-connect.is-failed').waitFor();await shot('failedRoom');
   await p.locator('.lb-connect-back').tap();
  }
  if(!room){
   await p.locator('.ip-sheet .lb-wide-art').waitFor();
   assert.equal(await p.locator('.ip-sheet').count(),1);
   await p.waitForFunction(()=>document.querySelector('.ip-sheet .lb-wide-art')?.naturalWidth>0);
   assert.ok(await p.locator('.ip-sheet .lb-wide-art').getAttribute('src').then(x=>x.includes('/brand/home-v34/')));
  }else{
   const game=path.split('?')[0];
   const target=game==='baloot'?'#lobby.bl-lobby':game==='serpent'?'#arenaLobby':game==='online'?'#room':'.gm33-lobby';
   await p.locator(target).waitFor();await p.locator('.lb-connect').waitFor({state:'hidden'});
   await p.waitForTimeout(340);
   await shot(game);
   if(game==='baloot'){
    assert.equal(await p.locator('.bl-hero:visible,#gameMenu:visible').count(),0);
    await p.locator('#hostStart').waitFor();
    for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[568,320],[844,390]]){
     await p.setViewportSize({width,height});await p.waitForTimeout(250);
     await shot(game+width);
     const issues=await p.evaluate(()=>{
      const result=[];
      if(document.documentElement.scrollHeight>innerHeight+1||document.documentElement.scrollWidth>innerWidth+1)result.push('page overflow '+[document.documentElement.scrollWidth,document.documentElement.scrollHeight,innerWidth,innerHeight].join('/'));
      const shell=document.querySelector('main.bl-shell'),setup=document.querySelector('#setup').getBoundingClientRect();
      if(shell.scrollHeight>shell.clientHeight+1||shell.scrollWidth>shell.clientWidth+1||setup.top< -1||setup.bottom>innerHeight+1)result.push('room overflow '+[shell.scrollWidth,shell.scrollHeight,setup.top,setup.bottom].join('/'));
      for(const el of document.querySelectorAll('#lobby button, #lobbySeats .bl-seat-card, #tableChoice button')){
       const r=el.getBoundingClientRect();
       if(!r.width||!r.height)continue;
       if(r.x<0||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))result.push(el.id||el.className);
      }
      return result;
     });
     if(issues.length)errors.push([game,width,issues]);
    }
    await p.locator('#hostStart').tap();await p.locator('#table').waitFor();await p.locator('.lb-connect').waitFor({state:'hidden'});
   }else if(game==='serpent'){
    for(const [width,height] of [[320,568],[568,320],[390,844]]){
     await p.setViewportSize({width,height});await p.waitForTimeout(360);
     await shot(game+width);
     const misses=await p.evaluate(()=>[...document.querySelectorAll('#arenaLobby button')].filter(b=>{
      const r=b.getBoundingClientRect();
      return r.width&&r.height&&!b.closest('dialog:not([open])')&&(r.bottom>innerHeight+1||r.x<-1||r.right>innerWidth+1||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)));
     }).map(b=>b.id));if(misses.length)errors.push([game,width,misses]);
     await p.locator('#arenaOptions').tap();await p.locator('#arenaConfig[open]').waitFor();await p.locator('#arenaOptionsDone').tap();
    }
   }else if(target==='.gm33-lobby'){
    assert.equal(await p.locator('.gm33-menu:visible,#mpPlay:visible,#dmPlay:visible').count(),0);
    assert.ok(await p.locator('[data-v34-cover]:visible').count()<=1);
    const code=new URL(p.url()).searchParams.get('room');
    if(game==='ludo'&&code){
     const q=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:375,height:667}});
     await q.goto(new URL('ludo?room='+code.replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[+d]),base).href,{waitUntil:'domcontentloaded'});
     await q.locator('.gm33-lobby').waitFor({timeout:12000});await q.locator('.lb-connect').waitFor({state:'hidden'});
     assert.equal(new URL(q.url()).searchParams.get('room'),code);await q.close();
    }
   }
  }
  console.log(path,'OK');
 }catch(e){errors.push([path,e.message.slice(0,250)]);await shot('failure-'+path.split('?')[0]);}finally{await p.close();}
}
const queue=process.argv.slice(2);
if(!queue.length)queue.push('static:bridge','static:zahra','static:colorbluff','static:reaction-classic','static:v5','static:crowd','static:blocks','ludo?room=123456','ludo?play=room','baloot?play=room','monopoly?play=room','domino?play=room','serpent?play=room','online?play=room','cover','monopoly?play=menu','domino?play=menu','snakes?ref=mobile','ludo?v=20','bridge','zahra','dice?play=menu','ludo?level=3');
try{
 await Promise.all([1,2].map(async()=>{while(queue.length)await entry(queue.shift());}));
 assert.deepEqual(errors,[]);
}finally{await browser.close();await runtime.dispose();}
