import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('33.55.0 الفيسات: every face moves its own way, only on screen and never with reduced motion',()=>{
 const js=read('public/assets/js/reactions-v31.js'),css=read('public/assets/css/reaction-seals.css');
 assert.ok(js.includes("const motion=el('span','rx-motion'),idle=el('span','rx-idle')"),'a motion layer holds the sprite crop');
 assert.ok(js.includes("motion.append(crop);n.append(motion,idle);liveFace(n);"));
 assert.ok(js.includes("target.classList.toggle('rx-alive',isIntersecting&&ok())"),'animated only while visible');
 assert.ok(js.includes("const ok=()=>!reduced()&&effectsOn();"),'reduced motion and the effects switch keep them still');
 assert.match(js,/reaction-seals\.css\?v=33\.5[5-9]\.\d/,'the new motion stylesheet is fetched fresh');
 // .rx-live is the screen-reader announcer (1px): the live faces must not share its name
 assert.ok(!/\.rx-face\.rx-live/.test(css));
 const faces=['laugh','wow','angry','wink','cackle','giggle','rage','grumpy','smirk','troll','sus','sleepy','wheeze','evilgrin','please','cool','cry','shh','freeze','mind','devil','pointlaugh','fume','explode'];
 for(const face of faces)assert.ok(css.includes('[data-face='+face+']'),face+' has a motion of its own');
 const block=css.slice(css.indexOf('/* 33.55.0'));
 assert.ok(block.includes('@media (prefers-reduced-motion:no-preference)'));
 for(const m of block.matchAll(/@keyframes (rxf-[\w-]+)\{([^@]*?)\}\s*(?=@keyframes|$)/g)){
  assert.ok(!/(^|[;{])\s*(top|left|width|height|margin)\s*:/.test(m[2]),m[1]+' animates transforms and opacity only');
 }
 assert.match(block,/:is\(\.rx-fab-face,\.rx-sent,\.sx-bag-row,\.replace-choice\) \.rx-face \.rx-motion\{animation:none!important\}/,'tiny spots stay still');
});

test('33.55.0 المتجر: categories stay at hand, legendary pieces shine, pictures load behind a placeholder',()=>{
 const css=read('public/assets/css/shop-v33-55.css');
 assert.match(css,/#shelfStrip\{max-width:none;position:sticky;top:calc\(var\(--sx-head,112px\) - 1px\)/);
 assert.ok(css.includes('.rx-face>.rx-motion>.rx-crop{filter:drop-shadow'),'the face keeps its shadow');
 assert.ok(css.includes('.sx-card.tier-legendary .sx-card-art::after'));
 assert.ok(css.includes('.sx-card-art:not(:has(.sx-art))::before'));
 assert.ok(css.includes('#collectionGrid .sx-card .sx-art-frame:has(.legend-decorated){min-height:0'),'a legendary frame no longer spills over its title');
 const bundles=JSON.parse(read('scripts/style-bundles.json'));
 assert.equal(bundles['shop.html'].indexOf('assets/css/shop-v33-55.css'),bundles['shop.html'].indexOf('assets/css/smooth-v33-40.css')-1,'right before the smooth sheet, after every other shop sheet');
});

test('33.55.0 البلوت: on a short phone nobody covers the card on sale',()=>{
 const css=read('public/assets/css/baloot-v33-9.css');
 assert.match(css,/@media \(orientation:portrait\) and \(max-height:680px\)\{[^@]*\.bl-seat\{scale:\.86\}/);
 assert.match(css,/@media \(orientation:portrait\) and \(max-height:600px\)\{[^@]*\.bl-seat\.me \.bl-avatar\{display:none\}/);
 const bundles=JSON.parse(read('scripts/style-bundles.json'));
 assert.ok(bundles['baloot.html'].includes('assets/css/baloot-v33-9.css'));
 assert.ok(['33.55.0', '33.56.0', '33.57.0', '33.58.0', '33.59.0', '33.59.2', '33.59.3', '33.59.4', '33.59.5', '33.59.6', '33.59.7', '33.59.8', '33.59.9', '33.59.10', '33.59.11', '33.59.12', '33.59.13', '33.59.14', '33.59.15', '33.59.16', '33.59.17', '33.59.18', '33.59.20', '33.59.21', '33.59.22', '33.59.23', '33.59.27', '33.59.28', '33.59.29', '33.59.30', '33.59.31', '33.59.32', '33.59.33', '33.59.34', '33.59.35', '33.59.36', '33.59.37', '33.59.38', '33.59.39', '33.59.40','33.59.41'].includes(JSON.parse(read('package.json')).version));
});
