(()=>{
 const $=id=>document.getElementById(id),q=new URLSearchParams(location.search),node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
 let leagueMode=q.get('league')==='ludo',leagueBusy=false,leaguePoll=null;
 let code=/^06\d{4}$/.test(q.get('room')||'')?q.get('room'):'',state=null,busy=false,poll=null,epoch=0;
 const me=()=>window.BS_SOCIAL?.profile?.()?.username||'',tell=text=>{$('cupMessage').textContent=text||'';};
 async function api(path,body){let token='';try{token=localStorage.getItem('bs_social_session')||'';}catch{}const r=await fetch('/api/tournament/rooms'+path,{method:body?'POST':'GET',headers:{...(body?{'content-type':'application/json'}:{}),...(body&&token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(12000)}),data=await r.json().catch(()=>({}));if(!r.ok||!data.ok)throw Error(data.error||'تعذّر الاتصال بالبطولة. حاول مجددًا.');return data;}

 function setLeague(on){
  if(leagueMode!==on)leagueMode=on;
  $('ludoLeague').hidden=!on;document.body.classList.toggle('is-ludo-league',on);
  $('cupEyebrow').textContent=on?'لودو · بطولة الأسبوع':'من أول مواجهة إلى الكأس';
  $('cupTitle').textContent=on?'تحدّي الأبطال':'مكانك في النهائي.';
  $('cupDescription').textContent=on?'كوّن بطولة من 4 أو 8 لاعبين، واجمع نقاط الفوز في ترتيب الدوري الأسبوعي.':'اجمع أصحابك، وخلّ اللعب يحسمها. بطولة إقصائية بمواجهات حقيقية ونتائج محفوظة.';
  $('cupGame').disabled=on;if(on)$('cupGame').value='ludo';
  const pair=$('cupCapacity').querySelector('option[value="2"]');if(pair)pair.disabled=on;if(on&&$('cupCapacity').value==='2')$('cupCapacity').value='4';
  $('cupLogin').href='/social?next='+encodeURIComponent('/tournament'+(on?'?league=ludo':''));
  clearTimeout(leaguePoll);if(on)loadLeague();
 }
 async function loadLeague(){
  if(leagueBusy||!leagueMode||document.hidden)return;leagueBusy=true;$('llRefresh').disabled=true;
  try{
   const r=await fetch('/api/tournament/ludo-league?player='+encodeURIComponent(me()),{cache:'no-store',signal:AbortSignal.timeout(12000)}),data=await r.json();if(!r.ok||!data.ok)throw Error();
   if(!leagueMode)return;
   const fmt=new Intl.DateTimeFormat('ar-SA',{timeZone:'Asia/Riyadh',calendar:'gregory',day:'numeric',month:'short'});
   $('llWeek').textContent='حتى '+fmt.format(new Date(data.endsAt-1))+' · توقيت الرياض';
   $('llPoints').textContent=data.me?.points??'—';$('llRank').textContent=data.me?.rank?'المركز '+data.me.rank:data.me?'لا ترتيب بعد':'سجّل الدخول';
   $('llCount').textContent=data.players.length?' · '+data.players.length+' من الأوائل':'';
   $('llRows').replaceChildren();if(!data.players.length)$('llRows').append(node('p','ll-empty','لا نتائج مكتملة هذا الأسبوع بعد. كن أول الأبطال!'));
   for(const row of data.players){const el=node('div','ll-row'),rank=node('b','ll-position','#'+row.rank),who=node('span','ll-name',row.name),meta=node('small',null,row.wins+' فوز · '+row.titles+' لقب'),points=node('strong','ll-value',row.points+' نقطة');who.append(meta);el.append(rank,who,points);$('llRows').append(el);}
   const best=data.champions?.players?.[0];$('llPrevious').hidden=!best;$('llPrevious').textContent=best?'بطل الأسبوع السابق · '+best.name+' ('+best.points+' نقطة)':'';
  }catch{$('llWeek').textContent='تعذّر تحديث الترتيب. حاول مرة أخرى.';}
  finally{leagueBusy=false;$('llRefresh').disabled=false;clearTimeout(leaguePoll);if(leagueMode&&!document.hidden)leaguePoll=setTimeout(loadLeague,30000);}
 }
 function withPhoto(item,user,size=24){
  if(!/^[a-z0-9_]{3,20}$/i.test(user||''))return item;
  const pic=node('img','cup-portrait');
  pic.alt='';pic.loading='lazy';pic.decoding='async';
  pic.style.cssText='width:'+size+'px;height:'+size+'px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-inline-end:6px';
  pic.onerror=()=>pic.remove();
  pic.src='/api/social/photo/'+encodeURIComponent(user);
  item.prepend(pic);
  return item;
 }
 function show(data){
  state=data;code=data.code;const isLeague=data.sport==='ludo'&&data.capacity>=4;if(isLeague!==leagueMode)setLeague(isLeague);if(data.status==='finished'&&isLeague)loadLeague();const url=new URL(location.href);url.searchParams.set('room',code);if(isLeague)url.searchParams.set('league','ludo');else url.searchParams.delete('league');history.replaceState(null,'',url);$('cupEntry').hidden=true;$('cupRoom').hidden=false;$('cupRoomCode').textContent=code;
  const name=u=>data.players.find(p=>p.username===u)?.name||u,sport={tanks:'معركة الدبابات',billiards:'البلياردو',ludo:'لودو',monopoly:'احتكار',snakes:'الثعابين والسلالم',dice:'تحدي النرد',pegs:'سر الألوان'}[data.sport]||data.sport;$('cupSport').textContent=sport+' · '+data.capacity+' لاعبين';$('cupStatus').textContent=data.status==='lobby'?'بانتظار المشاركين · '+data.players.length+' من '+data.capacity:data.status==='finished'?(data.leaguePending?'اكتملت البطولة · جاري حفظ نقاط الدوري':data.leagueRecorded?'اكتملت البطولة · تم حفظ نقاط الدوري':'اكتملت البطولة'):'البطولة شغالة · ادخل مواجهتك عندما تجهز';
  $('cupPlayers').replaceChildren(...data.players.map(p=>withPhoto(node('span','cup-player',p.name+(p.username===me()?' · أنت':'')),p.username)));$('cupEnter').hidden=data.status!=='lobby'||data.players.some(p=>p.username===me());$('cupEnter').textContent=me()?'احجز مقعدك':'سجّل دخولك للمشاركة';$('cupStart').hidden=data.status!=='lobby'||data.owner!==me();$('cupStart').disabled=data.players.length!==data.capacity||busy;
  // 33.56.0: once the cup is under way the invite buttons go, and your ready match sits right at the top
  $('cupInvite').hidden=$('cupCopy').hidden=data.status!=='lobby';
  {const mine=data.status==='playing'&&data.rounds.at(-1)?.find(m=>m.status==='ready'&&m.players.includes(me()));let go=$('cupMyMatch');if(mine){if(!go){go=node('a','bs-btn primary cup-my-match','ادخل مواجهتك ⚔️');go.id='cupMyMatch';$('cupInvite').parentElement.prepend(go);}go.href='/'+data.sport+'?room='+mine.roomCode+'&cup='+code;go.hidden=false;}else if(go)go.hidden=true;}
  $('cupChampion').hidden=data.status!=='finished';$('cupChampion').textContent=data.winner?'بطل البطولة · '+name(data.winner):'';if(data.winner)withPhoto($('cupChampion'),data.winner,54);const bracket=$('cupBracket');bracket.replaceChildren();const count=Math.log2(data.capacity);
  for(let round=0;round<count;round++){const section=node('section','cup-round');section.append(node('h3',null,round===count-1?'النهائي':round===count-2?'نصف النهائي':'ربع النهائي'));
   for(let i=0;i<data.capacity/2**(round+1);i++){const match=data.rounds[round]?.[i],card=node('article','cup-match'+(match?.winner?' is-finished':''));for(let seat=0;seat<2;seat++){const user=match?.players[seat],line=node('div','cup-seat'+(match?.winner&&match.winner===user?' is-winner':''));line.append(withPhoto(node('span',null,user?name(user):'بانتظار المتأهل'),user),node('small',null,user&&user===me()?'أنت':match?.winner&&match.winner===user?'تأهل':''));card.append(line);}
    if(match?.status==='ready'&&match.players.includes(me())){const link=node('a','bs-btn primary','ادخل مواجهتك');link.href='/'+data.sport+'?room='+match.roomCode+'&cup='+code;card.append(link);}else card.append(node('small','cup-match-status',match?.status==='finished'?'حُسمت المواجهة':match?.status==='ready'?'المواجهة جاهزة':match?.status==='opening'?'جاري تجهيز الساحة…':'مواجهة قادمة'));if(match?.draws)card.append(node('small','cup-match-status','إعادة بعد التعادل · '+match.draws));section.append(card);
   }bracket.append(section);
  }
 }
 function schedule(){clearTimeout(poll);if(code&&!document.hidden&&(state?.status!=='finished'||state?.leaguePending))poll=setTimeout(refresh,8000);}
 async function refresh(){if(!code||document.hidden||busy)return;const run=++epoch;try{const data=await api('/'+code);if(run===epoch){show(data);tell('');}}catch(e){if(run===epoch)tell(e.message);}finally{schedule();}}
 function lock(){for(const b of document.querySelectorAll('button'))b.disabled=busy||(b.id==='llRefresh'&&leagueBusy);if(state)$('cupStart').disabled=busy||state.players.length!==state.capacity;}
 async function action(fn){if(busy)return;busy=true;lock();try{const data=await fn();epoch++;show(data);tell('');}catch(e){tell(e.message);}finally{busy=false;lock();schedule();}}
 $('cupCreate').onsubmit=e=>{e.preventDefault();if(!me()){location.href=$('cupLogin').href;return;}action(()=>api('',{game:$('cupGame').value,capacity:Number($('cupCapacity').value)}));};
 $('cupJoin').onsubmit=e=>{e.preventDefault();const value=$('cupCode').value.normalize('NFKC').replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632));if(!/^06\d{4}$/.test(value)){tell('رمز البطولة 6 أرقام ويبدأ بـ06.');return;}code=value;state=null;refresh();};
 $('cupEnter').onclick=()=>{if(!me()){location.href='/social?next='+encodeURIComponent('/tournament?room='+code);return;}action(()=>api('/'+code+'/join',{}));};$('cupStart').onclick=()=>action(()=>api('/'+code+'/start',{}));$('cupRefresh').onclick=refresh;
 // 33.29.0: a direct invite to your friends (it lands on their phone), the link stays as a fallback
 $('cupInvite').onclick=()=>{if(!code||state?.status!=='lobby')return;const current=code;if(window.BS_SOCIAL?.openInvitePicker)window.BS_SOCIAL.openInvitePicker({game:'tournament',roomCode:code,title:'البطولة',isCurrent:()=>state?.status==='lobby'&&code===current});else $('cupCopy').click();};
 $('cupCopy').onclick=async()=>{try{await navigator.clipboard.writeText(new URL('/tournament?room='+code,location.origin).href);tell('تم نسخ رابط البطولة.');}catch{tell('رمز البطولة '+code);}};
 $('llRefresh').onclick=loadLeague;document.addEventListener('visibilitychange',()=>{clearTimeout(poll);clearTimeout(leaguePoll);if(!document.hidden){refresh();loadLeague();}});addEventListener('pagehide',()=>{epoch++;clearTimeout(poll);clearTimeout(leaguePoll);});addEventListener('pageshow',e=>{if(e.persisted){refresh();loadLeague();}});setLeague(leagueMode);if(code)refresh();
})();
