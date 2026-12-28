import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const read = f => readFileSync(new URL('../'+f,import.meta.url),'utf8');
function phone() {
  let sub,account='player',prompts=0,subscriptions=0;
  const storage = new Map(),localStorage = {
    setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),getItem:k=>storage.get(k)
  };
  const reg={active:{},pushManager:{
    getSubscription:async()=>sub,
    subscribe:async options=>{
      subscriptions++;
      return sub={options,toJSON:()=>({}),endpoint:'local',unsubscribe:async()=>{sub=null;return true;}};
    }
  }};
  const navigator={userAgent:'test',serviceWorker:{getRegistration:async()=>reg,ready:Promise.resolve(reg)}};
  const Notification={permission:'default',requestPermission(){prompts++;return Promise.resolve(this.permission='granted');}};
  const BS_SOCIAL={isLoggedIn:()=>true,profile:()=>({username:account}),sessionToken:()=>account,
    pushKey:async()=>({publicKey:'AQID'}),pushSubscribe:async()=>{},pushUnsubscribe:async()=>{}};
  const window={addEventListener(){},Notification,BS_SOCIAL,PushManager:class {}};
  const document={addEventListener(){},getElementById:()=>null};
  vm.runInNewContext(read('public/assets/js/push-v33-56.js'),{window,document,navigator,Notification,localStorage,atob,setTimeout,clearTimeout});
  return {push:window.BS_PUSH,Notification,navigator,BS_SOCIAL,reg,switchUser:name=>account=name,counts:()=>[prompts,subscriptions]};
}
test('permissions are requested on activation only, remembered per account and checked again after revocation',async()=>{
  const {push,counts,switchUser,Notification}=phone();
  assert.equal(await push.state(),'off');
  assert.deepEqual(counts(),[0,0]);
  const enabled=push.enable();
  assert.deepEqual(counts(),[1,0]);
  await enabled;
  assert.equal(await push.state(),'on');
  await push.enable();
  assert.deepEqual(counts(),[1,1]);
  switchUser('other');
  assert.equal(await push.state(),'off');
  await push.enable();
  assert.deepEqual(counts(),[1,2]);
  Notification.permission='denied';
  assert.equal(await push.state(),'denied');
  await assert.rejects(push.enable());
  assert.deepEqual(counts(),[1,2]);
  Notification.permission='granted';
  await push.disable();
  assert.equal(await push.state(),'off');
});
test('installation guidance, activation failure and a session switch never produce false success', async()=>{
  const {push,BS_SOCIAL,counts,navigator,switchUser}=phone();
  navigator.userAgent='iPhone';
  assert.equal(await push.state(),'iphone');
  await assert.rejects(push.enable(),/الشاشة الرئيسية/);
  assert.deepEqual(counts(),[0,0]);
  navigator.standalone=true;
  BS_SOCIAL.pushSubscribe=async()=>{throw new Error('offline');};
  await assert.rejects(push.enable(),/offline/);
  assert.equal(await push.state(),'off');
  BS_SOCIAL.pushSubscribe=async()=>switchUser('other');
  await assert.rejects(push.enable(),/الحساب/);
  assert.equal(await push.state(),'off');
});
test('notification clicks leave other games running and recover from a failed home navigation',async()=>{
  const events={},calls=[],origin='https://example.test';
  const game={url:origin+'/ludo?room=043216',navigate:()=>calls.push('lost match')};
  const windows=[game,{url:origin+'/',navigate:async()=>{throw Error('closed');}}];
  const self={location:{origin},addEventListener:(n,fn)=>events[n]=fn,clients:{matchAll:async()=>windows,openWindow:async u=>calls.push(u)}};
  vm.runInNewContext(read('scripts/service-worker-runtime.txt'),{self,URL,ON_DEMAND:[],RUNTIME_CACHE:'rt',MEDIA_CACHE:'media',CACHE_NAME:'app'});
  const open=async(url)=>{
    let work;
    events.notificationclick({notification:{data:{url},close(){}},waitUntil:p=>work=p});
    await work;
  };
  await open('/cipher?room=123456');
  await open('/test/..//outside.example/path');
  game.focus=()=>calls.push('focused');
  await open('/ludo?room=043216');
  assert.deepEqual(calls,[origin+'/cipher?room=123456',origin+'/','focused']);
});
