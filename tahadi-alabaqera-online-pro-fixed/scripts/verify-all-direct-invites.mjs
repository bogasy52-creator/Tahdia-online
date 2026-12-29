// Isolated local accounts only. Exercise the lobby, real private room, friend inbox,
// join validation and destination together. No external push subscriptions are used.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createRuntime} from './local-runtime-v26.mjs';

const routes = process.argv.slice(2);
if (!routes.length) routes.push(...'baloot billiards carrom cipher dice domino hockey jackaroo jewels logic ludo memory monopoly party paths-online pegs picture puzzle quiz reaction serpent snakes sudoku tanks ten tower uno wordbomb'.split(' '));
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
    p.setDefaultTimeout(22000);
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
    const steps = {memory:['.lb-invite-open'],logic:['.lb-invite-open'],puzzle:['.lb-invite-open'],party:['#rmTwentyTab','#create','#invite'],tower:['#twOnlineBtn','#twCreate','#twRoomFriend'],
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
    const room = route!=='journey';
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
      const ready = {memory:'#room[data-phase=lobby]',logic:'#room[data-phase=lobby]',puzzle:'#room[data-phase=lobby]',cipher:'#chLobby',reaction:'#chLobby',wordbomb:'#chLobby',focus:'#chLobby',
        'paths-online':'#pathRoom',sudoku:'#soRoom',picture:'#room',tanks:'#tkLobby',online:'#room'}[route];
      if (ready) await guest.locator(ready).waitFor();
      if(['memory','logic','puzzle'].includes(route)) {
        assert.equal(destination.pathname,'/party');
        assert.equal(await host.locator('#roomCode').textContent(),data.roomCode);
        assert.equal(await guest.locator('#roomCode').textContent(),data.roomCode);
      }
    }
    if(process.env.TAHDIA_AUDIT_ROOMS){
      const close=host.locator('#bsInviteFriendsModal.open .bs-icon-btn');
      if(await close.isVisible())await close.tap();
      for(const [w,h] of [[320,568],[568,320],[390,844]])for(const [who,p] of [['host',host],['guest',guest]]){
        await p.setViewportSize({width:w,height:h});await p.waitForTimeout(400);
        const report=await p.evaluate(()=>{
          const root=document.documentElement,visible=n=>{const b=n.getBoundingClientRect(),c=getComputedStyle(n);return b.width&&b.height&&!n.closest('[hidden],.hidden,[inert],dialog:not([open]),details:not([open]),[aria-hidden=true]')&&c.visibility!=='hidden'&&c.opacity!=='0'&&c.pointerEvents!=='none';};
          const candidates=[...document.querySelectorAll('.gm33-lobby,#chLobby,#tsLobby,#hkRoom,#tkLobby,#soRoom,#pathRoom,#room,#arenaLobby,#twRoomBox')].filter(visible);
          const scope=candidates[0]||document.querySelector('main')||document.body;
          const outside=[],blocked=[];let minButton=Infinity;for(const n of scope.querySelectorAll('button,input,select,a')){
            if(!visible(n))continue;const b=n.getBoundingClientRect();
            if(b.top<-2||b.left<-2||b.right>innerWidth+2||b.bottom>innerHeight+2)outside.push(n.id||n.className);
            if(!n.disabled){const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);if(hit&&!n.contains(hit)&&!hit.contains(n))blocked.push((n.id||n.className)+' by '+(hit.id||hit.className||hit.tagName));minButton=Math.min(minButton,b.height)}
          }
          return {root:scope.id||scope.className,docOverflow:root.scrollHeight-innerHeight,scopeOverflow:scope.scrollHeight-scope.clientHeight,offset:scrollY,outside,blocked,minButton:Number.isFinite(minButton)?Math.round(minButton):null,scale:scope.style.getPropertyValue('--lb-room-fit-scale')};
        });
        console.log('LAYOUT',route,who,w,h,JSON.stringify(report));if(process.env.TAHDIA_AUDIT_SHOTS&&(report.blocked.length||report.outside.length||Number(report.scale||1)<0.85))await p.screenshot({path:'/tmp/v40-'+route+'-'+who+'-'+w+'.png'});if(process.env.TAHDIA_STRICT_ROOMS){assert.ok(report.docOverflow<=2&&report.scopeOverflow<=2&&Math.abs(report.offset)<=1,route+' room scroll '+JSON.stringify(report));assert.deepEqual(report.outside,[],route+' controls outside');assert.deepEqual(report.blocked,[],route+' controls blocked');}
      }
    }
    if(['memory','logic','puzzle'].includes(route)){
      const close=host.locator('#bsInviteFriendsModal.open .bs-icon-btn');if(await close.isVisible())await close.tap();
      await host.locator('#ready').tap();await guest.locator('#ready').tap();
      await host.locator('#start:enabled').tap();
      await Promise.all([host.locator('#room[data-phase=playing]').waitFor(),guest.locator('#room[data-phase=playing]').waitFor()]);
      await host.frameLocator('iframe.party-game-frame').locator('body').waitFor();console.log('START PASS',route);
    }
    if(process.env.TAHDIA_AUDIT_START&&['billiards','carrom','jewels','ludo','domino','monopoly','sudoku','tanks','picture','paths-online'].includes(route)){
      await host.setViewportSize({width:320,height:568});await guest.setViewportSize({width:320,height:568});
      const close=host.locator('#bsInviteFriendsModal.open .bs-icon-btn');if(await close.isVisible())await close.tap();
      const readySelector={tanks:'#tkReady',picture:'#ready'}[route];
      if(readySelector)for(const p of [host,guest]){const b=p.locator(readySelector);if(await b.isVisible()&&await b.isEnabled())await b.tap();}
      const start=host.locator({sudoku:'#soStart',tanks:'#tkStartRoom',picture:'#start','paths-online':'#pathStart'}[route]||'.gm33-start').first();
      await start.waitFor({state:'visible'});await host.waitForFunction(sel=>{const n=document.querySelector(sel);return n&&!n.disabled}, {sudoku:'#soStart',tanks:'#tkStartRoom',picture:'#start','paths-online':'#pathStart'}[route]||'.gm33-start');
      await start.tap();
      for(const p of [host,guest])await p.waitForFunction(()=>!document.body.classList.contains('lb-room-fit-active'),{},{timeout:30000});
      const match={billiards:'#biTable',carrom:'#carromBoard',jewels:'#jwBoard',ludo:'#roll',domino:'#dmDraw,#dmPass,.dm-hand-tile',monopoly:'#mpPrimary',sudoku:'#soBoard',tanks:'#tkCanvas',picture:'#board','paths-online':'#pathCanvas'}[route];
      for(const p of [host,guest])await p.locator(match).filter({visible:true}).first().waitFor({timeout:30000});
      console.log('START PASS',route);
    }
    console.log('PASS',route,width,height);
  } finally {
    await Promise.all(pages.map(p=>p.close()));
    await rt.dispose();
  }
}
try {
  const failures=[];for (const route of routes) {try {await check(route,Number(process.env.VIEW_WIDTH)||360,Number(process.env.VIEW_HEIGHT)||740);}catch(e){failures.push([route,e.message.slice(0,700)]);console.error('FAIL',route,e.message.slice(0,260));}}console.log('RESULT',JSON.stringify({passed:routes.length-failures.length,total:routes.length,failures}));if(failures.length)process.exitCode=1;
} finally {await browser.close();}
