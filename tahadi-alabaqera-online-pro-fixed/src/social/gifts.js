// Each user serializes its own inventory operations. No cross-user RPC is made
// under a storage lock. A confirmed remote decision can be replayed safely.
import {giftSale,storeSale} from '../diagnostics/store-ledger.js';
import {Career} from '../career/core.js';
import {accountCareer,isOwner} from './account-policy.js';
import {normalizeUsername,validUsername} from './social-core.js';

const failure=(error,status=409)=>({status,data:{ok:false,error}});
const success=data=>({status:200,data:{ok:true,...data}});
const itemFor=id=>Career.CATALOG.find(i=>i.id===id&&i.price>0&&!i.source&&!i.retired&&Career.STOREFRONT.includes(i.id));
const formatId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{16,64}$/.test(id);
export const giftRoomContext=value=>value&&typeof value.code==='string'&&/^\d{6}$/.test(value.code)&&Number.isSafeInteger(value.startedAt)&&value.startedAt>0?{code:value.code,startedAt:value.startedAt}:null;
// A tribute is a repeatable social moment, not another copy of the cosmetic.
const isTribute=item=>item?.id.startsWith('move-tribute-');
const charged=g=>g.charged??g.price; // Legacy escrow records always charged the catalog price.
const brief=g=>{const {id,to,from,born,fromBorn,item,price,at,deliveredAt,state,error,ref,room}=g;return {id,to,from,born,fromBorn,item,price,charged:charged(g),adminFree:g.adminFree===true,at,deliveredAt,state,error,ref,...(room?{room}:{})};};
const matches=(g,b)=>g.to===normalizeUsername(b.to)&&g.item===b.item&&g.price===b.price&&g.born===b.born&&JSON.stringify(g.room||null)===JSON.stringify(giftRoomContext(b.room));
const history=(old,gift)=>[brief(gift),...(old||[]).filter(g=>g.ref!==gift.ref)].slice(0,40);

export async function giftStep(user,action,b){
 const db=user.ctx.storage,profile=user.profile;
 if(action==='receive'){
   // Only the server's coordinator can submit an escrow record.
   const g=b.gift;
   if(!g||!formatId(g.ref)||g.state!=='pending')return failure('invalid_gift',400);
   if(!profile||profile.createdAt!==g.born||profile.username!==g.to)return success({decision:'unavailable'});
   const key='gift:receipt:'+g.ref,receipt=await db.get(key);
   if(receipt)return success({decision:receipt});
   const p=accountCareer(await db.get('career')||{},profile);
   const item=itemFor(g.item);
   let decision='delivered';
   if(!item||profile.suspended||g.from===g.to||await user.isBlocked(g.from))decision='unavailable';
   else if(p.owned.includes(item.id)&&!isTribute(item))decision='already_owned';
   if(decision!=='delivered'){
     await db.put(key,decision);return success({decision});
   }
   const gift={...g,state:'delivered'};
   if(!p.owned.includes(item.id))p.owned.push(item.id);
   const incoming=history(await db.get('gift:in'),gift);
   await db.put({[key]:decision,career:Career.normalize(p),'gift:in':incoming});
   // Inbox and ownership are already recorded even if a socket has gone away.
   await user.addNotification({id:g.ref,type:'gift',from:{username:g.from,displayName:g.sender},item:item.id,itemName:item.name,...(g.room?{room:g.room}:{})}).catch(()=>{});
   return success({decision});
 }
 if(!profile)return failure('unavailable',404);
 if(action==='settle'){
   if(!formatId(b.id)||!['delivered','already_owned','unavailable'].includes(b.decision))return failure('invalid_gift',400);
   const key='gift:out:'+b.id,g=await db.get(key);
   if(!g||g.ref!==b.ref)return failure('gift_mismatch');
   if(g.state!=='pending')return success({gift:brief(g)});
   const changes={};
   if(b.decision==='delivered'){g.state='delivered';g.deliveredAt=Date.now();}
   else{
     const p=accountCareer(await db.get('career')||{},profile);
     p.coins+=charged(g);changes.career=p;g.state='refunded';g.error=b.decision;
   }
   const queue=await db.get('gift:pending')||[];
   await storeSale(user,{...changes,[key]:g,'gift:pending':queue.filter(x=>x!==g.id),'gift:sent':history(await db.get('gift:sent'),g)},giftSale(g));
   return success({gift:brief(g)});
 }
 if(!await user.sessionValid(b.secret))return failure('unauthorized',401);
 const queue=await db.get('gift:pending')||[];
 if(action==='list'){
   const pending=await Promise.all(queue.map(id=>db.get('gift:out:'+id)));
   return success({pending:pending.filter(Boolean).map(brief),received:await db.get('gift:in')||[],sent:await db.get('gift:sent')||[]});
 }
 if(!formatId(b.id))return failure('invalid_gift',400);
 const key='gift:out:'+b.id,prior=await db.get(key);
 if(action==='resume')return prior?success({gift:prior}):failure('not_found',404);
 const to=normalizeUsername(b.to),item=itemFor(b.item);
 if(prior){
   if(!matches(prior,b))return failure('gift_mismatch');
   return success({gift:prior});
 }
 if(action!=='reserve'||!item||!validUsername(to)||!Number.isSafeInteger(b.born))return failure('invalid_gift',400);
 if(profile.username===to)return failure('self_gift',400);
 if(profile.suspended||await user.isBlocked(to))return failure('unavailable',403);
 const now=Date.now();
 if(!Career.forSale(item.id,now))return failure('season_closed');
 const price=Career.itemPrice(item.id,now);
 if(!Number.isSafeInteger(price)||price<=0||price!==b.price)return failure('price_changed');
 const p=accountCareer(await db.get('career')||{},profile);
 // Only the persisted authenticated owner account may send free gifts, never
 // a client flag or an owner-looking display name. Store the actual charge.
 const adminFree=isOwner(profile),debit=adminFree?0:price;
 if(p.coins<debit)return failure('insufficient_coins');
 const recent=(await db.get('gift:recent')||[]).filter(t=>t>now-60000);
 if(recent.length>=10||queue.length>=4)return failure('gift_limit',429);
 const room=giftRoomContext(b.room);
 const gift={to,from:profile.username,sender:profile.displayName,fromBorn:profile.createdAt,born:b.born,id:b.id,ref:crypto.randomUUID(),item:item.id,price,charged:debit,adminFree,at:now,state:'pending',...(room?{room}:{})};
 p.coins-=debit;
 await storeSale(user,{career:p,[key]:gift,'gift:pending':[...queue,gift.id],'gift:recent':[...recent,now]},giftSale(gift));
 return success({gift});
}

export async function sendGift(auth,request,lookup,call,getProfile,validateRoom){
 const b=await request.json().catch(()=>null);
 if(!b||typeof b!=='object'||!formatId(b.id))return failure('invalid_gift',400);
 let start;
 if(b.resume===true)start=await call(auth.stub,'/gift/resume',{secret:auth.secret,id:b.id});
 else{
   const to=normalizeUsername(b.to);
   if(!validUsername(to)||to===auth.username)return failure(to===auth.username?'self_gift':'unavailable',400);
   const room=giftRoomContext(b.room);
   if(b.room!=null&&!room)return failure('room_unavailable');
   // Replays must recover the original escrow even if the room has finished
   // or the recipient account has changed since confirmation.
   if(room&&validateRoom){
     start=await call(auth.stub,'/gift/resume',{secret:auth.secret,id:b.id});
     if(start.data.ok&&!matches(start.data.gift,b))return failure('gift_mismatch');
     if(!start.data.ok&&start.response.status!==404)return {status:start.response.status,data:start.data};
   }
   if(!start?.data.ok){
     const target=await getProfile(to);
     if(!target||target.createdAt!==b.born){
       start=await call(auth.stub,'/gift/resume',{secret:auth.secret,id:b.id});
       if(!start.data.ok)return failure('unavailable',404);
       if(!matches(start.data.gift,b))return failure('gift_mismatch');
     }else{
       if(room&&validateRoom&&!(await validateRoom(room,to,b.born)))return failure('room_unavailable');
       start=await call(auth.stub,'/gift/reserve',{secret:auth.secret,to,born:target.createdAt,id:b.id,item:b.item,price:b.price,room});
     }
   }
 }
 if(!start.data.ok)return {status:start.response.status,data:start.data};
 const gift=start.data.gift;
 if(gift.state!=='pending')return success({gift:brief(gift)});
 // A timeout is not a refusal. Retry the same receipt, never guess or debit again.
 try{
   const receipt=await call(lookup(gift.to),'/gift/receive',{gift});
   if(receipt.response.ok&&receipt.data.decision){
     const settled=await call(auth.stub,'/gift/settle',{id:gift.id,ref:gift.ref,decision:receipt.data.decision});
     if(settled.response.ok)return success(settled.data);
   }
 }catch{}
 return {status:202,data:{ok:true,gift:brief(gift)}};
}
