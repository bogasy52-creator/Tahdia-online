/* The same authoritative practice engine, off the UI thread.
   No network, no scoring changes, and no opponent state exposed online. */
import {chooseJewelsRaceMove,playJewelsRaceSwap,playJewelsRaceBooster,finishJewelsRace} from '../engines/jewels-race-engine.js?v=33.59.41-nova1';
let generation=0;
function choose(state,seat,level){return chooseJewelsRaceMove(state,seat,level);}
self.addEventListener('message',event=>{
 const {type,epoch,request,state,level}=event.data||{};
 if(type==='choose'){
  try{self.postMessage({type:'choice',epoch,request,move:choose(state,1,level)});}catch{self.postMessage({type:'error',epoch,request});}
  return;
 }
 if(type!=='race')return;
 const token=++generation;let work=state;
 function step(){
  if(token!==generation)return;
  try{
   const move=choose(work,1,level);
   work=move?.type==='booster'?playJewelsRaceBooster(work,1,move.id,move.cell):move?playJewelsRaceSwap(work,1,move.a,move.b):finishJewelsRace(work,{seat:1});
   const bot=work.players[1];
   // The hidden rival's individual animation phases never contribute to
   // rendering the player's board. Keep just the actual summary and board.
   self.postMessage({type:'progress',epoch,seq:work.seq,player:{...bot,last:null},done:bot.done});
   if(!bot.done)setTimeout(step,2);
  }catch{self.postMessage({type:'error',epoch});}
 }
 setTimeout(step,0);
});
