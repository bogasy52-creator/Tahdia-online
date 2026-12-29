import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {heroSprite,createHeroMotion,HERO_TIMINGS} from '../public/assets/js/jewels/hero-motion.js';
test('four distinct transparent sprite poses exist for every hero, within the mobile budget',async()=>{
 const hashes=new Set();
 for(const hero of ['phantom','titan','shadow','volt'])for(const pose of ['idle','charge','cast','win']){
  const data=await readFile(new URL('../public'+heroSprite(hero,pose),import.meta.url));
  assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
  assert.equal(data.toString('ascii',12,16),'VP8X');assert.ok(data[20]&0x10,'alpha channel');
  assert.equal(1+data.readUIntLE(24,3),256);assert.equal(1+data.readUIntLE(27,3),256);assert.ok(data.length<70000);
  hashes.add(createHash('sha256').update(data).digest('hex'));
 }
 assert.equal(hashes.size,16);
});
test('aborting a hero lead releases replay, clears transparent canvas, and stops pose timers',async()=>{
 let layer,cleared=false,cancelled=false;const classes=new Set(),img={dataset:{},src:''};
 const actor={dataset:{hero:'volt'},isConnected:true,classList:{add:c=>classes.add(c),remove:(...c)=>c.forEach(x=>classes.delete(x))},querySelector:()=>img,getBoundingClientRect:()=>({left:260,top:120,width:110,height:110,x:260})};
 globalThis.document={hidden:false,createElement:()=>({style:{},setAttribute(){},hidden:false,getContext:()=>({clearRect(){cleared=true}})}),body:{append(x){layer=x}}};
 globalThis.Image=class{complete=true;naturalWidth=256};
 globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{cancelled=true};
 const motion=createHeroMotion({board:{getBoundingClientRect:()=>({left:8,top:300,width:376,height:376})},geometry:()=>({size:376,pad:4,cell:46})});
 const lead=motion.play({id:'volt',color:'#50f0ad'},actor,{cells:[27]});assert.equal(motion.running,true);assert.equal(layer.hidden,false);assert.equal(layer.style.pointerEvents,'none');assert.equal(actor.dataset.pose,'charge');
 motion.cancel();await lead;assert.equal(motion.running,false);assert.ok(cleared&&cancelled&&layer.hidden);assert.equal(img.dataset.pose,'idle');assert.equal(classes.size,0);
});

test('each hero has a distinct windup, impact and exit tempo, within a bounded replay',()=>{
 const t=Object.values(HERO_TIMINGS);
 assert.equal(new Set(t.map(x=>x.wind)).size,4);
 assert.equal(new Set(t.map(x=>x.impact)).size,4);
 for(const x of t)assert.ok(x.wind<x.impact&&x.impact<x.end&&x.end<=1200);
});

test('single texture live mesh: distinct articulated poses, bounded coordinates and monotone continuity',async()=>{
 const {HERO_RIGS,HERO_GESTURES,createHeroMesh,skinHeroMesh,heroTargetsForMotion,stepHeroPose}=await import('../public/assets/js/jewels/hero-motion.js');
 for(const id of Object.keys(HERO_RIGS)){
  const mesh=createHeroMesh(id,16),g=HERO_GESTURES[id];
  assert.equal(mesh.points.length,17*17*2);assert.equal(mesh.triangles.length,16*16*6);
  assert.ok(mesh.weights.every(w=>Math.abs(w.reduce((a,b)=>a+b,0)-1)<1e-6));
  const rest=skinHeroMesh(mesh,id,g.rest),mechanic={phantom:'collect',titan:'drop',shadow:'convert',volt:'relay'}[id];
  const goal=heroTargetsForMotion(id,mechanic,1),end=skinHeroMesh(mesh,id,goal);
  assert.ok(end.every(Number.isFinite));
  assert.ok(end.some((v,i)=>Math.abs(v-rest[i])>6));
  let current=g.rest.slice(),filtered=current.slice(),last=current.slice();
  for(let i=0;i<90;i++){
   const next=stepHeroPose(current,filtered,goal,16);current=next.current;filtered=next.filtered;
   for(let k=0;k<current.length;k++){
    assert.ok(current[k]>=Math.min(g.rest[k],goal[k])-1e-8&&current[k]<=Math.max(g.rest[k],goal[k])+1e-8,'no overshoot');
    assert.ok(Math.abs(current[k]-last[k])<.14,'no frame jump');
   }last=current.slice();
  }
  assert.ok(current.every((x,i)=>Math.abs(x-goal[i])<.003));
  const stage2=heroTargetsForMotion(id,id==='titan'?'detonate':mechanic,2);
  if(id!=='volt')assert.notDeepEqual(stage2,goal);
 }
});
