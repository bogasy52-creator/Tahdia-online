// Actual two-account Party room UI; local disposable Workerd only.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
const rt=await createRuntime(),engine=process.env.TAHDIA_TEST_WEBKIT==='1'?'WebKit':'Chromium';
const browser=await (engine==='WebKit'?webkit:chromium).launch(engine==='WebKit'?{}:{executablePath:process.env.BROWSER_BINARY||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
const messages=[],results=[];let host;
async function api(path,body,token){const response=await rt.mf.dispatchFetch(new URL(path,rt.url),{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});assert.ok(response.ok,await response.clone().text());return response.json();}
async function account(username){return(await api('/api/social/signup',{username,displayName:username,password:'Local-testing-2026-empty'})).token;}
async function page(token){const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ar-SA',serviceWorkers:'block'});await c.addInitScript(t=>localStorage.setItem('bs_social_session',t),token);const p=await c.newPage();p.on('pageerror',e=>messages.push(e.message));p.on('crash',()=>messages.push('page crashed'));p.on('response',r=>{if(r.status()>=500)messages.push('HTTP '+r.status()+' '+new URL(r.url()).pathname)});p.on('dialog',d=>d.accept());return p;}
async function layout(p,stage){for(const [width,height] of [[320,568],[568,320],[390,844]]){await p.setViewportSize({width,height});await p.waitForTimeout(180);const result=await p.evaluate(()=>({overflow:document.documentElement.scrollHeight-innerHeight,controls:[...document.querySelectorAll('#entry button,#entry select,#entry input,#room button')].filter(n=>n.getBoundingClientRect().width&&!n.closest('[hidden],dialog:not([open]),details:not([open])')).map(n=>{const r=n.getBoundingClientRect();return [n.id||n.className,r.top,r.bottom] }).filter(x=>x[1]<-2||x[2]>innerHeight+2)}));console.log('LAYOUT',stage,width,height,JSON.stringify(result));if(process.env.TAHDIA_PARTY_SHOTS){await p.screenshot({path:'/tmp/party-'+stage+'-'+width+'.png'});console.log('RECTS',stage,width,await p.evaluate(()=>[...document.querySelectorAll('.party-header,.party-room-heading,#competeBox,.party-session-bar,.party-main-layout,.party-stage,#gameStage,.party-room-actions,.party-roster,.party-footer,.party-game-frame')].filter(n=>n.getBoundingClientRect().width).map(n=>{const r=n.getBoundingClientRect();return [n.id||n.className,r.top,r.bottom,r.height]})));}{assert.ok(result.overflow<=2,stage+' page overflow '+result.overflow);assert.deepEqual(result.controls,[],stage+' controls outside');}}}
try{
 const a=await account('partyqaalice'),b=await account('partyqabob');
 await api('/api/social/friends/request',{username:'partyqabob'},a);await api('/api/social/friends/respond',{username:'partyqaalice',accept:true},b);
 host=await page(a);const guest=await page(b);
 await Promise.all([host.goto(new URL('/party?game=memory',rt.url).href),guest.goto(new URL('/',rt.url).href)]);
 await layout(host,'quick');await host.locator('#quickGameSelect').selectOption('jewels');assert.equal(await host.locator('[data-quick-create]').getAttribute('data-quick-create'),'jewels');await host.locator('#quickGameSelect').selectOption('memory');await host.locator('#rmTwentyTab').tap();await layout(host,'twenty');await host.locator('#capacity').selectOption('2');await host.locator('#create').tap();
 await host.locator('#room[data-phase=lobby]').waitFor({state:'visible',timeout:15000});
 const code=await host.locator('#roomCode').textContent();assert.match(code,/^\d{6}$/);results.push('Created actual room using Twenty tab');
 await host.locator('#invite').tap();await host.locator('#bsInviteFriendsModal.open .bs-social-picker-row').filter({hasText:'partyqabob'}).locator('button').tap();
 await host.getByText('أُرسلت ✓',{exact:true}).waitFor({timeout:15000});results.push('Actual signed friend invitation sent');
 await guest.locator('#bsSocialInvite a').first().waitFor({state:'visible',timeout:15000});await guest.locator('#bsSocialInvite a').first().tap();
 await guest.locator('#room[data-phase=lobby]').waitFor({state:'visible',timeout:15000});assert.equal(await guest.locator('#roomCode').textContent(),code);results.push('Recipient popup joined same room');
 await host.getByRole('button',{name:'إغلاق دعوة الأصدقاء'}).tap();await layout(host,'room');
 await host.locator('#ready').tap();await guest.locator('#ready').tap();await host.locator('#start:enabled').waitFor({state:'visible',timeout:10000});await host.locator('#start').tap();
 await Promise.all([host.locator('#room[data-phase=playing]').waitFor({state:'visible',timeout:20000}),guest.locator('#room[data-phase=playing]').waitFor({state:'visible',timeout:20000})]);results.push('Both players started actual first round');await layout(host,'match');
 const action=host.frameLocator('iframe.party-game-frame').locator('#arena button:enabled').filter({visible:true}).first();await action.waitFor({state:'visible',timeout:25000});const label=await action.textContent();await action.tap();results.push('Real first-round input tap: '+label);
 assert.deepEqual(messages,[]);console.log(JSON.stringify({engine,results,messages,pass:true}));
}catch(e){let diagnostic=await host?.locator('#gameStage').evaluate(n=>({text:n.innerText.slice(0,1000),html:n.innerHTML.slice(0,1000),phase:document.getElementById('room').dataset.phase})).catch(()=>null);console.log(JSON.stringify({engine,results,messages,error:e.message,diagnostic,pass:false}));process.exitCode=1;}
finally{await browser.close();await rt.dispose();}
