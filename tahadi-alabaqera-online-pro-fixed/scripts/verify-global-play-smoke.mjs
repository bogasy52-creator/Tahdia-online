// Place in scripts/. All activity on disposable local Workerd.
import {chromium,webkit} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
import {readFile,writeFile} from 'node:fs/promises';
const useWebkit=process.env.TAHDIA_TEST_WEBKIT==='1',engine=useWebkit?'WebKit':'Chromium';
const source=await readFile(new URL('../public/index.html',import.meta.url),'utf8'),visible=[...new Set([...source.matchAll(/href="\/([^"?]+)" class="home-game[^"]*"/g)].map(x=>x[1]))];
// Party is a two-account multiplayer lobby; its real UI lifecycle has a dedicated fixture.
const requested=process.argv.slice(2).length?process.argv.slice(2):visible;
const delegated=requested.filter(route=>route==='party'),routes=requested.filter(route=>route!=='party');
if(delegated.length)console.log('DELEGATED party: run scripts/verify-party-ui-smoke.mjs (not counted in this smoke).');
const sizes=[[320,568],[390,844],[667,375]],rt=await createRuntime();
const browser=await (useWebkit?webkit:chromium).launch(useWebkit?{}:{executablePath:process.env.BROWSER_BINARY||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
const results=[],url=p=>new URL(p,rt.url).href;
const plans={
 monopoly:{match:'body.mp-playing',action:'#mpPrimary:enabled'},
 ludo:{match:'body.game-running',action:'#roll:enabled,button[id^=die-]:enabled'},
 baloot:{match:'body.bl-playing #table',action:'.bl-act:enabled,button.bl-card:enabled'},
 jackaroo:{match:'body.game-running',action:'#hand .playing-card:enabled,#actions button:enabled'},
 pegs:{match:'body.pegs-running',action:'#pegsRoll:enabled',skip:'#pegsTourSkip'},
 uno:{match:'body.ch-in-match',action:'.uno-card:not(:disabled),.uno-hand button:enabled,.uno-draw:enabled,#chControls button:enabled'},
 carrom:{match:'body.carrom-running',action:'#carromBoard',canvas:true},
 billiards:{match:'body.bi-playing',action:'#biTable',canvas:true},
 dice:{match:'body.game-running',action:'#roll:enabled'},
 snakes:{match:'body.game-running',action:'#roll:enabled'},
 domino:{match:'body.dm-running',action:'.dm-hand-tile.can:enabled,#dmDraw:enabled,#dmPass:enabled'},
 ten:{match:'body.ts-running',action:'#tsPress:enabled'},
 tower:{start:'#twContinue',match:'body.tw-playing #twHud',action:'#twJump:enabled'},
 quiz:{match:'.choice:visible',action:'.choice:enabled'},
 hockey:{match:'body.hockey-running',action:'#table',canvas:true},
 cipher:{match:'body.ch-in-match',action:'#chControls button.primary:enabled'},
 wordbomb:{match:'body.ch-in-match',action:'#chBoard button:enabled,#chBoard [role=gridcell]'},
 memory:{match:'body.memory-playing',action:'#arena button:enabled'},
 reaction:{match:'body.ch-in-match',action:'#chControls button:enabled,#chBoard button:enabled'},
 sudoku:{match:'body.sudoku-playing',action:'.sudoku-cell:not(.given):enabled'},
 logic:{match:'#arena',action:'#arena button:enabled'},
 'paths-online':{match:'#pathMatch',action:'#pathCanvas',canvas:true},
 puzzle:{match:'#arena.puzzle-grid',action:'#arena button:enabled'},
 jewels:{match:'body.game-running',action:'#jwBoard',canvas:true},
 picture:{match:'body.picture-playing',action:'#board button:enabled,.picture-cell:enabled,.picture-board button:enabled,#tray button:enabled'},
 tanks:{match:'body.game-running',action:'#tkCanvas',canvas:true},
 serpent:{match:'#arenaCanvas:visible',action:'#arenaCanvas',canvas:true},
 party:{start:'#create',match:'#start:visible,#room:visible',action:'#start:enabled'}
};
const visibleFirst=(p,s)=>p.locator(s).filter({visible:true}).first();
async function state(p){return p.evaluate(()=>{
 const room=window.BS_BOARD_ROOM?.state;
 return {body:document.body.className,path:location.pathname,room:room?{status:room.status,version:room.version,pendingRoll:room.pendingRoll,turn:room.state?.turn}:null,live:[...document.querySelectorAll('[id*=score i],[id*=move i],[id*=turn i],[id*=status i],#winnerName,#arena,#chBoard,#chControls')].filter(n=>n.getBoundingClientRect().width&&!n.closest('[hidden],.hidden,dialog:not([open])')).slice(0,20).map(n=>[n.id,n.textContent.trim().slice(0,100),n.getAttribute('data-state')])};
 });}
async function rotate(p,w,h){await p.setViewportSize({width:w,height:h});await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[w,h]);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));}
async function geometry(p,target){return p.evaluate(target=>{
 const d=document.documentElement,issues=[];
 if(d.scrollWidth>innerWidth+2||Math.abs(scrollX)>1)issues.push('horizontal page overflow');
 const el=[...document.querySelectorAll(target)].find(e=>{const b=e.getBoundingClientRect();return b.width&&b.height&&!e.closest('[hidden],.hidden,[inert],dialog:not([open])')});
 if(!el)return{issues,present:false};if(el.closest('.jw-original'))el.scrollIntoView({block:'center',behavior:'instant'});const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
 if(b.x<-2||b.y<-2||b.right>innerWidth+2||b.bottom>innerHeight+2)issues.push('primary control outside '+(el.id||el.className));
 if(!el.disabled&&hit&&!el.contains(hit)&&!hit.contains(el))issues.push('primary control blocked by '+(hit.id||hit.className));
 return{issues,present:true,box:{x:b.x,y:b.y,w:b.width,h:b.height},scroll:scrollY,ancestor:[...(()=>{const a=[];for(let n=el;n&&a.length<7;n=n.parentElement)a.push(n);return a})()].map(n=>({id:n.id,cls:n.className,overflow:getComputedStyle(n).overflowY,scrollHeight:n.scrollHeight,clientHeight:n.clientHeight}))};
 },target.replaceAll(':visible',''));}
async function perform(p,plan,row){
 const act=visibleFirst(p,plan.action);
 await act.waitFor({state:'visible',timeout:13000});
 row.actionControl=await act.evaluate(n=>({id:n.id,cls:typeof n.className==='string'?n.className:'',text:n.textContent.slice(0,80)}));
 row.beforeAction=await state(p);
 if(plan.canvas){const b=await act.boundingBox();if(!b||b.width<20||b.height<20)throw Error('canvas not usable');const x=b.x+b.width*.48,y=b.y+b.height*.66;
  if(!useWebkit){const cdp=await p.context().newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+b.width*.16,y:y-b.height*.10,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
  else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+b.width*.16,y-b.height*.10,{steps:4});await p.mouse.up();}
 }else await act.tap({timeout:9000});
 await p.waitForTimeout(350);row.afterAction=await state(p);row.stateChanged=JSON.stringify(row.beforeAction)!==JSON.stringify(row.afterAction);return true;
}
async function run(route){
 const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ar-SA',serviceWorkers:'block',reducedMotion:'reduce'}),p=await c.newPage();
 const row={route,engine,lobby:false,started:false,input:false,back:false,layout:[],errors:[],network:[]};results.push(row);
 p.on('pageerror',e=>row.errors.push(String(e.message||e)));p.on('crash',()=>row.errors.push('page crashed'));p.on('response',r=>{if(r.status()>=500)row.network.push([r.status(),new URL(r.url()).pathname]);});
 try{
  const plan=plans[route];if(!plan)throw Error('missing plan');
  await p.goto(url(route),{waitUntil:'domcontentloaded'});
  const start=visibleFirst(p,plan.start||'.ip-play');await start.waitFor({state:'visible',timeout:26000});row.lobby=true;
  for(const [w,h] of sizes){await rotate(p,w,h);const q=await geometry(p,plan.start||'.ip-play');if(q.issues.length)row.layout.push({stage:'lobby',w,h,...q});}
  await rotate(p,390,844);row.directInviteButton=!!await p.locator('.lb-invite-open').count();
  await start.tap({timeout:12000});await visibleFirst(p,plan.match).waitFor({state:'visible',timeout:34000});await p.locator('.lb-connect').waitFor({state:'hidden',timeout:34000});row.started=true;
  await p.waitForTimeout(300);if(plan.skip&&await visibleFirst(p,plan.skip).count())await visibleFirst(p,plan.skip).tap();
  row.input=await perform(p,plan,row);
  for(const [w,h] of sizes){await rotate(p,w,h);const q=await geometry(p,plan.action);if(q.issues.length)row.layout.push({stage:'match',w,h,...q});}
  if(new URL(p.url()).pathname==='/'&&route!=='party')row.errors.push('unexpected route exit');
  await p.goto(url('/'),{waitUntil:'domcontentloaded'});await p.locator('a.home-game').first().waitFor({state:'attached'});row.back=true;
 }catch(e){row.failure=String(e.message||e).slice(0,500);try{row.diagnostics=await state(p);}catch{}}
 finally{row.pass=row.lobby&&row.started&&row.input&&row.back&&!row.errors.length&&!row.network.length&&!row.layout.length&&!row.failure;console.log(JSON.stringify(row));await c.close();}
}
try{for(const route of routes)await run(route);await writeFile(process.env.GLOBAL_QA_REPORT||'/tmp/global-play-'+engine+'.json',JSON.stringify({engine,routes,visible,delegated,results},null,2));console.log('SUMMARY '+engine+': '+results.filter(x=>x.pass).length+'/'+results.length+' entered, acted, returned, no fatal exceptions. Layout issues '+results.filter(x=>x.layout.length).length+'.');if(results.some(x=>!x.pass))process.exitCode=1;}finally{await browser.close();await rt.dispose();}
