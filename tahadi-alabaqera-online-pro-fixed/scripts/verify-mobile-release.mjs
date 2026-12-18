// Run before GitHub publishes a ZIP. Use the installed runner browser or Playwright's Chromium.
import {chromium} from 'playwright';
import {existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
let binary=[process.env.BROWSER_BINARY,process.env.CHROME_BIN,chromium.executablePath(),'/usr/bin/google-chrome','/usr/bin/chromium','/opt/google/chrome/chrome'].find(p=>p&&existsSync(p));
function run(args){
 const result=spawnSync(process.execPath,args,{stdio:'inherit',env:{...process.env,...(binary?{BROWSER_BINARY:binary}:{})}});
 if(result.error)throw result.error;
 if(result.status!==0)throw new Error('Failed mobile release check: '+args.join(' '));
}
if(!binary&&process.env.GITHUB_ACTIONS==='true'){
 run(['node_modules/playwright/cli.js','install','chromium']);
 binary=chromium.executablePath();
}
if(!binary&&process.argv.includes('--auto')&&process.env.GITHUB_ACTIONS!=='true'){
 console.log('Local build without a browser. Use npm run verify:mobile with BROWSER_BINARY for integration checks.');
}else{
 for(const name of ['room-burst','owner-visits','system-resume','current-lobbies','shop-navigation','phone-screen']){
  console.log('Mobile integration:',name);
  run(['scripts/verify-'+name+'.mjs']);
 }
}
