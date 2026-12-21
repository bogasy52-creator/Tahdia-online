import assert from 'node:assert/strict';
import {createRuntime} from './local-runtime-v26.mjs';
import {chromium} from 'playwright';

const runtime=await createRuntime(),base=runtime.url;
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox','--disable-dev-shm-usage']});
 const pages=[],tokens=[];
 for(let i=0;i<3;i++){
  const username='domfix_user'+i;
  const response=await fetch(base+'api/social/signup',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,password:'fixture-only_password-3350',displayName:'لاعب '+(i+1)})});
  assert.equal(response.status,201);const {token}=await response.json();tokens.push(token);
  const ctx=await browser.newContext({viewport:{width:[390,375,320][i],height:[844,667,640][i]},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await ctx.addInitScript(token=>localStorage.setItem('bs_social_session',token),token);
  const p=await ctx.newPage();p.setDefaultTimeout(12000);pages.push(p);
 }
 const [a,b,c]=pages;
 const read=p=>p.evaluate(()=>window.BS_DOMINO?.state);
 const widths=await a.evaluate(()=>[window.innerWidth,document.documentElement.scrollWidth]);assert.equal(widths[0],widths[1]);
 await a.goto(base+'domino',{waitUntil:'domcontentloaded'});
 await a.locator('.lb-v34').first().waitFor();
 await a.locator('.lb-adjust').click();
 await a.getByRole('radio',{name:'51',exact:true}).click();
 await a.locator('.lb-prefs-done').click();
 await a.locator('.lb-invite-open').click();
 await a.locator(".lb-invite-done").click();
 await a.locator('.gm33-lobby:not([hidden])').waitFor();
 const privateCode=new URL(a.url()).searchParams.get('room');
 assert.match(privateCode,/^01\d{4}$/);
 assert.equal(await a.locator('.gm33-start').isVisible(),false);
 async function social(path,token,body){
  const response=await fetch(base+'api/social/'+path,{method:body?'POST':'GET',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:body?JSON.stringify(body):undefined});
  const payload=await response.json();assert.ok(response.ok,JSON.stringify(payload));return payload;
 }
 await social('friends/request',tokens[0],{username:'domfix_user1'});
 await social('friends/respond',tokens[1],{username:'domfix_user0',accept:true});
 const sent=await social('invites',tokens[0],{username:'domfix_user1',game:'domino',roomCode:privateCode});
 const dashboard=await social('me',tokens[1]);
 const notice=dashboard.notifications.find(n=>n.id===sent.invite.id);
 assert.equal(notice.joinPath,'/domino?room='+privateCode);
 await b.goto(new URL(notice.joinPath,base).href,{waitUntil:'domcontentloaded'});
 await b.locator('.gm33-lobby:not([hidden])').waitFor();
 await a.locator('.gm33-start').click();
 await Promise.all([a,b].map(p=>p.locator('#dmGame').waitFor()));
 const states=await Promise.all([a,b].map(read));assert.equal(states[0].target,51);
 for(const s of states){assert.equal(s.players.length,2);assert.ok(s.players.filter(p=>!p.me).every(p=>p.hand.every(x=>x===null)));}
 const opener=states[0].turn,active=states[0].players[opener].me?a:b;
 assert.equal(await active.locator('#dmHand button.can').count(),1);
 await active.locator('#dmHand button.can').first().click();
 await Promise.all([a,b].map(p=>p.waitForFunction(()=>window.BS_DOMINO?.state?.center)));
 const seat=(await read(b)).players.findIndex(p=>p.me);
 const opened=(await read(a)).center;
 await b.reload({waitUntil:'domcontentloaded'});await b.waitForFunction(()=>window.BS_DOMINO?.state?.center);
 assert.equal((await read(b)).players.findIndex(p=>p.me),seat);assert.deepEqual((await read(b)).center,opened);
 console.log('PRIVATE: actual mobile UI invite, distinct accounts, selected 51 point mode, authoritative opening, hidden opponent, same-seat reload.');
 const replyId=await b.evaluate(()=>window.BS_BOARD_ROOM.state.me.id);
 const beforeReaction=await read(a);
 await a.locator('[data-reactions-open]').tap();
 await a.locator('.rx-tab[data-tab=move]').tap();
 await a.locator('[data-reaction=move-pour-coffee]').tap();
 await b.locator('.rx-toss[data-actor=qahwa]').waitFor();
 assert.equal(await b.locator('.rx-toss').getAttribute('data-destination'),replyId);
 await b.locator('[data-reactions-open]').tap();
 await b.locator('.rx-reply-line').tap();
 await a.locator('[data-reactions-open].rx-has-reply').waitFor();
 const afterReaction=await read(a);
 for(const key of ['turn','players','center','left','right','ends','pool'])assert.deepEqual(afterReaction[key],beforeReaction[key]);
 console.log('REACTIONS: addressed coffee and reply after reconnect, unchanged hands, score and turn.');
 let turns=1;
 for(;turns<280;turns++){
  const state=await read(a);if(state.over)break;
  const actor=state.players[state.turn].me?a:b;
  const snap=await read(actor),stamp=JSON.stringify([snap.round,snap.turn,snap.passes,snap.left.length,snap.right.length,snap.pool.length,Boolean(snap.center)]);
  const legal=actor.locator('#dmHand button.can');
  if(await legal.count()){
   await legal.first().click();
   if(await actor.locator('.dm-end-target').count())await actor.locator('.dm-end-target').last().click();
  }else if(await actor.locator('#dmDraw').isVisible())await actor.locator('#dmDraw').click();
  else await actor.locator('#dmPass').click();
  await Promise.all([a,b].map(p=>p.waitForFunction(prev=>{
   const next=window.BS_DOMINO.state;
   return next.over||JSON.stringify([next.round,next.turn,next.passes,next.left.length,next.right.length,next.pool.length,Boolean(next.center)])!==prev;
  },stamp)));
 }
 const finished=await Promise.all([a,b].map(read));
 assert.ok(finished.every(s=>s.over&&s.players[s.winner].score>=51));assert.equal(finished[0].winner,finished[1].winner);
 assert.deepEqual(finished[0].players.map(p=>p.score),finished[1].players.map(p=>p.score));
 for(const p of [a,b]){assert.equal(await p.locator('#dmRanks li').count(),2);assert.equal(await p.locator('#dmLastRound').isVisible(),true);}
 console.log('RESULT: full online match, both browsers agreed on winner and all scores after '+turns+' actions.');
 await a.locator('#dmAgain').click();
 await Promise.all([a,b].map(p=>p.locator('.gm33-lobby:not([hidden])').waitFor()));
 assert.equal(new URL(a.url()).searchParams.get('room'),privateCode);
 console.log('REMATCH: host returns both players to the same private table.');

 for(const p of pages){
  await p.goto(base+'domino?play=online&auto=1&variant=block-quick&seats=3',{waitUntil:'domcontentloaded'});
  if(p!==c){await p.locator('.gm33-lobby:not([hidden])').waitFor();assert.equal(await p.locator('#dmGame').isVisible(),false);}
 }
 await Promise.all(pages.map(p=>p.locator('#dmGame').waitFor()));
 assert.equal(new Set(pages.map(p=>new URL(p.url()).searchParams.get('room'))).size,1);
 for(const p of pages){const s=await read(p);assert.equal(s.players.length,3);assert.equal(s.target,51);assert.equal(s.mode,'block');assert.equal(s.players.filter(p=>p.me).length,1);}
 console.log('PUBLIC: three real mobile browser sessions, waits for all seats, one table, correct Block 51 rules.');
}finally{await browser?.close();await runtime.dispose();}
