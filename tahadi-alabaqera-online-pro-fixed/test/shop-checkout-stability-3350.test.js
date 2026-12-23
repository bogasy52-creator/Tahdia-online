import test from 'node:test';
import assert from 'node:assert/strict';
import {createDOM} from './dom-harness.mjs';
import {loadAtelier} from './atelier-harness.mjs';
import {Career} from '../src/career/core.js';

const now=Date.parse('2026-10-14T12:00:00Z'),ids=['pawn-rook','dice-nebula'];
async function setup({refreshError=false,dropResponse=false}={}){
 const h=await createDOM('shop.html');
 const $=id=>h.doc.getElementById(id),original=Career.normalize({coins:20000});
 let local=original,server=original,refreshes=0;
 const requests=[];
 h.storage.set('atelier30:bag:tester',JSON.stringify(ids));
 h.context.BS_CAREER={
  account:()=> 'tester',now:()=>now,get:()=>local,
  refresh:async()=>{refreshes++;if(refreshError)throw Error('offline');local=server;return local;},
  cart:async(entries,o)=>{
   requests.push(o);server=Career.purchaseCart(server,entries,{now,...o});
   if(dropResponse&&requests.length===1)throw Error('offline');
   local=server;return local;
  }
 };
 await loadAtelier(h);$('bagOpen').onclick();
 return {$,requests,get:()=>server,refreshes:()=>refreshes,ownedElsewhere:()=>{server=Career.purchase(server,ids[0],{now});}};
}

test('a server price change refreshes the signed-in basket and waits for a fresh confirmation',async()=>{
 const h=await setup(),$=h.$,old=Number($('bagTotal').textContent);
 h.ownedElsewhere();const prior=h.get().coins;
 await $('bagCheckout').onclick();
 assert.equal(h.refreshes(),1);assert.equal(h.requests.length,1);
 assert.equal(h.get().coins,prior);assert.equal($('bagDialog').open,true);
 const newPrice=Number($('bagTotal').textContent);
 assert.ok(newPrice<old);assert.match($('bagMessage').textContent,/راجع/);
 await $('bagCheckout').onclick();
 assert.equal(h.get().coins,prior-newPrice);assert.notEqual(h.requests[0].requestId,h.requests[1].requestId);
 assert.equal($('bagDialog').open,false);
});

test('a failed recheck never says the price was updated or retries a charge automatically',async()=>{
 const h=await setup({refreshError:true});h.ownedElsewhere();
 await h.$('bagCheckout').onclick();
 assert.equal(h.refreshes(),1);assert.equal(h.requests.length,1);
 assert.match(h.$('bagMessage').textContent,/تعذّر تحديث/);
 assert.equal(h.$('bagDialog').open,true);
});

test('a lost purchase response retries the exact same receipt and debits only once',async()=>{
 const h=await setup({dropResponse:true}),old=h.get().coins,amount=Number(h.$('bagTotal').textContent);
 await h.$('bagCheckout').onclick();
 assert.equal(h.$('bagDialog').open,true);assert.equal(h.get().coins,old-amount);
 await h.$('bagCheckout').onclick();
 assert.equal(h.requests[0].requestId,h.requests[1].requestId);
 assert.equal(h.get().coins,old-amount);assert.equal(h.get().checkouts.length,1);
});
