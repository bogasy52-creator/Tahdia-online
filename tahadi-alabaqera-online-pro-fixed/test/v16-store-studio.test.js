import test from 'node:test';
import assert from 'node:assert/strict';
import {createDOM} from './dom-harness.mjs';
import {loadAtelier} from './atelier-harness.mjs';
import {Career} from '../src/career/core.js';
async function store(){const h=await createDOM('shop.html');h.storage.set('busraj-career-v6',JSON.stringify(Career.normalize({coins:20000})));await h.runFile('assets/js/profile-core.js');await h.runFile('assets/js/career-client.js');await h.context.BS_CAREER.refresh();await loadAtelier(h);return {...h,$:id=>h.doc.getElementById(id)};}
test('all six pawn previews offer every player colour using the actual sculpture',async()=>{
 const h=await store();
 // «شخصيتي» has no colours: it shows the hero the player equipped
 h.doc.querySelector('[data-item="pawn-character"] [data-control="inspect"]').onclick();assert.equal(h.$('previewOptions').querySelectorAll('button').length,0);assert.match(h.$('previewArt').querySelector('.sx-character-art').src,/\/assets\/heroes\/[a-z]+\.webp$/);
 for(const item of Career.COLLECTION.filter(i=>i.type==='pawn'&&i.id!=='pawn-character')){h.doc.querySelector('[data-item="'+item.id+'"] [data-control="inspect"]').onclick();const buttons=h.$('previewOptions').querySelectorAll('button');assert.equal(buttons.length,6);for(const button of buttons){assert.ok(button.getAttribute('aria-label'));button.onclick();assert.equal(h.$('previewArt').querySelectorAll('[data-piece-design]').length,1);assert.equal(h.$('previewArt').querySelector('[data-piece-design]').dataset.pieceDesign,h.context.BS_PIECES.designFor(item.id));}}
});
test('live dice preview uses a real six-face roll without buying the die',async()=>{
 const h=await store(),before=structuredClone(h.context.BS_CAREER.get());h.doc.querySelector('[data-item="dice-oxblood"] [data-control="inspect"]').onclick();const art=h.$('previewArt'),die=art.querySelector('.die');assert.equal(die.querySelectorAll('.pro-face').length,6);assert.equal(die.querySelectorAll('.pro-pip').length,21);await h.$('previewOptions').querySelector('button').onclick();assert.ok(Number(die.dataset.value)>=1&&Number(die.dataset.value)<=6);assert.equal(art.querySelector('.atelier-preview').style['--die-color'],Career.COSMETIC_STYLES['dice-oxblood']['--die-color']);assert.deepEqual(h.context.BS_CAREER.get(),before);
});
test('checkout failure is visible within the dialog and removing an item retains focus',async()=>{
 const h=await store();for(const id of ['pawn-rook','dice-nebula'])h.doc.querySelector('[data-item="'+id+'"] .atelier-add').onclick();h.$('bagOpen').onclick();const before=h.context.BS_CAREER.get().coins;h.context.BS_CAREER.cart=async()=>{throw Error('checkout_conflict')};await h.$('bagCheckout').onclick();assert.match(h.$('bagMessage').textContent,/تغيّرت السلة/);assert.equal(h.$('bagDialog').open,true);assert.equal(h.context.BS_CAREER.get().coins,before);const remove=h.$('bagItems').querySelector('.atelier-bag-remove');remove.focus();remove.onclick();assert.equal(h.doc.activeElement.className,'atelier-bag-remove');assert.equal(h.$('bagCount').textContent,'1');
});

test('switching dice from the price strip keeps the trial and the player account independent',async()=>{
 const h=await store(),before=structuredClone(h.context.BS_CAREER.get());
 h.doc.querySelector('[data-item="dice-oxblood"] [data-control="inspect"]').onclick();
 const options=h.$('previewOptions');
 const picks=options.querySelectorAll('[data-sample]');
 assert.equal(picks.length,5);
 const target=Array.from(picks).find(b=>b.dataset.sample!=='dice-oxblood');
 target.onclick();
 const die=h.$('previewArt').querySelector('.die');
 assert.equal(die.dataset.diceSkin,target.dataset.sample);
 await options.querySelector('[data-trial="six"]').onclick();
 assert.equal(die.dataset.value,'6');
 assert.deepEqual(h.context.BS_CAREER.get(),before);
});
