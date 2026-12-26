import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const dir=new URL('../public/assets/gifts-v2/',import.meta.url);
test('Gift Studio carries a distinct optimized collectible for every existing tribute',()=>{
 const catalog=read('public/assets/js/profile-core.js');
 const files=readdirSync(dir).sort(),ids=[...catalog.matchAll(/"id":"move-tribute-([a-z]+)"/g)].map(x=>x[1]);
 assert.deepEqual(files,ids.map(x=>x+'.webp').sort());
 const hashes=new Set();for(const f of files){const b=readFileSync(new URL(f,dir));assert.equal(b.subarray(8,12).toString(),'WEBP');assert.ok(b.length<60000);hashes.add(createHash('sha256').update(b).digest('hex'));}
 assert.equal(hashes.size,13);
});
test('gift preview is local, with three categories and server-confirmed selection',()=>{
 const s=read('public/assets/js/majlis.js');
 for(const x of ['classic','royal','legendary','mg-stage-preview','previewGiftStage','mg-featured','giftStyle','career.sendGift(order)','price:cost','room:{code:r.code,startedAt:r.startedAt}'])assert.ok(s.includes(x),x);
 const preview=s.slice(s.indexOf('function previewGiftStage'),s.indexOf('function currentRoomGift'));
 assert.doesNotMatch(preview,/sendGift|fetch\(|purchase|debit/);
 assert.match(s,/if\(!currentRoomGift\(g\)\)return/);assert.match(s,/giftSeen.has\(g.ref\)/);
});
test('celebration remains nonblocking, respects reduced motion and includes distinct visual treatments',()=>{
 const css=read('public/assets/css/majlis.css');
 for(const fx of ['petal','steam','confetti','crown','speed','wing','palace','gem','ice','orbit'])assert.ok(css.includes('data-gift-fx='+fx),fx);
 assert.match(css,/\.mg-broadcast\{[^}]*pointer-events:none/);
 assert.match(css,/prefers-reduced-motion:reduce[^}]*\.mg-studio-stage/);
});

test('royal sender spotlight safely renders names and never guesses a sender seat',()=>{
 const s=read('public/assets/js/majlis.js'),css=read('public/assets/css/majlis.css');
 assert.match(s,/E\('b','mg-gifter-name',from\)/);
 assert.match(s,/receiver\.append\(E\('span','mg-recipient-arrow'/);
 assert.match(s,/if\(candidates.length!==1\)return null/);
 assert.match(s,/String\(p.id\)===String\(g.from\)/);
 assert.match(css,/\.mg-sender-outline\{[^}]*pointer-events:none/);
 assert.match(css,/mg-name-shine/);assert.match(css,/mg-royal-art/);
});

test('premium gift ceremonies and their free preview hold two seconds longer, classic unchanged',()=>{
 const s=read('public/assets/js/majlis.js'),css=read('public/assets/css/majlis.css');
 assert.match(s,/giftHold=it=>giftStyle\(it.id\)\?\.group==='legendary'\?7400:giftStyle\(it.id\)\?\.group==='royal'\?6500:3400/);
 assert.match(s,/giftSampleTimer=setTimeout\(\(\)=>stage.remove\(\),giftHold\(it\)\)/);
 assert.match(s,/giftQueue.length>=4/);
 assert.match(css,/mg-long-halo 5.6s/);
});
