import test from 'node:test';
import assert from 'node:assert/strict';
import {createDOM} from './dom-harness.mjs';
import {loadAtelier} from './atelier-harness.mjs';
import {Career} from '../src/career/core.js';
async function store(){
 const h=await createDOM('shop.html');let account='first',calls=0;const p=Career.normalize({coins:1000});
 h.context.BS_CAREER={get:()=>p,now:()=>Date.parse('2026-10-12'),account:()=>account,purchase:async()=>{calls++},equip:async()=>{calls++}};
 await loadAtelier(h);return {...h,profile:p,calls:()=>calls,account:value=>{account=value;h.context.dispatchEvent({type:'bs-career-change'})}};
}
test('Arabic search tolerates hamza, vowel marks and tatweel',async()=>{
 const h=await store(),search=h.doc.getElementById('collectionSearch');
 for(const value of ['اطلس','أَطـلَس']){search.value=value;search.dispatchEvent({type:'input',target:search});const cards=h.doc.querySelectorAll('.atelier-product');assert.equal(cards.length,1);assert.equal(cards[0].dataset.item,'pawn-atlas');}
});
test('favourites persist per account without spending or equipping',async()=>{
 const h=await store(),before=JSON.stringify(h.profile);h.doc.querySelector('[data-item="pawn-rook"] .atelier-favorite').onclick();
 h.doc.getElementById('collectionFilters').onclick({target:h.doc.querySelector('[data-filter="favorites"]')});
 assert.equal(h.doc.querySelectorAll('.atelier-product').length,1);assert.ok(h.storage.get('atelier30:favorites:first').includes('pawn-rook'));
 h.account('second');assert.equal(h.doc.querySelectorAll('.atelier-product').length,0);h.account('first');assert.equal(h.doc.querySelectorAll('.atelier-product').length,1);assert.equal(JSON.stringify(h.profile),before);assert.equal(h.calls(),0);
});
test('table preview changes the actual game geometry and seat count without purchasing',async()=>{
 const h=await store(),before=JSON.stringify(h.profile);h.doc.querySelector('[data-item="table-gallery"] [data-control="inspect"]').onclick();const art=h.doc.getElementById('previewArt'),options=h.doc.getElementById('previewOptions');
 assert.equal(art.querySelectorAll('[data-track]').length,52);assert.equal(art.querySelector('[data-material]').dataset.material,'ivory');assert.equal(options.querySelector('[data-board-game]'),null,'33.10.6: الزهرة is gone, a table dresses the Baloot table only');assert.equal(options.children.length,0);assert.equal(h.calls(),0);assert.equal(JSON.stringify(h.profile),before);
});
test('loadout opens an exact preview even when collection search has no results',async()=>{
 const h=await store(),search=h.doc.getElementById('collectionSearch');search.oninput({target:{value:'غير موجود'}});assert.equal(h.doc.querySelectorAll('.atelier-product').length,0);h.doc.querySelector('[data-loadout="pawn"]').onclick();assert.equal(h.doc.getElementById('previewName').textContent,'الحجر الكلاسيكي');assert.equal(h.doc.getElementById('previewDialog').open,true);assert.ok(h.doc.getElementById('previewArt').querySelector('[data-piece-design="classic"]'));
});

test('shop tab and filter changes reuse the loadout and bundles, but never reuse a stale price or account',async()=>{
 const h=await store(),q=s=>h.doc.querySelector(s),id=k=>h.doc.getElementById(k);
 const slot=()=>q('[data-loadout="pawn"]'),set=()=>q('#setsGrid [data-bundle]');
 const initialSlot=slot(),initialSet=set();
 assert.ok(initialSlot&&initialSet);
 q('[data-shelf="sandals"]').click();
 assert.equal(h.doc.querySelectorAll('#collectionGrid [data-item]').length,5);
 id('removePicks').click();
 assert.equal(slot(),initialSlot);
 assert.equal(set(),initialSet);
 q('[data-view="inventory"]').click();
 assert.ok(id('setsSection').hidden);
 q('[data-view="shop"]').click();
 assert.equal(id('setsSection').hidden,false);
 assert.equal(slot(),initialSlot);
 assert.equal(set(),initialSet);
 h.profile.coins+=500;
 h.context.dispatchEvent({type:'bs-career-change'});
 assert.notEqual(set(),initialSet);
 assert.equal(slot(),initialSlot);
 const afterCredit=set();
 h.account('second');
 assert.notEqual(slot(),initialSlot);
 assert.notEqual(set(),afterCredit);
 const second=slot();
 h.profile.owned.push('pawn-rook');
 h.profile.equipped.pawn='pawn-rook';
 h.context.dispatchEvent({type:'bs-career-change'});
 assert.notEqual(slot(),second);
 slot().click();
 assert.equal(q('#previewArt [data-collectible]').dataset.collectible,'pawn-rook');
 assert.equal(h.calls(),0);
});
