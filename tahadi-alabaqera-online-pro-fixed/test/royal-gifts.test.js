import test from 'node:test';
import assert from 'node:assert/strict';
import {giftStep,sendGift} from '../src/social/gifts.js';
import {Career} from '../src/career/core.js';
import {cleanLook} from '../src/games/board-tables.js';

function account(username){
 const data=new Map();
 return {profile:{username,displayName:username,createdAt:300},ctx:{storage:{
   get:async k=>structuredClone(data.get(k)),put:async(k,v)=>{
    for(const [key,value] of (typeof k==='string'?[[k,v]]:Object.entries(k)))data.set(key,structuredClone(value));
   }
 }},sessionValid:async secret=>secret==='local',isBlocked:async()=>false,addNotification:async()=>{}};
}
test('A dropped delivery reply can be recovered without charging or granting twice',async()=>{
 const sender=account('sender'),target=account('receiver');
 const price=Career.CATALOG.find(i=>i.id==='phrase-falk').price;
 await sender.ctx.storage.put('career',Career.normalize({coins:price+40}));
 const order={id:crypto.randomUUID(),to:'receiver',born:300,price,item:'phrase-falk'};
 let drop=true;
 const call=async(stub,path,body)=>{
   const result=await giftStep(stub,path.slice(6),body);
   if(path==='/gift/receive'&&drop){drop=false;throw new Error('simulated network interruption');}
   return {response:{ok:result.status===200,status:result.status},data:result.data};
 };
 const send=body=>sendGift({stub:sender,username:'sender',secret:'local'},{json:async()=>body},()=>target,call,async()=>target.profile);
 assert.equal((await send(order)).status,202);
 assert.equal((await sender.ctx.storage.get('career')).coins,40);
 assert.equal((await send({resume:true,id:order.id})).data.gift.state,'delivered');
 assert.equal((await send(order)).data.gift.state,'delivered');
 assert.equal((await target.ctx.storage.get('gift:in')).length,1);
 assert.equal((await sender.ctx.storage.get('gift:pending')).length,0);
 assert.equal((await sender.ctx.storage.get('career')).coins,40);
});
test('Refusing a duplicate gift restores the exact charge once and never equips a gift',async()=>{
 const a=account('sender'),b=account('receiver');
 await a.ctx.storage.put('career',Career.normalize({coins:45000}));
 const reserve=()=>giftStep(a,'reserve',{secret:'local',to:'receiver',born:300,item:'dice-sapphire',price:22000,id:crypto.randomUUID()});
 for(const decision of ['delivered','already_owned']){
  const gift=(await reserve()).data.gift;
  assert.equal((await giftStep(b,'receive',{gift})).data.decision,decision);
  for(let i=0;i<2;i++)await giftStep(a,'settle',{id:gift.id,ref:gift.ref,decision});
 }
 const p=await b.ctx.storage.get('career');
 assert.equal((await a.ctx.storage.get('career')).coins,23000);
 assert.equal(p.equipped.dice,'dice-ivory');
 assert.equal(p.owned.filter(i=>i==='dice-sapphire').length,1);
});
test('New dice and winged jade frame are usable together at a board and do not replace legacy equipment',()=>{
 for(const dice of ['dice-sapphire','dice-malachite','dice-pomegranate']){
  const p=Career.purchase(Career.purchase(Career.normalize({coins:240000,owned:['dice-gold']}),dice),'frame-wingjade');
  assert(p.owned.includes('dice-gold'));
  const seat=cleanLook(p.equipped);
  assert.equal(seat.frame,'frame-wingjade');assert.equal(seat.dice,dice);
 }
});


test('owner free gift survives replay and refusal without charge or refund inflation; forged role stays paid',async()=>{
 const owner=account('bosrag'),other=account('receiver'),impostor=account('normaladmin');
 await owner.ctx.storage.put('career',Career.normalize({coins:0}));
 await impostor.ctx.storage.put('career',Career.normalize({coins:0}));impostor.profile.displayName='bosrag';
 const giftItem='move-tribute-rose',price=Career.itemPrice(giftItem);
 const order={secret:'local',to:'receiver',born:300,item:giftItem,price,id:crypto.randomUUID(),adminFree:true,role:'owner',charged:0,owner:true};
 assert.equal((await giftStep(impostor,'reserve',order)).data.error,'insufficient_coins');
 assert.equal((await giftStep(owner,'reserve',{...order,secret:'bad'})).status,401);
 const first=(await giftStep(owner,'reserve',order)).data.gift;
 assert.equal(first.charged,0);assert.equal(first.adminFree,true);
 const paidBefore=(await owner.ctx.storage.get('career')).coins;assert.equal(paidBefore,0);
 assert.equal((await giftStep(other,'receive',{gift:first})).data.decision,'delivered');
 for(let i=0;i<2;i++)assert.equal((await giftStep(owner,'settle',{id:first.id,ref:first.ref,decision:'delivered'})).data.gift.charged,0);
 const repeat=(await giftStep(owner,'reserve',{...order,id:crypto.randomUUID()})).data.gift;
 assert.equal((await giftStep(other,'receive',{gift:repeat})).data.decision,'delivered');
 assert.equal((await giftStep(other,'receive',{gift:repeat})).data.decision,'delivered');
 assert.equal((await other.ctx.storage.get('gift:in')).length,2);
 assert.equal((await other.ctx.storage.get('career')).owned.filter(x=>x===giftItem).length,1);
 assert.equal((await other.ctx.storage.get('career')).coins,100);
 await giftStep(owner,'settle',{id:repeat.id,ref:repeat.ref,decision:'delivered'});
 const unavailable=(await giftStep(owner,'reserve',{...order,id:crypto.randomUUID()})).data.gift;
 other.isBlocked=async()=>true;
 assert.equal((await giftStep(other,'receive',{gift:unavailable})).data.decision,'unavailable');
 for(let i=0;i<2;i++)assert.equal((await giftStep(owner,'settle',{id:unavailable.id,ref:unavailable.ref,decision:'unavailable'})).data.gift.charged,0);
 assert.equal((await owner.ctx.storage.get('career')).coins,0);
 assert.equal((await owner.ctx.storage.get('gift:pending')).length,0);
});
