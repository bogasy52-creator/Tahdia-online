import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
test('push notifications cannot open a different origin, including protocol-relative and backslash paths',async()=>{
  const events=new Map(),opened=[],shown=[];
  const self={location:{origin:'https://game.test'},addEventListener:(name,cb)=>events.set(name,cb),registration:{showNotification:async(title,o)=>shown.push(o)},clients:{matchAll:async()=>[],openWindow:async url=>opened.push(url)}};
  const ctx={self,URL,ON_DEMAND:[],RUNTIME_CACHE:'rt',CACHE_NAME:'core',MEDIA_CACHE:'med'};
  vm.runInNewContext(readFileSync(new URL('../scripts/service-worker-runtime.txt',import.meta.url),'utf8'),ctx);
  for(const url of ['//evil.example/x','/\\evil.example/x','https://evil.example/out','/social?dm=ali']){
    let settled;
    events.get('push')({data:{json:()=>({url,title:'test'})},waitUntil:p=>{settled=p;}});
    await settled;
    const expected=url==='/social?dm=ali'?url:'/';
    assert.equal(shown.at(-1).data.url,expected);
    events.get('notificationclick')({notification:{data:{url},close(){}},waitUntil:p=>{settled=p;}});
    await settled;
    assert.equal(opened.at(-1),'https://game.test'+expected);
  }
});
