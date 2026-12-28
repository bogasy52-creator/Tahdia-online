import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const code=readFileSync(new URL('../public/assets/js/dice-3d-v31-1.js',import.meta.url),'utf8');
function table(options={}) {
  const workers=[],posted=[],painted=[],closed=[];
  class Worker {
    constructor(){workers.push(this);}
    postMessage(packet){posted.push(packet);}
    terminate(){this.terminated=true;}
    reply(id){this.onmessage({data:{id,close:()=>closed.push(id)}});}
  }
  class ResizeObserver {
    constructor(fn){this.resize=fn;}
    observe(el){el.resize=this.resize;}
    disconnect(){}
  }
  function die(value=1) {
    const classes=new Set();
    return {dataset:{value},isConnected:true,shown:true,classList:{add:s=>classes.add(s),contains:s=>classes.has(s),remove:s=>classes.delete(s)},
      getBoundingClientRect:()=>({width:52}),getClientRects(){return this.shown?[{}]:[];},appendChild(c){this.canvas=c;}};
  }
  const document={currentScript:{src:'https://game.test/dice.js'},createElement:()=>({
    setAttribute(){},remove(){},getContext(type){
      assert.equal(type,'2d','the main thread should never initialise WebGL');
      return {clearRect(){},drawImage(frame){painted.push(frame.id);}};
    }
  })};
  const ctx={document,Worker,ResizeObserver,OffscreenCanvas:class{},setTimeout,clearTimeout};
  if(options.shop){
    document.body={classList:{contains:key=>key==='shop31'}};
    const pending=new Map();
    let serial=0;
    ctx.setTimeout=(fn,delay)=>{pending.set(++serial,{fn,delay});return serial;};
    ctx.clearTimeout=id=>pending.delete(id);
    options.fire=delay=>{
      for(const [id,t] of [...pending])if(t.delay===delay&&pending.delete(id))t.fn();
    };
  }
  ctx.window=ctx;
  vm.runInNewContext(code,ctx);
  return {gpu:ctx.BS_DIE3D,workers,posted,painted,closed,die};
}
test('a hidden die costs no render and multiple dice share one worker without accumulating old frames',()=>{
  const {gpu,workers,posted,painted,closed,die}=table();
  const a=die(),b=die(5);
  a.shown=false;
  const first=gpu.attach(a);
  assert.equal(workers.length,0);
  a.shown=true; a.resize();
  gpu.attach(b);
  for (let n=1;n<=6;n++) first.set(n);
  assert.equal(workers.length,1);
  assert.equal(posted.length,1);
  workers[0].reply(1);
  assert.deepEqual(painted,[]);
  workers[0].reply(2);
  assert.ok(b.classList.contains('die3d'));
  workers[0].reply(3);
  assert.deepEqual(painted,[2,3]);
  assert.deepEqual(closed,[1,2,3]);
  assert.deepEqual(posted[2].state.q,gpu.faceUp(6,.69));
  assert.equal(posted.length,3);
  assert.equal(first.warming,false);
  assert.ok(a.classList.contains('die3d'));
});
test('losing the shared worker puts every die back on the playable CSS cube',()=>{
  const {gpu,workers,die}=table();
  const a=die(),b=die(3);
  gpu.attach(a); gpu.attach(b);
  workers[0].reply(1);
  workers[0].onerror();
  for(const el of [a,b]){
    assert.equal(el.__die3d,undefined);
    assert.equal(el.classList.contains('die3d'),false);
  }
  assert.ok(workers[0].terminated);
  assert.equal(gpu.attach(die()),null);
});

test('fast shop browsing skips WebGL and a late frame cannot replace a different skin',()=>{
  const clock={shop:true};
  const {gpu,workers,posted,painted,closed,die}=table(clock);
  const preview=()=>gpu.attach({...die(),closest:key=>key==='#previewArt'});
  const skip=preview();
  skip.fallback();clock.fire(850);
  assert.equal(workers.length,0);
  const first=preview();
  first.el.classList.add('is-rolling');clock.fire(850);
  assert.equal(posted.length,0);
  first.el.classList.remove('is-rolling');clock.fire(100);
  assert.equal(posted[0].elevation,.78);
  first.fallback();
  const next=preview();clock.fire(120);
  assert.equal(workers.length,1);
  assert.equal(posted.length,1);
  workers[0].reply(1);workers[0].reply(2);
  assert.deepEqual(painted,[2]);assert.deepEqual(closed,[1,2]);
  clock.fire(30000);
  assert.ok(!workers[0].terminated);
  next.fallback();clock.fire(30000);
  assert.ok(workers[0].terminated);
  const fresh=preview();clock.fire(850);
  assert.equal(workers.length,2);fresh.fallback();
});
