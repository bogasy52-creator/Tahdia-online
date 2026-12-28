import {readFile,writeFile,readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createHash} from 'node:crypto';
const release=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version;
const root=fileURLToPath(new URL('../public/',import.meta.url));
async function walk(dir){const rows=[];for(const entry of await readdir(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())rows.push(...await walk(file));else rows.push('/'+path.relative(root,file).split(path.sep).join('/'));}return rows;}
const shell=['/assets/js/tahdia-premium-v25.js?v=25.3.0','/assets/css/tahdia-premium-v25.css?v=25.3.0','/assets/js/play-feedback-v24-1.js?v=25.3.0','/','/journey.html','/offline.html','/sudoku.html','/assets/css/app-sudoku.css?v=23.0.1','/assets/js/sudoku-ui.js?v=25.3.0','/assets/js/sudoku-online.js?v=25.3.0','/assets/js/sudoku-grid.js','/assets/js/engines/sudoku-engine.js','/assets/js/engines/sudoku-core.js','/assets/js/engines/sudoku-stages.js','/assets/js/engines/paths-v20.js','/assets/brand/home-v34/sudoku.webp','/quiz.html','/picture.html','/assets/css/app-quiz.css?v=23.0.1','/assets/css/app-picture.css?v=23.0.1','/assets/js/quiz-hub.js?v=23.0.1','/assets/js/picture-ui.js?v=25.3.0','/assets/js/engines/image-puzzle.js?v=23.0.1','/assets/js/home-v19.js?v=25.3.0','/assets/quiz-catalog.json','/manifest.webmanifest','/assets/css/app-index.css?v=23.0.1','/assets/css/app-journey.css?v=24.0.1',...['client-health','audio-manager','platform','social-client','profile-core','career-client','ui-icons','pro-experience','home-v14','home-return-v17','journey-client','journey-renderer','journey-ui','match3-renderer'].map(name=>'/assets/js/'+name+'.js?v='+(['journey-ui','social-client'].includes(name)?'25.3.0':'23.0.1')),'/assets/js/engines/journey-engine.js?v=23.0.1','/assets/js/engines/match3-engine.js?v=23.0.1','/assets/brand/journey-world.svg'];
// Picture/quiz matches require a server; cache their pages and route styles on first visit.
for(let i=shell.length-1;i>=0;i--)if(/^\/(?:quiz|picture)\.html$|^\/assets\/(?:css\/app-(?:quiz|picture)\.css|js\/(?:quiz-hub|picture-ui)\.js)/.test(shell[i]))shell.splice(i,1);
shell.push('/assets/js/club-ui.js?v='+release,'/assets/js/reaction-performers.js?v='+release);
shell.push('/assets/css/play-experience-v25.css?v=29.1.0','/assets/fonts/tajawal-arabic-700.woff2');
for(let i=0;i<shell.length;i++)if(!shell[i].includes('-gameplay3'))shell[i]=shell[i].replace(/\?v=[0-9.]+/,'?v='+release);
for(let i=0;i<shell.length;i++)shell[i]=shell[i].replace(/^(\/assets\/js\/)(profile-core|social-client|career-client|platform|audio-manager|ui-icons)(\.js)/,'$1compact/$2$3');
for(const page of ['index','sudoku','journey']){
 const html=await readFile(path.join(root,page+'.html'),'utf8').catch(()=> '');
 for(const m of html.matchAll(/<link[^>]+href=["'](assets\/css\/(?:club-shared|app-(?:index|sudoku|journey)-tail)\.css)[^"']*["']/g))if(!shell.some(p=>p.split('?')[0]==='/'+m[1]))shell.push('/'+m[1]+'?v='+release);
}
// Current card art is fetched on demand to keep installation below 1.5 MB.
const retiredArt = /^\/assets\/brand\/(?:lobby-v34\/|[^/]+-cover[^/]*\.(?:webp|png|svg|jpg)$)/;
for(let i=0;i<shell.length;i++)if(shell[i].startsWith('/assets/js/client-health.js?'))shell[i]+='-ops3';
for(let i=0;i<shell.length;i++)if(/\/(?:instant-play-v33-12|paths-online-v24|push-v33-56|legend-frames-v33-11-5|social-client)\.js\?/.test(shell[i]))shell[i]+='-invite1';
const demand=[...new Set([...(await walk(root)),'/service-worker.js'])].filter(file=>!retiredArt.test(file)&&/\.(?:css|js|json|html|webp|png|svg|wav|mp3|woff2?)$/.test(file)).sort();
const runtime=await readFile(new URL('./service-worker-runtime.txt',import.meta.url),'utf8');
// Same-release fixes must invalidate every cached executable/page, including
// shared menus and strategies, not only the original Baloot files.
const voiceHash=createHash('sha256');let voiceFiles=0;
for(const file of [...demand,'/manifest.webmanifest']){
  if(file==='/service-worker.js'||! /\.(?:js|css|html|json|webmanifest)$/.test(file))continue;
  try{voiceHash.update(file).update('\0').update(await readFile(path.join(root,file))).update('\0');voiceFiles++;}catch(error){if(error.code!=='ENOENT')throw error;}
}
const voiceRevision=voiceFiles?voiceHash.digest('hex').slice(0,12):'legacy';
const cacheName='busraj-games-v66-release-'+release.replaceAll('.','-');
const value="// Small offline core. Other games and media are cached after the first visit.\nconst CACHE_NAME = '"+cacheName+"';\nconst RUNTIME_CACHE = CACHE_NAME + '-visited-voice-"+voiceRevision+"';\nconst MEDIA_CACHE = 'busraj-quiz-media-v4';\nconst APP_SHELL = "+JSON.stringify(shell,null,2)+";\nconst ON_DEMAND = "+JSON.stringify(demand,null,2)+";\n"+runtime;
const out=path.join(root,'service-worker.js');if(process.argv.includes('--check')){if(await readFile(out,'utf8')!==value)throw Error('Rebuild offline manifest');}else await writeFile(out,value);
console.log('Offline core: '+shell.length+' resources; other assets stay on demand.');
