import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createDOM, MiniElement} from './dom-harness.mjs';
import * as Jack from '../public/assets/js/engines/jackaroo-engine.js';
import * as Ludo from '../public/assets/js/engines/ludo-engine.js';
import * as Six from '../public/assets/js/ludo/six-layout.js';

const names = ['نورة','سعد','خالد','ريم','بدر','مها'];
const textures = (host, file) => [...host.querySelectorAll('image')].filter(node =>
  node.getAttribute('href') === '/assets/courts/' + file + '.webp').length;

for (const size of [4,6]) {
  test('Sapphire inlay keeps all Ludo pieces and target keys, ' + size + ' seats', async () => {
    const h = await createDOM('ludo.html', {...Ludo,...Six});
    // MiniElement implements before() but not the SVG insertBefore method.
    const create = h.doc.createElementNS.bind(h.doc);
    h.doc.createElementNS = (...args) => {
      const node = create(...args);
      node.insertBefore = (child, reference) => reference ? reference.before(child) : node.appendChild(child);
      return node;
    };
    h.doc.createTextNode = text => Object.assign(new MiniElement('#text'), {textContent:text});
    await h.runFile('assets/js/ludo/board.js');
    const host = h.doc.getElementById('board'), state = Ludo.createLudoGame(names.slice(0,size));
    const picked = [];
    h.context.args = {host,state,options:{sapphire:true,viewer:0,active:0,legal:[1],
      targets:[{token:1,progress:0}],onPick:t=>picked.push(t)}};
    await vm.runInContext('renderLudoBoard(args.host,args.state,args.options)', h.context);
    assert.equal(textures(host,'table-0'),1);
    assert.equal(host.querySelectorAll('[data-token]').length,size*4);
    host.querySelector('[data-target] .ludo-hit').dispatchEvent({type:'keydown',key:'Enter',preventDefault(){}});
    assert.deepEqual(picked,[1]);
  });

  test('Jackaroo inlay respects the equipped surface, ' + size + ' seats', async () => {
    const h = await createDOM('jackaroo.html',{...Jack});
    const host = h.doc.createElement('div');
    h.doc.body.append(host);
    const state = Jack.createJackarooGame(names.slice(0,size), {arm:19,home:'fill',rng:()=>.42});
    for (const look of ['neon','emerald','gold','marble','majlis','royal','carbon','neon']) {
      h.context.args={host,state,options:{game:'jackaroo',viewer:0,look,preview:true,compass:true}};
      vm.runInContext('renderPetalBoard(args.host,args.state,args.options)',h.context);
      assert.equal(textures(host,'table-1'),look==='neon'?1:0,look);
      assert.equal(host.querySelectorAll('[data-track]').length,19*size);
    }
  });
}
