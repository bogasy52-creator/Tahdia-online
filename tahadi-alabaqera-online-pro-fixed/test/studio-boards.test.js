import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Career} from '../src/career/core.js';
import {cleanLook} from '../src/games/board-tables.js';

const read=path=>readFile(new URL('../public/'+path,import.meta.url));
function mixer(code){
  const played=[];
  class Audio{
    constructor(src){this.src=src;}
    play(){played.push(this.src);return Promise.resolve();}
    pause(){}
  }
  const window={addEventListener(){},dispatchEvent(){}};
  vm.runInNewContext(code.toString(),{window,Audio,navigator:{},localStorage:{getItem:()=>null,setItem(){}},CustomEvent:class{}});
  return {played,api:window.BS_AUDIO};
}

test('each supported die selects two distinct, audible WAVs, including old inventory and the compact mobile mixer',async()=>{
  const dice=Career.CATALOG.filter(i=>i.type==='dice');
  assert.equal(dice.length,38);
  const mobile=mixer(await read('assets/js/compact/audio-manager.js'));
  const sources=mixer(await read('assets/js/audio-manager.js'));
  const unique=new Set();
  for(const {id} of dice){
    for(const name of ['dice','diceImpact']){
      for(const {api} of [mobile,sources])api.play(name,{skin:id});
      const path=mobile.played.at(-1);
      assert.equal(path,sources.played.at(-1));
      assert.ok(path.endsWith('/'+id.slice(5)+(name==='dice'?'-roll.wav':'-land.wav')),path);
      const wav=await read(path);
      assert.equal(wav.toString('ascii',0,4),'RIFF');
      assert.equal(wav.toString('ascii',8,12),'WAVE');
      const pcm=wav.subarray(wav.indexOf('data')+8);
      assert.ok(pcm.length>2000&&pcm.some(b=>b>0),id);
      const hash=createHash('sha256').update(pcm).digest('hex');
      assert.ok(!unique.has(hash),path);unique.add(hash);
    }
  }
  assert.equal(unique.size,76);
});

test('manual sound, mute, disabled effects and a closed preview all keep their promises',async()=>{
  const {played,api}=mixer(await read('assets/js/audio-manager.js'));
  api.update({diceSound:'wood'});
  api.play('dice',{skin:'dice-dune'});
  assert.match(played[0],/wood-1.wav$/);
  api.play('diceImpact',{skin:'dice-dune',preview:true});
  assert.match(played[1],/dune-land.wav$/);
  api.play('diceImpact',{skin:'dice-dune',preview:true,signal:{aborted:true}});
  api.setMuted(true);api.play('dice',{skin:'dice-dune'});
  api.setMuted(false);api.update({effects:false});api.play('dice',{skin:'dice-dune'});
  assert.equal(played.length,2);
});

test('new looks are separate purchases, survive storage and travel to seats without disturbing previous inventory',()=>{
  let account=Career.normalize({coins:99999,owned:['dice-milled','frame-emerald'],equipped:{dice:'dice-milled',frame:'frame-emerald'}});
  const original=[...account.owned];
  for(const style of ['pearl','dune']){
    for(const type of ['frame','dice']){
      const id=type+'-'+style;
      assert.ok(Career.STOREFRONT.includes(id));
      const before=account.coins,other=type==='frame'?'dice':'frame',unchanged=account.equipped[other];
      assert.throws(()=>Career.equip(account,id),/not_owned/);
      account=Career.normalize(JSON.parse(JSON.stringify(Career.purchase(account,id))));
      assert.equal(before-account.coins,Career.CATALOG.find(item=>item.id===id).price);
      assert.equal(account.equipped[other],unchanged);
      assert.equal(cleanLook(account.equipped)[type],id);
    }
  }
  for(const id of original)assert.ok(account.owned.includes(id),id);
  assert.equal(Career.equip(account,'dice-milled').equipped.dice,'dice-milled');
});
