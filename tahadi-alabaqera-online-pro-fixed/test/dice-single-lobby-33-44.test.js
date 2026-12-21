import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('dice single lobby: one real menu, tabs keep original room callbacks and no fake countdown',()=>{
 const html=read('public/dice.html'),js=read('public/assets/js/instant-play-v33-12.js'),gm=read('public/assets/js/game-menu-v33.js'),css=read('public/assets/css/theme-v34.css');
 assert.equal((html.match(/id="gameMenu"/g)||[]).length,1);
 assert.equal((html.match(/id="setup"/g)||[]).length,1);
 assert.ok(html.includes('dice-one-lobby'));
 assert.ok(html.includes('/assets/brand/home-v34/dice.webp'));
 assert.ok(!js.includes("key !== 'dice' && !own"), '33.46.0: dice opens in the one lobby');
 assert.ok(js.includes("if (key === 'dice' || !nativeCovers"));
 assert.ok(js.includes("const collection = el('section', 'lb-dice-collection')"), 'its dice collection is in the one lobby');
 for(const part of ['quickPanel.append(quick)','onlinePanel.append','quickPanel.hidden=online','onlinePanel.hidden=!online','setDiceTab(initial','setDiceTab(\'online\')','humanSelect.value=value','options.onQuick?.','options.onCreate?.','options.onJoin?.'])assert.ok(gm.includes(part),part);
 assert.ok(css.includes('.dice-lobby-panel[hidden]'));
 assert.ok(html.includes('game-menu-v33.js?v='+JSON.parse(read('package.json')).version+'-lobby4'));
 assert.ok(html.includes('board-table-v33.js?v='+JSON.parse(read('package.json')).version+'-lobby4'));
});
