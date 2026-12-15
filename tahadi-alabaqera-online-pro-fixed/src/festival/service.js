import {modes,capacity,move,tick,view,need} from './game.js';
import {LEADERBOARD_OBJECT,periodBounds} from '../leaderboard/leaderboard.js';
import {Career} from '../career/core.js';
import {accountCareer} from '../social/account-policy.js';

const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'private, no-store'}});
const failure=(error,status=400)=>json({ok:false,error},status);
const ttl=3*3600_000;
const rpc=(stub,path,body)=>stub.fetch('https://social.internal/'+path,{method:'POST',body:JSON.stringify(body)});
function object(env,id){const ns=env.BOARD_ROOMS;return ns.get(ns.idFromName(id));}
export async function festival(request,env,{authenticate,rateLimit}){
 const path=new URL(request.url).pathname;
 if(path==='/api/festival/season'){
  if(!['GET','POST'].includes(request.method))return failure('الطلب غير متاح',405);
  const limit=await rateLimit(request,env,'fest-season',60,60000);if(limit)return limit;
  const auth=await authenticate(request,env);
  const board=await object(env,LEADERBOARD_OBJECT).fetch('https://leaderboard.internal/top?period=season&player='+(auth?.username||''));
  if(!board.ok)return failure('التصنيف غير متاح الآن',503);
  const table=await board.json();
  if(!auth)return request.method==='POST'?failure('سجّل دخولك',401):json({ok:true,table,rewards:awards(table)});
  const input=request.method==='POST'?await request.json().catch(()=>null):{};
  if(request.method==='POST'&&(!input?.claim||input.key!==table.key))return failure('حدّث الموسم أولاً',409);
  const prize=await rpc(auth.stub,'festival/season',{secret:auth.secret,claim:input?.claim,key:table.key,rewards:awards(table)});
  if(!prize.ok)return prize;
  return json({ok:true,table,...await prize.json()});
 }
 if(request.method!=='POST'||path!=='/api/festival')return failure('المسار غير متاح',404);
 if(Number(request.headers.get('content-length'))>4096)return failure('الطلب كبير',413);
 const b=await request.json().catch(()=>null);
 if(!b||typeof b.type!=='string'||JSON.stringify(b).length>4096)return failure('طلب غير صالح');
 const create=b.type==='create',enter=create||b.type==='join';
 const limited=await rateLimit(request,env,enter?'fest-enter':'fest-actions',enter?40:1400,60000);if(limited)return limited;
 if(create&&!modes.includes(b.mode))return failure('اختر لعبة');
 if(!create&&!/^\d{6}$/.test(String(b.code)))return failure('تأكد من الرمز');
 const auth=enter?await authenticate(request,env):null;
 if(enter&&request.headers.get('authorization')&&!auth)return failure('جدّد تسجيل الدخول',401);
 const name=String(auth?.profile?.displayName||b.name||'').normalize('NFKC').replace(/[<>\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,20);
 if(enter&&!name)return failure('اكتب اسمك');
 if(!enter&&typeof b.key!=='string')return failure('ادخل الغرفة من جديد',401);
 for(let tries=0;tries<5;tries++){
  const code=create?String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000):String(b.code);
  const seat=enter?{name,user:auth?.username||'',born:auth?.profile?.createdAt||0,key:crypto.randomUUID()}:null;
  const res=await object(env,'festival:v1:'+code).fetch('https://festival.internal/seat',{method:'POST',body:JSON.stringify({code,seat,b})});
  if(!create||res.status!==409)return res;
 }
 return failure('جرّب إنشاء غرفة ثانية',503);
}
function awards(t){
 const rank=t.previous.players.find(x=>x.username===t.me?.username)?.rank;
 return [
  {id:'spark',need:500,coins:100,label:'بداية الموسم'},
  {id:'badge',need:1500,coins:150,item:'title-festival',label:'لقب نجم الموسم'},
  {id:'elite',need:3000,coins:350,label:'نخبة الموسم'}
 ].map(x=>({...x,key:t.key,eligible:(t.me?.points||0)>=x.need})).concat([{
  id:'podium',key:t.previous.key,eligible:!!rank,coins:[1000,600,300][rank-1]||0,
  item:'title-podium',label:'منصّة الشهر الماضي',rank:rank||null
 }]);
}
// The public request never supplies a score, item or amount. Persist the receipt
// with the career rather than relying on its short rolling history.
export async function accountSeason(user,body){
 if(!user.profile||user.profile.suspended||!await user.sessionValid(body.secret))return failure('سجّل دخولك',401);
 const db=user.ctx.storage;
 return user.ctx.blockConcurrencyWhile(async()=>{
  const current=periodBounds('season');
  if(current.key!==body.key)return failure('بدأ شهر جديد، حدّث الصفحة',409);
  const rewards=body.rewards;
  const receipt=p=>'season:'+p.key+':'+p.id;
  if(body.claim){
   const p=rewards.find(x=>x.id===body.claim);
   if(!p?.eligible||(p.id==='podium'&&user.profile.createdAt>=current.startsAt))return failure('لم تتأهل لهذه الجائزة بعد',409);
   await db.transaction(async tx=>{
    if(await tx.get(receipt(p)))return;
    const c=accountCareer(await tx.get('career')||{name:user.profile.displayName},user.profile);
    const next=Career.grant(c,{id:'prize:'+receipt(p),item:p.item,coins:p.coins});
    await tx.put('career',next);await tx.put(receipt(p),true);
   });
  }
  for(const p of rewards){
   if(p.id==='podium'&&user.profile.createdAt>=current.startsAt)p.eligible=false;
   p.claimed=!!await db.get(receipt(p));
  }
  return json({rewards});
 });
}
async function settle(host,r,now,getSocialStub){
 // Only completed, actively played account matches qualify. Guests can play
 // all modes, but their matches never contribute to the seasonal ladder.
 if(r.settled||r.stage!=='end')return;
 if(r.seats.some((p,i)=>!p.user||!r.actions[i])||now-r.started<30000||!r.outcome.winners.length){r.settled=true;return;}
 let retry=false;
 for(const [i,player] of r.seats.entries()){
  if(r.rewarded.includes(i))continue;
  const stub=getSocialStub(host.env,player.user);if(!stub)continue;
  const payload={id:'fest:'+r.match+':'+i,game:'fest-'+r.mode,win:r.outcome.winners.includes(i),born:player.born};
  try{
   const res=await rpc(stub,'career/verified',payload);
   if(res.ok)r.rewarded.push(i);
   else if(res.status>=500||res.status===429)retry=true;
  }catch{retry=true;}
 }
 r.settled=!retry;r.retryAfter=now+8000;
}
export async function roomRequest(host,{code,seat,b},getSocialStub){
 const db=host.ctx.storage,now=Date.now();
 let r=host.festivalState||await db.get('festival'),index=-1,changed=false;
 if(r&&now>=r.expires)r=null;
 try{
  if(b.type==='create'){
   if(r)return failure('محجوز',409);
   r={code,mode:b.mode,seats:[seat],step:1,stage:'lobby',until:0,inputs:{},expires:now+ttl};
   index=0;changed=true;await db.setAlarm(r.expires);
  }else{
   if(!r)return failure('الغرفة غير موجودة أو انتهت مدتها',404);
   if(seat){
    index=r.seats.findIndex(p=>seat.user&&p.user===seat.user&&p.born===seat.born);
    if(index<0){
     need(r.stage==='lobby','المباراة بدأت');
     need(r.seats.length<capacity(r.mode),'الغرفة اكتملت');
     need(!r.seats.some(p=>p.name===seat.name),'الاسم مستخدم داخل الغرفة');
     r=structuredClone(r);index=r.seats.push(seat)-1;changed=true;
    }
   }else index=r.seats.findIndex(p=>p.key===b.key);
   if(index<0)return failure('ارجع للغرفة برمز الدعوة',401);
   if(b.type==='leave'&&r.stage==='lobby'){
    r=structuredClone(r);r.seats.splice(index,1);
    if(!r.seats.length){await db.delete('festival');host.festivalState=null;}
    else{r.step++;await db.put('festival',r);host.festivalState=r;}
    return json({ok:true,left:true});
   }
   const expired=r.until&&r.until<=now;
   if(expired||!['state','join'].includes(b.type)){
    r=structuredClone(r);
    if(!tick(r,now)&&!['state','join'].includes(b.type))move(r,index,b,now);
    changed=true;
   }
  }
  if(r.stage==='end'&&!r.settled&&now>=r.retryAfter){
   await settle(host,r,now,getSocialStub);
   changed=true;
  }
  if(changed)await db.put('festival',r);
  host.festivalState=r;
  return json({ok:true,...(seat?{key:r.seats[index].key}:{}),state:view(r,index,now)});
 }catch(error){if(error.user)return failure(error.message,409);throw error;}
}
