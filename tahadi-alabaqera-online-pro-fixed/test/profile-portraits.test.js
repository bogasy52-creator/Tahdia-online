import test from 'node:test';
import assert from 'node:assert/strict';
import {createDOM} from './dom-harness.mjs';
import {createSocialUserClass} from '../src/social/social-user.js';

async function setup(){
  const h=await createDOM('dice.html');
  const own={username:'player_one',displayName:'سامي',photo:{kind:'upload',v:12}};
  h.context.BS_SOCIAL={profile:()=>own};
  for(const js of ['profile-core','legend-frame-art-v33-11-5','legend-frames-v33-11-5'])await h.runFile('assets/js/'+js+'.js');
  const p=h.context.BS_PORTRAITS;
  const players=[
    {index:1,id:'o',username:'player_two',name:'سامي',look:{frame:'frame-astral'},photo:{kind:'upload',v:7}},
    {index:0,id:'m',username:own.username,name:'سامي',photo:{kind:'upload',v:1}}
  ];
  const room={code:'339977',status:'finished',startedAt:88,players,me:{index:0},state:{winner:1}};
  return {h,p,room,own};
}
test('namesakes and a reordered room still use the winning account in the legend scene',async()=>{
  const {h,p,room}=await setup();
  assert.equal(p.identity(p.fromSeat(room,0)).src,'/api/social/photo/player_one?v=12');
  assert.equal(p.identity(p.fromSeat(room,1)).src,'/api/social/photo/player_two?v=7');
  const fx=h.context.BS_LEGEND_FRAMES;
  fx.frame(room);
  assert.match(h.doc.querySelector('.legend-scene-avatar .bs-account-picture')?.src,/^\/api\/social\/photo\/player_two\?v=7&result=\d+$/);
  fx.frame(null);
});
test('team results survive reconnects, unavailable pictures and a new round',async()=>{
  const {h,p,room}=await setup();
  const host=h.doc.createElement('div');
  p.lineup(host,room.players);p.lineup(host,room.players);
  const images=host.querySelectorAll('.bs-account-picture');
  assert.equal(images.length,2);
  assert.match(images[0].src,/^\/api\/social\/photo\/player_two\?v=7&result=\d+$/);
  images[0].onload();images[0].onerror();
  assert.equal(host.querySelectorAll('.bs-account-picture').length,1);
  assert.equal(host.querySelector('.bs-photo-letter').hidden,false);
  p.lineup(host,[]);
  assert.equal(host.querySelectorAll('.bs-photo-line').length,0);
});
test('bots, shared devices, anonymous players and removed photos do not borrow the viewer picture',async()=>{
  const {p,room,own}=await setup();
  for(const pl of [{name:'سامي'},{username:'player_one',bot:true},{username:'player_two',photo:{hidden:true}},{username:'../other'},{username:'other',photo:{kind:'preset'}}])assert.equal(p.identity(pl).src,'');
  room.localMode='pass';room.players=[{index:0,name:'سامي'}];
  assert.equal(p.identity(p.fromSeat(room,0)).src,'');
  own.photo=null;
  assert.equal(p.identity({self:true,photo:{kind:'upload',v:10}}).src,'');
  assert.equal(p.identity({self:true,username:'player_two'}).src,'/api/social/photo/player_two');
});
test('cached photos require the current visible upload, including after a report or removal',async()=>{
  const prototype=createSocialUserClass(class{}).prototype;
  let reads=0;
  const obj={profile:{photo:{kind:'upload',v:21}},ctx:{storage:{get:async()=>{reads++;return {type:'image/jpeg',bytes:new Uint8Array([1])};}}}};
  const get=(value='')=>prototype.photoGet.call(obj,new Request('https://social.internal/photo/get',{headers:{'if-none-match':value}}));
  const first=await get();assert.equal(first.status,200);
  assert.match(first.headers.get('cache-control'),/no-cache/);
  const etag=first.headers.get('etag');
  assert.equal((await get(etag)).status,304);assert.equal(reads,1);
  obj.profile.photo.v++;
  assert.equal((await get(etag)).status,200);
  obj.profile.photo.hidden=true;
  assert.equal((await get(etag)).status,404);
  obj.profile.photo=null;
  assert.equal((await get(etag)).status,404);
});
