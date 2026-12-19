import test from 'node:test';
import assert from 'node:assert/strict';
import {Career} from '../src/career/core.js';
import {billingCatalog,BillingRegistry} from '../src/billing/billing.js';
import {signBillingGrant} from '../src/billing/proof.js';
import {environment,api,signup} from './worker-harness.mjs';

test('metal sets charge for missing items and keep all reactions giftable',()=>{
 const sets=Career.BUNDLES.filter(s=>s.collection==='desk');
 assert.equal(sets.length,8);
 const reactions=Career.REACTIONS.filter(r=>r.id.includes('-desk-'));
 assert.equal(reactions.filter(r=>r.type==='phrase').length,24);
 assert.equal(reactions.filter(r=>r.type==='move').length,6);
 for(const r of reactions){assert.ok(Career.STOREFRONT.includes(r.id));assert.equal(Career.reactionOf(r.id).id,r.id);}
 for(const s of sets){
  const p=Career.normalize({coins:5000,owned:[s.items[0]]});
  const q=Career.bundleQuote(p,s.id);
  assert(!q.missing.includes(s.items[0]));assert.equal(q.price,Math.floor(q.originalPrice*.75));
  const after=Career.purchaseBundle(p,s.id,{expectedPrice:q.price});
  assert.equal(after.coins,5000-q.price);
  for(const slot of ['dice','frame']){
   const item=s.items.find(id=>id.startsWith(slot+'-'));
   assert.equal(after.equipped[slot],item||p.equipped[slot]);
  }
  assert.equal(Career.bundleQuote(after,s.id).price,0);
  for(const id of s.items)assert.ok(after.owned.includes(id));
 }
});
test('gems have stable rates, receipt retries and overflow protection',()=>{
 const requestId='gem-order-test-0100';
 for(const [id,price,n] of [['gems-5',600,5],['gems-15',1600,15],['gems-40',4000,40]]){
  const p=Career.buyGems({coins:price,gems:0},id,{requestId,expectedPrice:price});
  assert.equal(p.coins,0);assert.equal(p.gems,n);
  assert.deepEqual(Career.buyGems(p,id,{requestId}),p);
  assert.throws(()=>Career.buyGems(p,id==='gems-5'?'gems-40':'gems-5',{requestId}),/checkout_conflict/);
  assert.throws(()=>Career.buyGems({coins:price,gems:99999},id),/gem_limit/);
 }
});
test('top ups require both switches, verified invoice, correct account and unique grant',async()=>{
 const env=environment();
 Object.assign(env,{PAYMENTS_ENABLED:'true',MOYASAR_SECRET_KEY:'sk_test_local',PAYMENTS_PUBLIC_ORIGIN:'https://game.test'});
 assert.deepEqual(billingCatalog(env).coinPacks,[]);
 assert.deepEqual(billingCatalog({...env,PAYMENTS_ENABLED:'false',COIN_TOPUPS_ENABLED:'true'}).coinPacks,[]);
 const buyer=await signup(env,'coinbuyer'),token=buyer.data.token,username='coinbuyer',secret=token.split('.')[1],accountCreatedAt=buyer.data.profile.createdAt;
 const ctx=env.BOARD_ROOMS.peek('__billing__:v1').ctx;
 let invoice,posts=0;
 const registry=new BillingRegistry(ctx,env,async(url,init)=>{
  if(init.method==='POST'){
   posts++;const id=crypto.randomUUID();
   invoice={...JSON.parse(init.body),id,url:'https://checkout.moyasar.com/invoices/'+id,status:'initiated',payments:[]};
  }
  return Response.json(invoice);
 });
 const call=async(path,body)=>{
  const r=await registry.fetch(new Request('https://billing.internal/'+path,{method:'POST',body:JSON.stringify(body)}));
  return {status:r.status,...await r.json()};
 };
 const account=async()=>(await api(env,'/api/social/career',undefined,token)).data.career;
 const input={username,secret,accountCreatedAt,item:'coins-600',expectedAmount:499,requestId:'user-request-number-0001'};
 assert.equal((await call('checkout',input)).status,400);
 env.COIN_TOPUPS_ENABLED='true';
 assert.deepEqual(billingCatalog(env).coinPacks.map(p=>[p.coins,p.amount]),[[600,499],[1600,1199],[4000,2499]]);
 assert.equal((await call('checkout',{...input,expectedAmount:1})).status,409);
 const [a,b]=await Promise.all([call('checkout',input),call('checkout',{...input,requestId:input.requestId+'b'})]);
 assert.equal(a.status,'pending');assert.equal(a.orderId,b.orderId);assert.equal(posts,1);
 await call('callback',{id:invoice.id,status:'paid'});assert.equal((await account()).coins,100);
 assert.equal((await call('status',{username,orderId:a.orderId,accountCreatedAt:accountCreatedAt+1})).status,404);
 const stub=env.BOARD_ROOMS.get('social:user:'+username);
 const grant=body=>stub.fetch('https://social.internal/billing/grant',{method:'POST',body:JSON.stringify(body)});
 const incorrect={username,item:input.item,amount:499,invoiceId:invoice.id,accountCreatedAt:accountCreatedAt+1};
 const proof=await signBillingGrant(env.MOYASAR_SECRET_KEY,incorrect);
 assert.equal((await grant({...incorrect,proof})).status,400);
 assert.equal((await grant({...incorrect,proof,accountCreatedAt})).status,403);
 invoice.status='paid';invoice.payments=[{invoice_id:invoice.id,status:'paid',amount:499,currency:'SAR',refunded:0}];
 env.COIN_TOPUPS_ENABLED='false';
 for(let i=0;i<2;i++)assert.equal((await call('callback',{id:invoice.id})).ok,true);
 assert.equal((await account()).coins,700);
 env.COIN_TOPUPS_ENABLED='true';
 assert.equal((await call('checkout',input)).orderId,a.orderId);
 assert.notEqual((await call('checkout',{...input,requestId:input.requestId+'c'})).orderId,a.orderId);
 assert.equal(posts,2);
 assert.deepEqual((await call('admin',{})).metrics,{paid:1,revenue:499});
 for(let i=0;i<2;i++)await api(env,'/api/social/career/gems',{id:'gems-5',expectedPrice:600,requestId:'customer-gem-request-01'},token);
 const p=await account();assert.equal(p.coins,100);assert.equal(p.gems,8);
});

test('replaying an old paid gem request after wallet history rolls off never debits twice',async()=>{
 const env=environment(),buyer=await signup(env,'gemplayer'),token=buyer.data.token;
 const db=env.BOARD_ROOMS.peek('social:user:gemplayer').ctx.storage;
 const career=async()=>(await api(env,'/api/social/career',undefined,token)).data.career;
 await db.put('career',{...await career(),coins:3600});
 const input={id:'gems-5',expectedPrice:600,requestId:'gem-bag-retry-0000'};
 const purchase=async data=>(await api(env,'/api/social/career/gems',data,token)).data;
 assert.ok((await purchase(input)).ok);
 await db.put('career',{...await career(),receipts:[]});
 assert.ok((await purchase(input)).ok);
 assert.equal((await purchase({...input,id:'gems-15',expectedPrice:1600})).error,'checkout_conflict');
 const player=await career();assert.equal(player.coins,3000);assert.equal(player.gems,8);
});
