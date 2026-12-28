import {Career} from '../career/core.js';
import {TOPUPS} from '../billing/topups.js';

export const LEDGER_ID='__store_ledger__:v1';
const QUEUE='sales:pending:',ROWS='sales:row:',AGE=30*86400000,LIMIT=1000;
const names=new Map([...Career.CATALOG,...Career.GEM_PACKS,...TOPUPS].map(x=>[x.id,x.name]));
const keyFor=e=>ROWS+String(e.at).padStart(13,'0')+':'+e.id;
const title=id=>names.get(id)||'مقتنيات المتجر';
export function coinSale(profile,before,after,action,body){
 const amount=before.coins-after.coins;
 if(!(amount>0))return null;
 const added=after.owned.filter(x=>!before.owned.includes(x));
 const item=action==='gems'?title(body.id):added.map(title).join('، ').slice(0,200);
 return {id:crypto.randomUUID(),kind:'purchase',state:'paid',user:profile.username,at:Date.now(),
  item:item||'مقتنيات المتجر',amount,currency:'coins'};
}
export function giftSale(g){
 return {id:g.ref,kind:'gift',state:g.state,user:g.from,to:g.to,at:g.at,
  item:title(g.item),amount:g.charged??g.price,currency:'coins',...(g.adminFree?{adminFree:true}:{})};
}
export function invoiceSale(order){
 return {id:order.id,kind:'invoice',state:order.status,user:order.username,at:order.createdAt,
  item:title(order.item),amount:order.amount,currency:'SAR',
  ...(order.refundedAmount?{refundedAmount:order.refundedAmount,reviewRequired:!!order.reviewRequired}:{})};
}
// Save the small outgoing record in the same write as the transaction it describes.
// Retries send the original server receipt and cannot debit or grant anything.
export function queued(event){
 if(!event)return {};
 return {[QUEUE+event.id+':'+event.state+(event.refundedAmount?':'+event.refundedAmount:'')]:{...event,updated:Date.now()}};
}
export async function flushSales(ctx,env){
 const db=ctx.storage;
 if(!db.list||!env?.BOARD_ROOMS)return;
 const batch=await db.list({prefix:QUEUE,limit:32});
 if(!batch.size)return;
 const alarm=await db.getAlarm?.();
 if(!alarm||alarm<=Date.now()||alarm>Date.now()+60000)await db.setAlarm?.(Date.now()+60000);
 const stub=env.BOARD_ROOMS.get(env.BOARD_ROOMS.idFromName(LEDGER_ID));
 const r=await stub.fetch('https://ledger.internal/append',{method:'POST',body:JSON.stringify([...batch.values()])});
 if(r.ok)await db.delete([...batch.keys()]);
}
export async function deliver(ctx,env){
 const operation=flushSales(ctx,env).catch(()=>{});
 if(ctx.waitUntil)ctx.waitUntil(operation);else await operation;
}
export async function storeSale(owner,changes,event){
 const {ctx,env}=owner;
 await ctx.storage.put({...changes,...queued(event)});
 if(event)await deliver(ctx,env);
}
const rank={pending:1,uncertain:1,failed:2,canceled:2,expired:2,voided:2,paid:3,delivered:3,partially_refunded:4,refunded:5};
export class SalesLedger{
 constructor(ctx){this.db=ctx.storage;}
 async prune(now){
  const batch=await this.db.list({prefix:ROWS,limit:100});
  const expired=[...batch].filter(([,e])=>e.at<now-AGE).map(([key])=>key);
  if(expired.length){
   await this.db.delete(expired);
   await this.db.put('sales:size',Math.max(0,(await this.db.get('sales:size')||0)-expired.length));
  }
  const left=await this.db.list({prefix:ROWS,limit:1});
  if(left.size)await this.db.setAlarm(now+(expired.length===100?15000:3600000));
 }
 async fetch(request){
  const now=Date.now(),url=new URL(request.url);
  if(url.pathname==='/append'&&request.method==='POST'){
   const items=await request.json();
   if(!Array.isArray(items)||items.length>32)return new Response(null,{status:400});
   const updates=new Map();let increment=0;
   for(const e of items){
    if(!Object.hasOwn(rank,e.state)||!Number.isSafeInteger(e.at)||e.at<now-AGE||e.at>now+60000)continue;
    const key=keyFor(e),prev=updates.get(key)||await this.db.get(key);
    if(!prev)increment++;
    if(!prev||rank[e.state]>rank[prev.state]||e.state===prev.state&&e.refundedAmount>prev.refundedAmount)updates.set(key,e);
   }
   if(updates.size){
    await this.db.transaction(async tx=>{
     const size=(await tx.get('sales:size')||0)+increment;
     await tx.put({'sales:ledger':true,'sales:size':Math.min(LIMIT,size),...Object.fromEntries(updates)});
     if(size>LIMIT){
      const oldest=await tx.list({prefix:ROWS,limit:size-LIMIT});
      await tx.delete([...oldest.keys()]);
     }
    });
    if(!await this.db.getAlarm())await this.db.setAlarm(now+3600000);
   }
   return new Response(null,{status:204});
  }
  if(url.pathname!=='/sales'||request.method!=='GET')return new Response(null,{status:404});
  const p=url.searchParams,filter=p.get('filter'),query=(p.get('q')||'').trim().toLowerCase().slice(0,48);
  const records=await this.db.list({prefix:ROWS,limit:LIMIT,reverse:true});
  const data=[...records.values()].filter(r=>r.at>=now-AGE&&(!filter||r.kind===filter||r.state===filter||filter==='refunded'&&r.state==='partially_refunded')&&
    (!query||[r.user,r.to,r.item,r.id.slice(-8)].some(v=>v?.toLowerCase().includes(query))));
  const limit=25,offset=Math.min(Math.max(0,Math.floor(Number(p.get('offset'))||0)),Math.floor(Math.max(0,data.length-1)/limit)*limit);
  const rows=data.slice(offset,offset+limit).map(({id,...row})=>({...row,ref:id.slice(-8).toUpperCase()}));
  // 33.58.0: totals for the listed operations: coins spent, money paid and money returned
  const done=r=>['paid','delivered','partially_refunded'].includes(r.state);
  const sums={coins:0,sar:0,refunded:0};
  for(const r of data){
   if(r.currency==='coins'&&done(r))sums.coins+=Number(r.amount)||0;
   if(r.currency==='SAR'&&(done(r)||r.state==='refunded'))sums.sar+=Number(r.amount)||0;
   if(r.currency==='SAR')sums.refunded+=Number(r.refundedAmount)||(r.state==='refunded'?Number(r.amount)||0:0);
  }
  return Response.json({ok:true,now,rows,total:data.length,sums,limit,offset},{headers:{'cache-control':'no-store'}});
 }
}
