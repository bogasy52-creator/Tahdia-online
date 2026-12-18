import test from 'node:test';
import assert from 'node:assert/strict';
import {webglAvailable} from '../public/assets/js/pegs/graphics.js';

test('pick the 3D table for accelerated WebGL2 and keep the playable canvas on software renderers',()=>{
 const saved=globalThis.document;
 try{
  for(const [driver,expected] of [['Apple GPU',true],['Adreno (TM) 640',true],['ANGLE (SwiftShader Device)',false],['llvmpipe (LLVM)',false],[null,false]]){
   let released=0,asked=false;
   globalThis.document={createElement:()=>({getContext:(kind,options)=>{
    asked=kind==='webgl2'&&options.failIfMajorPerformanceCaveat;
    return driver&&{
     getExtension:key=>key==='WEBGL_lose_context'?{loseContext(){released++;}}:null,
     getParameter:()=>driver
    };
   }})};
   assert.equal(webglAvailable(),expected);
   assert.ok(asked);
   assert.equal(released,driver?1:0);
  }
 }finally{
  if(saved===undefined)delete globalThis.document;
  else globalThis.document=saved;
 }
});
