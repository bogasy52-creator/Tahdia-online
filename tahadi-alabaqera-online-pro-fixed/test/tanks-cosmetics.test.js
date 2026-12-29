import test from 'node:test';
import assert from 'node:assert/strict';
import {SHOP_ITEMS,cleanOwned,workshopFunds,buyOffer,equipOffer} from '../public/assets/js/tanks/cosmetics.js';
import {cleanKit,outfit} from '../public/assets/js/tanks/royale.js';
const sample={xp:0,rank:1,owned:{trim:[0],trail:[0]},kit:{model:0,paint:0,mark:0}};
test('workshop funds are local earned credits; no duplicate charge',()=>{assert.equal(workshopFunds(sample),120);const result=buyOffer(sample,'trim',1);assert.ok(result.ok);assert.equal(workshopFunds(result.data),30);assert.equal(buyOffer(result.data,'trim',1).reason,'owned');assert.equal(buyOffer(result.data,'trail',1).reason,'funds');assert.equal(buyOffer(sample,'trim',3).reason,'rank');assert.equal(workshopFunds({...result.data,xp:100}),150);});
test('equips only owned items and supports factory reset',()=>{assert.equal(equipOffer(sample,'trim',1).ok,false);const d=buyOffer(sample,'trim',1).data;const equip=equipOffer(d,'trim',1);assert.equal(equip.data.kit.trim,1);assert.equal(equipOffer(equip.data,'trim',0).data.kit.trim,undefined);assert.deepEqual(cleanOwned({trim:[1,1,500,0,-1],trail:[2]}),{trim:[0,1],trail:[0,2]});});
test('cosmetic kit additions are bounded and do not alter online stats',()=>{assert.deepEqual(cleanKit({model:1,paint:1,mark:1,trim:4,trail:3}),{model:1,paint:1,mark:1,trim:4,trail:3});assert.equal(cleanKit({trim:9,trail:-1}).trim,undefined);const base={maxHp:170,speedMul:1},withCosmetics={...base},normal={...base};outfit(withCosmetics,{model:1,paint:0,mark:0,trim:1,trail:4});outfit(normal,{model:1,paint:0,mark:0});assert.equal(withCosmetics.maxHp,normal.maxHp);assert.equal(withCosmetics.speedMul,normal.speedMul);assert.equal(SHOP_ITEMS.trim.length,5);assert.equal(SHOP_ITEMS.trail.length,5);});

import {cleanTuning,upgradeTuning,tuningBonus,tuningSpent} from '../public/assets/js/tanks/cosmetics.js';
import {createTankBattle} from '../public/assets/js/tanks/core.js';
test('weapon and engine upgrades spend earned credits per level only once',()=>{
 const d={...sample,tuning:cleanTuning()};const a=upgradeTuning(d,'gun',0);assert.ok(a.ok);assert.equal(a.data.tuning.gun[0],1);assert.equal(workshopFunds(a.data),70);
 assert.equal(upgradeTuning(a.data,'gun',0).reason,'rank');const b=upgradeTuning(a.data,'engine',0);assert.ok(b.ok);assert.equal(workshopFunds(b.data),20);assert.equal(upgradeTuning(b.data,'gun',2).reason,'funds');
 assert.equal(tuningSpent(b.data.tuning),100);assert.equal(upgradeTuning(d,'gun',7).reason,'invalid');assert.equal(cleanTuning({gun:[999,-2,1.2,2]}).gun[0],3);
});
test('local earned tuning improves arcade practice, never default online simulation',()=>{
 const kit={model:0,paint:0,mark:0,gun:1,engine:1};
 const tuning={gun:[0,2],engine:[0,3]};
 const options={names:['أنت','آخر'],bots:[false,true],mode:'royale',kits:[kit],seed:32};
 const room=createTankBattle(options),training=createTankBattle({...options,localTuning:tuning});
 assert.equal(room.players[0].trainingUpgrade,undefined);assert.deepEqual(training.players[0].trainingUpgrade,{gun:2,engine:3});
 const bonus=tuningBonus(tuning,kit);assert.equal(training.players[0].maxHp,room.players[0].maxHp+bonus.health);assert.ok(training.players[0].speedMul>room.players[0].speedMul);
 assert.equal(training.players[0].localUpgradeCooldown,.92);assert.deepEqual(training.players[0].kit,room.players[0].kit);
 const ordinary=createTankBattle({...options,mode:'ffa',localTuning:tuning});assert.equal(ordinary.players[0].kit.gun,1);assert.equal(ordinary.players[0].trainingUpgrade.engine,3);
});
