import {sendGift} from './gifts.js';
import { PUSH_VAPID_OBJECT } from "./web-push.js";
import {OWNER_USERNAME,isOwner} from './account-policy.js';
import {LEDGER_ID} from '../diagnostics/store-ledger.js';
import {HEALTH_OBJECT} from '../diagnostics/stability.js';
import {PRESENCE_OBJECT} from '../presence/presence-registry.js';
import { cleanChat, DM_MAX } from './chat-policy.js';
import { LOUNGE_OBJECT } from './lounge.js';
import {
  cleanDisplayName,
  normalizeGame,
  normalizeInviteGame,
  inviteRoomVariant,
  normalizeRoomCode,
  normalizeUsername,
  parseSessionToken,
  validUsername,
  SOCIAL_ONLINE_GAMES,
  gameJoinPath,
} from "./social-core.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function socialNamespace(env) {
  return env?.SOCIAL_USERS || env?.BOARD_ROOMS || null;
}

function socialObjectName(env, username) {
  const normalized = normalizeUsername(username);
  return env?.SOCIAL_USERS ? `user:${normalized}` : `social:user:${normalized}`;
}

function stubFor(env, username) {
  const namespace = socialNamespace(env);
  if (!namespace) return null;
  const normalized = normalizeUsername(username);
  if (!validUsername(normalized)) return null;
  return namespace.get(namespace.idFromName(socialObjectName(env, normalized)));
}

async function readJson(response) {
  return response.json().catch(() => ({}));
}

function bearer(request) {
  const value = String(request.headers.get("authorization") || "");
  return value.toLowerCase().startsWith("bearer ") ? value.slice(7).trim() : "";
}

export async function authenticate(request, env) {
  const parsed = parseSessionToken(bearer(request));
  if (!parsed) return null;
  const stub = stubFor(env, parsed.username);
  if (!stub) return null;
  const response = await stub.fetch("https://social.internal/validate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ secret: parsed.secret }),
  });
  if (!response.ok) return null;
  const data = await readJson(response);
  return { ...parsed, stub, profile: data.profile };
}

export const getSocialStub = stubFor;

async function requireAuth(request, env) {
  const auth = await authenticate(request, env);
  if (!auth) return { response: json({ ok: false, error: "unauthorized" }, 401), auth: null };
  return { response: null, auth };
}

async function publicProfile(env, username, card = false) {
  const stub = stubFor(env, username);
  if (!stub) return null;
  const response = await stub.fetch("https://social.internal/public" + (card ? "?card=1" : ""));
  if (!response.ok) return null;
  const data = await readJson(response);
  return data.profile || null;
}

async function call(stub, path, body = {}) {
  const response = await stub.fetch(`https://social.internal${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { response, data: await readJson(response) };
}

async function validateInviteRoom(env, game, roomCode) {
  const challenge=['focus','cipher','wordbomb','chaos'].includes(game),shared=challenge||['party','quiz','serpent','picture','sudoku','paths','hockey','tanks','tower','ten'].includes(game)||game==='tournament'||game==='jelly',namespace=shared?env?.ROOMS:env?.BOARD_ROOMS;
  if(!namespace)return {ok:false,status:503,error:'محرك الغرفة غير متاح'};
  try {
    const prefix=challenge?'challenge:':{jelly:'jelly:',tournament:'tournament:',tanks:'tanks:',tower:'tower:',ten:'ten:',hockey:'hockey:',party:'party:',picture:'picture:',serpent:'__serpent__:',sudoku:'sudoku:',paths:'paths:'}[game]||'',hostname=challenge?'challenge':{jelly:'jelly',tournament:'tournament',tanks:'tanks',tower:'tower',ten:'ten',hockey:'hockey',party:'party',picture:'picture',serpent:'serpent',sudoku:'sudoku',paths:'paths',quiz:'room'}[game]||'board';
    const stub=namespace.get(namespace.idFromName(prefix+roomCode));
    const response=await stub.fetch('https://'+hostname+'.internal/status');
    const data = await readJson(response);
    if (!response.ok || !data.ok) return { ok: false, status: 404, error: "الغرفة غير موجودة" };
    if (data.game !== game && (game !== "quiz" || data.game)) return { ok: false, status: 409, error: "رمز الغرفة يخص لعبة أخرى" };
    if(data.partyReserved||data.reservedInviteOnly)return {ok:false,status:409,error:'الغرفة مخصصة لمشاركي المجموعة'};
    if (data.status !== "lobby" && !(["sudoku","paths"].includes(game)&&data.status==="countdown") && !(challenge&&data.status==="finished")) return { ok: false, status: 409, error: "لا يمكن إرسال دعوة بعد بدء المباراة" };
    const count=Array.isArray(data.players)?data.players.length:Number(data.players),limit=Number(data.playerLimit||data.capacity);
    if(Number.isFinite(count)&&limit>0&&count>=limit)return {ok:false,status:409,error:'الغرفة ممتلئة؛ أنشئ غرفة جديدة لأصدقائك'};
    return { ok: true, variant: inviteRoomVariant(data.variant||data.mode||data.unoMode) };
  } catch {
    return { ok: false, status: 503, error: "تعذر التحقق من الغرفة" };
  }
}

export async function handleSocialRequest(request, env, options = {}) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/social")) return null;
  if (!socialNamespace(env)) return json({ ok: false, error: "نظام الأصدقاء غير مفعّل على السيرفر" }, 503);

  const authPath = ["/api/social/signup", "/api/social/login", "/api/social/recovery/reset"].includes(url.pathname);
  const photoView = request.method === "GET" && /^\/api\/social\/photo\/[a-zA-Z0-9_]{3,20}$/.test(url.pathname);
  const limited = options.rateLimit && !photoView
    ? await options.rateLimit(request, env, authPath ? "social-auth" : "social-api", authPath ? 30 : 180, 60_000)
    : null;
  if (limited) return limited;

  if (request.method === "POST" && url.pathname === "/api/social/signup") {
    const body = await request.json().catch(() => ({}));
    const username = normalizeUsername(body.username);
    const stub = stubFor(env, username);
    if (!stub) return json({ ok: false, error: "اسم المستخدم غير صالح" }, 400);
    return stub.fetch("https://social.internal/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, displayName: body.displayName, password: body.password }),
    });
  }

  if (request.method === "POST" && url.pathname === "/api/social/login") {
    const body = await request.json().catch(() => ({}));
    const username = normalizeUsername(body.username);
    const stub = stubFor(env, username);
    if (!stub) return json({ ok: false, error: "بيانات الدخول غير صحيحة" }, 401);
    return stub.fetch("https://social.internal/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: body.password }),
    });
  }

  if(url.pathname==='/api/social/recovery/reset'&&request.method==='POST'){
    const body=await request.json().catch(()=>({})),stub=stubFor(env,body.username);if(!stub)return json({ok:false,error:'تعذّر الاسترجاع. تحقق من اسم المستخدم والرمز وصلاحيته.'},400);
    return await stub.fetch('https://social.internal/recovery/reset',{method:'POST',body:JSON.stringify({code:body.code,password:body.password})});
  }
  if(['/api/social/recovery/codes','/api/social/recovery/status'].includes(url.pathname)&&request.method==='POST'){
    const {response,auth}=await requireAuth(request,env);if(response)return response;const body=await request.json().catch(()=>({})),result=await call(auth.stub,url.pathname.slice('/api/social'.length),{secret:auth.secret,password:body.password});return json(result.data,result.response.status);
  }
  if (request.method === "POST" && url.pathname === "/api/social/logout") {
    const parsed = parseSessionToken(bearer(request));
    if (!parsed) return json({ ok: true });
    const stub = stubFor(env, parsed.username);
    if (stub) await call(stub, "/logout", { secret: parsed.secret });
    return json({ ok: true });
  }

  if (request.method === "POST" && url.pathname === "/api/social/account/delete") {
    const parsed = parseSessionToken(bearer(request));
    if (!parsed) return json({ ok: false, error: "سجّل دخولك أول" }, 401);
    const stub = stubFor(env, parsed.username);
    if (!stub) return json({ ok: false, error: "الحساب غير موجود" }, 404);
    const body = await request.json().catch(() => ({}));
    const result = await call(stub, "/account/delete", { secret: parsed.secret, password: String(body?.password || "").slice(0, 200) });
    return json(result.data, result.response.status);
  }

  if(url.pathname==='/api/social/gifts'){
    const {response,auth}=await requireAuth(request,env);
    if(response)return response;
    if(request.method==='GET'){
      const result=await call(auth.stub,'/gift/list',{secret:auth.secret});
      return json(result.data,result.response.status);
    }
    if(request.method!=='POST')return json({ok:false,error:'method_not_allowed'},405);
    const validateRoom=async(room,to,born)=>{
      if(!env?.BOARD_ROOMS)return false;
      try{
        const board=env.BOARD_ROOMS.get(env.BOARD_ROOMS.idFromName(room.code));
        const response=await board.fetch('https://board.internal/gift-context',{method:'POST',body:JSON.stringify({room,from:auth.username,fromBorn:auth.profile?.createdAt,to,born})});
        return response.ok;
      }catch{return false;}
    };
    const result=await sendGift(auth,request,name=>stubFor(env,name),call,name=>publicProfile(env,name),validateRoom);
    const gift=result.data?.gift;
    let announced=false;
    if(gift?.state==='delivered'&&gift.room&&gift.from===auth.username&&env.BOARD_ROOMS){
      try{
        const room=env.BOARD_ROOMS.get(env.BOARD_ROOMS.idFromName(gift.room.code));
        const response=await room.fetch('https://board.internal/gift-announcement',{method:'POST',body:JSON.stringify({gift})});
        announced=response.ok;
      }catch{}
    }
    // Return the sender's authoritative account after the debit/refund, even
    // for a pending or replayed receipt. This response is private to the sender.
    let wallet=null;
    if(gift){try{
      const current=await call(auth.stub,'/career/get',{secret:auth.secret});
      if(current.response.ok&&current.data?.career)wallet={...current.data,username:auth.username};
    }catch{}}
    return json({...result.data,...(gift?.room?{announced}:{}),...(wallet?{wallet}:{})},result.status);
  }

  if (request.method === "GET" && url.pathname === "/api/social/me") {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const result = await call(auth.stub, "/dashboard", { secret: auth.secret });
    return json(result.data, result.response.status);
  }

  if (request.method==='GET'&&url.pathname==='/api/social/announcement') {
    const result=await call(stubFor(env,OWNER_USERNAME),'/announcement');
    return json(result.data,result.response.status);
  }
  // 32.1.0: the owner sees who is on the site right now: per game, per room, signed in or guest
  if (url.pathname === '/api/social/admin/live' || url.pathname === '/api/social/admin/stability' || url.pathname === '/api/social/admin/visits' || url.pathname === '/api/social/admin/daily' || url.pathname === '/api/social/admin/sales') {
    if (request.method !== 'GET') return json({ ok: false, error: 'method_not_allowed' }, 405);
    const { response, auth } = await requireAuth(request, env); if (response) return response;
    if (!isOwner(auth.profile)) return json({ ok: false, error: 'forbidden' }, 403);
    if (!env?.BOARD_ROOMS) return json({ ok: false, error: 'unavailable' }, 503);
    const report=url.pathname.endsWith('/stability'),sales=url.pathname.endsWith('/sales');
    const stub=env.BOARD_ROOMS.get(env.BOARD_ROOMS.idFromName(report?HEALTH_OBJECT:sales?LEDGER_ID:PRESENCE_OBJECT));
    const endpoint=sales?'https://ledger.internal/sales'+url.search:url.pathname.endsWith('/daily')?'https://presence.internal/daily':report?'https://health.internal/summary':url.pathname.endsWith('/visits')?'https://presence.internal/visits'+url.search:'https://presence.internal/summary';
    const res=await stub.fetch(endpoint);
    return Response.json(await readJson(res),{status:res.status,headers:{'cache-control':'private, no-store'}});
  }
  if (/^\/api\/social\/admin(?:\/(account|action))?$/.test(url.pathname)) {
    const {response,auth}=await requireAuth(request,env);if(response)return response;
    if(!isOwner(auth.profile))return json({ok:false,error:'forbidden'},403);
    const action=url.pathname.split('/')[4]||'get';
    if((action==='action'&&request.method!=='POST')||(action!=='action'&&request.method!=='GET'))return json({ok:false,error:'method_not_allowed'},405);
    const body=action==='action'?await request.json().catch(()=>({})):action==='account'?{username:url.searchParams.get('username')}:{};
    const result=await call(auth.stub,'/admin/'+action,{...body,secret:auth.secret});
    return json(result.data,result.response.status);
  }
  if (/^\/api\/social\/career(?:\/(practice|purchase|equip|rename|daily|claim|bundle|cart|journey|gems|spend|stake|payout))?$/.test(url.pathname)) {
    const {response, auth}=await requireAuth(request,env);
    if(response)return response;
    const action=url.pathname.split('/')[4]||'get';
    if ((action==='get'&&request.method!=='GET')||(action!=='get'&&request.method!=='POST'))return json({ok:false,error:'method_not_allowed'},405);
    const body=action==='get'?{}:await request.json().catch(()=>({}));
    const result=await call(auth.stub,'/career/'+action,{...body,secret:auth.secret});
    return json({...result.data,username:auth.username},result.response.status);
  }

  // 33.9.4: pictures — set your own, see anyone's, report one, and the owner's review list
  const photoMatch = url.pathname.match(/^\/api\/social\/photo\/([a-zA-Z0-9_]{3,20})$/);
  if (request.method === "GET" && photoMatch) {
    const stub = stubFor(env, photoMatch[1]);
    if (!stub) return new Response(null, { status: 404 });
    const etag = request.headers.get("if-none-match");
    const res = await stub.fetch("https://social.internal/photo/get", { headers: etag ? { "if-none-match": etag } : {} });
    const headers = new Headers(res.headers);
    if (!url.searchParams.has("v")) headers.set("cache-control", "no-store");
    return new Response(res.body, { status: res.status, headers });
  }
  if (request.method === "POST" && url.pathname === "/api/social/photo") {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const body = await request.json().catch(() => ({}));
    const result = await call(auth.stub, "/photo/set", { secret: auth.secret, photo: body.photo });
    return json(result.data, result.response.status);
  }
  if (request.method === "POST" && url.pathname === "/api/social/report") {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const body = await request.json().catch(() => ({}));
    const other = normalizeUsername(body.username);
    const stub = validUsername(other) && other !== auth.username ? stubFor(env, other) : null;
    if (!stub) return json({ ok: false, error: "اسم المستخدم غير صالح" }, 400);
    if (body.kind === 'player') {
      const origin = ['profile','lounge','dm'].includes(body.origin) ? body.origin : 'profile';
      const target = await publicProfile(env,other);
      if (!target) return json({ok:false,error:'الحساب غير موجود'},404);
      const owner = stubFor(env, OWNER_USERNAME);
      const result = await call(owner, '/moderation/player', {username:other, origin, reporter:auth.username});
      return json(result.response.ok ? {ok:true} : {ok:false,error:'تعذّر تسليم البلاغ. حاول مرة ثانية.'}, result.response.status);
    }
    const result = await call(stub, "/photo/report", { reporter: auth.username });
    if (result.response.ok && result.data.first) {
      const owner = stubFor(env, OWNER_USERNAME);
      if (owner) await call(owner, "/moderation/add", { username: other, reports: result.data.reports, hidden: result.data.hidden }).catch(() => null);
    }
    return json(result.response.ok ? { ok: true } : result.data, result.response.status);
  }
  if (url.pathname === "/api/social/moderation") {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    if (!isOwner(auth.profile)) return json({ ok: false, error: "forbidden" }, 403);
    if (request.method === "GET") { const result = await call(auth.stub, "/moderation/list", { secret: auth.secret }); return json(result.data, result.response.status); }
    if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
    const body = await request.json().catch(() => ({}));
    const other = normalizeUsername(body.username), stub = validUsername(other) ? stubFor(env, other) : null;
    if (stub && body.action === 'reviewed') {
      const result = await call(auth.stub,'/moderation/reviewed',{username:other,at:body.at,secret:auth.secret});
      return json(result.data,result.response.status);
    }
    if (!stub || !["remove", "keep"].includes(body.action)) return json({ ok: false, error: "invalid" }, 400);
    await call(stub, "/photo/moderate", { actor: OWNER_USERNAME, action: body.action });
    await call(auth.stub, "/moderation/done", { username: other });
    return json({ ok: true });
  }

  const rival=url.pathname.match(/^\/api\/social\/rivals\/([a-zA-Z0-9_]{3,20})$/);
  if(request.method==='GET'&&rival){
    const {response,auth}=await requireAuth(request,env);if(response)return response;
    const other=await publicProfile(env,normalizeUsername(rival[1]));
    if(!other||other.username===auth.username)return json({ok:false,error:'not_found'},404);
    const result=await call(auth.stub,'/rival',{secret:auth.secret,peer:other.username,born:other.createdAt});
    return json(result.data,result.response.status);
  }
  const profileMatch = url.pathname.match(/^\/api\/social\/users\/([a-zA-Z0-9_]{3,20})$/);
  if (request.method === "GET" && profileMatch) {
    const profile = await publicProfile(env, profileMatch[1], true);
    return profile ? json({ ok: true, profile }) : json({ ok: false, error: "الحساب غير موجود" }, 404);
  }

  if (request.method === "POST" && url.pathname === "/api/social/friends/request") {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const body = await request.json().catch(() => ({}));
    const targetUsername = normalizeUsername(body?.username);
    if (!validUsername(targetUsername) || targetUsername === auth.username) return json({ ok: false, error: "اسم المستخدم غير صالح" }, 400);
    const targetProfile = await publicProfile(env, targetUsername);
    if (!targetProfile) return json({ ok: false, error: "الحساب غير موجود" }, 404);
    const targetStub = stubFor(env, targetUsername);
    const inbound = await call(targetStub, "/friend/incoming", { username: auth.username, displayName: auth.profile.displayName });
    if (!inbound.response.ok) return json(inbound.data, inbound.response.status);
    if (inbound.data.alreadyFriends) return json({ ok: true, alreadyFriends: true });
    const outgoing = await call(auth.stub, "/friend/outgoing", { username: targetUsername, displayName: targetProfile.displayName });
    if (!outgoing.response.ok) {
      await call(targetStub, "/friend/remove-incoming", { username: auth.username });
      return json(outgoing.data, outgoing.response.status);
    }
    return json({ ok: true, request: { username: targetUsername, displayName: targetProfile.displayName } }, 201);
  }

  if (request.method === "POST" && url.pathname === "/api/social/friends/respond") {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const body = await request.json().catch(() => ({}));
    const otherUsername = normalizeUsername(body.username);
    if (!validUsername(otherUsername)) return json({ ok: false, error: "اسم المستخدم غير صالح" }, 400);
    const otherProfile = await publicProfile(env, otherUsername);
    if (!otherProfile) return json({ ok: false, error: "الحساب غير موجود" }, 404);
    const currentDashboard = await call(auth.stub, "/dashboard", { secret: auth.secret });
    if (!currentDashboard.response.ok) return json({ ok: false, error: "unauthorized" }, 401);
    const hasIncoming = (currentDashboard.data.incoming || []).some((item) => item.username === otherUsername);
    if (!hasIncoming) return json({ ok: false, error: "لا يوجد طلب صداقة وارد من هذا المستخدم" }, 409);
    const otherStub = stubFor(env, otherUsername);
    if (!body.accept) {
      await Promise.allSettled([
        call(auth.stub, "/friend/remove-incoming", { username: otherUsername }),
        call(otherStub, "/friend/remove-outgoing", { username: auth.username }),
      ]);
      return json({ ok: true, accepted: false });
    }

    const currentPublic = await publicProfile(env, auth.username);
    const addOther = await call(otherStub, "/friend/add", {
      username: auth.username,
      displayName: currentPublic?.displayName || auth.profile.displayName,
      online: currentPublic?.online,
      lastSeen: currentPublic?.lastSeen,
    });
    if (!addOther.response.ok) return json(addOther.data, addOther.response.status);

    const addCurrent = await call(auth.stub, "/friend/add", {
      username: otherUsername,
      displayName: otherProfile.displayName,
      online: otherProfile.online,
      lastSeen: otherProfile.lastSeen,
    });
    if (!addCurrent.response.ok) {
      await call(otherStub, "/friend/remove", { username: auth.username });
      return json(addCurrent.data, addCurrent.response.status);
    }
    return json({ ok: true, accepted: true, friend: addCurrent.data.friend });
  }

  const friendMatch = url.pathname.match(/^\/api\/social\/friends\/([a-zA-Z0-9_]{3,20})$/);
  if (request.method === "DELETE" && friendMatch) {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const other = normalizeUsername(friendMatch[1]);
    const otherStub = stubFor(env, other);
    await Promise.allSettled([
      call(auth.stub, "/friend/remove", { username: other }),
      otherStub ? call(otherStub, "/friend/remove", { username: auth.username }) : Promise.resolve(),
    ]);
    return json({ ok: true });
  }

  if (request.method === "POST" && url.pathname === "/api/social/block") {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const body = await request.json().catch(() => ({}));
    const other = normalizeUsername(body.username);
    if (!validUsername(other) || other === auth.username) return json({ ok: false, error: "اسم المستخدم غير صالح" }, 400);
    const otherStub = stubFor(env, other);
    const result = await call(auth.stub, "/friend/block", { username: other });
    if (!result.response.ok || !result.data?.ok) return json({ ok: false, error: "تعذّر حظر اللاعب. حاول مرة ثانية." }, result.response.ok ? 502 : result.response.status);
    if (otherStub) {
      await Promise.allSettled([
        call(otherStub, "/friend/remove", { username: auth.username }),
        call(otherStub, "/friend/remove-incoming", { username: auth.username }),
        call(otherStub, "/friend/remove-outgoing", { username: auth.username }),
      ]);
    }
    return json({ ok: true });
  }

  if (request.method === "POST" && url.pathname === "/api/social/unblock") {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const body = await request.json().catch(() => ({}));
    const result = await call(auth.stub, "/friend/unblock", { username: body.username });
    return json(result.data, result.response.status);
  }

  if (request.method === "POST" && url.pathname === "/api/social/settings") {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const body = await request.json().catch(() => ({}));
    const result = await call(auth.stub, "/settings", {
      secret: auth.secret,
      allowInvites: body.allowInvites,
      showOnline: body.showOnline,
      allowMessages: body.allowMessages,
    });
    return json(result.data, result.response.status);
  }

  // 33.56.0: phone notifications: the public key, and this phone joining or leaving the account
  if (request.method === "GET" && url.pathname === "/api/social/push/key") {
    const ns = socialNamespace(env);
    if (!ns) return json({ ok: false, error: "unavailable" }, 503);
    const res = await ns.get(ns.idFromName(PUSH_VAPID_OBJECT)).fetch("https://social.internal/push/vapid", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    const keys = await readJson(res);
    return keys?.publicKey ? json({ ok: true, publicKey: keys.publicKey }) : json({ ok: false, error: "unavailable" }, 503);
  }
  if (request.method === "POST" && (url.pathname === "/api/social/push/subscribe" || url.pathname === "/api/social/push/unsubscribe")) {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const body = await request.json().catch(() => ({}));
    const stub = stubFor(env, auth.username);
    if (!stub) return json({ ok: false, error: "unavailable" }, 503);
    const subscribe = url.pathname.endsWith("/subscribe");
    const result = await call(stub, subscribe ? "/push/subscribe" : "/push/unsubscribe", subscribe ? { subscription: body?.subscription } : { endpoint: body?.endpoint });
    return json(result.data, result.response.status);
  }

  if (request.method === "POST" && url.pathname === "/api/social/invites/check") {
    const {response} = await requireAuth(request, env);
    if (response) return response;
    const body = await request.json().catch(() => null);
    const code = normalizeRoomCode(body?.roomCode), game = normalizeInviteGame(body?.game,code);
    if (!code || !SOCIAL_ONLINE_GAMES.has(game)) return json({ok:false,error:'بيانات الدعوة غير صالحة'},400);
    const room = await validateInviteRoom(env, game, code);
    return json(room.ok?{...room,game,roomCode:code,joinPath:gameJoinPath(game,code,room.variant)}:room, room.ok ? 200 : room.status);
  }

  if (request.method === "POST" && url.pathname === "/api/social/invites") {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const body = await request.json().catch(() => ({}));
    const targetUsername = normalizeUsername(body?.username);
    const roomCode = normalizeRoomCode(body?.roomCode);
    const game = normalizeInviteGame(body?.game,roomCode);
    // 33.6.0: only the journey has kinds of challenge (paths/jewels). A room's own mode (classic, teams…)
    // travels with its code, so the board-game lobbies' «variant: classic» no longer turns the invite away.
    let variant=game==='journey'&&['paths','jewels'].includes(body.variant)?body.variant:undefined;
    if (!validUsername(targetUsername) || !game || (body?.roomCode && !roomCode)) return json({ ok: false, error: "بيانات الدعوة غير صالحة" }, 400);
    const targetStub = stubFor(env, targetUsername);
    if (!targetStub || !(await publicProfile(env, targetUsername))) return json({ ok: false, error: "الحساب غير موجود" }, 404);
    if (roomCode) {
      if (!SOCIAL_ONLINE_GAMES.has(game)) return json({ ok: false, error: "هذه اللعبة لا تستخدم غرفًا خاصة" }, 400);
      const room = await validateInviteRoom(env, game, roomCode);
      if (!room.ok) return json({ ok: false, error: room.error }, room.status);
      variant=room.variant;
    }
    const result = await call(targetStub, "/invite/incoming", {
      username: auth.username,
      displayName: cleanDisplayName(auth.profile.displayName),
      game,
      roomCode,
      variant,
    });
    return json(result.data, result.response.status);
  }

  // 33.33.0: messages between friends. The sender is always the signed-in account; the receiver decides
  // (friends only, not blocked, messages not switched off) before the sender keeps its own copy.
  if (request.method === "POST" && url.pathname === "/api/social/dm/send") {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const body = await request.json().catch(() => ({}));
    const to = normalizeUsername(body?.username);
    if (!validUsername(to) || to === auth.username) return json({ ok: false, error: "اختر صديق" }, 400);
    const clean = cleanChat(body?.text, DM_MAX);
    if (!clean.ok) return json({ ok: false, error: clean.error }, 400);
    const targetStub = stubFor(env, to);
    if (!targetStub) return json({ ok: false, error: "الحساب غير موجود" }, 404);
    const rate = await call(auth.stub, "/dm/rate", {});
    if (!rate.response.ok) return json(rate.data, rate.response.status);
    const message = { id: crypto.randomUUID(), at: Date.now(), text: clean.text };
    const delivered = await call(targetStub, "/dm/incoming", { ...message, from: auth.username, displayName: cleanDisplayName(auth.profile.displayName) });
    if (!delivered.response.ok) return json(delivered.data, delivered.response.status);
    const peer = await publicProfile(env, to);
    const kept = await call(auth.stub, "/dm/outgoing", { ...message, to, displayName: cleanDisplayName(peer?.displayName || to) });
    return json(kept.data, kept.response.status);
  }
  if (request.method === "GET" && url.pathname === "/api/social/dm/list") {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const result = await call(auth.stub, "/dm/list", {});
    return json(result.data, result.response.status);
  }
  if (request.method === "GET" && url.pathname === "/api/social/dm/thread") {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const result = await call(auth.stub, "/dm/thread", { username: url.searchParams.get("username") });
    return json(result.data, result.response.status);
  }

  if (request.method === "POST" && url.pathname === "/api/social/notifications/read") {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const body = await request.json().catch(() => ({}));
    const result = await call(auth.stub, "/notifications/read", { ids: body.ids });
    return json(result.data, result.response.status);
  }

  // 33.46.0: an invite to play, posted in «الساحة» as a card with «انضم». The room is checked here (it must
  // still be gathering players), and the lounge only ever gets the game, the code and a path we built.
  if (request.method === "POST" && url.pathname === "/api/social/lounge/invite") {
    const { response, auth } = await requireAuth(request, env);
    if (response) return response;
    const lounge = env.BOARD_ROOMS?.get(env.BOARD_ROOMS.idFromName(LOUNGE_OBJECT));
    if (!lounge) return json({ ok: false, error: "الساحة غير متاحة الحين" }, 503);
    const body = await request.json().catch(() => ({}));
    const roomCode = body?.roomCode ? normalizeRoomCode(body.roomCode) : "", game = normalizeInviteGame(body?.game,roomCode);
    let variant = game === 'journey' && ['paths', 'jewels'].includes(body?.variant) ? body.variant : undefined;
    if (!game || (body?.roomCode && !roomCode)) return json({ ok: false, error: "بيانات الدعوة غير صالحة" }, 400);
    if (roomCode) {
      if (!SOCIAL_ONLINE_GAMES.has(game)) return json({ ok: false, error: "هذه اللعبة لا تستخدم غرفًا خاصة" }, 400);
      const room = await validateInviteRoom(env, game, roomCode);
      if (!room.ok) return json({ ok: false, error: room.error }, room.status);
      variant=room.variant;
    }
    const path = gameJoinPath(game, roomCode, variant);
    if (!path || !path.startsWith('/')) return json({ ok: false, error: "بيانات الدعوة غير صالحة" }, 400);
    const title = cleanChat(String(body?.title || ''), 30);
    return lounge.fetch(new Request("https://lounge.internal/invite", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
      username: auth.username,
      name: cleanDisplayName(auth.profile?.displayName || auth.username),
      photo: auth.profile?.photo || null,
      owner: auth.profile?.role === "owner",
      game, code: roomCode, path, title: title.ok ? title.text : "",
    }) }));
  }

  // 33.33.0: «الساحة», the public room. Accounts only; the room is told who you are, you never tell it.
  if (url.pathname === "/api/social/lounge/ws" || url.pathname === "/api/social/lounge/recent") {
    const lounge = env.BOARD_ROOMS?.get(env.BOARD_ROOMS.idFromName(LOUNGE_OBJECT));
    if (!lounge) return json({ ok: false, error: "الساحة غير متاحة الحين" }, 503);
    if (url.pathname === "/api/social/lounge/recent") {
      const { response } = await requireAuth(request, env);
      if (response) return response;
      return lounge.fetch(new Request("https://lounge.internal/recent"));
    }
    if (request.headers.get("Upgrade") !== "websocket") return json({ ok: false, error: "WebSocket required" }, 426);
    const protocols = String(request.headers.get("Sec-WebSocket-Protocol") || "").split(",").map((x) => x.trim()).filter(Boolean);
    if (!protocols.includes("busraj-lounge-v1")) return json({ ok: false, error: "WebSocket protocol required" }, 426);
    const token = protocols.find((x) => x.startsWith("st."))?.slice(3) || "";
    const auth = await authenticate(new Request(request.url, { headers: { authorization: "Bearer " + token } }), env);
    if (!auth) return json({ ok: false, error: "unauthorized" }, 401);
    const headers = new Headers(request.headers);
    headers.set("Sec-WebSocket-Protocol", "busraj-lounge-v1");
    headers.set("x-lounge-user", auth.username);
    headers.set("x-lounge-name", cleanDisplayName(auth.profile?.displayName || auth.username));
    headers.set("x-lounge-photo", JSON.stringify(auth.profile?.photo || null));
    headers.set("x-lounge-owner", auth.profile?.role === "owner" ? "1" : "0");
    return lounge.fetch(new Request("https://lounge.internal/ws", { method: "GET", headers }));
  }

  if (request.method === "GET" && url.pathname === "/api/social/ws") {
    if (request.headers.get("Upgrade") !== "websocket") return json({ ok: false, error: "WebSocket required" }, 426);
    const protocols = String(request.headers.get("Sec-WebSocket-Protocol") || "")
      .split(",").map((x) => x.trim()).filter(Boolean);
    if (!protocols.includes("busraj-social-v1")) return json({ ok: false, error: "WebSocket protocol required" }, 426);
    const token = protocols.find((x) => x.startsWith("st."))?.slice(3) || "";
    const parsed = parseSessionToken(token);
    if (!parsed) return json({ ok: false, error: "unauthorized" }, 401);
    const stub = stubFor(env, parsed.username);
    if (!stub) return json({ ok: false, error: "unauthorized" }, 401);
    const valid = await call(stub, "/validate", { secret: parsed.secret });
    if (!valid.response.ok) return json({ ok: false, error: "unauthorized" }, 401);
    const headers = new Headers(request.headers);
    headers.set("x-social-auth", "1");
    headers.set("Sec-WebSocket-Protocol", "busraj-social-v1");
    return stub.fetch(new Request("https://social.internal/ws", { method: "GET", headers }));
  }

  return json({ ok: false, error: "not_found" }, 404);
}
