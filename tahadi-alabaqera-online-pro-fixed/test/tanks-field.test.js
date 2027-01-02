import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {theaters,validMap} from '../public/assets/js/tanks/theaters.js';
import {createTankBattle,tankMap,circleTankWall,stepTankBattle} from '../public/assets/js/tanks/core.js';
import {SKINS,garageKit} from '../public/assets/js/tanks/royale.js';
import {liveries} from '../public/assets/js/tanks/finishes.js';

test('all vehicle artwork and map textures ship with the game',()=>{
 const files=[...theaters.map(t=>t[1]),'rock','basalt','slab','bunker','case','bags','wood','barrel'];
 for(let m=0;m<5;m++)files.push('portrait'+m);
 for(let i=0;i<3;i++)files.push('hull'+i,'turret'+i);
 for(const name of files)assert.ok(existsSync(new URL('../public/assets/tanks/field/'+name+'.webp',import.meta.url)),name);
 for(const m of [-1,10,'7',null,1.2])assert.equal(validMap(m),false)
});
test('new wraps are rank gated and purely cosmetic',()=>{
 assert.equal(SKINS.length,liveries.length);
 for(let i=10;i<16;i++){
  const {rank}=SKINS[i];
  assert.equal(garageKit({skin:i},rank).skin,i);
  if(rank>1)assert.equal(garageKit({skin:i},rank-1).skin,undefined);
  const spawn=skin=>createTankBattle({mode:'control',kits:[{model:3,skin}]}).players[0];
  const {kit,...rest}=spawn(i),{kit:base,...stock}=spawn(0);
  assert.equal(kit.skin,i);assert.deepEqual(rest,stock)
 }
});
for(const id of [7,8,9]){
 test('balanced cover and connected spawns on '+theaters[id][0],()=>{
  const walls=tankMap(id);
  for(const w of walls){
   assert.ok(walls.some(t=>w.x+t.x+w.w===1260&&w.y+t.y+w.h===1470&&t.w===w.w&&t.h===w.h&&w.type===t.type));
   assert.ok(!walls.some(t=>t.id!==w.id&&w.x+w.w>t.x&&t.x+t.w>w.x&&w.y+w.h>t.y&&t.y+t.h>w.y))
  }
  const clear=(x,y)=>!walls.some(w=>circleTankWall(x,y,27,w));
  for(const [x,y] of [[630,448],[630,1022],[175,749],[1085,721],[630,140],[630,1330]])assert.ok(clear(x,y));
  const queue=[[630,735]],seen=new Set(['630,735']);
  for(const [x,y] of queue)for(const [a,b] of [[x+15,y],[x-15,y],[x,y+15],[x,y-15]]){
   const key=a+','+b;
   if(a>=30&&a<=1230&&b>=30&&b<=1440&&!seen.has(key)&&clear(a,b)){seen.add(key);queue.push([a,b])}
  }
  for(const [x,y] of [[154,196],[1106,1274],[1106,196],[154,1274]])assert.ok(clear(x,y)&&queue.some(([a,b])=>Math.hypot(a-x,b-y)<12))
 });
 for(const mode of ['blitz','control'])test('bots complete '+mode+' on '+id,()=>{
  const game=createTankBattle({mode,map:id,bots:[true,true],seed:85});
  for(let n=0;n<4400&&game.phase!=='finished';n++)stepTankBattle(game,.05);
  assert.equal(game.map,id);assert.equal(game.phase,'finished')
 })
}
