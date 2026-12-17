// Authoritative double-six domino, server-owned hands and stock.
const sum=t=>t[0]+t[1];
const points=p=>p.hand.reduce((n,t)=>n+sum(t),0);
const equal=(a,b)=>a&&b&&a[0]===b[0]&&a[1]===b[1];
export function dominoVariant(v){return ['classic','quick','block','block-quick'].includes(v)?v:'classic';}
function deal(s,rng,starter=null){
 const stock=[];for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)stock.push([a,b]);
 for(let i=stock.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[stock[i],stock[j]]=[stock[j],stock[i]];}
 s.players.forEach(p=>p.hand=stock.splice(0,7));s.pool=stock;s.center=null;s.left=[];s.right=[];s.ends=null;s.passes=0;s.round++;s.openingTile=null;s.lastPlaced=null;
 if(starter==null){let best=-1;for(let i=0;i<s.players.length;i++)for(const t of s.players[i].hand){const weight=t[0]===t[1]?20+t[0]:sum(t);if(weight>best){best=weight;starter=i;s.openingTile=t;}}}
 s.turn=starter;return s;
}
export function createDomino(names,variant='classic',rng=Math.random){
 variant=dominoVariant(variant);if(names.length<2||names.length>4)throw Error('invalid_seats');
 return deal({players:names.map(name=>({name,hand:[],score:0})),round:0,winner:null,mode:variant.startsWith('block')?'block':'draw',target:variant.includes('quick')?51:101,lastRound:null},rng);
}
export function dominoMoves(s,seat){
 const out=[];for(const [index,t] of s.players[seat].hand.entries()){
 if(!s.ends){if(!s.openingTile||equal(t,s.openingTile))out.push({index,side:'R'});continue;}
 const [l,r]=s.ends;const R=t.includes(r),L=t.includes(l);if(R)out.push({index,side:'R'});if(L&&!(R&&l===r))out.push({index,side:'L'});
 }return out;
}
function finishRound(s,winner,rng){
 const blocked=winner==null;
 if(winner==null){const low=Math.min(...s.players.map(points)),wins=s.players.map((p,i)=>points(p)===low?i:-1).filter(i=>i>=0);winner=wins.length===1?wins[0]:null;}
 const gain=winner==null?0:s.players.reduce((n,p,i)=>n+(i===winner?0:points(p)),0);
 if(winner!=null)s.players[winner].score+=gain;
 s.lastRound={round:s.round,winner,gain,blocked,points:s.players.map(points)};
 if(winner!=null&&s.players[winner].score>=s.target){s.winner=winner;return s;}
 return deal(s,rng,winner??(s.turn+1)%s.players.length);
}
export function playDomino(source,seat,msg,rng=Math.random){
 if(source.winner!==null||seat!==source.turn)throw Error('wrong_turn');
 const s=structuredClone(source),p=s.players[seat],moves=dominoMoves(s,seat);
 if(msg.type==='dm_draw'){if(moves.length||s.mode!=='draw'||!s.pool.length)throw Error('illegal_move');p.hand.push(s.pool.pop());return s;}
 if(msg.type==='dm_pass'){if(moves.length||(s.mode==='draw'&&s.pool.length))throw Error('illegal_move');s.passes++;if(s.passes>=s.players.length)return finishRound(s,null,rng);}
 else if(msg.type==='dm_place'){
  if(!Number.isInteger(msg.index)||!moves.some(m=>m.index===msg.index&&m.side===msg.side))throw Error('illegal_move');
  const t=p.hand.splice(msg.index,1)[0];if(!s.ends){s.center={a:t[0],b:t[1],d:t[0]===t[1]};s.ends=[...t];s.openingTile=null;s.lastPlaced={side:'C'};}
  else{const j=msg.side==='L'?0:1,near=s.ends[j],far=t[0]===near?t[1]:t[0];(j===0?s.left:s.right).push({near,far,d:t[0]===t[1]});s.ends[j]=far;s.lastPlaced={side:msg.side};}s.passes=0;
  if(!p.hand.length)return finishRound(s,seat,rng);
 }else throw Error('invalid_action');
 s.turn=(seat+1)%s.players.length;return s;
}
export function autoDomino(s,rng=Math.random){
 const seat=s.turn;let moves=dominoMoves(s,seat);if(moves.length){moves.sort((a,b)=>sum(s.players[seat].hand[b.index])-sum(s.players[seat].hand[a.index]));return playDomino(s,seat,{type:'dm_place',...moves[0]},rng);}
 return playDomino(s,seat,{type:s.mode==='draw'&&s.pool.length?'dm_draw':'dm_pass'},rng);
}
export function publicDomino(source,seat){
 const s=structuredClone(source);s.pool=Array(s.pool.length).fill(null);s.players=s.players.map((p,i)=>({...p,hand:i===seat?p.hand:Array(p.hand.length).fill(null)}));if(s.turn!==seat)s.openingTile=null;return s;
}
