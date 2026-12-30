import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const assets='public/assets/sounds/jewels-v33-59-35/';
test('Jewels ships distinct stereo effect samples and an offline spoken cue',()=>{
 const names=readdirSync(assets).filter(x=>x.endsWith('.wav'));assert.equal(names.length,15);
 const hashes=new Set();
 for(const name of names){
  const b=read(assets+name);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WAVE');
  assert.equal(b.readUInt16LE(22),2);assert.equal(b.readUInt32LE(24),44100);
  let peak=0,sum=0;for(let k=44;k+1<b.length;k+=2){const s=b.readInt16LE(k);peak=Math.max(peak,Math.abs(s));sum+=s*s;}
  assert.ok(peak>10000&&peak<32767,name);assert.ok(Math.sqrt(sum/((b.length-44)/2))>300,name);
  hashes.add(createHash('sha256').update(b).digest('hex'));
 }
 assert.equal(hashes.size,names.length);
 for(const file of ['extra-move.wav','extra-move-2.wav','extra-move-3.wav']){
  const data=read(assets+file);
  assert.equal((data.length-44)/(44100*4),1.06,'call matches the overlap guard');
  assert.ok(data.subarray(44,44+44100*.08*4).some(v=>v!==0),'no long silent lead');
  assert.equal(data.readInt32LE(data.length-4),0,'tail fades to silence');
 }
 const mixer=read('public/assets/js/audio-manager.js','utf8');
 assert.ok(mixer.includes('jewels-v33-59-35')&&mixer.includes('extra-move'));
});
