// Saved with the room before resetting it. The receiver's receipt key makes
// retries safe, including a lost response after a successful write.
export function enqueueRoomRewards(room,jobs,now=Date.now()){
 const old=room.rewardBacklog||[];
 const seen=new Set(old.map(j=>j.body.id));
 for(const job of jobs)if(!seen.has(job.body.id)){seen.add(job.body.id);old.push({...job,nextAt:now,attempts:0});}
 if(old.length)room.rewardBacklog=old;
}
export function nextRoomReward(room){return Math.min(...(room?.rewardBacklog||[]).map(x=>x.nextAt));}
export async function retryRoomRewards(room,deliver,now=Date.now()){
 const due=(room.rewardBacklog||[]).filter(j=>j.nextAt<=now).slice(0,20);
 if(!due.length)return false;
 for(const [job,success] of await Promise.all(due.map(async j=>{
  try{return [j,(await deliver(j))?.ok===true];}
  catch{return [j,false];}
 }))){
  if(success)room.rewardBacklog=room.rewardBacklog.filter(x=>x!==job);
  else{job.attempts++;job.nextAt=now+Math.min(300000,5000*2**Math.min(job.attempts,6));}
 }
 return true;
}
