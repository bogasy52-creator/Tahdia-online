/* Render the cover using the same real crystal sprites as the game.
   No third-party images or fonts. Exact existing card dimensions. */
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const pub=resolve('public'),server=createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');if(url.pathname==='/'){res.setHeader('content-type','text/html');res.end('<!doctype html><html><body></body></html>');return;}const path=resolve(pub,url.pathname.slice(1));if(!path.startsWith(pub+'/'))throw Error('path');const types={'.js':'text/javascript','.woff2':'font/woff2'};res.setHeader('content-type',types[extname(path)]||'application/octet-stream');res.end(await readFile(path));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
try{
 const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port);
 const data=await page.evaluate(async()=>{
  const {drawStudioGem}=await import('/assets/js/jewels/studio-renderer.js');
  const font=new FontFace('VaultArabic','url(/assets/fonts/tajawal-arabic-700.woff2)',{weight:'700'});document.fonts.add(await font.load());
  const cv=document.createElement('canvas');cv.width=1176;cv.height=480;const c=cv.getContext('2d');c.scale(2,2);
  const round=(x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r);};
  round(1,1,586,238,26);c.clip();
  let g=c.createLinearGradient(0,0,588,240);g.addColorStop(0,'#4a2db3');g.addColorStop(.5,'#6b43d7');g.addColorStop(1,'#2e2183');c.fillStyle=g;c.fillRect(0,0,588,240);
  g=c.createRadialGradient(445,104,10,445,104,230);g.addColorStop(0,'#68b7f568');g.addColorStop(1,'#38277600');c.fillStyle=g;c.fillRect(0,0,588,240);
  // Fine orbital filaments framing the crystals.
  for(let i=0;i<4;i++){c.beginPath();c.ellipse(420,118,188+i*9,88+i*7,-.26,0,Math.PI*2);c.strokeStyle=i===0?'#7addec40':'#8dc0d015';c.lineWidth=i===0?1.4:.8;c.stroke();}
  c.save();c.translate(419,120);c.rotate(-.10);
  round(-143,-100,286,204,16);g=c.createLinearGradient(-143,-100,143,104);g.addColorStop(0,'#d5c8ff');g.addColorStop(.16,'#9479df');g.addColorStop(.55,'#413291');g.addColorStop(1,'#b4c9ff');c.fillStyle=g;c.shadowColor='#020b19';c.shadowBlur=15;c.shadowOffsetY=8;c.fill();c.shadowBlur=0;c.shadowOffsetY=0;
  round(-137,-94,274,192,12);c.fillStyle='#22144c';c.fill();c.strokeStyle='#b7e5f040';c.lineWidth=1;c.stroke();
  const colors=[4,3,0,2,1,1,1,5,3,0,2,4],slots=12;
  for(let i=0;i<slots;i++){const x=-100+(i%4)*67,y=-62+Math.floor(i/4)*62;round(x-31,y-29,62,59,10);c.fillStyle=i%2?'#30236b':'#42307e';c.fill();c.strokeStyle='#a7cbeb17';c.lineWidth=.7;c.stroke();drawStudioGem(c,x,y,62,colors[i],i===5?'rh':'',0);}
  // Gold light from the actual matching row.
  g=c.createLinearGradient(-138,0,68,0);g.addColorStop(0,'#ffe5a600');g.addColorStop(.2,'#ffe1a466');g.addColorStop(.7,'#fff2be8a');g.addColorStop(1,'#ffe6b600');c.fillStyle=g;c.fillRect(-138,-2,206,4);
  c.restore();
  for(const [x,y,size] of [[275,40,5],[546,43,7],[565,193,5],[263,188,7]]){c.fillStyle='#d3f8ff';c.beginPath();c.moveTo(x,y-size);c.lineTo(x+size*.18,y-size*.18);c.lineTo(x+size,y);c.lineTo(x+size*.18,y+size*.18);c.lineTo(x,y+size);c.lineTo(x-size*.18,y+size*.18);c.lineTo(x-size,y);c.lineTo(x-size*.18,y-size*.18);c.closePath();c.fill();}
  // Left title: legible at the original 588x240 crop.
  c.direction='rtl';c.textAlign='right';c.textBaseline='middle';c.font='700 45px VaultArabic';
  c.shadowColor='#0008';c.shadowBlur=7;c.fillStyle='#f5faff';c.fillText('ماستر',245,88);c.fillStyle='#ffe578';c.fillText('الجواهر',245,139);c.shadowBlur=0;
  c.font='700 15px VaultArabic';c.fillStyle='#d8f1ff';c.fillText('حلبة الأبطال',245,181);
  c.strokeStyle='#ffe9a9';c.lineWidth=2.2;c.beginPath();c.moveTo(20,118);c.lineTo(33,100);c.lineTo(61,100);c.lineTo(74,118);c.lineTo(47,141);c.closePath();c.stroke();c.beginPath();c.moveTo(20,118);c.lineTo(74,118);c.moveTo(33,100);c.lineTo(47,141);c.lineTo(61,100);c.stroke();
  round(2,2,584,236,25);c.strokeStyle='#b8e1ff';c.lineWidth=2;c.stroke();round(5,5,578,230,22);c.strokeStyle='#4b9bbf64';c.lineWidth=1;c.stroke();
  const out=document.createElement('canvas');out.width=588;out.height=240;out.getContext('2d').drawImage(cv,0,0,588,240);return out.toDataURL('image/webp',.94).split(',')[1];
 });
 await writeFile('public/assets/brand/home-v34/jewels.webp',Buffer.from(data,'base64'));console.log('Cover rendered at 588x240.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
