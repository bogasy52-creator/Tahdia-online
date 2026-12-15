// All stage transitions, private roles, sealed bids and scoring live on the server.
export const modes=['auction','spy','market','sketch','derby'];
const rounds=['auction','market','flash'];
const cards=[
 ['أماكن','مطار','مطعم','مكتبة','شاطئ','مستشفى','حديقة','سوق','مدرسة','فندق','مسرح'],
 ['أشياء','ساعة','مفتاح','نظارة','شمعة','كتاب','مظلة','هاتف','مقص','قلم','مصباح'],
 ['طبيعة','نخلة','قمر','شمس','بركان','سحابة','جبل','وردة','شجرة','بحر','نجمة'],
 ['أكلات','كبسة','بيتزا','بطيخ','تمرة','فشار','تفاحة','برتقالة','عنب','موز','فراولة'],
 ['حيوانات','سمكة','قطة','فيل','حصان','جمل','ثعبان','فراشة','أسد','زرافة','أرنب'],
 ['مواصلات','قطار','سيارة','دراجة','طائرة','منطاد','سفينة','صاروخ','غواصة','حافلة','قارب']
];
const places=['مرسى النخيل','واجهة اللؤلؤ','برج السحاب','حي الورد','شاطئ المرجان','واحة الغروب','ساحة الذهب','فندق القمر','قصر المها','حدائق الريم'];
const crates=['صندوق البحّار','كنز القصر','حقيبة الرحّالة','خزنة الصائغ','سرّ الصحراء','صندوق الغواص'];
export const minimum=mode=>mode==='spy'?3:2;
export const capacity=mode=>mode==='derby'?2:mode==='market'?6:8;
export function need(ok,message='تعذّرت الحركة. حدّث الجولة وحاول مرة ثانية.'){
 if(!ok)throw Object.assign(new Error(message),{user:true});
}
const num=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
const random=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;
const pick=a=>a[random(a.length)];
const mix=a=>{const copy=[...a];for(let i=a.length-1;i>0;i--){let j=random(i+1);[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;};
const clean=(v,n)=>typeof v==='string'?v.normalize('NFKC').replace(/[<>\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n):'';
const normalized=v=>v.replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[\s\u0640\u064B-\u065F]/g,'').replace(/^ال/,'');
const zeros=r=>r.seats.map(()=>0);
const ready=r=>Object.keys(r.inputs).length===r.seats.length;
const top=a=>a.map((_,i)=>i).filter(i=>a[i]===Math.max(...a));
const label=(r,i)=>r.seats[i].name;
function phase(r,key,now,seconds){
 r.step++;r.stage=key;r.until=seconds?now+seconds*1000:0;r.inputs={};
}
function deal(r,now){
 const game=r.game;
 r.round++;r.talk={};r.notice='';r.result=null;
 if(game==='auction'||game==='market'){
  const price=40+5*random(25),delta=10*random(8)-30;
  r.lot={title:r.deck.shift(),estimate:price,change:delta};
  r.value=game==='auction'?10+random(19)*10:Math.max(25,price+delta);
  r.hints=r.seats.map(()=>{const low=Math.max(0,r.value-random(7)*10);return [low,Math.min(190,low+60)];});
  phase(r,'bid',now,22);
 }else if(game==='flash'){
  const a=5+random(34),b=3+random(19),plus=a<=b||random(2);
  r.answer=plus?a+b:a-b;
  r.math={question:a+(plus?' + ':' − ')+b,options:mix([r.answer,r.answer+pick([2,4,6]),Math.abs(r.answer-1),r.answer+1])};
  phase(r,'flash',now,10);
 }else{
  const pool=pick(cards);r.category=pool[0];r.options=mix(pool.slice(1));r.word=pick(r.options.filter(w=>!r.used.includes(w)))||pick(r.options);
  r.used.push(r.word);
  if(game==='spy'){r.spy=random(r.seats.length);r.clues={};r.ballots=null;phase(r,'clue',now,50);}
  if(game==='sketch'){
   r.artist=(r.first+r.round-1)%r.seats.length;r.lines=[];r.guesses=[];r.solved=null;
   phase(r,'draw',now,55);
  }
 }
}
function begin(r,game,now){
 r.game=game;r.round=0;r.first=random(r.seats.length);r.used=[];r.scores=zeros(r);
 r.limit=game==='auction'?(r.mode==='derby'?2:4):game==='market'?(r.mode==='derby'?3:r.seats.length+2):game==='sketch'?r.seats.length:game==='flash'?3:1;
 r.wallet=r.seats.map(()=>game==='market'?500:300);r.properties=[];r.offers=[];r.log=[];r.offerId=0;
 r.deck=mix(game==='auction'?crates:places);deal(r,now);
}
export function start(r,now){
 need(r.seats.length>=minimum(r.mode),'انتظر انضمام بقية اللاعبين.');
 r.priority=[];r.tie=false;r.extra=0;
 r.match=crypto.randomUUID();r.started=now;r.history=[];r.series=zeros(r);r.chooser=0;r.actions=zeros(r);
 r.outcome=null;r.used=[];r.game=null;r.scores=zeros(r);r.round=0;r.limit=0;r.result=null;r.settled=false;r.rewarded=[];r.retryAfter=0;
 if(r.mode==='derby')phase(r,'choose',now,25);else begin(r,r.mode,now);
}
function end(r,winners,now,why){
 r.outcome={winners,why};phase(r,'end',now,0);
}
function complete(r,now){
 const winners=top(r.scores);
 if(r.mode!=='derby')return end(r,winners.length===r.seats.length?[]:winners,now,winners.length>1?'تعادل في الصدارة':'أعلى مجموع نقاط');
 if(winners.length!==1){
  if(!r.tie)r.tiedGame=r.game;
  r.game='flash';r.round=0;r.limit=1;r.scores=zeros(r);r.tie=true;
  deal(r,now);return;
 }
 const winner=winners[0];
 r.history.push({game:r.tie?r.tiedGame:r.game,winner});r.tie=false;
 r.series[winner]++;r.chooser=1-winner;
 if(r.series[winner]===2)return end(r,[winner],now,'حسم جولتين من الديربي');
 phase(r,'choose',now,25);
}
function result(r,now,message){
 r.result={message};phase(r,'reveal',now,5);
}
function resolveBids(r,now){
 const bids=r.seats.map((_,i)=>r.inputs[i]??0),high=Math.max(...bids);
 // Equal bids go to the earliest sealed submission, never to an arbitrary seat.
 const winner=high?r.priority.find(i=>bids[i]===high):null;
 let message=winner===null?'لم يزايد أحد':label(r,winner)+' حسم المزاد بـ '+high;
 if(winner!==null){
  r.wallet[winner]-=high;
  if(r.game==='auction')r.scores[winner]+=r.value-high;
  else r.properties.push({id:r.round,title:r.lot.title,value:r.value,owner:winner});
 }
 if(r.game==='market'){
  for(const asset of r.properties)if(asset.id!==r.round){
   asset.value=Math.max(20,asset.value+10*(random(5)-2));
  }
  net(r);
 }
 result(r,now,message);
 Object.assign(r.result,{bids,winner,value:r.value,paid:high});
}
function net(r){
 r.scores=r.wallet.map((cash,i)=>cash+r.properties.filter(p=>p.owner===i).reduce((s,p)=>s+p.value,0));
}
function trade(r,i,b){
 const property=r.properties.find(v=>v.id===b.property);
 if(b.type==='sell'){
  need(property&&property.owner===i,'العقار غير متاح.');
  const price=Math.floor(property.value*.9);
  r.wallet[i]+=price;r.properties=r.properties.filter(v=>v!==property);
  r.offers=r.offers.filter(o=>o.property!==property.id);r.log.unshift(label(r,i)+' باع '+property.title+' للبنك بـ '+price);
 }else if(b.type==='offer'){
  need(property&&num(b.to,0,r.seats.length-1)&&b.to!==i&&num(b.price,1,1000),'راجع العقار والسعر واللاعب.');
  const seller=property.owner,buyer=seller===i?b.to:i;
  need((seller===i||b.to===seller)&&r.wallet[buyer]>=b.price,'رصيد المشتري غير كافٍ أو تغيّرت الملكية.');
  r.offers=r.offers.filter(o=>!(o.property===property.id&&o.buyer===buyer));
  r.offers.push({id:++r.offerId,from:i,to:b.to,seller,buyer,property:property.id,price:b.price});
 }else{
  const offer=r.offers.find(o=>o.id===b.id);need(offer&&(offer.from===i||offer.to===i),'انتهى العرض.');
  if(b.type==='accept'){
   const asset=r.properties.find(p=>p.id===offer.property);
   need(i===offer.to&&asset?.owner===offer.seller&&r.wallet[offer.buyer]>=offer.price,'العرض غير متاح الآن.');
   asset.owner=offer.buyer;r.wallet[offer.buyer]-=offer.price;r.wallet[offer.seller]+=offer.price;
   r.log.unshift(label(r,offer.buyer)+' اشترى '+asset.title+' بـ '+offer.price);
   r.offers=r.offers.filter(o=>o.property!==offer.property&&r.wallet[o.buyer]>=o.price);
  }else{need(b.type==='decline');r.offers=r.offers.filter(o=>o!==offer);}
 }
 r.log=r.log.slice(0,4);r.inputs={};net(r);
}
function resolveVote(r,now){
 const count=zeros(r);
 for(const v of Object.values(r.inputs))count[v]++;
 r.ballots=count;
 const accused=top(count);
 if(accused.length===1&&accused[0]===r.spy){phase(r,'escape',now,14);return;}
 finishSpy(r,true,now,'أفلت المخبر من التصويت');
}
function finishSpy(r,escaped,now,why){
 const winners=r.seats.map((_,i)=>i).filter(i=>(i===r.spy)===escaped);
 r.scores=r.seats.map((_,i)=>+winners.includes(i));
 end(r,winners,now,why+' · المخبر '+label(r,r.spy)+' · الكلمة '+r.word);
}
function resolveFlash(r,now){
 const fastest=r.priority.find(i=>r.inputs[i]===r.answer);
 if(fastest!=null)r.scores[fastest]++;
 if(r.tie&&fastest==null){
  if(++r.extra>=3)return end(r,[],now,'انتهت محاولات كسر التعادل دون إجابة صحيحة');
 }
 result(r,now,(fastest==null?'ما فيه إجابة صحيحة':label(r,fastest)+' الأسرع')+' · الحل '+r.answer);
}
function next(r,now){
 r.priority=[];
 if(r.round<r.limit)deal(r,now);else complete(r,now);
}
export function tick(r,now){
 if(!r.until||r.until>now)return false;
 switch(r.stage){
  case 'choose':startChoice(r,choices(r)[0],now);break;
  case 'bid':resolveBids(r,now);break;
  case 'trade':next(r,now);break;
  case 'flash':resolveFlash(r,now);break;
  case 'clue':phase(r,'vote',now,30);break;
  case 'vote':resolveVote(r,now);break;
  case 'escape':finishSpy(r,false,now,'كشفتم المخبر');break;
  case 'draw':result(r,now,'انتهى الوقت · '+r.word);break;
  case 'reveal':
   if(r.game==='market'&&r.properties.length){
    r.offers=[];r.log=[];phase(r,'trade',now,25);
   }else next(r,now);
   break;
 }
 return true;
}
const choices=r=>rounds.filter(game=>!r.history.some(x=>x.game===game));
function startChoice(r,game,now){need(choices(r).includes(game));r.priority=[];r.extra=0;r.tie=false;begin(r,game,now);}
export function move(r,i,b,now){
 const stage=r.stage;
 need(b.step===r.step,'تغيّرت الجولة، جرّب مرة ثانية.');
 need(num(i,0,r.seats.length-1));
 if(stage==='lobby'){need(i===0&&b.type==='start');r.priority=[];r.tie=false;start(r,now);return;}
 if(stage==='end'){
  need(b.type==='again'&&!(i in r.inputs));
  r.inputs[i]=true;if(ready(r)){r.priority=[];r.tie=false;start(r,now);}return;
 }
 if(stage==='choose'){need(i===r.chooser&&b.type==='pick');startChoice(r,b.game,now);return;}
 if(stage==='bid'&&b.type==='signal'){
  need(num(b.signal,0,3)&&!(i in r.talk));r.talk[i]=b.signal;return;
 }
 if(stage==='trade'&&b.type!=='done'){trade(r,i,b);return;}
 if(stage==='draw'){
  if(i===r.artist){
   if(b.type==='undo'){r.lines.pop();return;}
   if(b.type==='clear'){r.lines=[];return;}
   const a=b.points;
   need(b.type==='stroke'&&num(b.color,0,6)&&num(b.size,1,4)&&Array.isArray(a)&&a.length%2===0&&a.length>=2&&a.length<=120&&a.every(n=>num(n,0,1000)));
   need(r.lines.length<120&&r.lines.reduce((n,l)=>n+l.points.length,0)+a.length<=8500,'امسح اللوحة لإكمال الرسم.');
   r.lines.push({points:a,color:b.color,size:b.size});r.actions[i]++;return;
  }
  const word=clean(b.text,30);
  need(b.type==='guess'&&word&&r.lines.length,'انتظر أول خط من الرسام.');
  need(!r.inputs[i]||now-r.inputs[i]>520,'انتظر لحظة.');
  r.inputs[i]=now;r.actions[i]++;
  if(normalized(word)===normalized(r.word)){
   r.scores[i]+=3;r.scores[r.artist]+=2;
   result(r,now,label(r,i)+' عرفها! الكلمة '+r.word);
  }else r.guesses=[{i,text:word},...r.guesses].slice(0,4);
  return;
 }
 need(!(i in r.inputs),'سجلنا اختيارك.');
 if(stage==='bid'){
  need(b.type==='bid'&&num(b.amount,0,r.wallet[i]),'المبلغ يتجاوز رصيد الجولة.');
  r.inputs[i]=b.amount;r.priority.push(i);if(ready(r))resolveBids(r,now);
 }else if(stage==='trade'){
  r.inputs[i]=true;if(ready(r))next(r,now);
 }else if(stage==='clue'){
  const clue=clean(b.text,48);need(b.type==='clue'&&clue.length>1,'اكتب تلميحًا أطول.');
  r.clues[i]=clue;r.inputs[i]=true;if(ready(r))phase(r,'vote',now,30);
 }else if(stage==='vote'){
  need(b.type==='vote'&&num(b.seat,0,r.seats.length-1)&&b.seat!==i);
  r.inputs[i]=b.seat;if(ready(r))resolveVote(r,now);
 }else if(stage==='escape'){
  need(i===r.spy&&b.type==='escape'&&r.options.includes(b.word));
  const escaped=b.word===r.word;finishSpy(r,escaped,now,escaped?'المخبر عرف الكلمة وفاز':'كشفتم المخبر');
 }else if(stage==='flash'){
  need(b.type==='answer'&&r.math.options.includes(b.value));
  r.inputs[i]=b.value;r.priority.push(i);if(ready(r))resolveFlash(r,now);
 }else need(false);
 r.actions[i]++;
}
// Explicit per-seat projections. Do not spread room state or expose a seat credential.
export function view(r,i,now){
 const v={code:r.code,mode:r.mode,me:i,stage:r.stage,step:r.step,until:r.until,now,
  seats:r.seats.map(p=>({name:p.name,username:p.user||''})),game:r.game,round:r.round,limit:r.limit,
  history:r.history,series:r.series,score:r.scores,submitted:i in r.inputs,count:Object.keys(r.inputs).length};
 if(r.stage==='lobby')return v;
 if(r.stage==='choose')return {...v,chooser:r.chooser,choices:choices(r)};
 if(r.stage==='end')return {...v,...r.outcome,ranked:r.rewarded?.includes(i)||false,ballots:r.game==='spy'?r.ballots:undefined};
 if(r.stage==='reveal')v.result=r.result;
 if(['auction','market'].includes(r.game)){
  v.wallet=r.wallet;v.lot=r.game==='market'?{title:r.lot.title,estimate:r.lot.estimate}:{title:r.lot.title};
  v.signal=r.talk;
  if(r.stage==='bid'){
   v.ownBid=r.inputs[i];if(r.game==='auction')v.hint=r.hints[i];
  }
  if(r.game==='market'){v.properties=r.properties;v.offers=r.offers.filter(o=>o.from===i||o.to===i);v.log=r.log;}
 }
 if(r.game==='spy'){
  v.category=r.category;v.role=i===r.spy?'spy':'detective';
  if(i!==r.spy)v.word=r.word;
  if(r.stage==='escape'&&i===r.spy)v.options=r.options;
  if(r.stage!=='clue')v.clues=r.clues;
 }
 if(r.game==='sketch'){
  v.artist=r.artist;v.category=r.category;v.lines=r.lines;v.guesses=r.guesses;
  if(i===r.artist)v.word=r.word;
 }
 if(r.game==='flash'){v.math=r.math;v.tie=r.tie;}
 return v;
}
