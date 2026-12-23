import {test} from 'node:test';
import assert from 'node:assert/strict';
import {refreshCupWait,cupNoShowWinner} from '../src/competition/cup-presence.js';
const room=()=>({tournament:{code:'061234'},status:'lobby'});
const player=(username,connected=true)=>({username,connected});
test('no-show: award only the continuously present participant',()=>{
 const r=room(),a=player('alice'),b=player('bob',false);
 assert.equal(cupNoShowWinner(r,[a,b],300000,1000),null);
 assert.equal(cupNoShowWinner(r,[a,b],300000,300999),null);
 assert.equal(cupNoShowWinner(r,[a,b],300000,301000),'alice');
});
test('no-show: zero participants and two participants cancel the countdown',()=>{
 const r=room(),a=player('alice'),b=player('bob',false);
 refreshCupWait(r,[a,b],1000);
 b.connected=true;
 assert.equal(cupNoShowWinner(r,[a,b],300000,302000),null);
 assert.equal(r.cupWaitFrom,0);
 b.connected=false;
 assert.equal(cupNoShowWinner(r,[a,b],300000,302001),null);
 a.connected=false;
 assert.equal(cupNoShowWinner(r,[a,b],300000,700000),null);
 assert.equal(r.cupWaitFrom,0);
});
test('no-show: switching the present participant resets their five minute timer',()=>{
 const r=room(),a=player('alice'),b=player('bob',false);
 refreshCupWait(r,[a,b],1000);a.connected=false;b.connected=true;
 assert.equal(cupNoShowWinner(r,[a,b],300000,301000),null);
 assert.equal(r.cupWaitUser,'bob');
 assert.equal(cupNoShowWinner(r,[a,b],300000,601000),'bob');
});
