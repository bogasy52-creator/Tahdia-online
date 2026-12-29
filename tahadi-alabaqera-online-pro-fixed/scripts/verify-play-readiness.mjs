import {chromium} from 'playwright';
import {createRuntime} from './local-runtime-v26.mjs';
import assert from 'node:assert/strict';
const r=await createRuntime(),browser=await chromium.launch({executablePath:process.env.BROWSER_BINARY||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const error=[];
async function screen(w,h){const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:true,serviceWorkers:'block'});p.setDefaultTimeout(10500);p.on('pageerror',e=>error.push(e.message));return p}
try{
for(const [w,h] of [[320,568],[667,375]]){
const p=await screen(w,h);let calls=0;
await p.route('**/api/billing/**',route=>{calls++;return route.abort()});
await p.goto(r.url+'?app=android');
await p.goto(r.url+'shop?payment=016652ff-2101-496f-a891-a269876fedf6');await p.locator('#openServices').tap();await p.locator('#walletOpen').tap();
assert.equal(await p.evaluate(()=>window.BS_PLAY_APP&&window.BS_COIN_STORE.catalog()===null),true);
assert.equal(calls,0);
await p.goto(r.url+'social?auth=signup');await p.locator('#signupRules').waitFor();assert.equal(await p.locator('#signupRules').evaluate(x=>x.required&&!x.checked&&!x.checkValidity()),true);
await p.locator('#signupRules').tap();await p.locator('#signupForm button[type=submit]').tap();assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
console.log('PASS Play full navigation, blocked billing, signup rules accessible',w,h);await p.close();
}
async function user(username){
 const resp=await fetch(r.url+'api/social/signup',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,displayName:'تجربة',password:'FakeAccount7203!'})});
 const data=await resp.json();assert.ok(data.token);
 const p=await screen(390,844);
 await p.addInitScript(d=>{localStorage.setItem('bs_social_session',d.token);localStorage.setItem('bs_social_profile',JSON.stringify(d.profile))},data);
 await p.goto(r.url+'social');await p.waitForFunction(()=>window.BS_CHAT&&!!BS_SOCIAL.profile()?.username&&!document.querySelector('#appPanel').classList.contains('hidden'));return p;
}
const a=await user('blue_test'),b=await user('gold_test');
const open=async p=>{await p.evaluate(()=>BS_CHAT.openLounge());await p.waitForFunction(()=>document.querySelector('.ch-lounge-list')&&!document.querySelector('.ch-lounge-list')?.textContent.includes('نتصل'));};
await open(a);await open(b);
const tx=b.locator('.ch-lounge form textarea,.ch-lounge form input').first();await tx.fill('أهلًا بالتحدي');await b.locator('.ch-lounge form button').first().tap();await a.locator('.ch-more').first().tap();
await a.getByRole('button',{name:/حظر اللاعب وإخفاء/}).tap();
await a.waitForFunction(()=>!document.querySelector('.ch-lmsg'));
assert.equal(await a.evaluate(async()=> (await BS_SOCIAL.me(true)).blocks.some(b=>b.username==='gold_test')),true);
await a.reload();await a.waitForFunction(()=>window.BS_CHAT&&!!BS_SOCIAL.profile()?.username&&!document.querySelector('#appPanel').classList.contains('hidden'));await open(a);
await b.waitForTimeout(3000);await tx.fill('تجربة ثانية');await b.locator('.ch-lounge form button').first().tap();
await b.waitForFunction(()=>document.querySelectorAll('.ch-lmsg').length===2);await a.waitForTimeout(500);assert.equal(await a.locator('.ch-lmsg').count(),0);
console.log('PASS Block and hide existing and future public messages after reload');
assert.equal(await a.evaluate(async()=> (await BS_SOCIAL.loungeRecent()).messages.length),0);
const c=await user('test_viewer');
await open(c);await c.waitForFunction(()=>document.querySelectorAll('.ch-lmsg').length===2);
const del=b;
await del.goto(r.url+'delete-account');
await del.fill('#u','gold_test');await del.fill('#p','FakeAccount7203!');
await del.check('#sure');await del.locator('#del button').click();
await del.getByText('انحذف حسابك نهائيًا.').waitFor();
await c.waitForFunction(()=>document.querySelectorAll('.ch-lmsg').length===0);
assert.equal(await c.evaluate(async()=> (await BS_SOCIAL.loungeRecent()).messages.length),0);
assert.equal(await del.evaluate(()=>localStorage.getItem('bs_social_session')),null);
console.log('PASS deleted test account removed from devices and public lounge');
assert.deepEqual(error,[]);
}finally{await browser.close();await r.dispose()}
