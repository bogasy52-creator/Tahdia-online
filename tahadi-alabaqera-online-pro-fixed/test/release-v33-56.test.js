import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.56.0 الترحيب: a new player sees it once, never on a link to a room, and it fits a short phone', () => {
  const js = read('public/assets/js/welcome-v33-56.js'), css = read('public/assets/css/welcome-v33-56.css');
  assert.ok(js.includes("localStorage.getItem(SEEN) || localStorage.getItem('busraj-career-v6') || localStorage.getItem('bs_social_session')"), 'only a device that never played');
  assert.ok(js.includes("q.delete('app');") && js.includes("location.pathname !== '/' || [...q.keys()].length || location.hash"), 'the Play app start counts, an invite link does not');
  assert.ok(js.includes("localStorage.setItem(SEEN, String(Date.now()))"));
  for (const game of ['/baloot', '/monopoly', '/ludo', '/billiards']) assert.ok(js.includes(`['${game}',`), game + ' to start with');
  assert.match(css, /@media \(max-height:700px\)\{/);
  assert.ok(read('public/index.html').includes('<script src="/assets/js/welcome-v33-56.js'));
  const bundles = JSON.parse(read('scripts/style-bundles.json'));
  assert.ok(bundles['index.html'].includes('assets/css/welcome-v33-56.css'));
});

test('33.56.0 الإيموجيات: the decisive replies move like the faces, a played one keeps its own show', () => {
  const js = read('public/assets/js/reactions-v31.js'), css = read('public/assets/css/reaction-seals.css');
  assert.ok(js.includes("n.style.setProperty('--rxd',((it.seal*0.91)%3.1).toFixed(2)+'s');liveFace(n);"));
  for (let seal = 1; seal <= 9; seal++) assert.ok(css.includes(`.seal-art.rx-alive.seal-${seal}:not(.seal-play)`), 'reply ' + seal + ' moves');
  assert.ok(css.includes('@keyframes sealidle-blink') && css.includes('@keyframes sealidle-turn{0%,38%{transform:rotate(0)}50%,88%{transform:rotate(180deg)}100%{transform:rotate(360deg)}}'), 'the eye blinks, the hourglass turns over and back without a jump');
  assert.ok(js.includes('reaction-seals.css?v=33.59.7-banter'));
});

test('33.56.0 الأجهزة الضعيفة: tanks lighten by themselves, tread marks in one fill, monopoly measures a square once', () => {
  const main = read('public/assets/js/tanks/main.js'), scene = read('public/assets/js/tanks/scene.js');
  assert.ok(main.includes('autoLighten(dt);'));
  assert.match(main, /if\(autoLight\.ema>26&&chosen===null\)\{light=true;/, 'only when slow, and never against the player\'s own choice');
  assert.ok(scene.includes("if(tracks.length){c.fillStyle='#bfd0bb12';c.beginPath();for(const t of tracks)treads(c,t);c.fill();}"));
  assert.ok(scene.includes('edges=!light;') && scene.includes("edges?'#ffffff15':null"));
  assert.ok(/main\.js\?v=33\.59\.41-showroom/.test(read('public/assets/js/tanks/boot.js')));
  assert.ok(main.includes("from './render.js?v=33.59.41-showroom'") && read('public/assets/js/tanks/render.js').includes("from './scene.js?v=33.59.41-showroom'"));
  const mono = read('public/assets/js/monopoly-v33-22.js');
  assert.ok(mono.includes('if (!boxMemo) { boxMemo = new Map(); queueMicrotask(() => { boxMemo = null; }); }'));
});

test('33.56.0 البطولات: leaving a match on purpose gives it away (after a confirm); your match sits at the top', () => {
  const index = read('src/index.js');
  assert.ok(/if\(this\.room\.tournament&&this\.room\.status==='playing'&&this\.room\.state&&this\.room\.order\?\.length===2&&\['billiards','zahra'[^\]]*\]\.includes\(this\.room\.game\)\)\{const seat=this\.playerIndex\(player\.id\);/.test(index));
  assert.ok(index.includes("this.room.forfeit={by:seat,at:Date.now()};this.room.version++;this.finishGame();"));
  const table = read('public/assets/js/board-table-v33.js');
  assert.ok(table.includes("if(room?.tournament&&room.status==='playing'&&!window.confirm('لو طلعت الحين تخسر مواجهة البطولة. متأكد تطلع؟'))return;"));
  assert.ok(table.includes("window.addEventListener('pagehide',()=>{client?.suspendTransport();});"), 'a reload or a closed tab suspends transport rather than leaving');
  assert.match(read('public/assets/js/board-online.js'), /suspendTransport\(\)\{this\.suspended=true;clearTimeout\(this\.reconnectTimer\);this\.reconnectTimer=null;this\.stopTransport\(\);\}/);
  const cup = read('public/assets/js/tournament.js');
  assert.ok(cup.includes("$('cupInvite').hidden=$('cupCopy').hidden=data.status!=='lobby';"));
  assert.ok(cup.includes("go=node('a','bs-btn primary cup-my-match','ادخل مواجهتك ⚔️')"));
  assert.ok(['33.56.0', '33.57.0', '33.58.0', '33.59.0', '33.59.2', '33.59.3', '33.59.4', '33.59.5', '33.59.6', '33.59.7', '33.59.8', '33.59.9', '33.59.10', '33.59.11', '33.59.12', '33.59.13', '33.59.14', '33.59.15', '33.59.16', '33.59.17', '33.59.18', '33.59.20', '33.59.21', '33.59.22', '33.59.23', '33.59.27', '33.59.28', '33.59.29', '33.59.30', '33.59.37', '33.59.38', '33.59.39', '33.59.40','33.59.41'].includes(JSON.parse(read('package.json')).version));
});
