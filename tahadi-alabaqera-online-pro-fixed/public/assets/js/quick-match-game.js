// The browser renders the server state and submits a choice index only.
const params=new URLSearchParams(location.search),matchId=params.get('quickMatch')||params.get('match'),$=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const session=window.TahdiaMatchmaking?.session();
let state=null,pollTimer=null,clock=null,submitting=false,stopped=false,received=0,serverBase=0,failures=0,rewardRecorded=false,shown='',permanentlyStopped=false,pollEpoch=0;
const estimatedNow=()=>serverBase+(performance.now()-received);
function status(text){if($('qmStatus'))$('qmStatus').textContent=text}
function timer(){if(!state||state.phase!=='question')return;const left=Math.max(0,state.deadline-estimatedNow());if($('qmTimer'))$('qmTimer').textContent=(left/1000).toFixed(1)+' ث';if($('qmBar'))$('qmBar').style.width=Math.max(0,Math.min(100,left/150))+'%';if(left<=0)document.querySelectorAll('#qmChoices button').forEach(b=>b.disabled=true)}
function render(data){if(state&&data.updatedAt<state.updatedAt)return;state=data;received=performance.now();serverBase=data.serverNow;$('qmRound').textContent=data.phase==='finished'?'النتيجة':`${data.index+1} / ${data.total}`;$('qmPlayers').innerHTML=data.players.map(p=>`<div class="qm-player ${p.id===session.id?'me':''}"><b>${esc(p.name)}${p.id===session.id?' · أنت':''}</b><strong>${data.scores[p.id]||0}</strong></div>`).join('');
  // 33.5.0: the answers are rebuilt only when the question, its phase or your answer changes —
  // a poll every second used to replace them under a finger and lose the tap
  const view=data.phase==='finished'?'finished':[data.index,data.phase,!!data.answered,submitting].join(':');if(view===shown){if(data.phase==='question')timer();return}shown=view;
  $('qmReveal').classList.add('hidden');$('qmChoices').replaceChildren();
  if(data.phase==='finished'){clearInterval(clock);status('اكتملت المواجهة — نتيجة موثقة من السيرفر');$('qmQuestion').textContent=data.winners.length!==1?'تعادل!':data.winners.includes(session.id)?'فزت بالمواجهة!':'انتهت المواجهة';$('qmMeta').textContent='';$('qmTimer').textContent='';const results=data.players.map(p=>`<div class="qm-result-row"><b>${esc(p.name)}</b><strong>${data.scores[p.id]}</strong></div>`).join('');$('qmReveal').innerHTML=results+'<a class="bs-btn primary" href="/online">مواجهة جديدة</a>'; $('qmReveal').classList.remove('hidden');if(!rewardRecorded){rewardRecorded=true;if(data.winners.length===1&&data.winners.includes(session.id))window.BS_HERO_FX?.victory(null,{container:$('qmReveal'),key:'quick:'+matchId});try{window.BS_STAKE?.settle?.({win:data.winners.length===1&&data.winners.includes(session.id),draw:data.winners.length>1&&data.winners.includes(session.id),place:data.winners.includes(session.id)?1:2});}catch{}if(window.BS_SOCIAL?.isLoggedIn())window.BS_CAREER?.refresh?.().catch(()=>{});else window.BS_CAREER?.record?.({id:'quick:'+matchId,game:'quiz',win:data.winners.length===1&&data.winners.includes(session.id)})}return}
  $('qmQuestion').textContent=data.question.text;$('qmMeta').innerHTML=`<span class="pill">${esc(data.question.category)}</span><span class="pill gold">${data.question.value} نقطة</span>`;
  for(const [i,choice] of data.question.options.entries()){const b=document.createElement('button');b.className='choice';b.textContent=choice;b.disabled=submitting||data.answered||data.phase!=='question';if(data.phase==='reveal'){if(i===data.result.correct)b.classList.add('correct');const mine=data.result.results[session.id];if(i===mine?.choice&&!mine.correct)b.classList.add('wrong')}b.onclick=()=>answer(i);$('qmChoices').appendChild(b)}
  if(data.phase==='reveal'){const r=data.result.results[session.id];status('الإجابة والنتيجة');$('qmReveal').textContent=r.correct?'إجابة صحيحة +'+r.gain:'الإجابة: '+data.result.answer;$('qmReveal').classList.remove('hidden');$('qmTimer').textContent=''}else{status(data.answered?'تم تسجيل إجابتك — بانتظار المنافس':'اختر إجابتك قبل انتهاء الوقت');timer()}
}
async function answer(choice){
  if(submitting||!state||state.answered||state.phase!=='question'||estimatedNow()>=state.deadline)return;
  const index=state.index;submitting=true;
  document.querySelectorAll('#qmChoices button').forEach(b=>b.disabled=true);
  let feedback='';
  try{
    const data=await window.TahdiaMatchmaking.request('matches/'+matchId+'/answer',{id:session.id,secret:session.secret,index:state.index,choice});
    render(data.state);
  }catch(e){
    if(e.data?.state)render(e.data.state);
    else feedback='لم تصل الإجابة، جرّب مرة ثانية';
  }finally{
    submitting=false;
    if(state){shown='';render(state);}
    if(feedback&&state?.index===index&&state?.phase==='question'&&!state.answered&&estimatedNow()<state.deadline)status(feedback);
  }
}
async function poll(epoch){
  if(stopped||epoch!==pollEpoch)return;
  try{
    const data=await window.TahdiaMatchmaking.request('matches/'+matchId+'/state',{id:session.id,secret:session.secret});
    if(stopped||epoch!==pollEpoch)return;
    if(failures)shown='';failures=0;render(data.state);
    if(state.phase==='finished'&&state.rewarded){permanentlyStopped=true;clearInterval(clock);return;}
  }catch(e){
    if(stopped||epoch!==pollEpoch)return;
    if(e.code==='DURABLE_REQUEST_LIMIT'){permanentlyStopped=true;clearInterval(clock);status(e.message);return;}
    failures++;status('نحاول استعادة الاتصال… '+(failures>3?e.message:''));
  }
  if(!stopped&&epoch===pollEpoch)pollTimer=setTimeout(()=>poll(epoch),document.visibilityState==='hidden'?3000:Math.min(5000,800+failures*700));
}
function resume(){
  if(permanentlyStopped||!matchId||!session?.id||!session.secret||session.matchId!==matchId)return;
  stopped=false;clearTimeout(pollTimer);clearInterval(clock);clock=setInterval(timer,100);poll(++pollEpoch);
}
if($('quickIdentity'))$('quickIdentity').textContent='دخول تلقائي · النتائج على السيرفر';
if(matchId){$('entry')?.classList.add('hidden');$('room')?.classList.add('hidden');$('quickArena')?.classList.remove('hidden');if(!session?.id||!session.secret||session.matchId!==matchId){status('جلسة المواجهة غير موجودة على هذا الجهاز');$('qmQuestion').textContent='ابدأ مواجهة جديدة من صفحة الأونلاين'}else resume()}
window.addEventListener('pagehide',()=>{stopped=true;++pollEpoch;clearTimeout(pollTimer);clearInterval(clock)});
window.addEventListener('pageshow',event=>{if(event.persisted)resume();});
window.addEventListener('online',resume);
