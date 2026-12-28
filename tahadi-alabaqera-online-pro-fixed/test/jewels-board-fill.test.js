import test from 'node:test';
import assert from 'node:assert/strict';
import {jewelBoardPadding,drawStudioBoard,createJewelsRenderer} from '../public/assets/js/jewels/studio-renderer.js';
test('thin frame and canvas input geometry share the same exact padding at all mobile sizes',()=>{
 const g={addColorStop(){}},ctx=new Proxy({createLinearGradient:()=>g,createRadialGradient:()=>g},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 const canvas={width:0,height:0,style:{},getContext:()=>ctx};
 const renderer=createJewelsRenderer({canvas,raf:()=>1,caf:()=>{}});
 for(const size of [200,251,306,312,352,382,422,548,620]){
  const geom=renderer.resize(size,2),drawn=drawStudioBoard(ctx,[],size);
  assert.equal(geom.pad,jewelBoardPadding(size));assert.equal(drawn.pad,geom.pad);assert.equal(drawn.cell,geom.cell);
  assert.ok(geom.cell*8>=size*.95);
  for(let index=0;index<64;index++){const x=geom.pad+(index%8+.5)*geom.cell,y=geom.pad+(Math.floor(index/8)+.5)*geom.cell;assert.equal(Math.floor((x-geom.pad)/geom.cell)+8*Math.floor((y-geom.pad)/geom.cell),index);}
 }
});
