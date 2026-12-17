// A queue reply holds a seat on the destination room until its handshake.
const HOLD_MS = 12_000;
const QUEUE_MS = 60_000;
const MAX_OPEN = 10;

export function liveArenaHolds(room, now = Date.now()) {
  return (room.seatHolds || []).filter(hold => hold.until > now);
}

export function reserveArenaSeat(room, ticketed, now = Date.now()) {
  if (!room.quick || room.partyLink || room.tournament || room.status !== 'lobby') return null;
  const holds = liveArenaHolds(room, now);
  room.seatHolds = holds;
  if (room.players.length + holds.length >= room.capacity) return null;
  const hold = { ticket: crypto.randomUUID().replaceAll('-', ''), ticketed: ticketed === true, until: now + HOLD_MS };
  holds.push(hold);
  return hold;
}

export function claimArenaSeat(room, ticket, now = Date.now()) {
  const holds = liveArenaHolds(room, now);
  room.seatHolds = holds;
  if (ticket) {
    const index = holds.findIndex(hold => hold.ticketed && hold.ticket === ticket);
    if (index < 0) return false;
    holds.splice(index, 1);
    return true;
  }
  // A cached client can still join using just the room code after queueing.
  const legacy = holds.findIndex(hold => !hold.ticketed);
  if (legacy >= 0) {
    holds.splice(legacy, 1);
    return true;
  }
  return room.players.length + holds.length < room.capacity;
}

export async function assignArenaSeat({ storage, key, ticketed, code, initialize, reserve, unavailable, now = Date.now() }) {
  const saved = await storage.get(key);
  const candidates = (Array.isArray(saved) ? saved : saved?.code ? [saved] : []).filter(room => room.until > now);
  const assign = async roomCode => {
    const res = await reserve(roomCode, ticketed);
    if (!res.ok) return null;
    const {ticket, until} = await res.json();
    return Response.json({ok:true, code:roomCode, ...(ticketed ? {ticket, expiresAt:until}: {})}, {headers:{'cache-control':'no-store'}});
  };
  for (const room of candidates) {
    const result = await assign(room.code);
    if (result) return result;
  }
  for (let n = 0; n < 8; n++) {
    const roomCode = code();
    const made = await initialize(roomCode);
    if (made.status !== 201) continue;
    const result = await assign(roomCode);
    if (!result) continue;
    candidates.push({code:roomCode, until:now+QUEUE_MS});
    // New players still get matched to earlier waiting rooms once holds lapse.
    await storage.put(key,candidates.slice(-MAX_OPEN));
    return result;
  }
  return Response.json({ok:false,error:unavailable},{status:503,headers:{'cache-control':'no-store'}});
}
