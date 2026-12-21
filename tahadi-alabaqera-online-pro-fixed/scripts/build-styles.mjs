import {transform} from 'esbuild';
import {createHash} from 'node:crypto';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../public/',import.meta.url)),manifestPath=fileURLToPath(new URL('./style-bundles.json',import.meta.url));
let sources;try{sources=JSON.parse(await readFile(manifestPath,'utf8'));}catch{sources={};}
let packageRevision=null;try{packageRevision=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version;}catch{}
const hasTheme=await readFile(path.join(root,'assets/css/theme-v34.css')).then(()=>true,()=>false),hasLobby=await readFile(path.join(root,'assets/css/lobby-v34.css')).then(()=>true,()=>false); // 33.42.0: the shared theme, when the tree has it
const check=process.argv.includes('--check');let count=0;
const requested=process.argv.find(arg=>arg.startsWith('--pages='));
const selection=requested?requested.slice('--pages='.length).split(','):null;
const pages=(await readdir(root)).filter(name=>name.endsWith('.html')&&!['offline.html','accuracy.html','blocks.html','privacy.html','delete-account.html','festival.html'].includes(name));
if(selection&&(!selection.length||selection.some(page=>!pages.includes(page))||new Set(selection).size!==selection.length))throw Error('Invalid CSS page selection.');
for(const page of pages.filter(page=>!selection||selection.includes(page))){
 const pagePath=path.join(root,page),originalHtml=await readFile(pagePath,'utf8'),html=page==='index.html'&&packageRevision?originalHtml.replace(/الإصدار [0-9.]+/,'الإصدار '+packageRevision):originalHtml;
 if(!sources[page])sources[page]=[...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/g)].map(match=>match[0].match(/href=["']([^"']+)/)?.[1].split('?')[0]).filter(Boolean);
 const finalStyles=new Set(['assets/css/uno-v33-7.css','assets/css/jackaroo-v33-7.css','assets/css/game-interaction-v34.css','assets/css/gameplay-v34.css','assets/css/picture.css','assets/css/quiz-v19.css','assets/css/home-v19.css','assets/css/sudoku.css','assets/css/brain-v20.css','assets/css/picture-v21.css','assets/css/quiz-v21.css','assets/css/mobile-v21.css','assets/css/sudoku-v22.css','assets/css/arena-v23.css','assets/css/arena-hotfix-v23-1.css','assets/css/arena-v24.css','assets/css/paths-online-v24.css','assets/css/quiz-v28.css','assets/css/party-v29.css','assets/css/atelier-shop-v30.css','assets/css/tabletop-v30.css','assets/css/memory-v30.css','assets/css/release-v31.css','assets/css/dice-v31.css','assets/css/snakes-v31.css','assets/css/tables-v31.css','assets/css/shop-v31.css','assets/css/quiz-v31.css','assets/css/reactions-v31.css','assets/css/snakes-board-v31-1.css','assets/css/shop-v31-1.css','assets/css/serpent-v32.css','assets/css/snakes-board-v32.css','assets/css/shop-v32.css','assets/css/baloot-v32.css','assets/css/party-v32.css','assets/css/sudoku-feedback-v29-1.css','assets/css/admin-live-v32.css','assets/css/game-menu-v33.css','assets/css/tables-v33.css','assets/css/serpent-v33.css','assets/css/home-v33.css','assets/css/admin-voice-studio.css','assets/css/baloot-cup-v33-2.css','assets/css/snakes-screen-v33-3.css','assets/css/baloot-table-v33-3.css','assets/css/baloot-tables-v33-4.css','assets/css/tables-phone-v33-3.css','assets/css/jackaroo-v33-4.css','assets/css/memory-screen-v33-4.css','assets/css/challenges-v33-5.css','assets/css/wordhunt-v33-5.css','assets/css/chaos-v33-6.css','assets/css/jackaroo-v33-6.css','assets/css/home-join-v33-6.css','assets/css/jackaroo-v33-7.css','assets/css/room-clock-v33-7.css','assets/css/player-card-v33-7.css','assets/css/mobile-club-v33-7.css','assets/css/reactions-premium-v33-7.css','assets/css/table-viewport-v33-7.css','assets/css/club-pro-v33-7.css','assets/css/reactions-live-v33-7.css','assets/css/jackaroo-v33-8.css','assets/css/jackaroo-v33-9.css','assets/css/uno-v33-9.css','assets/css/carrom-v33-9.css','assets/css/picture-v33-9.css','assets/css/baloot-v33-9.css','assets/css/billiards-v33-9.css','assets/css/hockey-v33-8.css','assets/css/snakes-v33-8.css','assets/css/home-v33-8.css','assets/css/cipher-v33-9-1.css','assets/css/party-v33-9-1.css','assets/css/jewels-v33-9-5.css']);
 for(const file of ['assets/css/premium-refinements-v33-9-11.css','assets/css/game-quality-v33-9-12.css','assets/css/uno-pro-v33-9-12.css','assets/css/jewels-studio-v33-10.css','assets/css/zahra-studio-v33-10.css','assets/css/cue-controls-v33-10-3.css','assets/css/jackaroo-v33-10-4.css','assets/css/tanks-v33-10-4.css','assets/css/ludo-v33-10-5.css','assets/css/jewels-mm-v33-10-5.css','assets/css/party-v33-10-6.css','assets/css/home-v33-10-3.css','assets/css/pegs-v33-11.css','assets/css/home-v33-11.css','assets/css/party-v33-11-2.css','assets/css/six-tables-v33-11-3.css','assets/css/signature-v33-11-4.css'])finalStyles.add(file);
 for(const f of ['palace-lobby-v33-11-6.css','palace-lobby-v33-11-7.css','palace-lobby-v33-11-8.css','home-motion-v33-12.css','instant-play-v33-12.css','rooms-v33-13.css','ludo-world-v33-13.css','blocks-v33-15.css','block-skins-v33-17.css','shop-royal-v33-17.css','tower-v33-18.css','ludo-viewport-v33-11-8.css','ludo-polish-v33-11-6.css','wallet-v33-11-6.css','pool-club-v33-11-6.css'])finalStyles.add('assets/css/'+f);
 finalStyles.add('assets/css/color-tables-v33-14.css');
 finalStyles.add('assets/css/home-v33-23.css');
 finalStyles.add('assets/css/ludo-v33-38.css'); // 33.38.0: the Android phone fixes for لودو load last
 finalStyles.add('assets/css/play-fit-v33-40.css'); // 33.40.0: a game in progress fits one phone screen
finalStyles.add('assets/css/smooth-v33-40.css'); // 33.40.0: shelves away from the screen are not drawn
 finalStyles.add('assets/css/home-v34.css'); // 33.41.0: the approved home screen loads after every older home layer
 finalStyles.add('assets/css/club-palette.css');
 finalStyles.add('assets/css/shop-club.css');
 finalStyles.add('assets/css/nav-v34.css'); // 33.41.0: the same bottom bar on every main page
 finalStyles.add('assets/css/theme-v34.css'); // 33.42.0: one font and one purple-and-gold look on every page, loaded after everything
 for(const file of ['table-studio-v33-16.css','game-craft-v33-16.css'])finalStyles.add('assets/css/'+file);
 for (const style of ['home','shop','play']) finalStyles.add('assets/css/studio-'+style+'.css');
 for(const pageGroup of ['arcade','mind','duel','hockey'])finalStyles.add('assets/css/realms-'+pageGroup+'.css');
 const THEME='assets/css/theme-v34.css',LOBBY='assets/css/lobby-v34.css',lobby=hasLobby&&/stake-v34\.js/.test(html),FRAMES=['assets/css/profile-pro-v33-9-4.css','assets/css/frames-gems-v33-22.css'].filter(f=>!sources[page].includes(f)),framed=lobby||page==='index.html',list=page==='admin.html'||!hasTheme?sources[page]:[...sources[page].filter(x=>x!==THEME&&x!==LOBBY),...(framed?FRAMES:[]),...(lobby?[LOBBY]:[]),THEME]; // 33.45.0: the frames show on the home bar and in every lobby // 33.43.0: the game lobby, on the pages that have one // 33.42.0: the shared theme closes every bundle without being listed per page
 const files=[...new Set([...list.filter(x=>!finalStyles.has(x)),'assets/css/design-system.css',...list.filter(x=>finalStyles.has(x))])].flatMap(file=>file==='assets/css/play-fit-v33-40.css'?[file,'assets/css/play-fit-mobile-v33-53.css']:[file]);
 const chunks=await Promise.all(files.map(async file=>'/* '+file+' */\n'+await readFile(path.join(root,file),'utf8'))),small=['index.html','sudoku.html','journey.html'].includes(page);
 const min=async text=>(await transform(text,{loader:'css',minify:true,charset:'utf8',target:'safari15',legalComments:'inline'})).code;
 const shared=['assets/css/reactions-v31.css','assets/css/mobile-club-v33-7.css','assets/css/reactions-premium-v33-7.css','assets/css/reactions-live-v33-7.css'],start=files.indexOf(shared[0]),split=small&&start>=0&&shared.every((f,i)=>files[start+i]===f);
 let content=small?await min(chunks.join('\n')):chunks.join('\n'),extraLinks='';
 if(split){
  content=await min(chunks.slice(0,start).join('\n'));
  const pieces=[['assets/css/club-shared.css',await min(chunks.slice(start,start+shared.length).join('\n'))]],tail=chunks.slice(start+shared.length).join('\n');
  if(tail)pieces.push(['assets/css/app-'+page.replace('.html','')+'-tail.css',await min(tail)]);
  for(const [name,text] of pieces){const asset=path.join(root,name),rev=createHash('sha256').update(text).digest('hex').slice(0,10);if(check){if(await readFile(asset,'utf8')!==text)throw Error('Rebuild shared styles: '+name);}else await writeFile(asset,text);extraLinks+='<link rel="stylesheet" href="'+name+'?v='+packageRevision+'-'+rev+'">';}
 }

 const bundle='assets/css/app-'+page.replace('.html','')+'.css';
 const version=packageRevision||(['serpent.html','journey.html','paths-online.html'].includes(page)?'24.0.1':html.match(/assets\/css\/app-[^"']+\?v=([^"']+)/)?.[1]||'23.0.1');
 const revision=version+'-'+createHash('sha256').update(content).digest('hex').slice(0,10);
 // Keep the standalone v25 theme stylesheet outside each generated route bundle.
 // Rebuilding the route bundle must not remove the theme, and --check must
 // compare against the SAME normalized output as the release builder.
 const premiumLinks=[];
 const normalHtml=html.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/g,tag=>{
  if(/href=["']\/?assets\/css\/tahdia-premium-v25\.css\?v=[0-9.]+["']/.test(tag)){premiumLinks.push(tag);return '';}
  return tag;
 });
 if(premiumLinks.length>1)throw Error('Duplicate premium stylesheet: '+page);
 const next=normalHtml.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/g,'').replace('</head>','<link rel="stylesheet" href="'+bundle+'?v='+revision+'">'+extraLinks+premiumLinks.join('')+'</head>');
 if(check){if(originalHtml!==next||await readFile(path.join(root,bundle),'utf8')!==content)throw Error('Rebuild styles: '+page);}else{await writeFile(path.join(root,bundle),content);await writeFile(pagePath,next);}
 count++;
}
if(!check)await writeFile(manifestPath,JSON.stringify(sources,null,2)+'\n');
console.log('Verified '+count+' route-specific CSS bundles.');
