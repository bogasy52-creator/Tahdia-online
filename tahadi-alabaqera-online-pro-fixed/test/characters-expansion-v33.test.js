import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import{readFile}from'node:fs/promises';
import{Career}from'../src/career/core.js';import{createDOM}from'./dom-harness.mjs';import * as arcade from'../public/assets/js/engines/arcade-engine.js';import * as reaction from'../public/assets/js/engines/reaction-challenge.js';
import{billingCatalog,invoiceMatches,BillingRegistry}from'../src/billing/billing.js';import{signBillingGrant,verifyBillingGrant}from'../src/billing/proof.js';import{environment,api,signup}from'./worker-harness.mjs';import{snakeGeometry}from'../public/assets/js/arena-geometry.js';
test('all twelve existing characters have distinct effects and audio motifs without losing old ownership',()=>{const rows=Object.values(Career.HERO_SIGNATURES);assert.equal(rows.length,12);for(const key of ['effect','entry','trail','victory'])assert.equal(new Set(rows.map(s=>s[key])).size,12,key);assert.equal(new Set(rows.map(s=>s.notes.join(':'))).size,12);const old=Career.normalize({owned:['character-samurai'],equipped:{character:'character-samurai'}});assert.equal(old.equipped.character,'character-samurai');assert.ok(old.owned.includes('character-samurai'));});
test('character presentation preserves the whole original sculpture without artificial body parts',async()=>{const h=await createDOM('shop.html');h.context.BS_CAREER_CORE=Career;h.context.BS_CAREER.get=()=>Career.normalize({owned:['character-robot'],equipped:{character:'character-robot'}});await h.runFile('assets/js/hero-effects.js');const fx=h.context.BS_HERO_FX,portrait=fx.portrait('robot');assert.equal(portrait.children.length,1);assert.equal(portrait.children[0].tagName,'IMG');assert.equal(portrait.children[0].src,Career.heroArt('robot'));assert.equal(portrait.dataset.hero,'robot');assert.equal(portrait.querySelectorAll('.hero-arm,.hero-leg,.hero-body').length,0);fx.enter('robot',{key:'a'});fx.enter('robot',{key:'a'});assert.equal(h.doc.querySelectorAll('.hero-entry').length,1);fx.victory('robot',{key:'win'});fx.victory('robot',{key:'win'});assert.equal(h.doc.querySelectorAll('.hero-victory').length,1);fx.cancel();assert.equal(h.doc.querySelectorAll('.hero-entry,.hero-victory').length,0);});
test('reduced motion does not create flying signature particles and a rival keeps their own hero',async()=>{const h=await createDOM('shop.html');h.context.BS_CAREER_CORE=Career;await h.runFile('assets/js/hero-effects.js');h.context.BS_HERO_FX.enter('cat',{key:'low'});assert.equal(h.doc.querySelectorAll('.hero-spark').length,0);h.context.BS_HERO_FX.frame({state:{winner:1},me:{index:0},players:[{index:1,character:'cyber'}]});assert.equal(h.context.BS_HERO_FX.result().hero,'cyber');assert.equal(h.context.BS_HERO_FX.result().self,false);});
test('every game page loads the shared signature runtime',async()=>{for(const route of ['baloot','snakes','jackaroo','zahra','dice','serpent','party','journey','paths-online','sudoku','picture','quiz','online','local','memory','logic','reaction','puzzle'])assert.match(await readFile(new URL('../public/'+route+'.html',import.meta.url),'utf8'),/hero-effects\.js/);});
test('reaction targets enforce cue timing, wrong-cell penalties, accuracy and full completion',()=>{let r=reaction.createReactionRun({mode:'pulse',now:0,seed:3,level:'casual'}),now=0;for(let i=0;i<r.rules.total;i++){r=reaction.nextReactionTarget(r,now);assert.equal(reaction.revealReactionTarget(r,r.target.opensAt-1).phase,'waiting');now=r.target.opensAt;r=reaction.revealReactionTarget(r,now);const result=reaction.pressReactionTarget(r,r.target.cell,now+120);assert.equal(result.hit,true);r=result.run;now+=400;}const summary=reaction.reactionRunSummary(r);assert.equal(r.status,'finished');assert.equal(summary.win,true);assert.equal(summary.accuracy,100);assert.equal(summary.average,120);assert.equal(summary.combo,10);});
test('focus rewards ignoring decoys while misses and early guesses end the run after three errors',()=>{let run=reaction.createReactionRun({mode:'focus',seed:5,now:0}),now=0,avoided=0;while(run.status==='playing'){run=reaction.nextReactionTarget(run,now);now=run.target.opensAt;run=reaction.revealReactionTarget(run,now);if(run.target.kind==='decoy'){now=run.target.expiresAt;run=reaction.expireReactionTarget(run,now);avoided++;}else run=reaction.pressReactionTarget(run,run.target.cell,now+100).run;now+=300;}assert.ok(avoided>0);assert.equal(run.misses,0);let bad=reaction.createReactionRun({seed:3});for(let i=0;i<3;i++){bad=reaction.nextReactionTarget(bad,i*100);bad=reaction.pressReactionTarget(bad,0,i*100).run;}assert.equal(bad.status,'finished');assert.equal(bad.score,0);assert.equal(reaction.reactionRunSummary(bad).win,false);});
test('classic reaction UI retains target hunt and does not accept stale or paused input',async()=>{const h=await createDOM('reaction-classic.html');h.doc.getElementById('reactionMode').value='pulse';await h.runFile('assets/js/arcade-games.js',{...arcade,...reaction});vm.runInContext('globalThis.getRun=()=>round;',h.context);h.doc.getElementById('start').click();assert.equal(h.doc.querySelectorAll('.reaction-target').length,9);const [id,timer]=[...h.timers].at(-1);h.setTime(h.context.getRun().target.opensAt);h.timers.delete(id);timer.fn();assert.equal(h.doc.querySelectorAll('.is-target').length,1);h.setTime(h.context.getRun().target.shownAt+130);h.doc.querySelectorAll('.reaction-target')[h.context.getRun().target.cell].click();assert.equal(h.context.getRun().hits,1);const stale=[...h.timers].at(-1)[1];h.doc.getElementById('start').click();stale.fn();assert.equal(h.context.getRun().hits,0);h.doc.getElementById('arcadePause').click();h.doc.querySelectorAll('.reaction-target')[0].click();assert.equal(h.context.getRun().misses,0);});
test('last-seen labels handle online, missing, recent and Riyadh timestamps',async()=>{const h=await createDOM('social.html');await h.runFile('assets/js/player-profile.js');const seen=h.context.BS_PLAYER_PROFILE.seen;assert.equal(seen({online:true}),'متصل الآن');assert.match(seen({lastSeen:null}),/غير متاح/);assert.match(seen({lastSeen:900000},1000000),/دقيقة/);assert.match(seen({lastSeen:1},1e10),/آخر ظهور/);});
test('ordered snake necks point toward the matching head and tails stay on their cells at phone sizes',()=>{for(const width of [310,390,800]){const a={x:.65*width,y:.15*width*1.3},b={x:.35*width,y:.75*width*1.3};const g=snakeGeometry(a,b,{width,height:width*1.3},{route:87,layout:'ordered',motion:false});assert.deepEqual(g.head,a);assert.deepEqual(g.points.at(-1),b);assert.equal(g.angle,Math.atan2(a.y-g.neck.y,a.x-g.neck.x));assert.ok(g.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));}});
test('cash checkout is disabled without merchant settings and prices come from the server',()=>{assert.equal(billingCatalog({}).enabled,false);const good=billingCatalog({PAYMENTS_ENABLED:'true',MOYASAR_SECRET_KEY:'sk_test_fixture',PAYMENTS_PUBLIC_ORIGIN:'https://game.test'});assert.equal(good.enabled,true);assert.equal(good.items.find(i=>i.id==='character-cat').amount,499);assert.equal(billingCatalog({PAYMENTS_ENABLED:'true',MOYASAR_SECRET_KEY:'sk_test_fixture',PAYMENTS_PUBLIC_ORIGIN:'http://unsafe.test'}).enabled,false);});
test('paid invoice verification binds amount, currency, account, character, metadata and non-refunded payment',()=>{const order={id:'order1',username:'alice',item:'character-cat',amount:499,invoiceId:'invoice1'},invoice={id:'invoice1',status:'paid',currency:'SAR',amount:499,metadata:{tahdia_order:'order1',tahdia_user:'alice',tahdia_item:'character-cat'},payments:[{invoice_id:'invoice1',status:'paid',currency:'SAR',amount:499,refunded:0}]};assert.equal(invoiceMatches(order,invoice),true);for(const change of [{status:'initiated'},{amount:1},{currency:'USD'},{metadata:{...invoice.metadata,tahdia_user:'other'}},{payments:[{...invoice.payments[0],refunded:499}]},{payments:[{...invoice.payments[0],refunded:undefined}]},{payments:[{...invoice.payments[0],status:'captured',captured:100}]}])assert.equal(invoiceMatches(order,{...invoice,...change}),false);});
test('billing HMAC grants cannot be copied to another account or changed amount',async()=>{const claim={username:'alice',invoiceId:crypto.randomUUID(),item:'character-cat',amount:499},proof=await signBillingGrant('sk_test_fixture',claim);assert.equal(await verifyBillingGrant('sk_test_fixture',claim,proof),true);assert.equal(await verifyBillingGrant('sk_test_fixture',{...claim,username:'bob'},proof),false);assert.equal(await verifyBillingGrant('sk_test_fixture',{...claim,amount:1},proof),false);assert.equal(await verifyBillingGrant('',claim,proof),false);});
test('public billing routes require authentication and owner metrics never leak to players',async()=>{const env=environment(),alice=await signup(env,'billalice');await signup(env,'bosrag');assert.equal((await api(env,'/api/billing/catalog')).data.enabled,false);assert.equal((await api(env,'/api/billing/checkout',{item:'character-cat'})).response.status,401);assert.equal((await api(env,'/api/billing/admin',undefined,alice.data.token)).response.status,403);assert.equal((await api(env,'/api/social/billing/grant',{item:'character-cat'},alice.data.token)).response.status,404);});
test('only a signed paid receipt adds the cosmetic once and does not alter coins or game results',async()=>{const env=environment();env.MOYASAR_SECRET_KEY='sk_test_fixture';const alice=await signup(env,'billgrant'),stub=env.BOARD_ROOMS.get('social:user:billgrant'),claim={username:'billgrant',invoiceId:crypto.randomUUID(),item:'character-cat',amount:499};let result=await stub.fetch('https://social.internal/billing/grant',{method:'POST',body:JSON.stringify(claim)});assert.equal(result.status,403);const proof=await signBillingGrant(env.MOYASAR_SECRET_KEY,claim);for(let n=0;n<2;n++){result=await stub.fetch('https://social.internal/billing/grant',{method:'POST',body:JSON.stringify({...claim,proof})});assert.equal(result.status,200);}const career=(await api(env,'/api/social/career',undefined,alice.data.token)).data.career;assert.equal(career.owned.filter(id=>id==='character-cat').length,1);assert.equal(career.coins,100);assert.equal(career.games,0);});

async function billingFixture({uncertain=false,badURL=false}={}){
 const env=environment();Object.assign(env,{PAYMENTS_ENABLED:'true',MOYASAR_SECRET_KEY:'sk_test_fixture',PAYMENTS_PUBLIC_ORIGIN:'https://game.test'});
 const account=await signup(env,'billbuyer'),secret=account.data.token.split('.')[1],ctx=env.BOARD_ROOMS.peek('__billing__:v1').ctx;let invoice=null,posts=0,gets=0;
 const registry=new BillingRegistry(ctx,env,async(url,init)=>{assert.match(url,/^https:\/\/api\.moyasar\.com\/v1\/invoices/);assert.equal(init.headers.authorization,'Basic '+btoa('sk_test_fixture:'));
  if(init.method==='POST'){posts++;const body=JSON.parse(init.body);assert.equal(body.amount,499);assert.equal(body.callback_url,'https://game.test/api/billing/callback');assert.match(body.success_url,/\/shop\?payment=/);invoice={...body,id:crypto.randomUUID(),status:'initiated',payments:[]};invoice.url=badURL===true?'https://evil.test/invoices/'+invoice.id:(badURL==='http'?'http':'https')+'://checkout.moyasar.com/invoices/'+invoice.id;if(uncertain)throw Error('response lost after provider created the invoice');return Response.json(invoice);}
  gets++;return Response.json(url.includes('?')?{invoices:invoice?[invoice]:[]}:invoice);
 });
 const call=async(path,body)=>{const response=await registry.fetch(new Request('https://billing.internal/'+path,{method:'POST',body:JSON.stringify(body)}));return{status:response.status,data:await response.json()};};
 return{env,account,call,registry,ctx,input:{username:'billbuyer',secret,item:'character-cat',expectedAmount:499,requestId:'checkout-request-0001'},invoice:()=>invoice,counts:()=>({posts,gets})};
}
test('hosted checkout reuses its invoice, rejects client prices, and grants only after provider verification',async()=>{
 const f=await billingFixture();assert.equal((await f.call('checkout',{...f.input,expectedAmount:1})).status,409);
 const checkout=await f.call('checkout',f.input);assert.equal(checkout.status,200);assert.equal(checkout.data.status,'pending');assert.match(checkout.data.url,/^https:\/\/checkout\.moyasar\.com\/invoices\//);
 assert.equal((await f.call('checkout',f.input)).data.orderId,checkout.data.orderId);assert.equal(f.counts().posts,1);assert.equal((await f.call('checkout',{...f.input,requestId:'another-device-request-0001'})).data.orderId,checkout.data.orderId);assert.equal(f.counts().posts,1);
 assert.equal((await f.call('status',{username:'other',orderId:checkout.data.orderId})).status,404);
 const before=f.counts().gets;assert.equal((await f.call('callback',{id:crypto.randomUUID(),status:'paid'})).status,404);assert.equal(f.counts().gets,before);
 await f.call('callback',{id:f.invoice().id,status:'paid'});let career=(await api(f.env,'/api/social/career',undefined,f.account.data.token)).data.career;assert.equal(career.owned.includes('character-cat'),false);
 Object.assign(f.invoice(),{status:'paid',payments:[{invoice_id:f.invoice().id,status:'paid',amount:499,currency:'SAR',refunded:0}]});
 for(let n=0;n<2;n++){assert.equal((await f.call('status',{username:'billbuyer',orderId:checkout.data.orderId})).data.status,'paid');await f.call('callback',{id:f.invoice().id});}
 career=(await api(f.env,'/api/social/career',undefined,f.account.data.token)).data.career;assert.equal(career.owned.filter(x=>x==='character-cat').length,1);assert.equal(career.coins,100);
 const ledger=await (await f.env.BOARD_ROOMS.get('__store_ledger__:v1').fetch('https://ledger.internal/sales')).json();
 assert.equal(ledger.rows.length,1);assert.equal(ledger.rows[0].state,'paid');assert.equal(ledger.rows[0].amount,499);
 assert.doesNotMatch(JSON.stringify(ledger),/invoiceId|https:|checkoutURL|secret/);
 assert.deepEqual((await f.call('admin',{})).data.metrics,{paid:1,revenue:499});assert.equal((await f.call('checkout',{...f.input,requestId:'checkout-request-0002'})).data.owned,true);assert.equal(f.counts().posts,1);
});
test('a lost invoice response is reconciled by order metadata without charging a second checkout',async()=>{const f=await billingFixture({uncertain:true});assert.equal((await f.call('checkout',f.input)).status,503);const retry=await f.call('checkout',f.input);assert.equal(retry.status,200);assert.equal(retry.data.status,'pending');assert.equal(f.counts().posts,1);assert.equal(f.counts().gets,1);});
test('an unexpected checkout host never reaches the user or grants a character',async()=>{const f=await billingFixture({badURL:true});assert.equal((await f.call('checkout',f.input)).status,503);assert.equal((await f.call('checkout',f.input)).status,503);assert.equal(f.counts().posts,1);const career=(await api(f.env,'/api/social/career',undefined,f.account.data.token)).data.career;assert.equal(career.owned.includes('character-cat'),false);});
test('profile statistics and owner navigation render real data and preserve tab selection during live refresh',async()=>{
 const h=await createDOM('social.html');h.context.BS_CAREER_CORE=Career;h.context.BS_CAREER.get=()=>Career.normalize({name:'صاحب الحساب',wins:7,games:12,coins:400});await h.runFile('assets/js/player-profile.js');h.context.BS_PLAYER_PROFILE.render();assert.match(h.doc.getElementById('playerProfileCard').textContent,/صاحب الحساب/);assert.equal(h.doc.querySelector('.profile-stats').children.length,5);
 const a=await createDOM('admin.html',{fetch:async()=>({json:async()=>({enabled:false}),ok:true})});await a.runFile('assets/js/admin-workspace.js');a.doc.querySelector('[data-admin-tab="audit"]').click();a.context.dispatchEvent(new a.context.CustomEvent('bs-admin-live-change',{detail:{people:5,signed:3,inRooms:2}}));assert.equal(a.doc.getElementById('adminOverviewPeople').textContent,'5');assert.equal(a.doc.querySelector('[data-admin-section="live"]').hidden,true);assert.equal(a.doc.querySelector('[data-admin-section="audit"]').hidden,false);
});

test('documented legacy HTTP checkout URLs are upgraded to HTTPS before presentation',async()=>{const f=await billingFixture({badURL:'http'}),reply=await f.call('checkout',f.input);assert.equal(reply.status,200);assert.match(reply.data.url,/^https:\/\/checkout.moyasar.com\//);});
test('refunded before delivery never grants an item or adds revenue on retry',async()=>{
 const f=await billingFixture();
 const checkout=await f.call('checkout',f.input);
 const invoice=f.invoice();
 Object.assign(invoice,{status:'refunded',payments:[{invoice_id:invoice.id,status:'paid',currency:'SAR',amount:499,refunded:499}]});
 for(let n=0;n<2;n++){
  await f.call('callback',{id:invoice.id,status:'paid'});
  const result=await f.call('status',{username:'billbuyer',orderId:checkout.data.orderId});
  assert.equal(result.data.status,'refunded');
 }
 assert.deepEqual((await f.call('admin',{})).data.metrics,{paid:0,revenue:0});
 const ledger=await (await f.env.BOARD_ROOMS.get('__store_ledger__:v1').fetch('https://ledger.internal/sales')).json();
 assert.equal(ledger.rows.length,1);assert.equal(ledger.rows[0].state,'refunded');
 const career=(await api(f.env,'/api/social/career',undefined,f.account.data.token)).data.career;
 assert.equal(career.owned.includes('character-cat'),false);
 assert.equal(career.coins,100);
});

test('provider refunds after fulfillment apply only the verified cumulative difference',async()=>{
 const f=await billingFixture(),accountCreatedAt=f.account.data.profile.createdAt;
 const {orderId}=(await f.call('checkout',{...f.input,accountCreatedAt})).data;
 const invoice=f.invoice(), id=invoice.id;
 const payment={id:crypto.randomUUID(),invoice_id:id,status:'paid',amount:499,currency:'SAR',refunded:0};
 Object.assign(invoice,{status:'paid',payments:[payment]});
 const status=async()=> (await f.call('status',{username:'billbuyer',accountCreatedAt,orderId})).data;
 const metrics=async()=> (await f.call('admin',{})).data.metrics;
 const refund=async()=>f.call('callback',{id,status:'refunded',refunded:499});
 assert.equal((await f.call('status',{username:'billbuyer',orderId,accountCreatedAt:accountCreatedAt+1})).status,404);
 await Promise.all([status(),refund(),status()]);
 assert.deepEqual(await metrics(),{paid:1,revenue:499});
 for(const change of [{amount:123},{currency:'USD'},{id:'unrelated'},{refunded:900},{refunded:-5},{refunded:'499'}]){
  invoice.payments=[{...payment,refunded:499,...change}];
  await refund();assert.deepEqual(await metrics(),{paid:1,revenue:499});
 }
 invoice.payments=[payment];payment.refunded=120;
 await Promise.all([refund(),refund(),status()]);
 assert.equal((await status()).status,'partially_refunded');
 assert.equal((await status()).url,null);
 assert.deepEqual(await metrics(),{paid:1,revenue:379});
 payment.refunded=205;await refund();
 payment.refunded=72;await refund();
 assert.equal((await status()).refundedAmount,205);
 assert.deepEqual(await metrics(),{paid:1,revenue:294});
 const ledger=async()=> (await (await f.env.BOARD_ROOMS.get('__store_ledger__:v1').fetch('https://ledger.internal/sales?filter=refunded')).json()).rows;
 const rows=await ledger();assert.equal(rows.length,1);assert.equal(rows[0].refundedAmount,205);assert.equal(rows[0].reviewRequired,true);
 payment.refunded=499;invoice.status='refunded';payment.status='refunded';
 await Promise.all([refund(),refund(),status()]);
 assert.equal((await status()).status,'refunded');
 assert.equal((await ledger())[0].state,'refunded');
 assert.deepEqual(await metrics(),{paid:0,revenue:0});
 const player=(await api(f.env,'/api/social/career',undefined,f.account.data.token)).data.career;
 assert.ok(player.owned.includes('character-cat'));
 assert.equal(player.coins,100);
});

test('billing alarm rechecks a delivered invoice without a browser or callback',async()=>{
 const f=await billingFixture(),db=f.ctx.storage,board=f.env.BOARD_ROOMS.peek('__billing__:v1').instance;
 const {orderId}=(await f.call('checkout',f.input)).data;
 const invoice=f.invoice();
 invoice.status='paid';invoice.payments=[{invoice_id:invoice.id,status:'paid',amount:499,currency:'SAR',refunded:0}];
 await f.call('callback',{id:invoice.id});
 const queue=await db.list({prefix:'invoice-review:'});
 assert.equal(queue.size,1);assert.equal([...queue.values()][0],orderId);
 await db.delete([...queue.keys()]);await db.put('invoice-review:0000000000001:'+orderId,orderId);
 await db.deleteAlarm();board.billing=f.registry;
 invoice.payments[0].refunded=499;invoice.status='refunded';
 await board.alarm();
 assert.equal((await db.get('order:'+orderId)).status,'refunded');
 assert.deepEqual(await db.get('metrics'),{paid:0,revenue:0});
 assert.equal((await db.list({prefix:'invoice-review:'})).size,0);
});
