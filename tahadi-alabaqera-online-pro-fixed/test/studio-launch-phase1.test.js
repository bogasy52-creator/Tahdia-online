import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {cleanChat,rateGate} from '../src/social/chat-policy.js';
import {clientErrorReport} from '../src/diagnostics/client-errors.js';

test('blocks Arabic, Persian, full-width and formatted phone digits without altering ordinary scores',()=>{
  for(const text of ['كلمني ٠٥٥١٢٣٤٥٦٧','۰۵۵۱۲۳۴۵۶۷','０５５１２３４５６７','+966 (55) 123-4567','٠٥٥\u200b١٢٣٤٥٦٧']) assert.equal(cleanChat(text).ok,false,text);
  assert.deepEqual(cleanChat('فزت ٣ - ٢'),{ok:true,text:'فزت ٣ - ٢'});
  assert.equal(cleanChat('ｗｗｗ．example．com').ok,false);
  assert.equal(cleanChat('هلا\r\nنلعب؟').text,'هلا\nنلعب؟');
  assert.doesNotMatch(cleanChat('يا حمار').text,/حمار/);
  const times=[]; assert.equal(rateGate(times,1000),true);assert.equal(rateGate(times,1001),false);
});
function report(body, ip, extra={}) {
  return new Request('https://game.test/api/client-errors',{method:'POST',headers:{'content-type':'application/json','cf-connecting-ip':ip,...extra},body:JSON.stringify(body)});
}
test('diagnostics accepts html aliases, scrubs short query secrets and rejects foreign origins',async()=>{
  const logs=[],opts={release:'33.39.0',log:(...v)=>logs.push(v)};
  const data={type:'error',route:'/memory.html?token=route-secret',message:'https://game.test/path?token=short-secret&x=1',script:'https://game.test/assets/game.js?token=script-secret'};
  assert.equal((await clientErrorReport(report(data,'studio-origin',{'origin':'https://other.test'}),opts)).status,403);
  assert.equal((await clientErrorReport(report(data,'studio-site',{'sec-fetch-site':'cross-site'}),opts)).status,403);
  assert.equal((await clientErrorReport(report(data,'studio-html',{'origin':'https://game.test'}),opts)).status,202);
  assert.match(JSON.stringify(logs),/memory\.html/); assert.doesNotMatch(JSON.stringify(logs),/route-secret|short-secret|script-secret/);
  assert.equal((await clientErrorReport(report(null,'studio-null'),opts)).status,400);
  assert.equal((await clientErrorReport(report({...data,route:'/game.exe'},'studio-ext'),opts)).status,400);
});
test('game search finds catalog aliases, route names, combines filters and resets',async()=>{
  const element=(props={})=>{const classes=new Set();return {dataset:{},events:{},classList:{toggle:(k,v)=>v?classes.add(k):classes.delete(k),contains:k=>classes.has(k),remove:k=>classes.delete(k)},addEventListener(k,fn){this.events[k]=fn},setAttribute(){},focus(){},...props};};
  const card=(name,tags,route,categories)=>element({textContent:name,dataset:{tags,categories},getAttribute:()=>route});
  const cards=[card('احتكار','مونوبولي بنك الحظ','/monopoly','board solo'),card('الذاكرة','','/memory','brain solo')];
  const items=Object.fromEntries(['gameSearch','gameResults','gameEmpty','gameReset','editProfile','gameFilters'].map(k=>[k,element()]));items.gameSearch.value='';
  const buttons=['all','brain','board'].map(category=>element({dataset:{category}}));items.gameFilters.querySelectorAll=()=>buttons;
  const doc={getElementById:k=>items[k],querySelectorAll:()=>cards};
  runInNewContext(await readFile(new URL('../public/assets/js/home-v14.js',import.meta.url),'utf8'),{document:doc,localStorage:{getItem:()=>null},window:{}});
  const visible=()=>cards.filter(c=>!c.classList.contains('hidden'));
  assert.equal(visible().length,2);
  for(const term of ['مونوبولي','monopoly','بنك الحظ']){items.gameSearch.value=term;items.gameSearch.events.input();assert.deepEqual(visible(),[cards[0]]);}
  items.gameFilters.events.click({target:{closest:()=>buttons[1]}});assert.equal(visible().length,0);assert.equal(items.gameResults.textContent,'لا توجد ألعاب مطابقة');
  items.gameReset.onclick();assert.equal(visible().length,2);
});
