import {Career} from '../career/core.js';
import {validUsername} from './social-core.js';
const item=id=>Career.CATALOG.find(v=>v.id===id);
const fancy=i=>i&&!i.source&&!i.retired&&i.price>0&&['frame','dice','entry','ludoset','victory','title','pawn','character'].includes(i.type);
export function showcase(career,received=[]){
 const rare=career.owned.map(item).filter(fancy).sort((a,b)=>b.price-a.price).slice(0,6).map(i=>i.id);
 const gifts=[...new Set(received.filter(g=>g.state==='delivered'&&item(g.item)&&career.owned.includes(g.item)).map(g=>g.item))].slice(0,6);
 return {rare,gifts,frame:career.equipped.frame,entry:career.equipped.entry};
}
export const rivalKey=(peer,born)=>'rival:'+peer+':'+born;
export async function saveResult(user,career,b){
 const db=user.ctx.storage,d=b.duel;
 if(!d||d.self!==user.profile.createdAt||!validUsername(d.peer)||d.peer===user.profile.username||
    !Number.isSafeInteger(d.born)||!Number.isSafeInteger(d.at)||!['win','loss','draw'].includes(d.outcome)){
   return db.put('career',career);
 }
 const key=rivalKey(d.peer,d.born);
 const receipt='duel:'+b.id;
 await db.transaction(async tx=>{
   if(await tx.get(receipt))return;
   const prev=await tx.get(key)||{wins:0,losses:0,draws:0,recent:[]};
   const field={win:'wins',loss:'losses',draw:'draws'}[d.outcome];
   const recent=[{game:b.game,at:d.at,outcome:d.outcome},...prev.recent].sort((a,z)=>z.at-a.at).slice(0,5);
   await tx.put(key,{...prev,[field]:prev[field]+1,recent});
   await tx.put(receipt,true);await tx.put('career',career);
 });
}
