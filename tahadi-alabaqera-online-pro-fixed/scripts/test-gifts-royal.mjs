import {createRuntime} from './local-runtime-v26.mjs';
import assert from 'node:assert/strict';
const rt=await createRuntime();
try{
 const call=async(token,path,body)=>{
  const res=await rt.mf.dispatchFetch('https://game.test/api/social/'+path,{method:body?'POST':'GET',headers:{origin:'https://game.test','content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
  const data=await res.json();return {...data,status:res.status};
 };
 const signup=async username=>{
   const result=await call(null,'signup',{username,displayName:username,password:crypto.randomUUID()+'X5!'});
   assert.equal(result.status,201);return result;
 };
 const [a,b,c,d]=await Promise.all(['royalqaa','royalqab','royalqac','royalqad'].map(signup));
 const pack=(to=b,item='phrase-falk',price=60)=>({to:to.profile.username,born:to.profile.createdAt,item,price,id:crypto.randomUUID()});
 const give=(p,body)=>call(p.token,'gifts',body),wallet=async p=>(await call(p.token,'career')).career;
 assert.equal((await call(null,'gifts',pack())).status,401);
 assert.equal((await give(a,pack(a))).error,'self_gift');
 assert.equal((await give(a,pack(b,'phrase-falk',1))).error,'price_changed');
 assert.equal((await give(a,pack(b,'frame-wingjade',1350))).error,'insufficient_coins');
 assert.equal((await give(a,pack(b,'move-sovereign',0))).error,'invalid_gift');
 assert.equal((await give(a,{...pack(),born:0})).error,'unavailable');
 const order=pack(), dup=await Promise.all([give(a,order),give(a,order),give(a,order)]);
 assert(dup.every(x=>x.gift?.state==='delivered'),JSON.stringify(dup[0]));
 assert.equal((await give(a,{...order,item:'phrase-nashmi'})).error,'gift_mismatch');
 assert.equal((await wallet(a)).coins,40);
 assert((await wallet(b)).owned.includes(order.item));
 assert.equal((await wallet(b)).coins,100);
 assert.equal((await call(b.token,'gifts')).received.length,1);
 assert.equal((await call(a.token,'gifts')).sent.length,1);
 assert((await call(b.token,'me')).notifications.some(n=>n.type==='gift'));
 const repeat=await give(c,pack());assert.equal(repeat.gift.state,'refunded');assert.equal(repeat.gift.error,'already_owned');
 assert.equal((await wallet(c)).coins,100);
 await call(b.token,'block',{username:c.profile.username});
 const blocked=await give(c,pack(b,'phrase-yaeen',80));assert.equal(blocked.gift.state,'refunded');assert.equal((await wallet(c)).coins,100);
 assert.equal((await give(b,pack(c))).error,'unavailable');
 await call(c.token,'friends/request',{username:d.profile.username});
 await call(d.token,'friends/respond',{username:c.profile.username,accept:true});
 assert((await call(c.token,'me')).friends.some(f=>f.username===d.profile.username));
 const wins=await Promise.all([give(c,pack(d)),give(c,pack(d,'phrase-yaeen',80))]);
 assert.equal(wins.filter(g=>g.gift?.state==='delivered').length,1);
 assert([20,40].includes((await wallet(c)).coins));
 console.log('Passed local gift flows: player, friend, receipt, balance, duplicate, missing account, two-way blocks, replay, parallel spending and refund.');
}finally{await rt.dispose()}
