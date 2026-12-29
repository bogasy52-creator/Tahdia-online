import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './worker-harness.mjs';
const { GameRoom } = await import('../src/index.js');
const { CATEGORIES } = await import('../src/questions.js');
const { createParty, addPartyPlayer, startPartyRound, finishPartyRound, configureParty, partySnapshot, partyRanking, knockoutKeep, cupFinalists, cleanPrizes } = await import('../src/party/party-engine.js');
const { PartyRoom } = await import('../src/party/party-room.js');

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

// ---------- «لوحة الفئات» in تحدي العباقرة ----------
function quizRoom(mode = 'free', ids = ['a', 'b', 'c']) {
  const g = Object.create(GameRoom.prototype);
  g.ctx = { getWebSockets: () => [], storage: { get: async () => null, put: async () => {}, setAlarm: async (t) => { g.nextAlarm = t; } } };
  g.room = { code: '123456', status: 'lobby', mode, quizStyle: 'board', playerLimit: 20, selectedCategories: CATEGORIES.filter((c) => c.questions.length > 6).slice(0, 6).map((c) => c.id), roundCount: 12, roundIndex: -1, order: ids, players: {}, current: null };
  ids.forEach((id, i) => { g.room.players[id] = { id, name: id, role: i ? 'guest' : 'host', team: mode.startsWith('teams') ? (i % 2 ? 'B' : 'A') : null, connected: true, ready: true, score: 0, powers: { double: true, time: true, block: true } }; });
  g.persistAndBroadcast = async () => {};
  g.syncConnectedFlags = () => {};
  g.saveQuizRewards = async () => {};
  g.scheduleLobbyAlarm = async () => {};
  g.errors = []; g.sendError = (_ws, e) => g.errors.push(e);
  return g;
}

test('33.50.0 لوحة الفئات: six categories, each with 100 · 200 · 300, and the tile\'s points are the question\'s', async () => {
  const g = quizRoom();
  await g.startMatch();
  assert.equal(g.room.board.length, 18);
  assert.equal(new Set(g.room.board.map((t) => t.catId)).size, 6);
  for (const cat of new Set(g.room.board.map((t) => t.catId))) assert.deepEqual(g.room.board.filter((t) => t.catId === cat).map((t) => t.value), [100, 200, 300]);
  assert.equal(g.room.current.mode, 'pick');
  const view = g.publicState('b');
  assert.equal(view.style, 'board');
  assert.equal(view.board.tiles.length, 18);
  assert.equal(view.roundCount, 18);
  assert.equal(view.current.pickerId, 'a', 'the first in picks first');
  await g.handlePick(g.room.players.b, 0, {});
  assert.match(g.errors.at(-1), /دورك/, 'only whose turn it is picks');
  await g.handlePick(g.room.players.a, 4, {});
  assert.equal(g.room.current.mode, 'secret');
  assert.equal(g.room.current.value, g.room.board[4].value, 'the points of the tile picked');
  assert.equal(g.room.board[4].used, true);
  assert.equal(g.publicState('c').current.options.length, 4, 'the question goes to everyone at once');
  await g.handlePick(g.room.players.a, 5, {});
  assert.equal(g.room.board[5].used, false, 'one pick per turn');
});

test('33.50.0 لوحة الفئات: everyone picks in turn; two teams take turns, and inside a team each member in turn', () => {
  const free = quizRoom('free', ['a', 'b', 'c']);
  assert.deepEqual([0, 1, 2, 3, 4].map((t) => free.pickerFor(t).id), ['a', 'b', 'c', 'a', 'b']);
  const teams = quizRoom('teams-6', ['a1', 'b1', 'a2', 'b2', 'a3', 'b3']);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((t) => teams.pickerFor(t)), [
    { id: 'a1', team: 'A' }, { id: 'b1', team: 'B' }, { id: 'a2', team: 'A' }, { id: 'b2', team: 'B' }, { id: 'a3', team: 'A' }, { id: 'b3', team: 'B' }, { id: 'a1', team: 'A' }]);
});

test('33.50.0 لوحة الفئات: an away or computer picker never holds the board, and the last tile ends the match', async () => {
  const g = quizRoom('free', ['a', 'b']);
  g.room.players.a.connected = false;
  await g.startMatch();
  assert.ok(g.room.current.deadline - g.room.current.startedAt <= 2500, 'picked for them after a short moment');
  for (const t of g.room.board) t.used = true;
  g.room.board[17].used = false;
  await g.autoPick();
  assert.equal(g.room.current.mode, 'secret');
  g.room.current = null; g.room.lastReveal = null;
  await g.startNextRound();
  assert.equal(g.room.status, 'finished');
});

test('33.50.0 لوحة الفئات: the page draws the board, and the host picks the way in the lobby', () => {
  const page = read('public/online.html');
  assert.match(page, /<button class="styleOpt" data-style="board">لوحة الفئات<\/button><button class="styleOpt" data-style="auto">أسئلة متتالية<\/button>/);
  assert.match(page, /function renderBoard\(\)\{/);
  assert.match(page, /send\('pick',\{tile:Number\(t\.dataset\.tile\)\}\)/);
  assert.match(read('src/index.js'), /quizStyle: body\.quizStyle === 'auto' \? 'auto' : 'board',/);
  assert.match(read('src/party/party-link.js'), /quizStyle: settings\?\.quizStyle === 'auto' \? 'auto' : 'board'/);
});

// ---------- غرفة العشرين: دوري · إقصاء · بطولة ----------
function night(compete, n, games = ['memory', 'logic', 'puzzle']) {
  const room = createParty({ code: '654321', hostKey: 'h'.repeat(40), compete, playlist: games, now: 1000 });
  for (let i = 0; i < n; i++) addPartyPlayer(room, { name: 'P' + i, username: i === 0 ? 'bosrag' : 'user' + i, now: 1000 + i });
  for (const id of room.order) room.players[id].ready = true;
  configureParty(room, room.order[0], { type: 'start' }, 2000);
  startPartyRound(room, 2000, 7);
  return room;
}
// play the current game: player i scores (n - i) * 10, so P0 is first
function play(room, order = room.roster) {
  room.roster.forEach((id) => { const p = room.round.participants[id]; p.score = (order.length - order.indexOf(id)) * 10; p.actions = 3; p.done = true; });
  finishPartyRound(room, 5000);
  startPartyRound(room, 6000, 9);
}

test('33.50.0 إقصاء: the bottom of every game goes out, and the last game is played by two', () => {
  assert.deepEqual([20, 11].map((n, i) => knockoutKeep(n, 2 - i)), [11, 2]);
  assert.equal(knockoutKeep(2, 3), 2);
  const room = night('knockout', 19);
  play(room);
  assert.equal(room.roster.length, 10);
  assert.equal(Object.keys(room.out).length, 9);
  assert.equal(room.history.at(-1).cut.length, 9);
  play(room);
  assert.equal(room.roster.length, 2);
  // a late friend watches a knockout
  const late = addPartyPlayer(room, { name: 'late', now: 7000 });
  assert.equal(late.watching, true);
  assert.equal(room.roster.includes(late.id), false);
  // in the final P1 beats P0: the final decides, whatever the points before
  const [p0, p1] = room.roster;
  play(room, [p1, p0]);
  assert.equal(room.status, 'finished');
  const ranking = partyRanking(room);
  assert.equal(ranking[0].id, p1, 'the final\'s winner is the champion');
  assert.equal(ranking[1].id, p0);
  assert.ok(ranking.slice(2, 10).every((r) => r.out === 2), 'out in the second game: next places');
  assert.equal(ranking.at(-1).watching, true);
});

test('33.50.0 بطولة: the first games qualify, the top four play the final', () => {
  assert.equal(cupFinalists(20), 4); assert.equal(cupFinalists(3), 2);
  const room = night('cup', 10);
  play(room);
  assert.equal(room.roster.length, 10, 'qualifying: nobody out yet');
  play(room);
  assert.equal(room.roster.length, 4, 'the final: the top four on points');
  assert.deepEqual(room.roster, room.order.slice(0, 4));
  play(room, [...room.roster].reverse());
  assert.equal(partyRanking(room)[0].id, room.order[3]);
});

test('33.50.0 دوري: nobody goes out, the most points wins', () => {
  const room = night('league', 6);
  play(room); play(room); play(room);
  assert.equal(room.status, 'finished');
  assert.deepEqual(room.out, {});
  assert.equal(partyRanking(room)[0].id, room.order[0]);
});

test('33.50.0: only the host picks the format, before the start; only the manager sets prizes', () => {
  const room = createParty({ code: '654321', hostKey: 'h'.repeat(40), playlist: ['memory', 'logic'], now: 1 });
  const host = addPartyPlayer(room, { name: 'host', username: 'saad' }), owner = addPartyPlayer(room, { name: 'm', username: 'bosrag' });
  assert.throws(() => configureParty(room, owner.id, { type: 'compete', compete: 'cup' }), /للمضيف/);
  configureParty(room, host.id, { type: 'compete', compete: 'cup' });
  assert.equal(room.compete, 'cup');
  assert.throws(() => configureParty(room, host.id, { type: 'prizes', prizes: { on: true, amounts: [100, 0, 0] } }), /للمدير فقط/);
  configureParty(room, owner.id, { type: 'prizes', prizes: { on: true, amounts: [1000, 500, 250] } });
  assert.deepEqual(room.prizes, { on: true, amounts: [1000, 500, 250] });
  assert.throws(() => cleanPrizes({ on: true, amounts: [100001] }), /100,000/);
  assert.equal(cleanPrizes({ on: true, amounts: [0, 0, 0] }).on, false, 'no amount: off');
  assert.equal(partySnapshot(room, owner.id).owner, true);
  assert.equal(partySnapshot(room, host.id).owner, false);
  configureParty(room, owner.id, { type: 'prizes', prizes: { on: false, amounts: [1000, 500, 250] } });
  assert.equal(room.prizes.on, false, 'the manager turns them off');
});

test('33.50.0: when the night ends the first three accounts get their coins, once', async () => {
  const room = night('league', 4);
  room.prizes = { on: true, amounts: [1000, 500, 250] };
  play(room); play(room); play(room);
  assert.equal(room.status, 'finished');
  room.players[room.order[2]].username = null; // a guest in third place
  const calls = [];
  const fake = Object.create(PartyRoom.prototype); fake.room = room;
  const stubOf = (name) => ({ fetch: async (url, init) => { calls.push({ name, url, body: JSON.parse(init.body) }); return new Response('{}', { status: 200 }); } });
  // the room asks the account object of each winner
  fake.env = { BOARD_ROOMS: { idFromName: (n) => n, get: (n) => stubOf(n) } };
  await fake.payPrizes(10000);
  assert.equal(room.prizesPaid.done, true);
  assert.deepEqual(room.prizesPaid.rows.map((r) => [r.place, r.coins, Boolean(r.guest)]), [[1, 1000, false], [2, 500, false], [3, 0, true]]);
  assert.equal(calls.length, 2);
  assert.ok(calls.every((c) => /\/career\/award$/.test(c.url) && /^prize:party:/.test(c.body.id)));
  await fake.payPrizes(20000);
  assert.equal(calls.length, 2, 'paid once');
  const user = read('src/social/social-user.js');
  assert.match(user, /if\(action==='award'\)\{if\(!\/\^prize:party:\/\.test/);
  assert.doesNotMatch(read('src/social/social-api.js').match(/\/\^\\\/api\\\/social\\\/career[^\n]*/)[0], /award/, 'the public API never reaches «award»');
});

test('33.50.0: the rooms page keeps every picture inside its card, and the 20 room is one page', () => {
  const css = read('public/assets/css/rooms-v33-13.css');
  assert.match(css, /html body\.party-app \.rm-game img\{transform:none!important;object-position:right center\}/);
  assert.match(css, /\.rm-twenty \.party-game-library\{display:grid!important;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)!important/);
  const page = read('public/party.html');
  assert.match(page, /<div id="competePick" class="party-compete-pick" role="radiogroup"/);
  assert.match(page, /<section id="competeBox" class="party-compete-box"/);
  assert.ok(['33.50.0', '33.51.0', '33.52.0', '33.53.0', '33.54.0', '33.54.1', '33.54.2', '33.54.3', '33.55.0', '33.56.0', '33.57.0', '33.58.0', '33.59.0', '33.59.2', '33.59.3', '33.59.4', '33.59.5', '33.59.6', '33.59.7', '33.59.8', '33.59.9', '33.59.10', '33.59.11', '33.59.12', '33.59.13', '33.59.14', '33.59.15', '33.59.16', '33.59.17', '33.59.18', '33.59.20', '33.59.21', '33.59.22', '33.59.23', '33.59.27', '33.59.28', '33.59.29', '33.59.30', '33.59.31', '33.59.32', '33.59.33', '33.59.34', '33.59.35', '33.59.36', '33.59.37', '33.59.38', '33.59.39', '33.59.40','33.59.41'].includes(JSON.parse(read('package.json')).version));
});
