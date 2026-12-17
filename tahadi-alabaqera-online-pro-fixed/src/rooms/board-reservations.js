// The room, not the matchmaker, owns capacity. A paid or free table never
// replaces a promised human with a bot before the short hold expires.
export const SEAT_HOLD_MS=12000;
export function activeBoardHolds(room,now=Date.now()){
 return (room.seatHolds||[]).filter(h=>h.expires>now);
}
export function holdBoardSeat(room,{account=null,ticketed=false,now=Date.now(),key=()=>crypto.randomUUID().replaceAll('-','')}={}){
 if(!room?.publicMatch||room.status!=='lobby'||room.expiresAt<=now||room.lobbyDeadline&&room.lobbyDeadline<=now)return null;
 const holds=room.seatHolds=activeBoardHolds(room,now);
 if(account){
  const player=room.order.map(id=>room.players[id]).find(p=>p?.username===account);
  if(player)return {key:'',expires:room.expiresAt};
  const prior=holds.find(h=>h.account===account&&h.ticketed===ticketed);
  if(prior)return prior;
 }
 if(room.order.length+holds.length>=room.playerLimit)return null;
 const hold={key:key(),account,ticketed,expires:now+SEAT_HOLD_MS};holds.push(hold);return hold;
}
export function boardSeatAdmission(room,{account=null,ticket='',now=Date.now()}={}){
 const holds=room.seatHolds=activeBoardHolds(room,now);
 const at=ticket?holds.findIndex(h=>h.ticketed&&h.key===ticket&&h.account===account)
   :holds.findIndex(h=>!h.ticketed&&(!h.account||h.account===account));
 if(ticket&&at<0)return 'reservation_expired';
 if(room.order.length>=room.playerLimit||at<0&&room.order.length+holds.length>=room.playerLimit)return 'room_full';
 if(at>=0)holds.splice(at,1);
 return null;
}
