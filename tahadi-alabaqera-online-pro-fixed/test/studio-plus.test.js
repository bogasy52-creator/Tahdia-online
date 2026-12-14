import {test} from 'node:test';
import assert from 'node:assert/strict';
import {outlook} from '../public/assets/js/engines/market-outlook.js';
import {createGame, roll, BOARD, OWNABLE} from '../public/assets/js/engines/monopoly-engine.js';

test('First landing distances and rent agree with all dice pairs across the whole board',()=>{
  const state=createGame();
  for(const sq of OWNABLE){
    if(sq%4)state.owners[sq]=sq%2;
    if(sq%7===0 && state.owners[sq]!==undefined)state.mortgaged[sq]=true;
  }
  for(let start=0;start<BOARD.length;start++)for(const doubles of [0,2]){
    state.doubles=doubles;state.players[0].pos=start;
    const original=structuredClone(state);
    const report=outlook(state);
    assert.deepEqual(state,original);
    assert.equal(report.sale+report.rent+report.other+report.speeding,36);
    const counts=Array(11).fill(0);
    for(let a=1;a<=6;a++)for(let b=1;b<=6;b++){
      const result=structuredClone(state), seq=[a,b];
      roll(result,()=> (seq.shift()-.5)/6);
      const actual=result.events.find(e=>e.type==='land'), row=report.rows[a+b-2];
      if(!actual){assert.ok(a===b && doubles===2);continue;}
      counts[a+b-2]++;assert.equal(actual.square,row.sq);
      if(!BOARD[row.sq].price)continue;
      const rent=result.events.find(e=>e.type==='rent');
      assert.equal(row.kind==='sale',result.phase==='buy');
      assert.equal(row.kind==='rent',!!rent);
      if(rent)assert.equal(row.amount,rent.amount);
    }
    assert.deepEqual(report.rows.map(r=>r.ways),counts);
  }
});
test('Outlook respects sale, tax relief, utilities, mortgages, and rent events',()=>{
  const state=createGame(), row=sum=>outlook(state).rows[sum-2];
  state.round=9;assert.equal(row(3).amount,45);
  state.owners[12]=1;assert.equal(row(12).amount,48);
  state.round=6;assert.equal(row(12).amount,96);
  state.mortgaged[12]=true;assert.equal(row(12).kind,'mortgage');assert.equal(row(12).amount,0);
  assert.equal(row(4).kind,'tax');state.round=12;assert.equal(row(4).amount,0);
  state.players[0].inJail=true;assert.equal(outlook(state),null);
  state.players[0].inJail=false;state.phase='buy';assert.equal(outlook(state),null);
});
