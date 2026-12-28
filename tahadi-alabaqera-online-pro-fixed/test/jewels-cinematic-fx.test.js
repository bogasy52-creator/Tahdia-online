import test from 'node:test';
import assert from 'node:assert/strict';
import {makeLightningPath} from '../public/assets/js/jewels/studio-renderer.js';
test('electric paths connect exact endpoints with bounded deterministic jagged segments',()=>{
 for(let seed=0;seed<200;seed++){
  const x=seed%8+.5,y=Math.floor(seed/8)%8+.5,tx=7.5-x+.5,ty=7.5-y+.5;
  const p=makeLightningPath(x,y,tx,ty,seed,9);
  assert.deepEqual(p[0],[x,y]);assert.deepEqual(p.at(-1),[tx,ty]);assert.ok(p.length<=13);
  assert.deepEqual(p,makeLightningPath(x,y,tx,ty,seed,9));for(const pt of p)assert.ok(pt.every(Number.isFinite));
  assert.ok(p.every(([a,b])=>a>=-.4&&a<=8.4&&b>=-.4&&b<=8.4));
 }
});
test('lightning geometry handles short or zero-length paths without division by zero',()=>{
 assert.deepEqual(makeLightningPath(2,2,2,2),[[2,2],[2,2]]);
 const p=makeLightningPath(1,1,1.05,1.03,57,99);
 assert.equal(p.length,13);assert.ok(p.flat().every(Number.isFinite));
});

test('energy envelope reaches full brightness smoothly and fades without strobing',async()=>{
 const {impactEnvelope}=await import('../public/assets/js/jewels/studio-renderer.js');
 assert.equal(impactEnvelope(0),0);assert.equal(impactEnvelope(1),0);
 assert.equal(impactEnvelope(.2),1);assert.equal(impactEnvelope(.55),1);
 for(let i=0;i<=100;i++)assert.ok(impactEnvelope(i/100)>=0&&impactEnvelope(i/100)<=1);
 for(let i=1;i<=10;i++)assert.ok(impactEnvelope(i/100)>=impactEnvelope((i-1)/100));
 for(let i=64;i<=100;i++)assert.ok(impactEnvelope(i/100)<=impactEnvelope((i-1)/100));
});
