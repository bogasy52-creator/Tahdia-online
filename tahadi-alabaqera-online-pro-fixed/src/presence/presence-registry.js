// 32.1.0: who is on the site right now, for the owner's dashboard.
// Each document has a unique ID. The live list remains device-deduplicated,
// while the owner history records one visit per page and account.
import {localDay,registerVisit,registerPlay,dailySummary} from './daily.js';
export const PRESENCE_OBJECT = '__presence__:v1';
export const PRESENCE_BEAT_MS = 120_000;          // the page beats every two minutes while visible
export const PRESENCE_TTL_MS = 5 * 60_000;        // a tab that stops beating is gone after five minutes
const HISTORY_LIMIT = 2000, KEEP_MS = 7 * 86400000;
const MAX_ENTRIES = 3000, MIN_GAP_MS = 15_000, LIST_LIMIT = 300;

// Page → the game (or area) it belongs to, with the name players know it by.
export const PRESENCE_PAGES = Object.freeze({
  index: { key: 'home', label: 'الصفحة الرئيسية' },
  quiz: { key: 'quiz', label: 'تحدي الأسئلة' },
  online: { key: 'quiz', label: 'تحدي الأسئلة' },
  local: { key: 'quiz-local', label: 'تحدي العباقرة · جهاز واحد' },
  v5: { key: 'quiz-local', label: 'تحدي العباقرة · جهاز واحد' },
  picture: { key: 'picture', label: 'سباق الصور' },
  baloot: { key: 'baloot', label: 'بلوت' },
  snakes: { key: 'snakes', label: 'الثعابين والسلالم' },
  domino: { key: 'domino', label: 'دومينو' },
  ten: { key: 'ten', label: 'عشر ثواني' },
  race: { key: 'carrom', label: 'كيرم' },
  zahra: { key: 'zahra', label: 'الزهرة / لودو' },
  jackaroo: { key: 'jackaroo', label: 'جاكارو' },
  serpent: { key: 'serpent', label: 'حلبة الثعابين' },
  party: { key: 'party', label: 'غرفة الأصدقاء' },
  sudoku: { key: 'sudoku', label: 'سودوكو' },
  'paths-online': { key: 'paths', label: 'توصيل الأرقام' },
  journey: { key: 'journey', label: 'رحلة النجوم' },
  memory: { key: 'memory', label: 'الذاكرة' },
  logic: { key: 'logic', label: 'المنطق' },
  puzzle: { key: 'puzzle', label: 'ترتيب الأرقام' },
  reaction: { key: 'reaction', label: 'مواجهة التركيز' },
  dice: { key: 'dice', label: 'تحدي النرد' },
  wordbomb: { key: 'wordbomb', label: 'صيد الكلمات' },
  chaos: { key: 'chaos', label: 'أونو' },
  uno: { key: 'chaos', label: 'أونو' },
  focus: { key: 'focus', label: 'مواجهة التركيز' },
  cipher: { key: 'cipher', label: 'ساحة الشفرات' },
  tournament: { key: 'tournament', label: 'البطولات' },
  tanks: { key: 'tanks', label: 'معركة الدبابات' },
  tower: { key: 'tower', label: 'برج التحديات' },
  hockey: { key: 'hockey', label: 'هوكي الهواء' },
  billiards: { key: 'billiards', label: 'بلياردو' },
  jewels: { key: 'jewels', label: 'ماستر الجواهر' },
  carrom: { key: 'carrom', label: 'كيرم' },
  monopoly: { key: 'monopoly', label: 'احتكار' },
  pegs: { key: 'pegs', label: 'سر الألوان' },
  ludo: { key: 'ludo', label: 'لودو' },
  characters: { key: 'characters', label: 'معرض الشخصيات' },
  shop: { key: 'shop', label: 'المتجر' },
  social: { key: 'social', label: 'الأصدقاء والحساب' },
  leaderboard: { key: 'leaderboard', label: 'الأبطال' },
  admin: { key: 'admin', label: 'لوحة المدير' },
});
const OTHER = { key: 'other', label: 'صفحات أخرى' };

export function presencePage(path) {
  const name = String(path || '/').split('?')[0].replace(/\/+$/, '').replace(/\.html$/, '').split('/').pop() || 'index';
  return Object.hasOwn(PRESENCE_PAGES, name) ? { page: name, ...PRESENCE_PAGES[name] } : { page: 'other', ...OTHER };
}

function gameFor(page){
 const data=PRESENCE_PAGES[page];
 return data&&!['home','shop','social','admin','characters','leaderboard','journey','tournament','party'].includes(data.key)?data:null;
}

const cleanText = (value, max) => String(value ?? '').normalize('NFKC').replace(/[\u0000-\u001f\u007f<>‪-‮⁦-⁩]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const ID = /^[a-z0-9]{8,24}$/;
const DEFAULT_NAMES = new Set(['لاعب العباقرة', 'لاعب', 'ضيف']); // the name a guest never chose

/** Validates one heartbeat from the page. Identity (user/name/verified) is set by the Worker only. */
export function cleanBeat(body, { country = '' } = {}) {
  if (!body || typeof body !== 'object') return null;
  const cid = String(body.cid || '').toLowerCase(), did = String(body.did || '').toLowerCase();
  if (!ID.test(cid) || !ID.test(did)) return null;
  const vis = ['visible', 'hidden', 'leave'].includes(body.vis) ? body.vis : 'visible';
  const { page } = presencePage(body.path);
  const room = /^\d{6}$/.test(String(body.room || '')) ? String(body.room) : '';
  const dev = ['m', 't', 'd'].includes(body.dev) ? body.dev : '';
  const cc = /^[A-Z]{2}$/.test(String(country || '')) ? String(country) : '';
  const guestName = cleanText(body.name, 20);
  const seq = Number.isSafeInteger(body.seq) && body.seq > 0 ? body.seq : 0;
  return { cid, did, page, room, vis, dev, cc, ...(body.played===true?{played:true}:{}), ...(seq ? {seq} : {}), guestName: DEFAULT_NAMES.has(guestName) ? '' : guestName, signedOut: body.user === '' };
}

export class PresenceRegistry {
  constructor(ctx) {
    this.ctx=ctx;this.days=new Map(); this.entries=new Map(); this.closed=new Map(); this.loaded=null;
    this.pending=new Map(); this.ended=new Map();this.alarmAt=0;
  }
  async load(){
    if(!this.loaded)this.loaded=this.restore().catch(error=>{this.loaded=null;throw error;});
    await this.loaded;
  }
  async restore(){
    const storage=this.ctx.storage, now=Date.now();
    const previous=await storage.get('presence');
    if(storage.list){
      // Page reads to stay below storage limits after a cold start.
      let startAfter;
      for(;;){
        const batch=await storage.list({prefix:'pv:',limit:250,...(startAfter?{startAfter}:{})});
        for(const [key,r] of batch){
          startAfter=key;
          if(key.startsWith('pv:a:'))this.entries.set(r.cid,r);
          if(key.startsWith('pv:c:'))this.closed.set(key,r);
          if(key.startsWith('pv:d:'))this.days.set(Number(key.slice(5)),r);
        }
        if(batch.size<250)break;
      }
      if(previous)this.pending.set('presence',null);
      if(!await storage.get('visitRegistry'))this.pending.set('visitRegistry',true);
      this.alarmAt=await storage.getAlarm?.()||0;
    }
    for(const r of previous?.entries||[]){
      if(!r.cid||this.entries.has(r.cid)||now-r.last>=PRESENCE_TTL_MS)continue;
      this.entries.set(r.cid,r);this.pending.set('pv:a:'+r.cid,r);
    }
    for(const [day,row] of previous?.days||[])if(!this.days.has(day)){
      this.days.set(day,row);if(storage.list)this.pending.set('pv:d:'+day,row);
    }
    for(const [key,row] of previous?.closed||[])if(!this.closed.has(key)&&key.startsWith('pv:c:')){
      this.closed.set(key,row);if(storage.list)this.pending.set(key,row);
    }
    this.prune(now);
  }
  visit(row,end,reason){
    const signed=Boolean(row.verified&&row.user);
    return {user:signed?row.user:'',name:signed?row.name:'',guest:signed?'':row.guest||'',
      label:presencePage(row.page).label,signed,entered:row.entered||row.first||row.since,
      last:row.last,end,reason};
  }
  finish(row,at,reason){
    this.entries.delete(row.cid);this.pending.set('pv:a:'+row.cid,null);
    const key='pv:c:'+String(at).padStart(13,'0')+':'+crypto.randomUUID();
    const record=this.visit(row,at,reason);
    this.closed.set(key,record);this.pending.set(key,record);
    while(this.closed.size>HISTORY_LIMIT)this.forget(this.closed.keys().next().value);
  }
  forget(key){this.closed.delete(key);this.pending.set(key,null);}
  prune(now=Date.now()){
    for(const day of this.days.keys())if(day<localDay(now)-6){this.days.delete(day);this.pending.set('pv:d:'+day,null);}
    for(const row of this.entries.values())if(now-row.last>=PRESENCE_TTL_MS)this.finish(row,row.last,'timeout');
    for(const [key,row] of this.closed)if(now-row.end>=KEEP_MS)this.forget(key);
    for(const [id,exit] of this.ended)if(now>=exit.until)this.ended.delete(id);
  }
  beat(beat,identity=null,now=Date.now()){
    let old=this.entries.get(beat.cid);
    if(old&&old.did!==beat.did)return {ok:false};
    const exit=this.ended.get(beat.cid);
    if(beat.seq&&exit&&exit.until>now){
      // Authentication can finish after a very short visit's leave beacon.
      if(exit.missing&&beat.vis==='visible'&&exit.did===beat.did&&beat.seq===1){
        exit.missing=false;
        const late={page:beat.page,did:beat.did,entered:Math.min(exit.at,now),verified:!!identity};
        registerVisit(this,late,gameFor(beat.page));
        if(beat.played||exit.played)registerPlay(this,late,gameFor(beat.page));
        this.finish({cid:beat.cid,page:beat.page,verified:!!identity,user:identity?.user,name:identity?.name,
          guest:crypto.randomUUID().slice(0,8).toUpperCase(),first:Math.min(exit.at,now),last:exit.at},exit.at,'left');
      }
      return {ok:true,throttled:true};
    }
    if(beat.seq&&beat.seq<=Number(old?.seq||0))return {ok:true,throttled:true};
    if(old&&now-old.last>=PRESENCE_TTL_MS){this.finish(old,old.last,'timeout');old=null;}
    if(beat.vis==='leave'){
      if(old){
        if(beat.played)registerPlay(this,old,gameFor(old.page));
        this.finish(old,now,'left');
      }
      if(beat.seq){
        this.ended.set(beat.cid,{at:now,until:now+PRESENCE_TTL_MS,missing:!old,did:beat.did,played:beat.played});
        if(this.ended.size>MAX_ENTRIES)this.ended.delete(this.ended.keys().next().value);
      }
      return {ok:true};
    }
    // a tab keeps the account it proved; it loses it only when it signs out
    let user = old?.user || '', name = old?.user ? old.name : beat.guestName, verified = Boolean(old?.verified);
    if (identity?.user) { user = identity.user; name = identity.name || identity.user; verified = true; }
    else if (beat.signedOut && old?.user) { user = ''; name = beat.guestName; verified = false; }
    else if (!old?.user) name = beat.guestName;
    if(old&&(old.user!==user||old.page!==beat.page)){
      this.finish(old,now,old.user!==user?'account':'page');old=null;
    }
    const same = old && old.page === beat.page && old.room === beat.room && old.vis === beat.vis && old.user === user;
    if (same && !(beat.played&&!old.played) && now - old.last < MIN_GAP_MS) return { ok: true, throttled: true };
    if (!old && this.entries.size >= MAX_ENTRIES) {
      let oldest = null; for (const row of this.entries.values()) if (!oldest || row.last < oldest.last) oldest = row;
      if (oldest) this.finish(oldest,oldest.last,'timeout');
    }
    const since = old && old.page === beat.page && old.room === beat.room ? old.since : now;
    const row={cid:beat.cid,did:beat.did,page:beat.page,room:beat.room,vis:beat.vis,
      dev:beat.dev||old?.dev||'',cc:beat.cc||old?.cc||'',user,name,verified,seq:beat.seq||0,
      guest:verified?'':old?.guest||crypto.randomUUID().slice(0,8).toUpperCase(),
      first:old?.first||now,entered:old?.entered||old?.first||now,since,last:now,played:old?.played||false};
    if(!old)registerVisit(this,row,gameFor(row.page));
    if(beat.played)registerPlay(this,row,gameFor(row.page));
    this.entries.set(beat.cid,row);this.pending.set('pv:a:'+beat.cid,row);
    return {ok:true,verified,user:verified?user:''};
  }
  async save(now=Date.now()){
    const storage=this.ctx.storage;
    const pending=this.pending;this.pending=new Map();
    try{
      if(!storage.list){
        await storage.put('presence',{entries:[...this.entries.values()],closed:[...this.closed],days:[...this.days]});
        return;
      }
      const changes=[...pending];
      // Commit each open/close pair together, without copying the complete visitor list.
      for(let i=0;i<changes.length;i+=100){
        const chunk=changes.slice(i,i+100);
        const puts=chunk.filter(([,value])=>value!==null);
        const deletes=chunk.filter(([,value])=>value===null).map(([key])=>key);
        const write=async tx=>{
          if(puts.length)await tx.put(Object.fromEntries(puts));
          if(deletes.length)await tx.delete(deletes);
        };
        await storage.transaction(write);
      }
      const next=this.entries.size?now+PRESENCE_TTL_MS:(this.closed.size||this.days.size?now+3600000:0);
      if(next&&(!this.alarmAt||this.alarmAt<=now||this.alarmAt>next)){
        await storage.setAlarm(next);this.alarmAt=next;
      }
    }catch(error){
      for(const [key,value] of pending)if(!this.pending.has(key))this.pending.set(key,value);
      throw error;
    }
  }
  async alarm(){await this.load();this.alarmAt=0;this.prune();await this.save();}
  visits(params,now=Date.now()){
    this.prune(now);
    const filter=params.get('filter'),q=(params.get('q')||'').trim().toLowerCase().slice(0,48);
    // Filter the entire retained history before paging. Times use Riyadh (UTC+3).
    const day=params.get('day'),period=params.get('period');
    const chosen=/^[0-6]$/.test(day)?localDay(now)-Number(day):null;
    const until={'0':6,'6':12,'12':15,'15':18,'18':24};
    const recent=[...this.closed.values()];
    for(const row of this.entries.values())recent.push(this.visit(row,null,row.vis==='hidden'?'background':'active'));
    const rows=recent.filter(v=>{
      if(chosen!==null&&localDay(v.entered)!==chosen)return false;
      if(Object.hasOwn(until,period)){
        const hour=new Date(v.entered+10800000).getUTCHours();
        if(hour<Number(period)||hour>=until[period])return false;
      }
      if(filter==='signed'&&!v.signed||filter==='guest'&&v.signed||filter==='online'&&v.end||filter==='left'&&!v.end)return false;
      return !q||[v.user,v.name,v.guest,v.label].some(t=>t.toLowerCase().includes(q));
    }).sort((a,b)=>b.entered-a.entered);
    const limit=25,offset=Math.min(Math.max(0,Math.trunc(Number(params.get('offset'))||0)),Math.floor(Math.max(0,rows.length-1)/limit)*limit);
    // 33.58.0: how many of these came in, how many already left, how many are still here
    const left=rows.filter(v=>v.end).length;
    return {ok:true,now,total:rows.length,left,online:rows.length-left,offset,limit,rows:rows.slice(offset,offset+limit)};
  }

  summary(now = Date.now()) {
    this.prune(now);
    const rows = [...this.entries.values()];
    const people = new Map(); // one person per device: the most recent tab wins
    for (const row of rows) { const seen = people.get(row.did); if (!seen || row.last > seen.last || (row.vis !== 'hidden' && seen.vis === 'hidden')) people.set(row.did, row); }
    const persons = [...people.values()];
    const games = new Map(), rooms = new Map();
    for (const row of persons) {
      const { key, label } = presencePage(row.page);
      const g = games.get(key) || { key, label, people: 0, signed: 0, guests: 0, rooms: new Set() };
      g.people++; if (row.verified) g.signed++; else g.guests++; if (row.room) g.rooms.add(row.room); games.set(key, g);
      if (row.room) {
        const id = key + ':' + row.room, r = rooms.get(id) || { key, label, room: row.room, people: 0, names: [] };
        r.people++; if (r.names.length < 20) r.names.push(row.verified ? row.name || row.user : (row.name ? 'ضيف · ' + row.name : 'ضيف')); rooms.set(id, r);
      }
    }
    const list = persons.sort((a, b) => Number(b.verified) - Number(a.verified) || b.last - a.last).slice(0, LIST_LIMIT).map(row => {
      const { key, label } = presencePage(row.page);
      return { name: row.verified ? row.name || row.user : row.name || '', user: row.verified ? row.user : '', signed: Boolean(row.verified), game: key, label, room: row.room, device: row.dev, country: row.cc, state: row.vis === 'hidden' ? 'background' : 'active', since: row.since, first: row.first, last: row.last };
    });
    return {
      ok: true, now, beatMs: PRESENCE_BEAT_MS, ttlMs: PRESENCE_TTL_MS,
      people: persons.length, tabs: rows.length,
      signed: persons.filter(r => r.verified).length, guests: persons.filter(r => !r.verified).length,
      active: persons.filter(r => r.vis !== 'hidden').length, background: persons.filter(r => r.vis === 'hidden').length,
      inRooms: persons.filter(r => r.room).length,
      games: [...games.values()].map(g => ({ ...g, rooms: g.rooms.size })).sort((a, b) => b.people - a.people || a.label.localeCompare(b.label, 'ar')),
      rooms: [...rooms.values()].sort((a, b) => b.people - a.people || a.room.localeCompare(b.room)),
      list,
    };
  }

  /** 33.10.3: how many people are on the site and in each game right now — counts only, for the home page. */
  live(now = Date.now()) {
    this.prune(now);
    const people = new Map();
    for (const row of this.entries.values()) { const seen = people.get(row.did); if (!seen || row.last > seen.last) people.set(row.did, row); }
    const games = {};
    for (const row of people.values()) { const { key } = presencePage(row.page); games[key] = (games[key] || 0) + 1; }
    return { ok: true, people: people.size, games };
  }

  async fetch(request) {
    await this.load();
    const url = new URL(request.url), now = Date.now();
    const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    if (url.pathname === '/beat' && request.method === 'POST') {
      const body = await request.json().catch(() => null);
      const beat = cleanBeat(body?.beat, { country: body?.beat?.cc });
      if (!beat) return json({ ok: false, error: 'invalid' }, 400);
      const identity = body?.identity?.user && /^[a-z0-9_]{3,20}$/.test(body.identity.user) ? { user: body.identity.user, name: cleanText(body.identity.name, 24) } : null;
      const received=Math.max(now-60000,Math.min(now,Number(body.received)||now));
      const result = this.beat(beat, identity, received);
      if (Math.random() < 0.02) this.prune(now);
      await this.save(now);
      return json({ ...result, next: PRESENCE_BEAT_MS });
    }
    if(url.pathname==='/daily'&&request.method==='GET'){
      this.prune(now);await this.save(now);return json(dailySummary(this,now));
    }
    if(url.pathname==='/visits'&&request.method==='GET'){
      const result=this.visits(url.searchParams,now);await this.save(now);return json(result);
    }
    if (url.pathname === '/live' && request.method === 'GET') return json(this.live(now));
    if (url.pathname === '/summary' && request.method === 'GET') { const data = this.summary(now); await this.save(now); return json(data); }
    return json({ ok: false, error: 'not_found' }, 404);
  }
}
