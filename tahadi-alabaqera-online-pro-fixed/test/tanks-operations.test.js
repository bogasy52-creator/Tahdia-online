import test from 'node:test';
import assert from 'node:assert/strict';
import {createTankBattle,stepTankBattle,forfeitTank} from '../public/assets/js/tanks/core.js';
import {abilities,garageKit} from '../public/assets/js/tanks/royale.js';
import {bounds,touchX,touchY} from '../public/assets/js/tanks/landscape.js';

function advance(g,count){for(let i=0;i<count;i++)stepTankBattle(g,.05);}
const battle=mode=>{
 const g=createTankBattle({mode,seed:7,kits:[{model:3,skin:6},{model:4}]});
 advance(g,65);assert.equal(g.phase,'battle');return g;
};
test('control holds accrue over multiple visits, never while contested, and stop at the victory threshold',()=>{
 const g=battle('control'),[a,b]=g.players;
 g.walls=[];a.x=g.point.x;a.y=g.point.y;
 advance(g,40);assert.equal(a.score,2);
 b.x=a.x+75;b.y=a.y;advance(g,50);
 assert.ok(g.point.contested);assert.equal(a.score,2);assert.equal(b.score,0);
 b.x=120;b.y=120;advance(g,240);
 const old=g.point.phase;advance(g,45);assert.notEqual(g.point.phase,old);
 a.x=g.point.x;a.y=g.point.y;advance(g,140);
 assert.equal(g.winner,0);assert.equal(a.score,18);assert.equal(g.phase,'finished');
});
test('blitz respawns, protects the spawn and preserves kill score across deaths',()=>{
 const g=battle('blitz'),[a,b]=g.players;
 a.kills=2;advance(g,1);assert.ok(a.boostUntil>g.time);
 a.hp=0;a.alive=false;advance(g,55);assert.equal(a.alive,false);
 advance(g,10);assert.ok(a.safeUntil>g.time);assert.equal(a.hp,a.maxHp);
 assert.equal(a.score,2);assert.equal(a.kit.model,3);
 b.kills=5;advance(g,100);assert.equal(b.score,5);assert.equal(g.winner,1);
});
test('an equal score expires with a draw and a disconnected forfeiting leader cannot win',()=>{
 const g=battle('blitz');g.roundTime=74.99;advance(g,100);assert.equal(g.winner,-1);assert.deepEqual(g.winners,[]);
 const h=battle('control');h.players[1].hold=16;h.players[1].score=16;forfeitTank(h,1);advance(h,110);
 assert.equal(h.winner,0);assert.equal(h.players[1].alive,false);
});
test('new powers affect nearby targets only and do not stack on cooldown',()=>{
 const g=createTankBattle({mode:'teams',names:['a','b','c','d'],kits:[{model:4},{model:3},{model:1},{model:0}]});
 const [medic,jammer,ally,foe]=g.players;
 for(const p of g.players){p.x=125;p.y=120;p.hp=50;}
 foe.x=900;
 const use=p=>abilities(g,p,{power:true},()=>{});
 use(medic);use(medic);assert.deepEqual(g.players.map(p=>p.hp),[90,50,70,50]);
 use(jammer);assert.equal(medic.cooldown,1.5);assert.equal(ally.cooldown,1.5);
 assert.equal(foe.cooldown,0);assert.equal(jammer.cooldown,0);
 assert.equal(garageKit({skin:9},1).skin,undefined);assert.equal(garageKit({skin:6},1).skin,6);
});
test('a clockwise portrait surface maps pointer and bounding box to the same stick center',()=>{
 globalThis.innerWidth=390;globalThis.innerHeight=844;
 try{
  const r=bounds({getBoundingClientRect:()=>({left:30,top:50,width:90,height:100})});
  assert.deepEqual(r,{left:50,top:270,width:100,height:90});
  const e={clientX:75,clientY:100};
  assert.equal(touchX(e),r.left+r.width/2);assert.equal(touchY(e),r.top+r.height/2);
 }finally{delete globalThis.innerWidth;delete globalThis.innerHeight;}
});

test('new engine tradeoffs, cooldown and guard apply only on a successful dash',()=>{
 const g=createTankBattle({mode:'control',kits:[{engine:4},{engine:5}]});
 const [a,b]=g.players;
 for(const p of g.players)for(let i=0;i<2;i++)abilities(g,p,{dash:true},()=>{});
 assert.equal(a.dashAt,4);assert.equal(a.maxHp,131);assert.equal(a.shield,20);
 assert.equal(b.dashAt,8);assert.equal(b.shield,32);
});
