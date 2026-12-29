import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {assetLinks,assetLinksResponse,ANDROID_PACKAGE} from '../src/android-app.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const PRINT='AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89';

function storage(){const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}
function shop({search='',referrer='',session=storage(),userAgent='',standalone=false}={}){
 const calls=[],requests=[];
 const doc={referrer,getElementById:()=>null,createElement:()=>({}),querySelector:()=>null};
 const win={document:doc,navigator:{userAgent},matchMedia:()=>({matches:standalone}),location:{search,pathname:'/shop',hash:'',href:'https://x/shop'+search,assign:u=>calls.push(u)},sessionStorage:session,localStorage:storage(),
  history:{state:null,replaceState:(s,t,u)=>{calls.push(u);win.location.search=u.includes('?')?u.slice(u.indexOf('?')):'';}},
  addEventListener(){},crypto:{randomUUID:()=>'00000000-0000-4000-8000-000000000000'},URL,URLSearchParams,AbortSignal,
  fetch:async url=>(requests.push(url),{ok:true,json:async()=>({enabled:true,mode:'live',items:[],coinPacks:[{id:'coins-500',amount:999,coins:500}]})})};
 win.window=win;
 vm.runInNewContext(read('public/assets/js/character-commerce.js'),Object.assign(win,{globalThis:win,sessionStorage:session,localStorage:win.localStorage,location:win.location,history:win.history,document:doc,fetch:win.fetch,crypto:win.crypto}));
 return {win,calls,requests};
}
const settle=()=>new Promise(r=>setTimeout(r,5));

test('33.54.0 Google Play: the site proves the app at /.well-known/assetlinks.json',async()=>{
 const [link]=assetLinks({ANDROID_SHA256:PRINT.toLowerCase()+', not-a-print'});
 assert.equal(ANDROID_PACKAGE,'com.bosrag.alabaqera');
 assert.deepEqual(link.relation,['delegate_permission/common.handle_all_urls']);
 assert.equal(link.target.namespace,'android_app');
 assert.deepEqual(link.target.sha256_cert_fingerprints,[PRINT],'only well-formed fingerprints, upper case');
 assert.deepEqual(assetLinks({})[0].target.sha256_cert_fingerprints,[]);
 const res=assetLinksResponse({ANDROID_SHA256:PRINT});
 assert.match(res.headers.get('content-type'),/application\/json/);
 assert.equal((await res.json())[0].target.package_name,'com.bosrag.alabaqera');
 const index=read('src/index.js'),start=index.indexOf('async fetch(request, env)');
 assert.ok(index.indexOf("url.pathname==='/.well-known/assetlinks.json'",start)>start,'answered by the worker before anything else');
});

test('33.54.0 Google Play: inside the app nothing is sold for real money',async()=>{
 const app=shop({search:'?app=android'});await settle();
 assert.equal(app.win.BS_PLAY_APP,true);
 assert.equal(app.win.BS_COIN_STORE.catalog(),null,'no coin packs offered');
 assert.match(await app.win.BS_COIN_STORE.start({id:'coins-500',amount:999}),/غير متاح داخل التطبيق/);
 assert.ok(!app.calls.some(u=>String(u).includes('moyasar')),'never sent to a checkout');
 assert.ok(app.calls.includes('/shop'),'the app marker leaves the address');
 const referred=shop({referrer:'android-app://com.bosrag.alabaqera/'});await settle();
 assert.equal(referred.win.BS_PLAY_APP,true,'a link opened by the app counts too');
 const session=storage();shop({search:'?app=android',session});const later=shop({session});await settle();
 assert.equal(later.win.BS_PLAY_APP,true,'the whole visit stays in app mode');
 const web=shop();await settle();
 assert.equal(web.win.BS_PLAY_APP,false);
 assert.equal(web.win.BS_COIN_STORE.catalog().coinPacks.length,1,'the website keeps its shop');
 const commerce=read('public/assets/js/character-commerce.js');
 assert.ok(commerce.includes('function render(){button?.remove();button=null;if(root.BS_PLAY_APP||'),'no riyal price on a character');
 const desk=read('public/assets/js/shop-v31.js');
 assert.ok(desk.includes("window.BS_PLAY_APP?'تجمع العملات من هديتك اليومية ومهام الألعاب والفوز.'"),'no word about riyal top-ups in the app');
 assert.ok(read('public/assets/js/tahdia-premium-v25.js').includes("sessionStorage.setItem('bs-play-app','1')"),'every game page marks the visit');
});

test('33.54.0 Google Play: privacy and account deletion name a real contact',()=>{
 const privacy=read('public/privacy.html'),del=read('public/delete-account.html');
 assert.ok(!privacy.includes('[بريد التواصل]'));
 assert.ok(privacy.includes('mailto:Bosrag.tr@gmail.com'));
 assert.ok(privacy.includes('ما فيه إعلانات'));
 assert.ok(privacy.includes('تطبيق أندرويد ما فيه شراء بفلوس حقيقية'));
 assert.ok(del.includes('mailto:Bosrag.tr@gmail.com'));
 assert.ok(['33.54.0', '33.54.1', '33.54.2', '33.54.3', '33.55.0', '33.56.0', '33.57.0', '33.58.0', '33.59.0', '33.59.2', '33.59.3', '33.59.4', '33.59.5', '33.59.6', '33.59.7', '33.59.8', '33.59.9', '33.59.10', '33.59.11', '33.59.12', '33.59.13', '33.59.14', '33.59.15', '33.59.16', '33.59.17', '33.59.18', '33.59.20', '33.59.21', '33.59.22', '33.59.23', '33.59.27', '33.59.28', '33.59.29', '33.59.30', '33.59.31', '33.59.32', '33.59.33', '33.59.34', '33.59.35', '33.59.36', '33.59.37', '33.59.38', '33.59.39', '33.59.40','33.59.41'].includes(JSON.parse(read('package.json')).version));
});

test('33.54.1 Google Play: the privacy policy covers the chat that Data safety declares',()=>{
 const privacy=read('public/privacy.html');
 assert.ok(privacy.includes('<h2>الرسائل والدردشة</h2>'));
 assert.ok(privacy.includes('آخر 100 رسالة')&&privacy.includes('آخر 200 رسالة'),'the limits the servers keep');
 const lounge=read('src/social/lounge.js'),user=read('src/social/social-user.js');
 assert.match(lounge,/KEEP = 100/);
 assert.match(user,/all\.size > 200/);
});

test('Android deep links, installed visits or blocked storage never contact web billing',async()=>{
 const denied=()=>{throw new Error('storage unavailable');};
 for(const config of [{session:{getItem:denied,setItem:denied}},{standalone:true},{userAgent:'Mozilla/5.0 (Linux; Android 14)'},{referrer:'android-app://com.bosrag.alabaqera/'},{search:'?app=x&app=android'}]){
  const {win,requests,calls}=shop({search:'?payment=016652ff-2101-496f-a891-a269876fedf6',...config});
  await settle();
  assert.equal(win.BS_PLAY_APP,true);
  assert.equal(win.BS_COIN_STORE.catalog(),null);
  assert.match(await win.BS_COIN_STORE.start({id:'coins-500',amount:999}),/غير متاح داخل التطبيق/);
  assert.deepEqual(requests,[]);
  assert.ok(!calls.some(url=>url.startsWith('http')));
 }
});
