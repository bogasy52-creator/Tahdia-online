// Only a continuously present participant can advance by no-show. Two present
// participants (or nobody) cancel the countdown; a different participant starts a new one.
export function refreshCupWait(room, players, now=Date.now()) {
  if (!room?.tournament || room.status !== 'lobby') return null;
  const present = players.filter(p => p?.connected && !p.bot && p.username);
  const candidate = present.length === 1 ? present[0].username : null;
  if (!candidate) {
    room.cupWaitFrom = 0;
    room.cupWaitUser = null;
    return null;
  }
  if (!room.cupWaitFrom || room.cupWaitUser !== candidate) {
    room.cupWaitFrom = now;
    room.cupWaitUser = candidate;
  }
  return candidate;
}

export function cupNoShowWinner(room, players, delay, now=Date.now()) {
  const candidate = refreshCupWait(room, players, now);
  return candidate && now >= room.cupWaitFrom + delay ? candidate : null;
}
