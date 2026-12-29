import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('memory, logic and puzzle use real two-player server rooms, not generic game links',()=>{
 const lb=read('public/assets/js/instant-play-v33-12.js'),party=read('public/assets/js/party-v29.js');
 assert.match(lb,/PARTY_DIRECT_GAMES = new Set\(\['memory','logic','puzzle'\]\)/);
 assert.match(lb,/if \(PARTY_DIRECT_GAMES.has\(key\)\) return openPartyInvite\(chosen\)/);
 assert.match(lb,/sessionStorage.setItem\('bs-direct-party-invite'/);
 assert.match(party,/sessionStorage.removeItem\('bs-direct-party-invite'\)/);
 assert.match(party,/!params.has\('room'\)&&intent/);
 assert.match(party,/directInviteRoom===code&&host\(\)&&state\?\.status==='lobby'/);
});
test('native waiting room fit is removed on match start; room DOM and engine remain untouched',()=>{
 const lb=read('public/assets/js/instant-play-v33-12.js');
 assert.match(lb,/function roomFitTarget\(\)\{\s*if\(playing\(\)\)return null/);
 assert.match(lb,/fittedRoom.classList.remove\('lb-room-fit-stage'\)/);
 assert.match(lb,/fitObserver\?\.disconnect\(\)/);
 assert.match(lb,/skip.click\(\)/);
 assert.match(read('public/assets/css/lobby-v34.css'),/body.lb-room-fit-active #bsGameCommand\{display:none!important\}/);
});
test('picture studio stays available in a dialog and room exit remains an action',()=>{
 const html=read('public/picture.html'),js=read('public/assets/js/picture-ui.js');
 assert.match(html,/id="pictureAiOpen"/);
 assert.match(html,/id="pictureAiDialog"/);assert.match(html,/id="generate"/);
 assert.match(html,/id="pictureRoomLeave"/);assert.match(js,/pictureRoomLeave.*leave\(\)/);
});

test('waiting-room styles release immediately on the first game-running paint',()=>{
 const lb=read('public/assets/js/instant-play-v33-12.js'),css=read('public/assets/css/lobby-v34.css');
 assert.match(lb,/if\(fittedRoom&&playing\(\)\)syncRoomFit\(\)/);
 assert.ok(css.includes('body.lb-room-fit-active:not(.game-running) .lb-room-fit-parent>:not('));
});

test('quiz uses unscaled minimum 44px controls and releases fit when the nested panel hides',()=>{
 const css=read('public/assets/css/lobby-v34.css'),lb=read('public/assets/js/instant-play-v33-12.js');
 assert.ok(css.includes('#room.lb-room-fit-stage:has(#lobby:not(.hidden):not([hidden]))'));
 assert.ok(css.includes('transform:translateX(-50%)!important'));
 assert.ok(css.includes('min-height:44px!important;line-height:1.2'));
 assert.ok(lb.includes('fitStateObserver.observe(inner'));
 assert.ok(lb.includes("fitStateObserver?.disconnect()"));
});
