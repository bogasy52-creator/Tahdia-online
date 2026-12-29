import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Career } from '../src/career/core.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const sold = Career.CATALOG.filter((i) => i.price > 0 && !i.source);
const of = (id) => Career.CATALOG.find((i) => i.id === id);

test('33.59.0 الأسعار: everyday pieces cost play, the ladder climbs by rarity, royal pieces stay on top', () => {
  const premium = (i) => i.type === 'entry' || (i.basePrice ?? i.price) >= 9000 || ['emote-wrath', 'emote-mate', 'emote-throne'].includes(i.id);
  for (const i of sold) assert.ok(i.price >= 200, i.id + ' costs at least 200');
  const band = { common: [200, 600], rare: [700, 2000], epic: [2200, 4000], legendary: [4500, 8000] };
  for (const i of sold.filter((i) => i.type !== 'frame' && !premium(i))) {
    const [lo, hi] = band[i.rarity || i.tier];
    assert.ok(i.price >= lo && i.price <= hi, i.id + ' ' + i.price + ' in ' + lo + '–' + hi);
  }
  const frames = (tier) => sold.filter((i) => i.type === 'frame' && (i.tier || i.rarity) === tier).map((i) => i.price);
  assert.ok(Math.max(...frames('rare')) < Math.min(...frames('epic')) && Math.max(...frames('epic')) < Math.min(...frames('legendary')), 'frames climb by tier');
  const normalTop = Math.max(...sold.filter((i) => !premium(i)).map((i) => i.price));
  for (const i of sold.filter((i) => i.type === 'entry')) assert.ok(i.price > normalTop, i.id + ' stays above every ordinary piece');
  assert.equal(of('entry-steed').price, 20000);
  assert.equal(of('frame-astral').price, 32000);
});

test('33.59.0 rarity labels and the daily offer calendar do not move with the prices', () => {
  assert.equal(of('title-fazaa').rarity, 'common');
  assert.equal(of('character-samurai').rarity, 'legendary');
  assert.equal(of('emote-cool').basePrice, 160);
  assert.equal(Career.reactionOf('emote-cool').price, of('emote-cool').price, 'reaction lookups see the new price');
  assert.equal(Career.REACTIONS.find((i) => i.id === 'emote-cool').price, of('emote-cool').price);
  const offer = Career.dailyOffer(Date.parse('2026-12-23T09:00:00Z'));
  assert.equal(offer.price, Math.floor(of(offer.id).price * 0.8));
  const shop = read('public/assets/js/shop-v31.js');
  assert.ok(shop.includes('const p=item.basePrice??item.price;return p>=9000'), 'shop rarity badges stay as they were');
  assert.ok(read('public/assets/js/reactions-v31.js').includes('const p=it.basePrice??it.price;'));
});

test('33.59.0 هدفي: a player can save up for one piece and watch the bar fill', () => {
  const shop = read('public/assets/js/shop-v31.js');
  assert.ok(shop.includes("const goalKey=()=>'atelier30:goal:'+key();"), 'one goal per account on this device');
  assert.ok(shop.includes('renderHero(p);renderGoal(p);'), 'the bar follows every balance change');
  assert.ok(shop.includes("goal.textContent=aimed?'هدفك 🎯 · إلغاء':'حطه هدفي 🎯'"));
  assert.ok(shop.includes("if(goalId()&&(!item||p.owned.includes(item.id)||locked(item)))setGoal('');"), 'a bought goal clears itself');
  assert.ok(read('public/assets/css/shop-v33-55.css').includes('.sx-goal.ready'));
  assert.ok(['33.59.4','33.59.5', '33.59.6', '33.59.7', '33.59.8', '33.59.9', '33.59.10', '33.59.11', '33.59.12', '33.59.13', '33.59.14', '33.59.15', '33.59.16', '33.59.17', '33.59.18', '33.59.20', '33.59.21', '33.59.22', '33.59.23', '33.59.27', '33.59.28', '33.59.29', '33.59.30', '33.59.31', '33.59.32', '33.59.33', '33.59.34', '33.59.35', '33.59.36', '33.59.37', '33.59.38', '33.59.39', '33.59.40','33.59.41'].includes(JSON.parse(read('package.json')).version));
});
