import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startTable, timeoutMove, tableOver, seatIsBot, actingSeat } from '../src/games/board-tables.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);

test('online «احتكار»: the computer seats really play — buy, bid and build — and the table never stalls', () => {
  for (const seed of [3, 11, 29]) {
    const rng = seeded(seed);
    const room = { game: 'monopoly', players: { a: { id: 'a', name: 'سعد', role: 'host', connected: true } }, order: ['a'], status: 'lobby', version: 0, variant: 'quick' };
    startTable(room, { quick: true, rng });
    assert.equal(room.order.length, 4);
    const me = room.order.indexOf('a');
    room.state.players.forEach((p, i) => assert.equal(p.bot, i !== me, 'the engine knows its computer seats'));
    for (const [i, p] of room.state.players.entries()) if (i !== me) assert.ok(['easy', 'medium', 'hard'].includes(p.level) && ['tycoon', 'careful', 'dealer'].includes(p.style));
    let lastKey = '', still = 0, auctions = 0;
    for (let k = 0; k < 6000 && !tableOver(room); k++) {
      const before = room.state.phase;
      timeoutMove(room, rng); // a person out of time; a computer seat on its own clock
      if (before !== 'auction' && room.state.phase === 'auction') auctions++;
      const key = JSON.stringify([room.state.turn, room.state.phase, room.state.players.map((p) => [p.cash, p.pos]), room.state.auction]);
      still = key === lastKey ? still + 1 : 0; lastKey = key;
      assert.ok(still < 3, 'the table moved on (seat ' + actingSeat(room) + ', ' + room.state.phase + ')');
    }
    assert.ok(tableOver(room), 'the match finished');
    const bought = Object.values(room.state.owners).filter((o) => o !== me).length;
    assert.ok(bought > 0, 'the computer players bought streets');
  }
});

test('online «احتكار»: a table that started before the fix is put right on its next computer move', () => {
  const rng = seeded(5);
  const room = { game: 'monopoly', players: { a: { id: 'a', name: 'سعد', role: 'host', connected: true } }, order: ['a'], status: 'lobby', version: 0, variant: 'quick' };
  startTable(room, { quick: true, rng });
  for (const p of room.state.players) p.bot = false; // as the old servers made it
  for (let k = 0; k < 200 && !tableOver(room) && room.state.round < 3; k++) timeoutMove(room, rng);
  const me = room.order.indexOf('a');
  assert.ok(room.state.round >= 3, 'the rounds go on');
  room.state.players.forEach((p, i) => { if (seatIsBot(room, i)) assert.equal(p.bot, true); else assert.equal(i, me); });
});

test('rooms: the address follows the room, so a reload takes you back to your seat and never opens a second room', () => {
  const menu = read('public/assets/js/game-menu-v33.js');
  assert.match(menu, /function address\(code\)\{/);
  assert.match(menu, /u\.searchParams\.delete\('play'\);u\.searchParams\.delete\('rule'\);/);
  assert.match(menu, /store\.set\(LAST_KEY,JSON\.stringify\(\{game,code:String\(code\),status,page:page\|\|roomUrl\(game,code\),at:Date\.now\(\)\}\)\);\n    address\(code\);/);
  assert.match(menu, /if\(here&&\(!code\|\|here===String\(code\)\)\)address\(null\);/);
  const ip = read('public/assets/js/instant-play-v33-12.js');
  assert.match(ip, /«\?play=…» leaves the address, so a reload never opens a second room/);
  for (const f of ['challenge-client.js', 'tanks/main.js']) assert.match(read('public/assets/js/' + f), /const roomAddress=c=>\{/, f);
  assert.match(read('public/assets/js/challenge-client.js'), /\$\('chRoomCode'\)\.textContent=code;roomAddress\(code\);/);
  assert.match(read('public/assets/js/tanks/main.js'), /function lobby\(n\)\{roomAddress\(n\.code\);/);
  assert.match(read('public/assets/js/tanks/boot.js'), /import\('\.\/main\.js\?v=33\.(?:50\.0-seat1|5[67]\.0-light1)'\)/);
});

test('tanks: a player who reloads in the lobby takes a seat again, and the host keeps their room', () => {
  const room = read('src/tanks/tanks-room.js'), online = read('public/assets/js/tanks/online.js');
  assert.match(room, /if\(rt&&!p&&r\.status!=='lobby'\|\|p\?\.username&&p\.username!==username\|\|p\?\.forfeit\)return json\(\{ok:false,error:'جلسة غير صالحة'\},403\);/);
  assert.match(online, /JSON\.stringify\(\{account:this\.account,token:this\.token,hostKey:this\.hostKey\|\|''\}\)/);
  assert.match(online, /if\(!this\.hostKey\)this\.hostKey=this\.savedHostKey\(\);/);
});

test('«احتكار» in «الغرف»: a quick room for friends with its own length and seats, opened on its own page', async () => {
  const hub = read('public/assets/js/party-v29.js');
  assert.match(hub, /const QUICK_ORDER=\['ludo','tower','ten','jackaroo','baloot','monopoly',/);
  assert.match(hub, /id==='monopoly'\?\{id,name:'احتكار',image:'assets\/brand\/home-v34\/monopoly\.webp',own:'\/monopoly\?play=room',maxPlayers:4\}/);
  assert.match(hub, /if\(id==='monopoly'\)\{location\.href='\/monopoly\?play=room&mode='\+encodeURIComponent\(choice\.mode\)\+'&seats='\+encodeURIComponent\(choice\.seats\);return;\}/);
  assert.match(hub, /quick-room-options-v33-14-1\.js\?v=33\.37\.0/);
  const { quickRoomModes, quickRoomSeats, normalizeQuickRoomChoice } = await import('../public/assets/js/engines/quick-room-options-v33-14-1.js');
  assert.deepEqual(quickRoomModes('monopoly').map((m) => m.id), ['classic', 'quick']);
  assert.deepEqual(quickRoomSeats('monopoly', 'quick'), [2, 3, 4]);
  assert.deepEqual(normalizeQuickRoomChoice('monopoly', {}), { mode: 'classic', seats: 4 });
  const page = read('public/assets/js/monopoly-v33-22.js');
  assert.match(page, /const button = document\.querySelector\(want === 'room' \? '#gameMenu \.gm33-create' : '#gameMenu \.gm33-quick'\);/);
  assert.match(page, /\['play', 'mode', 'seats'\]\.forEach\(\(k\) => u\.searchParams\.delete\(k\)\)/);
  assert.match(page, /if \(!lobbyInView\) \{ lobbyInView = true; requestAnimationFrame\(\(\) => \$\('gameMenu'\)\?\.scrollIntoView/);
});

test('«سر الألوان»: a still 3D table is redrawn 15 times a second, a moving one every frame', () => {
  const js = read('public/assets/js/pegs/main.js');
  assert.match(js, /if \(tweens\.size \|\| particles\.length \|\| scan \|\| ctl\.look \|\| stage\.animating \|\| t - lastDraw > 66\) \{ lastDraw = t; render\(t\); \}/);
});
