import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.57.0 البطولات: every cup game can be made, a no-show loses after five minutes, leaving gives the match away', () => {
  const index = read('src/index.js');
  assert.ok(index.includes("import") && index.includes('CUP_GAMES'));
  assert.ok(index.includes('!CUP_GAMES.includes(body?.game)'), 'the cup API accepts every cup game, not a short list');
  assert.ok(index.includes('Number(env?.CUP_NO_SHOW_MS)||300000'), 'five minutes by default');
  assert.ok(index.includes('cupNoShowWinner(this.room,') && index.includes('noShow=true') && read('src/competition/cup-presence.js').includes('room.cupWaitFrom = now'));
  assert.ok(index.includes("['billiards','zahra','monopoly','snakes','dice','pegs']"), 'leaving on purpose forfeits in every table game');
  assert.ok(index.includes('r.forfeitWinner||'), 'the cup hears who won by forfeit or no-show');
  const table = read('public/assets/js/board-table-v33.js');
  assert.ok(table.includes('خصمك ما حضر، تأهلت للدور الجاي'));
  assert.ok(table.includes('function cupButtons') && table.includes('ارجع للبطولة 🏆'), 'a finished cup match leads back to the cup, never to a rematch');
  assert.ok(read('public/tournament.html').includes('ما حضر خصمك خلال 5 دقايق'));
  const tanks = read('src/tanks/tanks-room.js');
  assert.ok(tanks.includes('Number(env?.CUP_NO_SHOW_MS)||300000') && tanks.includes('cupNoShowWinner(this.r,') && tanks.includes('this.r.noShowWinner=winner'), 'tanks cups have the same five-minute rule');
  assert.ok(tanks.includes("r.noShowWinner||r.result?.winnerUsername"));
  assert.ok(read('public/assets/js/tanks/main.js').includes('if(n.noShow&&n.tournament&&!cupLeft)'));
  assert.ok(read('public/assets/js/tanks/boot.js').includes('main.js?v=33.59.41-showroom'));
});

test('33.57.0 الفوز: every table game wins with a shower once per match, monopoly keeps its own', () => {
  const fx = read('public/assets/js/win-fx-v33-57.js');
  assert.ok(fx.includes('prefers-reduced-motion') && fx.includes('effects === false'), 'quiet when motion or effects are off');
  assert.ok(fx.includes('canvas.remove()') && fx.includes('layer.remove()'), 'nothing is left behind');
  assert.ok(/duration = 2800/.test(fx));
  const table = read('public/assets/js/board-table-v33.js');
  assert.ok(table.includes('function winShower') && table.includes("game==='monopoly'") && table.includes('showered.has(key)'));
  assert.ok(table.includes("import('/assets/js/win-fx-v33-57.js?v=33.57.0')"));
  assert.ok(read('public/assets/js/tanks/main.js').includes("if(won&&g.winner>=0)setTimeout(()=>{import('/assets/js/win-fx-v33-57.js?v=33.57.0')"), 'a tanks win too');
});

test('33.57.0 المتجر: collected coins fly to the wallet and the balance counts to its new value', () => {
  const shop = read('public/assets/js/shop-v31.js');
  assert.ok(shop.includes('function flyCoins') && (shop.match(/if\(ok&&from\)flyCoins\(from,/g) || []).length === 2, 'the daily gift and every mission reward');
  const career = read('public/assets/js/career-client.js');
  assert.ok(career.includes('function countCoins') && career.includes("countCoins(el,Number(profile.coins||0))"));
  assert.ok(career.includes('prefers-reduced-motion'));
  assert.ok(read('public/assets/css/shop-v33-55.css').includes('.sx-wallet.coin-up'));
});

test('33.57.0 الأجهزة الضعيفة: billiards drops its resolution only when frames are slow, monopoly tokens glide on the GPU', () => {
  const billiards = read('public/assets/js/billiards/main.js');
  assert.ok(billiards.includes('const DPR_CAP') && billiards.includes('Math.min(DPR_CAP.value, window.devicePixelRatio || 1)'));
  assert.ok(!billiards.includes('__bdpr'), 'no debug hooks');
  const mono = read('public/assets/js/monopoly-v33-22.js');
  assert.ok(/style\.transform\s*=\s*['`]translate\(/.test(mono), 'tokens move with transform, not left/top');
  assert.ok(read('public/assets/css/monopoly-v33-22.css').includes('transition:transform .15s ease-out'));
  for (const f of ['billiards/main.js', 'carrom/main.js', 'pegs/main.js', 'jewels/main.js', 'ludo/main.js', 'monopoly-v33-22.js', 'color-table-page-v33-14.js'])
    assert.ok(/board-table-v33\.js\?v=33\.59\.(?:9|12|13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30|31|32|33|34|35|36|37|38|39|40)/.test(read('public/assets/js/' + f)), f + ' loads the new table');
});

test('33.57.0 الإصدار', () => {
  assert.ok(['33.57.0', '33.58.0', '33.59.0', '33.59.2', '33.59.3', '33.59.4', '33.59.5', '33.59.6', '33.59.7', '33.59.8', '33.59.9', '33.59.10', '33.59.11', '33.59.12', '33.59.13', '33.59.14', '33.59.15', '33.59.16', '33.59.17', '33.59.18', '33.59.20','33.59.21', '33.59.22', '33.59.23', '33.59.27', '33.59.28', '33.59.29', '33.59.30', '33.59.37', '33.59.38', '33.59.39', '33.59.40','33.59.41'].includes(JSON.parse(read('package.json')).version));
});
