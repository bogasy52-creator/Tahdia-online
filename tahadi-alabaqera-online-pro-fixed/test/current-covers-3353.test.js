import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import vm from 'node:vm';

const sw = await readFile(new URL('../public/service-worker.js', import.meta.url), 'utf8');
test('same-release activation drops obsolete covers and preserves current art and unrelated caches', async () => {
  let activate, claimed = false;
  const old = ['/assets/brand/lobby-v34/dice.webp?v=31','/assets/brand/logic-cover.svg','/assets/brand/sudoku-cover-v33-10.webp'];
  const keep = ['/assets/brand/home-v34/logic.webp','/assets/brand/home-v34/sudoku.webp','/assets/quiz_photos/test.webp','/'];
  const stores = new Map();
  const self = {
    clients: {claim: async () => {claimed = true;}},
    addEventListener(name, fn) {if(name==='activate') activate=fn;}
  };
  const caches = {
    async keys(){return [...stores.keys()];},
    async delete(name){return stores.delete(name);},
    async open(name){
      const paths=stores.get(name);
      return {async keys(){return [...paths].map(path=>new Request(new URL(path,'https://game.test')));},
              async delete(request){const url=new URL(request.url);return paths.delete(url.pathname+url.search);}};
    }
  };
  const {shell,media,initial,available} = vm.runInNewContext(sw+'\n;({shell:CACHE_NAME,media:MEDIA_CACHE,initial:APP_SHELL,available:ON_DEMAND})',{self,caches,URL});
  for(const file of [...initial,...available])assert.doesNotMatch(file,/\/brand\/(?:lobby-v34\/|[^/]+-cover)/);
  for(const game of ['jewels','paths-online','memory','reaction','logic','puzzle'])assert.ok(available.includes('/assets/brand/home-v34/'+game+'.webp'));
  for(const name of [shell,media,'unrelated'])stores.set(name,new Set([...old,...keep]));
  let done;
  activate({waitUntil(promise){done=promise;}});
  await done;
  assert.ok(claimed);
  for(const name of [shell,media])assert.deepEqual([...stores.get(name)],keep);
  assert.deepEqual([...stores.get('unrelated')],[...old,...keep]);
});
