import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const script = readFileSync(new URL('../public/assets/js/push-v33-56.js',import.meta.url),'utf8');

function device() {
  const local = new Map([['bs-push-on','1'],['bs-push-owner','player']]);
  let owner = 'player', sub;
  const actions = [];
  const subscription = expirationTime => ({
    expirationTime, options:{applicationServerKey:new Uint8Array([1,2,3])},
    toJSON:()=>({endpoint:'mock'}), async unsubscribe(){actions.push('remove');sub=null;return true;}
  });
  sub = subscription(Date.now()-60000);
  const pushManager = {
    async getSubscription(){return sub;},
    async subscribe(){actions.push('subscribe');return sub=subscription(null);}
  };
  const Notification = {permission:'default',async requestPermission(){actions.push('ask');return this.permission='granted';}};
  const social = {
    isLoggedIn:()=>true,profile:()=>({username:owner}),sessionToken:()=>owner+'.session',
    async pushKey(){return {publicKey:'AQID'};},async pushSubscribe(){actions.push('save');},
    async pushUnsubscribe(){actions.push('detach');}
  };
  const win = {
    atob,Uint8Array,setTimeout,clearTimeout,Notification,PushManager:{},BS_SOCIAL:social,
    document:{getElementById(){},addEventListener(){}},addEventListener(){},
    localStorage:{getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)},
    navigator:{userAgent:'Android',serviceWorker:{getRegistration:async()=>({active:true,pushManager})}}
  };
  win.window=win;
  vm.runInNewContext(script,win);
  return {api:win.BS_PUSH,actions,Notification,pushManager,change:()=>{owner='second';}};
}

test('Only an explicit tap asks permission. Replace expired push and respect revocation',async()=>{
  const {api,actions,Notification}=device();
  assert.equal(await api.state(),'off');
  Notification.permission='granted';
  assert.equal(await api.state(),'off');
  Notification.permission='default';
  assert.deepEqual(actions,[]);
  assert.equal(await api.enable(),'on');
  assert.deepEqual(actions,['ask','remove','subscribe','save']);
  assert.equal(await api.state(),'on');
  Notification.permission='denied';
  assert.equal(await api.state(),'denied');
  await assert.rejects(api.enable(),/مقفلة/);
  assert.equal(actions.length,4);
  await api.disable();
  assert.deepEqual(actions.slice(-2),['detach','remove']);
});

test('Account change while reading push subscription never registers it to another user',async()=>{
  const {api,actions,pushManager,change}=device();
  const read=pushManager.getSubscription;
  pushManager.getSubscription=()=>{change();return read();};
  await assert.rejects(api.enable(),/تغيّر الحساب/);
  assert.deepEqual(actions,['ask']);
});
