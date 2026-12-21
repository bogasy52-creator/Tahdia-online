// A free weekly ladder: the only writes come from completed official tournament
// brackets. Receipts and the ladder update commit together; a retry is harmless.
const DAY=86400000,RIYADH=10800000,TOP=100;
const validUser=u=>typeof u==='string'&&/^[a-z0-9_]{3,20}$/.test(u);
const cleanName=v=>String(v||'').normalize('NFKC').replace(/[<>\u0000-\u001f\u202a-\u202e]/g,'').trim().slice(0,24);
const json=(v,status=200)=>Response.json(v,{status,headers:{'cache-control':'no-store'}});
export const LUDO_LEAGUE_OBJECT='__ludo_league__:v1';
export const LUDO_LEAGUE_WIN_POINTS=3;
export function ludoWeek(now=Date.now()){
 const day=new Date(new Date(now+RIYADH).toISOString().slice(0,10)+'T00:00:00Z');day.setUTCDate(day.getUTCDate()-(day.getUTCDay()+6)%7);
 const key=day.toISOString().slice(0,10),startsAt=+day-RIYADH;
 return {key,startsAt,endsAt:startsAt+7*DAY,previous:new Date(+day-7*DAY).toISOString().slice(0,10)};
}
const rowView=(row,i)=>({rank:i+1,username:row.username,name:row.name,points:row.points,wins:row.wins,cups:row.cups,titles:row.titles});
const compare=(a,b)=>b.points-a.points||b.titles-a.titles||a.at-b.at||a.username.localeCompare(b.username);
// Validate the complete bracket and derive wins; do not trust a claimed score.
// Round winners must be exactly next-round entrants, without duplicate seats.
export function leagueRows(body){
 if(!body||!/^06\d{4}$/.test(body.code)||!(/^[a-f0-9-]{36}$/).test(body.receipt||'')||![4,8].includes(body.capacity)||!Array.isArray(body.players)||body.players.length!==body.capacity||!Array.isArray(body.rounds)||body.rounds.length!==Math.log2(body.capacity))return null;
 const roster=new Map();for(const p of body.players){if(!validUser(p?.username)||roster.has(p.username))return null;roster.set(p.username,{username:p.username,name:cleanName(p.name)||p.username,wins:0,titles:0});}
 let expected=[...roster.keys()];
 for(const round of body.rounds){
  if(!Array.isArray(round)||round.length!==expected.length/2)return null;
  const used=new Set(),winners=[];
  for(const m of round){
   if(!m||!Array.isArray(m.players)||m.players.length!==2||!m.players.includes(m.winner))return null;
   for(const p of m.players){if(!expected.includes(p)||used.has(p))return null;used.add(p);}
   roster.get(m.winner).wins++;winners.push(m.winner);
  }
  if(used.size!==expected.length)return null;expected=winners;
 }
 if(expected.length!==1||body.winner!==expected[0])return null;
 roster.get(body.winner).titles=1;return [...roster.values()];
}
export class LudoLeagueStore{
 constructor(ctx){this.ctx=ctx;}
 async record(body,now=Date.now()){
  const rows=leagueRows(body),at=body?.completedAt;if(!rows||!Number.isFinite(at)||at>now||at<now-14*DAY)return {ok:false,error:'invalid_bracket'};
  const {key}=ludoWeek(at),prefix='ludo:'+key,receipt=prefix+':r:'+body.receipt;
  return this.ctx.storage.transaction(async txn=>{
   if(await txn.get(receipt))return {ok:true,duplicate:true};
   const top=await txn.get(prefix+':top')||[],writes={};
   for(const delta of rows){
    const pkey=prefix+':p:'+delta.username;
    const row=await txn.get(pkey)||{username:delta.username,wins:0,titles:0,points:0,cups:0,at};
    row.name=delta.name;row.wins+=delta.wins;row.titles+=delta.titles;row.points+=LUDO_LEAGUE_WIN_POINTS*delta.wins;row.cups++;row.at=Math.max(row.at,at);writes[pkey]=row;
    const i=top.findIndex(r=>r.username===row.username);if(i>=0)top.splice(i,1);
    if(row.points>0)top.push(row);
   }
   writes[prefix+':top']=top.sort(compare).slice(0,TOP);writes[receipt]=true;await txn.put(writes);
   return {ok:true};
  });
 }
 async top(player,now=Date.now()){
  const bounds=ludoWeek(now),prefix='ludo:'+bounds.key;
  const top=await this.ctx.storage.get(prefix+':top')||[],prev=await this.ctx.storage.get('ludo:'+bounds.previous+':top')||[];
  let me=null;if(validUser(player)){const r=await this.ctx.storage.get(prefix+':p:'+player),rank=top.findIndex(v=>v.username===player);me=r?{...rowView(r,rank),rank:rank<0?null:rank+1}:{username:player,name:player,points:0,wins:0,titles:0,cups:0,rank:null};}
  return {ok:true,...bounds,serverNow:now,pointsPerWin:LUDO_LEAGUE_WIN_POINTS,players:top.slice(0,20).map(rowView),me,champions:{key:bounds.previous,players:prev.slice(0,3).map(rowView)}};
 }
 async fetch(request){
  const u=new URL(request.url);
  if(u.pathname==='/ludo/record'&&request.method==='POST'){const result=await this.record(await request.json().catch(()=>null));return json(result,result.ok?200:400);}
  if(u.pathname==='/ludo/top'&&request.method==='GET')return json(await this.top(u.searchParams.get('player')));
  return json({ok:false},404);
 }
}
