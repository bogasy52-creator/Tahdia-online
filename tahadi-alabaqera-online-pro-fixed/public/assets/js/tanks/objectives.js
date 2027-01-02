// Server and local practice run exactly the same clock and scoring.
export const operations=Object.freeze({
 control:{title:'السيطرة',goal:18,duration:90,hint:'اثبت داخل المنارة وحدك 18 ثانية متفرقة'},
 blitz:{title:'سباق الحسم',goal:5,duration:75,hint:'أول من يدمّر 5 دبابات يفوز • عودة بعد 3 ثوانٍ'}
});
export const isOperation=mode=>Object.hasOwn(operations,mode);
const positions=[[630,735],[365,1050],[905,400],[355,415],[910,1045]];
function beacon(g,free){
 const phase=Math.floor(g.roundTime/18);
 if(g.point?.phase===phase)return;
 const [cx,cy]=positions[phase%positions.length];
 for(let r=0;r<500;r+=40)for(let a=0;a<6.28;a+=.4){
   const x=Math.round(cx+Math.cos(a)*r),y=Math.round(cy+Math.sin(a)*r);
   if(free(g,x,y)){g.point={x,y,r:134,phase,id:'beacon-'+phase,owner:-1,contested:false};return;}
 }
}
export function beginOperation(g,free){
 const spec=operations[g.mode];
 g.operation={duration:spec.duration,goal:spec.goal};
 g.arenaId=g.seed;
 if(g.mode==='control')beacon(g,free);
 for(const p of g.players){p.hold=0;p.shield=20;p.spawnAt=0;p.safeUntil=0;}
}
function respawn(g,p,free,emit){
 const live=g.players.filter(t=>t.alive);
 let far=-1,spot;
 for(const [x,y] of [[154,196],[1106,1274],[1106,196],[154,1274],[630,180],[630,1290],[180,735],[1080,735]]){
   if(!free(g,x,y))continue;
   const dist=Math.min(2200,...live.map(t=>Math.hypot(t.x-x,t.y-y)));
   if(dist>far){far=dist;spot={x,y};}
 }
 if(!spot||far<85)return;
 const a=Math.atan2(735-spot.y,630-spot.x);
 Object.assign(p,spot,{alive:true,spawnAt:0,safeUntil:g.time+1.4,body:a,aim:a,vx:0,vy:0,hp:p.maxHp,shield:0,
   weapon:p.gun||'shell',weaponUntil:0,boostUntil:0,burst:0,turbo:0,brain:null,cooldown:0,recoil:0,streak:0,
   input:{mx:0,my:0,aim:a,fire:false}});
 emit(g,'respawn',{seat:p.seat,...spot});
}
export function scoreOperation(g,dt,free,emit,finish){
 for(const p of g.players){
   if(p.alive||p.forfeit)continue;
   if(!p.spawnAt)p.spawnAt=g.time+3;
   else if(g.time>=p.spawnAt)respawn(g,p,free,emit);
 }
 const active=g.players.filter(p=>!p.forfeit);
 if(g.mode==='control'){
   beacon(g,free);
   const pt=g.point;
   const inside=active.filter(p=>p.alive&&Math.hypot(p.x-pt.x,p.y-pt.y)<=pt.r);
   pt.contested=inside.length>1;
   pt.owner=inside.length===1?inside[0].seat:-1;
   if(pt.owner>=0){const p=inside[0];p.hold+=dt;p.score=Math.floor(p.hold+1e-7);}
 }else for(const p of active){
   if(p.kills>p.score&&p.alive){p.boostUntil=g.time+3;p.dashAt=g.time;}
   p.score=p.kills;
 }
 const top=Math.max(...active.map(p=>p.score));
 if(active.length>1&&top<g.operation.goal&&g.roundTime<g.operation.duration)return;
 const leaders=active.filter(p=>p.score===top);
 finish(g,leaders.length===1?[leaders[0].seat]:[]);
}
