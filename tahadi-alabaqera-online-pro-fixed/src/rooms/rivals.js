// Only finished, individual boards with two different account holders count.
export function rivals(room) {
 if(room.status!=='finished'||room.order.length!==2||!room.startedAt||room.partyLink||room.tournament||room.poolStake)return null;
 const pair=room.order.map(id=>room.players[id]);
 if(pair.some(p=>!p?.username||p.bot||!p.accountBirth)||pair[0].username===pair[1].username)return null;
 if(!['snakes','zahra','monopoly','dice','billiards','carrom','jewels','pegs'].includes(room.game))return null;
 if(![-1,0,1].includes(room.state?.winner)||room.state?.teams)return null;
 return pair;
}
export function duelResult(room,index) {
 const pair=rivals(room);if(!pair)return null;
 const peer=pair[1-index],winner=room.state.ties?.length>1?-1:room.state.winner;
 return {self:pair[index].accountBirth,peer:peer.username,born:peer.accountBirth,at:room.startedAt,
   outcome:winner===-1?'draw':index===winner?'win':'loss'};
}
export function canRevenge(room){
 const pair=rivals(room);
 return !!(pair&&!room.publicMatch&&pair.every(p=>p.connected)&&(room.game!=='billiards'||room.skillReported!==false));
}
