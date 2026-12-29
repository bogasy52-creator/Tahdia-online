// Isolated local accounts only. Exercise the lobby, real private room, friend inbox,
// join validation and destination together. No external push subscriptions are used.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createRuntime} from './local-runtime-v26.mjs';

const routes = process.argv.slice(2);
if (!routes.length) routes.push('cipher','paths-online','tanks','sudoku','online','memory');
const browser = await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox']});
async function check(route, width, height) {
  // Isolate fixtures from the per-IP rate limits used by the public service.
  const rt = await createRuntime();
  const base = rt.url;
  const pages = [];
  async function api(path, token, body) {
    const response = await fetch(base+'api/social/'+path, {method:'POST',
      headers:{'content-type':'application/json',...(token ? {authorization:'Bearer '+token} : {})},
      body:JSON.stringify(body)});
    assert.ok(response.ok, path+' '+response.status);
    return response.json();
  }
  async function player(n) {
    const auth = await api('signup',null,{username:'launch_check_'+n,password:'only-local_338810',displayName:'لاعب '+n});
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block',locale:'ar-SA'});
    pages.push(p);
    p.setDefaultTimeout(14000);
    await p.addInitScript(t=>localStorage.setItem('bs_social_session',t),auth.token);
    return {...auth, p};
  }
  try {
    const a=await player(1), b=await player(2);
    await api('friends/request',a.token,{username:b.profile.username});
    await api('friends/respond',b.token,{username:a.profile.username,accept:true});
    const host=a.p, guest=b.p;
    if (['tanks','hockey'].includes(route)) {
      await host.route('**/'+route+'/main.js*',async request=>{
        await new Promise(resolve=>setTimeout(resolve,850));
        await request.continue();
      });
    }
    await guest.goto(base+'cipher');
    await guest.waitForFunction(()=>!!window.BS_SOCIAL?.profile()?.username);
    await host.goto(base+route);
    const steps = {party:['#rmTwentyTab','#create','#invite'],tower:['#twOnlineBtn','#twCreate','#twRoomFriend'],
      tournament:['#cupCreate button[type=submit]','#cupInvite'],journey:['.bs-command-invite']}[route];
    for (const step of steps || ['.lb-invite-open','.lb-invite .is-friends']) await host.locator(step).first().tap();
    const [sent] = await Promise.all([
      host.waitForResponse(r=>r.url().endsWith('/api/social/invites') && r.request().method()==='POST'),
      host.locator('#bsInviteFriendsModal.open .bs-social-picker-row button').first().tap(),
    ]);
    assert.equal(sent.status(),200);
    const data = sent.request().postDataJSON();
    assert.equal(data.username,b.profile.username);
    const join = guest.locator('#bsSocialInvite a');
    const href = await join.getAttribute('href');
    const destination = new URL(href,base);
    assert.equal(destination.origin,new URL(base).origin);
    const room = !['logic','puzzle','memory','journey'].includes(route);
    if (room) {
      assert.match(data.roomCode,/^\d{6}$/);
      assert.equal(destination.searchParams.get('room'),data.roomCode);
    }
    await join.tap();
    await guest.waitForURL(u => u.pathname.replace(/\.html$/,'')===destination.pathname &&
      (!room || u.searchParams.get('room')===data.roomCode));
    await guest.waitForLoadState('domcontentloaded');
    if (room) {
      if (route === 'jewels') {
        // A friend explicitly confirms their two tools before the room can join.
        await guest.locator('.jw-tool-dialog[open] .jw-tool-confirm').tap();
        await guest.locator('.jw-tool-dialog').waitFor({state:'detached'});
      }
      await guest.locator('.lb-connect').waitFor({state:'detached'});
      assert.equal(await guest.locator('.ip-sheet').count(),0);
      const ready = {cipher:'#chLobby',reaction:'#chLobby',wordbomb:'#chLobby',focus:'#chLobby',
        'paths-online':'#pathRoom',sudoku:'#soRoom',picture:'#room',tanks:'#tkLobby',online:'#room'}[route];
      if (ready) await guest.locator(ready).waitFor();
    }
    console.log('PASS',route,width,height);
  } finally {
    await Promise.all(pages.map(p=>p.close()));
    await rt.dispose();
  }
}
try {
  for (const route of routes) await check(route,Number(process.env.VIEW_WIDTH)||360,Number(process.env.VIEW_HEIGHT)||740);
} finally {await browser.close();}
