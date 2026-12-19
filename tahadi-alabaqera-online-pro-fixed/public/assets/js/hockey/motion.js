// Motion v1 carries absolute positions, never deltas. Only room and match constants
// are inherited. A skipped packet cannot change the next puck position or score.
const round2 = n => Math.round(n * 100) / 100;
const body = p => [p.x,p.y,p.vx,p.vy].map(round2);
function unpack([x,y,vx,vy]) { return {x,y,vx,vy}; }

export function motionFrame(s) {
 const {status,round,frame,seq,inputWait,serverNow,hits,g}=s;
 const strikers=g.strikers.map(p=>[...body(p),round2(p.tx),round2(p.ty)]);
 return {status,round,frame,seq,inputWait,serverNow,hits,
   motion:[g.time,g.phase,g.phaseT,g.score,g.server,g.last,g.rally,g.maxRally,
     [...body(g.puck),g.puck.spin],strikers,g.events,g.conceded,g.lastScorer,g.idle]};
}

export function expandMotion(s,base) {
 if(!s?.motion)return s;
 if(!base?.g||base.round!==s.round||base.status!=='playing'||base.paused)return null;
 const {motion,...meta}=s;
 const [time,phase,phaseT,score,server,last,rally,maxRally,p,sticks,events,conceded,lastScorer,idle]=motion;
 const strikers=sticks.map((v,i)=>({...base.g.strikers[i],...unpack(v),tx:v[4],ty:v[5]}));
 return {...base,...meta,g:{...base.g,time,phase,phaseT,score,server,last,rally,maxRally,
   puck:{...unpack(p),spin:p[4]},strikers,events,conceded,lastScorer,idle:idle??0}};
}
