// Gate release on real controls, live local rooms, cache upgrades and the 3D tower.
// Chromium is the Android-like engine; WebKit covers Safari layout and touch.
import {chromium,webkit} from 'playwright';
import {existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const ci=process.env.GITHUB_ACTIONS==='true';
let binary=[process.env.BROWSER_BINARY,process.env.CHROME_BIN,chromium.executablePath(),'/usr/bin/google-chrome','/usr/bin/chromium','/opt/google/chrome/chrome'].find(p=>p&&existsSync(p));
let safari=[process.env.WEBKIT_BINARY,webkit.executablePath()].find(p=>p&&existsSync(p));
function run(args,env=process.env){
 const result=spawnSync(process.execPath,args,{stdio:'inherit',env});
 if(result.error)throw result.error;
 if(result.status!==0)throw new Error('Failed mobile release check: '+args.join(' '));
}
if(ci){
 // A missing WebKit must not silently downgrade a release to Chromium-only.
 if(!binary){run(['node_modules/playwright/cli.js','install','--with-deps','chromium']);binary=chromium.executablePath();}
 if(!safari){run(['node_modules/playwright/cli.js','install','--with-deps','webkit']);safari=webkit.executablePath();}
}
const envFor=(path,webKit=false)=>{
 const env={...process.env};delete env.BROWSER_BINARY;delete env.TAHDIA_TEST_WEBKIT;
 if(path)env.BROWSER_BINARY=path;if(webKit)env.TAHDIA_TEST_WEBKIT='1';return env;
};
if(!binary&&process.argv.includes('--auto')&&!ci){
 console.log('Local build without a browser. Use npm run verify:mobile with BROWSER_BINARY for integration checks.');
}else{
 const env=envFor(binary);
 console.log('Worker integration: tournament attendance');run(['scripts/verify-cup-no-show-merge.mjs'],env);
 console.log('Worker integration: six-seat Ludo pairs');run(['scripts/verify-ludo-six-pairs-worker.mjs'],env);
 console.log('Chromium integration: six-seat Ludo room and training');run(['scripts/verify-ludo-six-pairs-ui.mjs'],env);
 console.log('Chromium integration: Ludo six-seat quick route');run(['scripts/verify-ludo-six-quick-loop-ui.mjs'],env);
 console.log('Chromium integration: room gift notifications');run(['scripts/verify-room-gift-ui.mjs'],env);
 for(const name of ['room-burst','owner-visits','system-resume','current-lobbies','shop-navigation','mobile-redraws','phone-screen','hockey-reconnect-mobile','quiz-mobile-fit','cache-transition','tower-play-mobile','welcome-merge']){
  console.log('Chromium integration:',name);run(['scripts/verify-'+name+'.mjs'],env);
 }
 console.log('Chromium integration: domino online');run(['scripts/domino-live-runtime-test.mjs'],env);
 if(safari){
  const webEnv=envFor(safari,true);
  for(const [name,...args] of [['system-resume'],['phone-screen','ludo','dice','domino','hockey','jewels','online'],['quiz-mobile-fit'],['cache-transition'],['welcome-merge']]){
   console.log('WebKit integration:',name);run(['scripts/verify-'+name+'.mjs',...args],webEnv);
  }
 }else{
  if(ci||!process.argv.includes('--auto'))throw new Error('WebKit missing: install with playwright install --with-deps webkit (or set WEBKIT_BINARY)');
  console.log('WebKit not installed locally; Safari integration is required in CI.');
 }
}
