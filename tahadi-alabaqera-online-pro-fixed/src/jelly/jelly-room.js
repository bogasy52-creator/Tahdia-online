// «زحمة الجيلي» head-to-head: one Durable Object per room, the referee of the match.
import { createMatch, act, tick, restartBoard, usePower } from '../../public/assets/js/jelly/duel-core.js';

const KEY = 'jellyRoom';
const COUNTDOWN_MS = 4000;
const ROOM_TTL_MS = 2 * 3600000;
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const cleanName = (value) => String(value || '').normalize('NFKC').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'لاعب';
const token = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

export class JellyRoom {
  constructor(ctx) {
    this.ctx = ctx;
    this.room = null;
    this.ready = ctx.storage.get(KEY).then((room) => { this.room = room || null; });
  }

  async fetch(request) {
    await this.ready;
    const url = new URL(request.url);
    if (url.pathname === '/init' && request.method === 'POST') {
      if (this.room) return json({ ok: false, error: 'exists' }, 409);
      const { code } = await request.json();
      this.room = { code, seats: [], match: null, expiresAt: Date.now() + ROOM_TTL_MS };
      await this.save();
      return json({ ok: true, code }, 201);
    }
    // the friends' invites and the «enter by code» box ask this before sending anyone in
    if (url.pathname === '/status') {
      if (!this.room) return json({ ok: false, error: 'الغرفة غير موجودة' }, 404);
      const { code, seats, match } = this.room;
      return json({ ok: true, game: 'jelly', code, status: !match ? 'lobby' : match.over ? 'finished' : 'playing', players: seats.length, capacity: 2 });
    }
    if (url.pathname !== '/ws' || request.headers.get('Upgrade') !== 'websocket') return json({ ok: false, error: 'not_found' }, 404);
    if (!this.room) return json({ ok: false, error: 'الغرفة غير موجودة' }, 404);
    const key = url.searchParams.get('key') || '';
    let seat = this.room.seats.findIndex((s) => s.key === key);
    if (seat < 0) {
      if (this.room.seats.length >= 2) return json({ ok: false, error: 'الغرفة مكتملة' }, 409);
      // two guests both come in as «لاعب»: the second one gets a number so they can be told apart
      let name = cleanName(url.searchParams.get('name'));
      if (this.room.seats.some((s) => s.name === name)) name = name.slice(0, 14) + ' 2';
      seat = this.room.seats.push({ key: token(), name }) - 1;
    }
    const pair = new WebSocketPair(), [client, server] = [pair[0], pair[1]];
    for (const old of this.sockets(seat)) try { old.close(4000, 'replaced'); } catch {}
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ jelly: true, seat });
    server.send(JSON.stringify({ type: 'welcome', seat, key: this.room.seats[seat].key, code: this.room.code }));
    await this.save();
    this.broadcast();
    return new Response(null, { status: 101, webSocket: client });
  }

  sockets(seat) {
    return this.ctx.getWebSockets().filter((ws) => { const a = ws.deserializeAttachment(); return a?.jelly && (seat === undefined || a.seat === seat); });
  }

  view() {
    const { code, seats, match } = this.room;
    return {
      type: 'state', code, now: Date.now(),
      players: seats.map((s, i) => ({ name: s.name, online: this.sockets(i).some((ws) => ws.readyState === 1) })),
      // the boards are rebuilt from the seed on each phone, so they are not sent
      match: match && { ...match, rounds: undefined },
    };
  }

  broadcast(events = []) {
    const message = JSON.stringify({ ...this.view(), events });
    for (const ws of this.sockets()) try { ws.send(message); } catch {}
  }

  async save() {
    await this.ctx.storage.put(KEY, this.room);
    const match = this.room.match;
    let at = this.room.expiresAt;
    if (match && !match.over) at = Math.min(at, match.endsAt, ...match.players.map((p) => p.incoming?.at || Infinity));
    await this.ctx.storage.setAlarm(at);
  }

  async webSocketMessage(ws, raw) {
    await this.ready;
    const who = ws.deserializeAttachment();
    if (!this.room || !who?.jelly || typeof raw !== 'string' || raw.length > 500) return;
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    const now = Date.now(), { match } = this.room;
    if (msg.type === 'leave') {
      if (who.seat !== 1 || (match && !match.over)) return;
      this.room.seats.splice(1, 1);
      this.room.match = null;
      ws.serializeAttachment({ jelly: true, seat: -1 });
      try { ws.close(1000, 'left'); } catch {}
      await this.save();
      return this.broadcast();
    }
    let events = match ? tick(match, now) : [];
    if (msg.type === 'start') {
      if (who.seat !== 0 || this.room.seats.length < 2 || (match && !match.over)) return;
      this.room.match = createMatch(token(), this.room.seats.map((s) => s.name), now + COUNTDOWN_MS);
      this.room.expiresAt = now + ROOM_TTL_MS;
      events = [{ type: 'start' }];
    } else if (msg.type === 'act' && match) {
      match.players[who.seat].ack = Number(msg.n) || 0;
      const done = act(match, who.seat, msg, now);
      // a refused move gets the true board back
      if (done === null && !events.length) { try { ws.send(JSON.stringify({ ...this.view(), events: [] })); } catch {} return; }
      events = events.concat(done || []);
    } else if (msg.type === 'power' && match) {
      match.players[who.seat].ack = Number(msg.n) || 0;
      const done = usePower(match, who.seat, msg, now);
      if (done === null && !events.length) { try { ws.send(JSON.stringify({ ...this.view(), events: [] })); } catch {} return; }
      events = events.concat(done || []);
    } else if (msg.type === 'restart' && match) {
      if (!restartBoard(match, who.seat, now)) return;
    } else if (msg.type !== 'sync') return;
    await this.save();
    this.broadcast(events);
  }

  async webSocketClose() {
    await this.ready;
    if (this.room) this.broadcast();
  }

  async webSocketError(ws) {
    return this.webSocketClose(ws);
  }

  async alarm() {
    await this.ready;
    if (!this.room) return;
    if (Date.now() >= this.room.expiresAt) {
      for (const ws of this.sockets()) try { ws.close(1000, 'expired'); } catch {}
      await this.ctx.storage.deleteAll();
      this.room = null;
      return;
    }
    const events = this.room.match ? tick(this.room.match, Date.now()) : [];
    await this.save();
    if (events.length) this.broadcast(events);
  }
}
