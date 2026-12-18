import {HEALTH_OBJECT} from './stability.js';
import {presencePage} from '../presence/presence-registry.js';

// Never advance game state from a client message. Re-arm the normal Durable
// Object alarm only when a scheduled action is overdue and no alarm is imminent.
export function dueAt(room){
 if(!room)return Infinity;
 const times=[];
 if(room.status==='playing'){
  times.push(room.turnDeadline);
  if(room.game==='baloot')times.push(room.nextHandAt);
  if(room.game==='pegs')times.push(room.pegsBotAt);
  if(room.game==='jewels')times.push(room.jewelsBotAt);
 }else if(room.status==='lobby'&&(room.publicMatch||room.partyLink))times.push(room.lobbyDeadline);
 return Math.min(...times.filter(n=>Number.isFinite(n)&&n>0));
}
export async function checkRoom(host,release,now=Date.now()){
 const room=host.room;
 if(dueAt(room)>now-5000||host.nextRecovery>now||room.expiresAt<=now)return false;
 host.nextRecovery=now+30000;
 const storage=host.ctx.storage,alarm=await storage.getAlarm();
 if(alarm!=null&&alarm>=now-2000&&alarm<=now+1500)return false;
 if(host.room!==room||dueAt(room)>now-5000)return false;
 await storage.setAlarm(now+100);
 const game=presencePage(room.game==='zahra'?'ludo':room.game);
 const event={type:'rearm',release,page:game.page,label:game.label,size:'—'};
 const send=async()=>{
  const ns=host.env.BOARD_ROOMS;
  await ns.get(ns.idFromName(HEALTH_OBJECT)).fetch('https://health.internal/record',{method:'POST',body:JSON.stringify(event)});
 };
 const report=send().catch(()=>{});
 if(host.ctx.waitUntil)host.ctx.waitUntil(report);else await report;
 return true;
}
