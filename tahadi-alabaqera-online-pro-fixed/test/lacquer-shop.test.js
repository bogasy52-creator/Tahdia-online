import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Career as C} from '../src/career/core.js';
import {cleanLook} from '../src/games/board-tables.js';
import {environment,api,signup} from './worker-harness.mjs';

const end=Date.parse('2026-12-31T21:00:00.000Z');
const rare={'dice-dragon':48000,'dice-cosmos':42000,'dice-corona':36000};
const funded=C.normalize({coins:100000});

test('Lacquer dice use the catalogue price in direct purchases, shopping bag and online games',()=>{
 for(const [id,price] of Object.entries(rare)){
  assert.ok(C.STOREFRONT.includes(id));
  assert.equal(C.itemPrice(id),price);
  assert.throws(()=>C.purchase(funded,id,{expectedPrice:1}),/price_changed/);
  assert.throws(()=>C.purchase({coins:price-1},id),/insufficient_coins/);
  assert.equal(C.cartQuote(funded,[id]).price,price);
  const req={requestId:crypto.randomUUID(),expectedPrice:price};
  assert.throws(()=>C.purchaseCart(funded,[id],{...req,expectedPrice:1}),/price_changed/);
  const once=C.purchaseCart(funded,[id],req);
  assert.equal(C.purchaseCart(once,[id],req).coins,100000-price);
  assert.equal(cleanLook(once.equipped).dice,id);
  for(const action of ['roll','land']){
   const wav=readFileSync(new URL('../public/assets/sounds/studio-dice/'+id.slice(5)+'-'+action+'.wav',import.meta.url));
   assert.equal(wav.toString('ascii',8,12),'WAVE');
   assert.equal(wav.readUInt32LE(4),wav.length-8);
  }
 }
 assert.equal(funded.coins,100000);
});
test('Repricing keeps current inventories and never puts new luxury items in daily deals',()=>{
 const ids=['dice-sapphire','dice-burgundy','frame-astral','frame-eclipse','frame-arabesque','frame-sakura','frame-forge','frame-tide'];
 const former=C.normalize({coins:0,owned:ids,equipped:{dice:ids[0],frame:ids[2]}});
 for(const id of ids){
  assert.ok(C.CATALOG.find(it=>it.id===id).price>=16000);
  assert.equal(C.cartQuote(former,[id]).price,0);
  assert.equal(C.purchase(former,id).coins,0);
 }
 assert.equal(former.equipped.dice,ids[0]);
 assert.equal(former.equipped.frame,ids[2]);
 const additions=C.CATALOG.filter(it=>it.jewel!=null);
 assert.equal(new Set(additions.map(it=>it.jewel)).size,9);
 for(let day=0;day<366;day++){
  const daily=C.dailyOffer(end+day*86400000);
  assert.ok(!additions.some(it=>it.id===daily.id));
 }
});
test('Riyadh midnight switches the pair, closes direct and basket sales and preserves owned items',()=>{
 const now=end-1,dec=C.edition(now),jan=C.edition(end);
 assert.equal(dec.endsAt,end);assert.equal(dec.key,'2026-12');assert.equal(jan.key,'2027-01');
 assert.equal(dec.id,'edition-frost');assert.equal(jan.id,'edition-orbit');
 assert.throws(()=>C.purchase(funded,jan.items[0],{now}),/season_closed/);
 const purchased=C.purchase(funded,dec.items[1],{now});
 const quote=C.bundleQuote(purchased,dec.id,{now});
 assert.deepEqual(quote.missing,[dec.items[0]]);
 assert.equal(quote.price,Math.floor(31000*.88));
 assert.throws(()=>C.purchaseBundle(purchased,dec.id,{now,expectedPrice:1}),/price_changed/);
 const full=C.purchaseBundle(purchased,dec.id,{now,expectedPrice:quote.price});
 assert.equal(C.cartQuote(full,dec.items,{now:end}).price,0);
 for(const fn of [()=>C.purchaseBundle(funded,dec.id,{now:end}),()=>C.cartQuote(funded,dec.items,{now:end}),()=>C.purchase(funded,dec.items[0],{now:end})])assert.throws(fn,/season_closed/);
 assert.equal(C.purchaseBundle(funded,jan.id,{now:end}).coins,100000-Math.floor((29000+23500)*.88));
});
test('Social gift checks the real price and shop calendar, and charges only once on retry',async()=>{
 const env=environment(),a=(await signup(env,'playerali')).data,b=(await signup(env,'playeromar')).data;
 await env.BOARD_ROOMS.peek('social:user:playerali').ctx.storage.put('career',funded);
 const gift={id:crypto.randomUUID(),item:'move-tribute-veloce',price:39500,to:b.profile.username,born:b.profile.createdAt};
 const send=async(info)=> (await api(env,'/api/social/gifts',info,a.token)).data;
 const closed=['move-tribute-frost','move-tribute-orbit'].find(id=>!C.forSale(id));
 assert.equal((await send({...gift,item:closed,price:C.itemPrice(closed)})).error,'season_closed');
 assert.equal((await send({...gift,price:1})).error,'price_changed');
 assert.equal((await send({...gift,item:'dice-sapphire',price:640})).error,'price_changed');
 for(let i=0;i<2;i++)assert.equal((await send(gift)).gift?.state,'delivered');
 const get=async p=>(await api(env,'/api/social/career',undefined,p.token)).data.career;
 assert.equal((await get(a)).coins,60500);
 assert.equal((await get(b)).owned.filter(id=>id===gift.item).length,1);
});
