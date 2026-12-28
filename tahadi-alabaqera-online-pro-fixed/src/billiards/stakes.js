import {accountCareer} from '../social/account-policy.js';
import {Career} from '../career/core.js';
import {ludoGeometry,ludoProgressValue} from '../../public/assets/js/engines/ludo-engine.js';
const isPaidLudo=(game,variant)=>game==='zahra'&&['ludo','ludo-quick'].includes(variant);
export function tableEntryAmount(game,variant,value=0){
 if(value===0)return 0;
 if(isPaidLudo(game,variant)&&Number.isSafeInteger(value)&&Career.STAKES.includes(value))return value;
 if(game==='billiards')return poolEntryAmount(value);
 throw Error('invalid_table_entry');
}
export const POOL_ENTRY_AMOUNTS=Object.freeze([0,25,100,250,1000]);
export function poolEntryAmount(value=0){if(!Number.isSafeInteger(value)||!POOL_ENTRY_AMOUNTS.includes(value))throw Error('invalid_pool_entry');return value;}
/* Durable per-account receipts make retries and late requests harmless. No public HTTP route exposes this ledger. */
export async function poolLedger(storage,profile,{action,id,amount,award=0,kind='pool',accountBirth=null}){
 if(!profile||!/^[-a-z0-9:]{8,120}$/i.test(id||'')||!['hold','settle','refund'].includes(action))throw Error('invalid_pool_receipt');
 if(kind==='ludo'&&(!Number.isSafeInteger(accountBirth)||accountBirth<=0||Number(profile.createdAt)!==accountBirth)){
  // A deleted username may be registered again. The new account never accepted the old entry.
  if(action==='hold')throw Error('account_changed');
  return {id,amount,status:'settled',award:action==='refund'?amount:award,actualAward:0,accountChanged:true};
 }
 if(kind==='ludo'){tableEntryAmount('zahra','ludo',amount);if(!amount||![0,amount,amount*2,Math.round(amount*.4)].includes(award))throw Error('invalid_ludo_award');}
 else{if(kind!=='pool')throw Error('invalid_entry_kind');poolEntryAmount(amount);if(!amount||![0,amount,amount*2].includes(award))throw Error('invalid_pool_award');}
 return storage.transaction(async tx=>{
  const key=(kind==='ludo'?'ludo-entry:':'pool-entry:')+id,old=await tx.get(key),career=accountCareer(await tx.get('career')||{},profile);
  if(old&&old.amount!==amount)throw Error('pool_receipt_conflict');
  if(action==='hold'){
   if(old)return old;
   if(career.coins<amount)throw Error('رصيد أحد اللاعبين ما يكفي لدخول الطاولة');
   career.coins-=amount;const receipt={id,amount,status:'held',at:Date.now()};await tx.put('career',career);await tx.put(key,receipt);return receipt;
  }
  const credit=action==='refund'?amount:award;
  if(old?.status==='settled'){if(old.award!==credit)throw Error('pool_settlement_conflict');return old;}
  // Cancellation arrives before a timed-out hold: close the receipt without minting coins.
  if(!old){if(action!=='refund')throw Error('pool_hold_missing');const closed={id,amount,status:'settled',award:amount,cancelledBeforeHold:true};await tx.put(key,closed);return closed;}
  let actual=credit;
  if(kind==='ludo'&&action==='settle'){
   const day=Career.riyadhDay(Date.now());if(career.stakeDay!==day){career.stakeDay=day;career.stakeNet=0;}
   if(actual>amount)actual=amount+Math.min(actual-amount,Math.max(0,Career.STAKE_DAY_CAP-career.stakeNet));
   career.stakeNet+=actual-amount;
  }
  career.coins+=actual;const receipt={...old,status:'settled',award:credit,actualAward:actual,settledAt:Date.now()};await tx.put('career',career);await tx.put(key,receipt);return receipt;
 });
}
async function call(resolve,username,body){const stub=resolve(username);if(!stub)throw Error('account_unavailable');const res=await stub.fetch('https://social.internal/pool/ledger',{method:'POST',body:JSON.stringify(body),signal:AbortSignal.timeout(5000)});const data=await res.json();if(!res.ok||!data.ok)throw Error(data.error||'pool_ledger_failed');return data.receipt;}
async function save(host){host.room.poolRetryAt=Date.now()+5000;await host.ctx.storage.put('room',host.room);await host.ctx.storage.setAlarm(host.room.poolRetryAt);}
export async function reservePoolEntry(host,resolve){
 const r=host.room,kind=isPaidLudo(r.game,r.variant)?'ludo':'pool',amount=kind==='ludo'?tableEntryAmount(r.game,r.variant,r.poolStake):poolEntryAmount(r.poolStake),players=r.order.map(id=>r.players[id]);if(!amount)return;
 const n=kind==='ludo'?r.playerLimit:2;
 if(![2,3,4,6].includes(n)||players.length!==n||players.some(p=>!p?.username||p.bot||p.poolAccepted!==amount||(kind==='ludo'&&(!Number.isSafeInteger(p.accountBirth)||p.accountBirth<=0)))||new Set(players.map(p=>p.username)).size!==n)throw Error('نحتاج اكتمال المقاعد بحسابات مختلفة وموافقة الجميع على مبلغ الدخول');
 if(r.poolEntry&&!['settled','refunded'].includes(r.poolEntry.phase))throw Error('جاري مراجعة دخول الطاولة');
 const entry=r.poolEntry={id:r.code+':'+crypto.randomUUID(),kind,amount,players:players.map(p=>p.username),...(kind==='ludo'?{births:players.map(p=>p.accountBirth)}:{}),phase:'preparing'};await save(host);
 try{
  const holds=await Promise.allSettled(entry.players.map(async (username,i)=>{const receipt=await call(resolve,username,{action:'hold',id:entry.id,amount,kind,accountBirth:entry.births?.[i]});if(receipt.status!=='held')throw Error('pool_entry_cancelled');}));
  const failed=holds.find(h=>h.status==='rejected');if(failed)throw failed.reason;
  entry.phase='held';await save(host);
 }
 catch(error){entry.phase='refunding';entry.awards=entry.players.map(()=>amount);await save(host);try{await settlePoolEntry(host,resolve,{refund:true});}catch{}throw error;}
}
export async function settlePoolEntry(host,resolve,{refund=false}={}){
 const r=host.room,e=r.poolEntry;if(!e||['settled','refunded'].includes(e.phase))return;
 if(!e.awards){
  const winner=r.state?.winner,ludo=e.kind==='ludo',n=e.players.length;
  let valid=!refund&&!r.abandoned&&r.status==='finished'&&Number.isInteger(winner)&&winner>=0&&winner<n;
  if(ludo){
   // SeatPlan may reorder joined players: rank by actual game seats, then map by account.
   const order=r.order.map(id=>r.players[id]?.username);
   valid=valid&&order.length===n&&new Set(order).size===n&&e.players.every(u=>order.includes(u))&&r.state?.players?.length===n;
   if(valid){
    const finish=ludoGeometry(r.state).finish;
    const rank=r.state.players.map((p,i)=>({i,done:p.tokens.filter(t=>t===finish).length,far:p.tokens.reduce((v,t)=>v+Math.max(0,ludoProgressValue(r.state,t)+1),0)})).sort((a,b)=>Number(b.i===winner)-Number(a.i===winner)||b.done-a.done||b.far-a.far||a.i-b.i);
    const forfeits=new Set(r.entryForfeits||[]);
    const prizes=Career.stakePrizes(e.amount,n),quick=Date.now()-Number(r.startedAt||0)<Career.STAKE_MIN_MS;
    e.awards=e.players.map(u=>{const award=forfeits.has(u)?0:prizes[rank.findIndex(p=>order[p.i]===u)]||0;return quick?Math.min(award,e.amount):award;});
   }
  }
  if(!ludo||!valid)e.awards=e.players.map((_,i)=>valid?(i===winner?e.amount*2:0):e.amount);
  e.refund=!valid;e.phase=valid?'paying':'refunding';await save(host);
 }
 const receipts=await Promise.allSettled(e.players.map((u,i)=>call(resolve,u,{action:e.phase==='refunding'?'refund':'settle',id:e.id,amount:e.amount,award:e.awards[i],kind:e.kind||'pool',accountBirth:e.births?.[i]})));
 const failed=receipts.find(x=>x.status==='rejected');if(failed)throw failed.reason;
 e.actualAwards=receipts.map(x=>x.value.actualAward??x.value.award);
 e.phase=e.phase==='refunding'?'refunded':'settled';r.poolRetryAt=null;await host.ctx.storage.put('room',r);
}
