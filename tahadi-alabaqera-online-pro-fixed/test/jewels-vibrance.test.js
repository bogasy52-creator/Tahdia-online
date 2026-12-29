import test from 'node:test';
import assert from 'node:assert/strict';
import {jewelGradePixel,GEM_COLORS} from '../public/assets/js/jewels/studio-renderer.js';
test('jewel contrast grading preserves black, white, ordered color channels and readable distinct hues',()=>{
 const samples=[[180,89,112],[228,203,100],[115,175,118],[106,182,219],[174,128,198],[201,154,101]];
 for(const rgb of samples){
  const graded=jewelGradePixel(...rgb);
  assert.ok(Math.max(...graded)-Math.min(...graded)>Math.max(...rgb)-Math.min(...rgb));
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(rgb[i]>rgb[j])assert.ok(graded[i]>=graded[j]);
  assert.ok(graded.every(x=>x>=0&&x<=255));
 }
 assert.deepEqual(jewelGradePixel(0,0,0),[0,0,0]);assert.deepEqual(jewelGradePixel(255,255,255),[255,255,255]);
 assert.equal(new Set(GEM_COLORS.map(c=>c.base)).size,6);
});
