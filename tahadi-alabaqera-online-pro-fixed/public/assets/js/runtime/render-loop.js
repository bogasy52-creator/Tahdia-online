// One active paint callback per stage. Avoid idle RAFs, and stop retrying a
// broken renderer after one bounded recovery instead of dropping the match.
export function renderLoop({wanted,draw,recover=()=>{},failed=()=>{},raf=requestAnimationFrame,
  caf=cancelAnimationFrame,delay=setTimeout,clearDelay=clearTimeout,now=()=>performance.now()}){
  let frame=null,retry=null,blocked=false,lastFault=-Infinity,faults=0;
  function stop(){if(frame!==null)caf(frame);if(retry!==null)clearDelay(retry);frame=retry=null;}
  function wake(){if(!blocked&&frame===null&&retry===null&&wanted())frame=raf(tick);}
  function tick(stamp){
    frame=null;
    if(blocked||!wanted())return;
    try{draw(stamp);}
    catch(error){
      const t=now();faults=t-lastFault>10000?1:faults+1;lastFault=t;
      if(faults===1){
        try{
          recover(error);
          // A visibility or context-loss event can suspend the loop during recovery.
          if(!blocked&&wanted())retry=delay(()=>{retry=null;wake();},180);
          return;
        }catch(recoveryError){error=recoveryError;}
      }
      blocked=true;stop();failed(error);return;
    }
    wake();
  }
  function suspend(){blocked=true;stop();}
  function restart(){stop();blocked=false;faults=0;lastFault=-Infinity;wake();}
  function reconcile(){if(wanted())wake();else stop();}
  return{wake,stop,suspend,restart,reconcile,get blocked(){return blocked;}};
}
