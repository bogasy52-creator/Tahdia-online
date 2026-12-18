// Calendar days in Riyadh. No account, room, or device identifier is retained here.
const DAY=86400000, OFFSET=3*3600000, BITS=65536;
export const localDay=ms=>Math.floor((ms+OFFSET)/DAY);
const empty=()=>({visits:0,members:0,occupied:0,bits:new Uint8Array(BITS/8),games:{}});
function touch(device,day,row){
 let h=2166136261^day;
 for(const c of device)h=Math.imul(h^c.charCodeAt(0),16777619);
 const index=(h^(h>>>16))&(BITS-1),bit=1<<(index&7);
 if(!(row.bits[index>>3]&bit)){row.bits[index>>3]|=bit;row.occupied++;}
}
export function registerVisit(reg,visitor,game){
 if(visitor.page==='admin')return;
 const day=localDay(visitor.entered);
 let row=reg.days.get(day);
 if(!row){row=empty();reg.days.set(day,row);}
 row.visits++;
 if(visitor.verified)row.members++;
 touch(visitor.did,day,row);
 if(game){
  const item=row.games[game.key]??={label:game.label,views:0,played:0};
  item.views++;
 }
 reg.pending.set('pv:d:'+day,row);
}
export function registerPlay(reg,visitor,game){
 if(visitor.played||!game)return;
 const day=localDay(visitor.entered),row=reg.days.get(day),item=row?.games[game.key];
 if(!item)return;
 item.played++;visitor.played=true;reg.pending.set('pv:d:'+day,row);
}
export function dailySummary(reg,now){
 const days=Array.from({length:7},(_,i)=>{
  const day=localDay(now)-i,row=reg.days.get(day)||empty();
  const devices=Math.min(row.visits,Math.round(-BITS*Math.log1p(-Math.min(BITS-1,row.occupied)/BITS)));
  const games=Object.values(row.games).sort((a,b)=>b.played-a.played||b.views-a.views);
  return {date:new Date(day*DAY).toISOString().slice(0,10),visits:row.visits,members:row.members,guests:row.visits-row.members,
   devices,played:games.reduce((n,g)=>n+g.played,0),games};
 });
 return {ok:true,now,days};
}
