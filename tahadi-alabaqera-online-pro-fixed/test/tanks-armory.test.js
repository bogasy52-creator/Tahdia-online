import test from 'node:test';
import assert from 'node:assert/strict';
import {GUNS,ENGINES,SKINS,MODELS,cleanKit} from '../public/assets/js/tanks/royale.js';
import {createTankBattle,setTankInput,stepTankBattle,WEAPONS,publicTankState} from '../public/assets/js/tanks/core.js';
test('every arcade build uses bounded catalog stats, and arbitrary client stats are ignored',()=>{
 for(let model=0;model<MODELS.length;model++)for(let gun=0;gun<GUNS.length;gun++)for(let engine=0;engine<ENGINES.length;engine++){
  const g=createTankBattle({mode:'royale',names:['A'],kits:[{model,gun,engine,skin:5,hp:9000,dmgMul:999}]});
  const p=g.players[0],e=ENGINES[engine];
  assert.equal(p.maxHp,MODELS[model].hp+e.hp);
  assert.equal(p.speedMul,MODELS[model].speed*e.speed);
  assert.equal(p.weapon,GUNS[gun].id);
  assert.equal(p.kit.skin,5);assert.ok(!('hp'in p.kit));
  assert.equal(publicTankState(g).players[0].kit.skin,5);
 }
 assert.deepEqual(cleanKit({model:-1,gun:'heavy',engine:99,skin:-1,mark:Infinity,paint:[]} ),{model:0,paint:0,mark:0});
 assert.equal(SKINS.length,10);
});
test('custom weapon actually fires the selected arcade projectile and power/boost uses server catalog',()=>{
 for(let i=1;i<GUNS.length;i++){
  const g=createTankBattle({mode:'royale',names:['A'],kits:[{gun:i,engine:3}]});g.phase='battle';g.roundTime=3;g.walls=[];g.pickups=[];
  const p=g.players[0];p.x=630;p.y=730;
  setTankInput(g,0,{mx:0,my:0,aim:0,fire:true,dash:true,hp:99999});stepTankBattle(g,.05);
  const b=g.bullets.find(q=>q.owner===0);
  assert.ok(b);assert.equal(b.weapon,GUNS[i].id);
  assert.equal(b.damage,Math.round(WEAPONS[b.weapon].damage*GUNS[i].damage));
  assert.ok(p.turbo-g.time>1);
 }
});
test('temporary pickup expires back to selected part; salvage tiers are capped and have real events',()=>{
 const g=createTankBattle({mode:'royale',names:['A'],kits:[{gun:1,engine:2}]});g.phase='battle';g.roundTime=4;const p=g.players[0];
 g.pickups.push({kind:'heavy',x:p.x,y:p.y,born:0});stepTankBattle(g,.05);assert.equal(p.weapon,'heavy');
 g.time=p.weaponUntil+.1;stepTankBattle(g,.05);assert.equal(p.weapon,'rapid');
 for(let i=0;i<5;i++){g.pickups.push({kind:'salvage',x:p.x,y:p.y,born:g.time});stepTankBattle(g,.05);}
 assert.equal(p.tier,4);assert.equal(g.events.filter(e=>e.type==='evolve'&&e.seat===0).length,3);
});
test('nova adds an arcade pulse and prism rebounds, both new parts can be equipped',()=>{
 const g=createTankBattle({mode:'royale',names:['A','B','C'],kits:[{gun:6}]});g.phase='battle';g.roundTime=3;g.walls=[];g.pickups=[];
 for(const p of g.players){p.bot=false;p.x=1000;p.y=1200;p.alive=p.seat<3;}const [a,b,c]=g.players;
 Object.assign(a,{x:300,y:300});Object.assign(b,{x:410,y:300,shield:0});Object.assign(c,{x:410,y:350,shield:0});
 setTankInput(g,0,{mx:0,my:0,aim:0,fire:true});for(let i=0;i<6;i++)stepTankBattle(g,.05);
 assert.ok(g.events.some(e=>e.type==='nova'));assert.ok(b.hp<b.maxHp);assert.ok(c.hp<c.maxHp);
 const p=createTankBattle({mode:'royale',names:['A'],kits:[{gun:5}]});assert.equal(p.players[0].weapon,'prism');assert.equal(WEAPONS.prism.bounces,2);
});

import {cleanFleet,garageKit} from '../public/assets/js/tanks/royale.js';
test('fleet consists of exactly three bounded profiles and cannot unlock paid/locked cosmetics',()=>{
 const fleet=cleanFleet([{model:2,gun:6,engine:3,paint:5,mark:5,skin:5,trim:4,trail:4,xp:9999},{model:99,gun:99}],1,{trim:[0],trail:[0]});
 assert.equal(fleet.length,3);assert.deepEqual(fleet[0],{model:2,paint:0,mark:0,gun:6,engine:3});
 assert.deepEqual(fleet[1],{model:0,paint:0,mark:0});assert.equal(fleet[2].model,2);
 assert.deepEqual(garageKit({model:1,skin:5,trim:4,trail:4},9,{trim:[4],trail:[4]}),{model:1,paint:0,mark:0,skin:5,trim:4,trail:4});
});
