import {readdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';import{fileURLToPath}from'node:url';
const root=fileURLToPath(new URL('../public/',import.meta.url));
const release=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version;
let count=0;const css='<link rel="stylesheet" href="/assets/css/tahdia-premium-v25.css?v='+release+'">';
const js='<script src="/assets/js/tahdia-premium-v25.js?v='+release+'"></script>';
const changed=new Set(['arcade-games','journey-ui','paths-online-v24','picture-ui','play-feedback-v24-1','serpent-ui','social-client','sudoku-online','sudoku-ui','home-v19']);
for(const name of await readdir(root)){
 if(['bridge.html','zahra.html','colorbluff.html','reaction-classic.html'].includes(name))continue;
 if(!name.endsWith('.html')||['offline.html','accuracy.html','blocks.html','privacy.html','delete-account.html'].includes(name))continue;
 const target=path.join(root,name);const raw=await readFile(target,'utf8'),atelier=raw.includes('atelier-shop-v30')||raw.includes('<body class="shop31');const isolatedHome=name==='index.html'&&raw.includes('home-palace');let next=(atelier||isolatedHome)?raw.replace(/release-v26 /g,''):raw.replace(/<body class="(?![^"]*release-v26)/,'<body class="release-v26 ');
 next=next.replace(/<link\b[^>]*href=["']\/?assets\/css\/tahdia-premium-v25\.css[^"']*["'][^>]*>/g,'');
 next=next.replace(/<script\b[^>]*src=["']\/?assets\/js\/tahdia-premium-v25\.js[^"']*["'][^>]*><\/script>/g,'');
 if(!atelier)next=next.replace(/<\/head>/i,css+'</head>').replace(/<\/body>/i,js+'</body>');
 next=next.replace(/(assets\/js\/)([a-z0-9/-]+)(\.js\?v=)v?[\d.]+/g,(_all,prefix,file,suffix)=>prefix+file+suffix+release);
 if(/instant-play-v33-12\.js|client-health\.js/.test(next)||['index.html','tournament.html','party.html','tower.html','social.html','characters.html','shop.html','journey.html'].includes(name)){
  next=next.replace(/<script\b[^>]*src=["']\/?assets\/js\/client-health\.js[^"']*["'][^>]*><\/script>/g,'');
  next=next.replace(/<head\b[^>]*>(?:\s*<meta charset=[^>]*>)?/i,head=>head+'<script defer src="/assets/js/client-health.js?v='+release+'-ops3"></script>');
 }
 next=next.replace(/(admin-workspace\.js\?v=)[^"']+/g,(_m,prefix)=>prefix+release+'-signatures1-visits1');
 // Keep the shop's worker-capable dice renderer on its own numeric cache revision.
 if(name==='shop.html')next=next.replace(/(dice-3d-v31-1\.js\?v=)[^"']+/g,(_m,prefix)=>prefix+release+'.5');
 if(name!=='shop.html')next=next.replace(/(dice-3d-v31-1\.js\?v=)[^"']+/g,(_m,prefix)=>prefix+release+'.4');
 // Force a new immutable URL for the shared lobby, without bumping the game version.
 next=next.replace(/(instant-play-v33-12\.js\?v=)[^"']+/g,(_m,prefix)=>prefix+release+'-lobby4-current4'+(name==='jewels.html'?'-tools1':''));
 if(name==='snakes.html')next=next.replace('lobby4-current4','lobby4-current4-isles1');
 next=next.replace(/(uno-ui\.js\?v=)[^"']+/g,(_m,prefix)=>prefix+release+'-quality1-hand2');
 next=next.replace(/(shop-v31\.js\?v=)[^"']+/g,(_m,prefix)=>prefix+release+'-full1-royal-lacquer1-checkout1-catalog2-court3-shelf2');
 next=next.replace(/((?:room-clock-v33-7|ludo-viewport-v33-11-8)\.js\?v=)[^"']+/g,(_m,prefix)=>prefix+release+'.1');
 next=next.replace(/((?:domino-v33-46|ludo\/main|tower\/main)\.js\?v=[^"'\s]+)/g,
   url=>url.endsWith('-speed1')?url:url+'-speed1');
 next=next.replace(/(game-menu-v33\.js\?v=)[^"']+/g,(_m,prefix)=>prefix+release+'-lobby4');
 next=next.replace(/(board-table-v33\.js\?v=)[^"']+/g,(_m,prefix)=>prefix+release+'-lobby4');
 next=next.replace(/<script[^>]+src=["'][^"']*legend-(?:frame-art|frames)-v33-11-5\.js[^"']*["'][^>]*><\/script>/g,'');
 if(next.includes('profile-core.js'))next=next.replace(/<\/body>/i,'<script src="/assets/js/legend-frame-art-v33-11-5.js?v='+release+'"></script><script src="/assets/js/legend-frames-v33-11-5.js?v='+release+'"></script></body>');
 // Rotate the URLs in installed games without changing save or protocol versions.
 next=next.replace(/((?:instant-play-v33-12|paths-online-v24|push-v33-56|legend-frames-v33-11-5|social-client)\.js\?v=[^"'\s]+)/g,
   url=>url.endsWith('-invite1')?url:url+'-invite1');
 if(next!==raw){await writeFile(target,next);count++;}
}
console.log('Tahdia '+release+' ready; '+count+' page(s) updated.');
