import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Jewels uses the same original lobby as other games, keeps its cover and loadout',()=>{
 const src=read('public/assets/js/instant-play-v33-12.js');
 assert.doesNotMatch(src,/box\.classList\.add\('jw-original'\)|restoreJewels|panel\.append\(heading,methods\)/);
 assert.match(src,/if\(key==='jewels'\)root\.BS_JEWELS_LOADOUT\?\.mount\?\.\(mainPanel\)/);
 assert.match(src,/box\.append\(card, close\)/);
 assert.match(read('public/jewels.html'),/home-v34\/jewels\.webp/);
 const css=read('public/assets/css/jewels-original.css');
 assert.match(css,/gm33-lobby \.gm33-code\{[\s\S]*?background:#160b36!important/);
 assert.match(css,/\.gm33-player-name b[\s\S]*?color:#f5eaff!important/);
});
test('all game invite sheets share the short landscape layout; audit cannot scroll clipped controls into view',()=>{
 const css=read('public/assets/css/lobby-v34.css');
 assert.match(css,/orientation:landscape\) and \(max-height:500px\)[\s\S]*?lb-invite-grid\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 const audit=read('scripts/verify-phone-screen.mjs');
 assert.doesNotMatch(audit,/jw-original|scrollIntoView/);
 assert.match(audit,/lobby\.scrollHeight>lobby\.clientHeight/);
});
test('party mobile room entry keeps all games selectable and playlist editing reachable',()=>{
 const html=read('public/party.html'),js=read('public/assets/js/party-v29.js'),css=read('public/assets/css/rooms-v33-13.css');
 assert.match(html,/id="quickGameSelect"/);assert.match(html,/id="entryEdit"/);
 assert.match(js,/compact\.innerHTML=[\s\S]*?quickGames\(\)\.map/);
 assert.match(js,/e\.target\.id==='quickGameSelect'[\s\S]*?quickPick=quickGame\(e\.target\.value\)/);
 assert.match(css,/\.rm-compact-game\{display:flex/);assert.match(css,/#entry #quickGames\{display:none!important/);
 assert.match(css,/#entry #entryEdit\{min-height:37px/);
});
test('tower short landscape features no longer require a scroll gesture',()=>{
 const css=read('public/assets/css/tower-v33-18.css'),audit=read('scripts/verify-tower-lobby-viewport.mjs');
 assert.match(css,/max-height:360px\)[\s\S]*?\.tw-lobby-foot\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(audit,/geometry\.lobbyScroll<=2/);
 assert.doesNotMatch(audit,/scrollTo\(0,lobby\.scrollHeight\)/);
});
