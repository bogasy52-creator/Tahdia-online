import test from 'node:test';
import assert from 'node:assert/strict';
import {createTankAudio} from '../public/assets/js/tanks/audio.js';
test('every Armada model plays a finite power effect, including unknown legacy model events',()=>{
 const saved=globalThis.window;const played=[];
 const param=()=>({setValueAtTime(v,t){assert.ok(Number.isFinite(v)&&Number.isFinite(t));},exponentialRampToValueAtTime(v,t){assert.ok(Number.isFinite(v)&&Number.isFinite(t)&&v>0);}});
 const node=()=>({connect(){},start(){},stop(){},frequency:param(),gain:param()});
 class FakeAudio{constructor(){this.state='running';this.sampleRate=8000;this.currentTime=1;this.destination={};}createBuffer(n,len){return{getChannelData(){return new Float32Array(len);}};}createGain(){return node();}createOscillator(){const o=node();o.frequency.setValueAtTime=(v,t)=>{assert.ok(Number.isFinite(v)&&v>0&&Number.isFinite(t));played.push(v);};return o;}createBiquadFilter(){return node();}createBufferSource(){return node();}resume(){return Promise.resolve();}}
 try{globalThis.window={AudioContext:FakeAudio,BS_AUDIO:{getSettings:()=>({volume:.7})}};const audio=createTankAudio();audio.unlock();for(const model of[0,1,2,3,4,99,undefined])audio.play({type:'power',model});assert.deepEqual(played,[850,290,130,620,440,290,290]);}finally{if(saved===undefined)delete globalThis.window;else globalThis.window=saved;}
});
