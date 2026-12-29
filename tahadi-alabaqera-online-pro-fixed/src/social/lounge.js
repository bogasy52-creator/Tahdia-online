// 33.33.0 — «الساحة»: one public room for every signed-in player, outside the games.
// It lives in one BoardRoom object (named LOUNGE_OBJECT, reached as lounge.internal) and keeps the last 100 messages.
// Safety: signed-in accounts only, the shared text rules (no links, no phone numbers, rude words hidden), a slow rate,
// reports (three different players hide a message), and the owner can delete a message or mute a player.
import { cleanChat, rateGate, LOUNGE_MAX } from './chat-policy.js';

export const LOUNGE_OBJECT = '__lounge__:v1';
const KEEP = 100, HIDE_AT = 3;

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export class Lounge {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env; this.rates = new Map();
    this.ready = ctx.blockConcurrencyWhile(async () => {
      this.messages = (await ctx.storage.get('lounge:messages')) || [];
      this.mutes = (await ctx.storage.get('lounge:mutes')) || {};
      this.reports = (await ctx.storage.get('lounge:reports')) || {};
    });
  }

  sockets() { return this.ctx.getWebSockets().filter((ws) => { try { return ws.deserializeAttachment()?.lounge; } catch { return false; } }); }
  online(except = null) { return new Set(this.sockets().filter((ws) => ws !== except).map((ws) => ws.deserializeAttachment().username)).size; }
  send(ws, data) { try { ws.send(JSON.stringify(data)); } catch {} }
  broadcast(data) { const raw = JSON.stringify(data); for (const ws of this.sockets()) { try { ws.send(raw); } catch {} } }
  mutedUntil(username) { const until = Number(this.mutes[username] || 0); return until > Date.now() ? until : 0; }

  async fetch(request) {
    await this.ready;
    const url = new URL(request.url);
    // Internal call from SocialUser after the password and session checks.
    if (url.pathname === '/purge-author' && request.method === 'POST') {
      const { username } = await request.json();
      if (!/^[a-z0-9_]{3,20}$/.test(username || '')) return json({ok:false},400);
      for (const ws of this.sockets()) if (ws.deserializeAttachment().username === username) {
        ws.serializeAttachment({ lounge: 0 });
        try { ws.close(4003, 'account_deleted'); } catch {}
      }
      const removed = this.messages.filter(m => m.u === username);
      this.messages = this.messages.filter(m => m.u !== username);
      for (const m of removed) delete this.reports[m.id];
      for (const [id,authors] of Object.entries(this.reports)) {
        this.reports[id] = authors.filter(u => u !== username);
        if (!this.reports[id].length) delete this.reports[id];
      }
      this.rates.delete(username);
      await this.ctx.storage.put({'lounge:messages':this.messages, 'lounge:reports':this.reports});
      for (const m of removed) this.broadcast({type:'lounge_remove',id:m.id});
      this.broadcast({type:'lounge_online',online:this.online()});
      return json({ok:true});
    }
    if (url.pathname === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return json({ ok: false, error: 'WebSocket required' }, 426);
      const username = String(request.headers.get('x-lounge-user') || '');
      if (!/^[a-z0-9_]{3,20}$/.test(username)) return json({ ok: false, error: 'unauthorized' }, 401);
      let photo = null; try { photo = JSON.parse(request.headers.get('x-lounge-photo') || 'null'); } catch {}
      const pair = new WebSocketPair(), [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, ['lounge']);
      server.serializeAttachment({ lounge: 1, username, name: String(request.headers.get('x-lounge-name') || username).slice(0, 24), photo, owner: request.headers.get('x-lounge-owner') === '1' });
      this.send(server, { type: 'lounge_hello', messages: this.messages, online: this.online(), mutedUntil: this.mutedUntil(username), owner: request.headers.get('x-lounge-owner') === '1' });
      this.broadcast({ type: 'lounge_online', online: this.online() });
      return new Response(null, { status: 101, webSocket: client, headers: { 'Sec-WebSocket-Protocol': 'busraj-lounge-v1' } });
    }
    if (url.pathname === '/recent' && request.method === 'GET') return json({ ok: true, messages: this.messages.slice(-3), online: this.online() });
    // 33.46.0: an invite card, built by the social API (game, room code and path checked there)
    if (url.pathname === '/invite' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const username = String(body.username || '');
      if (!/^[a-z0-9_]{3,20}$/.test(username)) return json({ ok: false, error: 'unauthorized' }, 401);
      const until = this.mutedUntil(username);
      if (until) return json({ ok: false, error: 'موقوف عن الكتابة في الساحة مؤقتًا' }, 403);
      const path = String(body.path || '');
      if (!/^\/[a-z0-9-]{2,24}(\?(room=\d{6}|game=(paths|jewels)))?$/.test(path)) return json({ ok: false, error: 'بيانات الدعوة غير صالحة' }, 400);
      const times = this.rates.get(username) || []; this.rates.set(username, times);
      if (!body.owner && !rateGate(times, Date.now(), { count: 3, windowMs: 60_000, gapMs: 8000 })) return json({ ok: false, error: 'شوي شوي 🙂 انتظر شوي قبل الدعوة الجاية' }, 429);
      const title = String(body.title || '').slice(0, 30), code = /^\d{6}$/.test(String(body.code || '')) ? String(body.code) : '';
      const message = { id: crypto.randomUUID(), at: Date.now(), u: username, n: String(body.name || username).slice(0, 24), p: body.photo || null,
        t: '🎮 دعوة للعب' + (title ? ' ' + title : '') + (code ? ' · غرفة ' + code : ''), inv: { g: String(body.game || '').slice(0, 20), c: code, p: path, tt: title }, ...(body.owner ? { o: 1 } : {}) };
      this.messages.push(message); if (this.messages.length > KEEP) this.messages.splice(0, this.messages.length - KEEP);
      await this.ctx.storage.put('lounge:messages', this.messages);
      this.broadcast({ type: 'lounge_msg', message });
      return json({ ok: true, id: message.id });
    }
    return json({ ok: false, error: 'not_found' }, 404);
  }

  async webSocketMessage(ws, raw) {
    await this.ready;
    let data; try { data = JSON.parse(String(raw)); } catch { return; }
    const me = ws.deserializeAttachment() || {};
    if (me.lounge === 0) return;
    if (data.type === 'ping') return this.send(ws, { type: 'pong', at: Date.now() });
    if (data.type === 'say') {
      const until = this.mutedUntil(me.username);
      if (until) return this.send(ws, { type: 'lounge_error', error: 'موقوف عن الكتابة في الساحة مؤقتًا', mutedUntil: until });
      const times = this.rates.get(me.username) || []; this.rates.set(me.username, times);
      if (!me.owner && !rateGate(times, Date.now(), { count: 6, windowMs: 30_000, gapMs: 2500 })) return this.send(ws, { type: 'lounge_error', error: 'شوي شوي 🙂 انتظر ثواني قبل الرسالة الجاية' });
      const clean = cleanChat(data.text, LOUNGE_MAX);
      if (!clean.ok) return this.send(ws, { type: 'lounge_error', error: clean.error });
      const message = { id: crypto.randomUUID(), at: Date.now(), u: me.username, n: me.name, p: me.photo || null, t: clean.text, ...(me.owner ? { o: 1 } : {}) };
      this.messages.push(message); if (this.messages.length > KEEP) this.messages.splice(0, this.messages.length - KEEP);
      await this.ctx.storage.put('lounge:messages', this.messages);
      return this.broadcast({ type: 'lounge_msg', message });
    }
    if (data.type === 'report') {
      const target = this.messages.find((m) => m.id === data.id);
      if (!target || target.u === me.username) return;
      const by = new Set(this.reports[target.id] || []); by.add(me.username); this.reports[target.id] = [...by].slice(0, 10);
      // keep reports only for messages still in the room
      for (const id of Object.keys(this.reports)) if (!this.messages.some((m) => m.id === id)) delete this.reports[id];
      await this.ctx.storage.put('lounge:reports', this.reports);
      this.send(ws, { type: 'lounge_reported', id: target.id });
      if (me.owner || by.size >= HIDE_AT) return this.remove(target.id);
      return;
    }
    if (data.type === 'delete' && me.owner) return this.remove(String(data.id || ''));
    if (data.type === 'mute' && me.owner) {
      const username = String(data.username || '').toLowerCase(), minutes = Math.max(5, Math.min(7 * 24 * 60, Number(data.minutes) || 60));
      if (!/^[a-z0-9_]{3,20}$/.test(username) || username === me.username) return;
      this.mutes[username] = Date.now() + minutes * 60_000;
      for (const [u, until] of Object.entries(this.mutes)) if (until < Date.now()) delete this.mutes[u];
      await this.ctx.storage.put('lounge:mutes', this.mutes);
      const gone = this.messages.filter((m) => m.u === username).map((m) => m.id);
      this.messages = this.messages.filter((m) => m.u !== username);
      await this.ctx.storage.put('lounge:messages', this.messages);
      for (const id of gone) this.broadcast({ type: 'lounge_remove', id });
      for (const s of this.sockets()) if (s.deserializeAttachment()?.username === username) this.send(s, { type: 'lounge_error', error: 'موقوف عن الكتابة في الساحة مؤقتًا', mutedUntil: this.mutes[username] });
      return this.send(ws, { type: 'lounge_done', action: 'mute', username, minutes });
    }
  }

  async remove(id) {
    const before = this.messages.length;
    this.messages = this.messages.filter((m) => m.id !== id); delete this.reports[id];
    if (this.messages.length === before) return;
    await this.ctx.storage.put('lounge:messages', this.messages); await this.ctx.storage.put('lounge:reports', this.reports);
    this.broadcast({ type: 'lounge_remove', id });
  }

  async webSocketClose(ws, code = 1000, reason = 'closed') {
    try { ws.close(code, reason); } catch {}
    const raw = JSON.stringify({ type: 'lounge_online', online: this.online(ws) });
    for (const s of this.sockets()) if (s !== ws) { try { s.send(raw); } catch {} }
  }
  async webSocketError(ws) { try { ws.close(1011, 'error'); } catch {} }
}
