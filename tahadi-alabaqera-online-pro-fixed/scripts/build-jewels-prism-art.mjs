/* Bake the existing game-atlas color grade off device; no runtime pixel loop.
   Uses the original provided game textures and produces transparent WebP. */
import {chromium} from 'playwright';
import {readFile,writeFile} from 'node:fs/promises';
const b=await chromium.launch({executablePath:process.env.BROWSER_BINARY,args:['--no-sandbox']});
try{
 const page=await b.newPage();
 for(const [source,target,strength] of [
  ['arena-jewels-v33-59-12.webp','arena-jewels-v33-59-38.webp',1],
  ['arena-powers-v33-59-17.webp','arena-powers-v33-59-38.webp',.92],
  ['arena-tools-v33-59-13.webp','arena-tools-v33-59-38.webp',.75]]){
  const file=await readFile('public/assets/jewels/'+source);
  const result=await page.evaluate(async({src,strength})=>{
   const image=new Image();image.src=src;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
   const img=ctx.getImageData(0,0,canvas.width,canvas.height),d=img.data;
   for(let i=0;i<d.length;i+=4){if(d[i+3]<12)continue;
     const r=d[i],g=d[i+1],b=d[i+2],l=.2126*r+.7152*g+.0722*b,q=l/255,mid=4*q*(1-q),chroma=Math.min(1,(Math.max(r,g,b)-Math.min(r,g,b))/70),sat=1+strength*chroma*(.27+.30*mid),lift=1+strength*.09*mid;
     d[i]=(l+(r-l)*sat)*lift;d[i+1]=(l+(g-l)*sat)*lift;d[i+2]=(l+(b-l)*sat)*lift;
   }
   ctx.putImageData(img,0,0);return {data:canvas.toDataURL('image/webp',.94),width:canvas.width,height:canvas.height};
  },{src:'data:image/webp;base64,'+file.toString('base64'),strength});
  const bytes=Buffer.from(result.data.split(',')[1],'base64');await writeFile('public/assets/jewels/'+target,bytes);console.log(target,result.width,result.height,bytes.length);
 }
}finally{await b.close();}
