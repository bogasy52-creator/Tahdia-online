import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LEVELS,SUMMIT_TRIALS,sectionName,sectionTip,levelCourse,roundCourse,dailyCourse,buildCourse,RUN,GRAVITY,JUMP} from '../public/assets/js/tower/course.js';
import {Runner} from '../public/assets/js/tower/physics.js';

test('solo summit routes have a checkpoint per leg, reachable retries, three gems and a final climb',()=>{
 let combined=0;
 for(const l of LEVELS){
  const c=levelCourse(l.n);
  assert.ok(c.challenges.length>=4);
  if(l.finale)assert.equal(c.challenges.length,9);
  assert.equal(c.gems.length,3);
  assert.equal(new Set(c.gems.map(p=>p.z)).size,3);
  assert.ok(c.challenges.some(id=>id in SUMMIT_TRIALS));
  assert.equal(c.checkpoints.length,c.challenges.length);
  assert.ok(c.length<650,'ghost position must fit its saved format');
  assert.ok(c.gold>0&&c.gold<c.par);
  combined+=c.challenges.length;
  for(const [i,cp] of c.checkpoints.entries()){
   assert.ok(sectionName(c.challenges[i],c.world)&&sectionTip(c.challenges[i],c.world));
   assert.ok(cp.z<c.finish.z&&(!i||cp.z>c.checkpoints[i-1].z));
   const r=new Runner(c,{cp:i});r.update(.08,1,{x:0,z:0});
   assert.equal(r.cp,i);assert.ok(r.grounded,'level '+l.n+' leg '+i);
  }
 }
 assert.equal(combined,633);
 assert.equal(roundCourse(812).challenges.length,4);
 assert.equal(roundCourse(812,0,2,{mode:'sprint'}).challenges.length,2);
 assert.equal(dailyCourse('2026-12-18').challenges.length,4);
});

test('new static jumps fit the physical range at full difficulty, including both lanes',()=>{
 for(const kind of ['fork','switchback']){
  const c=buildCourse({challenges:[kind],d:1});
  const rows=new Map();
  for(const p of c.pieces.filter(p=>p.k==='box')){
   if(!rows.has(p.z))rows.set(p.z,[]);
   rows.get(p.z).push(p);
  }
  let prev;
  for(const row of rows.values()){
   if(prev)for(const p of row){
    assert.ok(prev.some(q=>{
     const dz=p.z-q.z-(p.d+q.d)/2;
     const dx=Math.max(0,Math.abs(p.x-q.x)-(p.w+q.w)/2);
     const range=RUN*(JUMP+Math.sqrt(JUMP**2-2*GRAVITY*(p.y-q.y)))/GRAVITY;
     return Math.hypot(dx,dz)+.85<range;
    }));
   }
   prev=row;
  }
 }
});

test('diagonal movement has the same speed limit as straight running',()=>{
 const r=new Runner(buildCourse({challenges:['steps']}));
 for(let i=1;i<=18;i++)r.update(1/60,i/60,{x:1,z:1});
 assert.ok(Math.hypot(r.vx,r.vz)<=RUN+.00001);
 assert.ok(r.vx>4&&r.vz>4);
});

test('extended online races share complete deterministic tracks and keep the old room format available',()=>{
 for(const [mode,round,legs] of [['sprint',0,3],['race',0,6],['teams',0,6],['elim',0,5],['elim',1,6],['elim',2,7]]){
  for(const world of ['forest','ice','desert','candy','space','lava']){
   const opts={courseVersion:2,mode,world};
   const c=roundCourse(731,round,8,opts);
   assert.equal(c.world,world);
   assert.equal(c.challenges.length,legs);
   assert.equal(c.checkpoints.length,legs);
   assert.ok(c.challenges.some(x=>x in SUMMIT_TRIALS));
   assert.equal(c.gems.length,3);
   assert.ok(c.par<180);
   assert.deepEqual(c,roundCourse(731,round,8,opts));
   const classic=roundCourse(731,round,8,{world,mode});
   assert.equal(classic.challenges.length,mode==='sprint'?2:4);
   assert.ok(!classic.challenges.some(x=>x in SUMMIT_TRIALS));
  }
 }
});

test('the twelve original runners keep all joints and accessories finite across poses',async()=>{
 const {CHARACTERS,buildCharacter,animateCharacter}=await import('../public/assets/js/tower/scene.js');
 const previous=globalThis.document;
 // The patterned cloth requests a CanvasTexture even when there is no WebGL renderer.
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
 try{
  assert.equal(CHARACTERS.length,12);
  const styles=new Set();
  for(const runner of CHARACTERS){
   const figure=buildCharacter({char:runner.id,hat:'none',face:'noface'});
   styles.add(figure.userData.gear.type);
   for(const pose of ['idle','run','jump','fall','stun','dash','idle']){
    animateCharacter(figure,pose,1.27,4.22);
    figure.updateMatrixWorld(true);
    figure.traverse(part=>assert.ok(part.matrixWorld.elements.every(Number.isFinite),runner.id+' '+pose));
   }
  }
  assert.ok(styles.size>=6);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
