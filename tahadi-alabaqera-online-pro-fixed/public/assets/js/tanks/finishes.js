// Same camouflage artwork is sampled by vehicle portraits, tactical sprites and the inspection material.
export const liveries=[
 ['#58616a','#333c41','#bfa67c'],['#135779','#272e40','#68e6ff'],['#622c23','#1b1d22','#ff8732'],
 ['#d7e2e6','#778c9a','#404a55'],['#393d56','#171828','#9981bd'],['#a58148','#372c26','#e8c98d'],
 ['#096462','#102b36','#64f7d8'],['#952633','#3b2226','#eee1b9'],['#643f73','#262944','#cc9bef'],['#171d29','#55432c','#ffcb6b'],
 ['#b99666','#745039','#dfc89e'],['#535e36','#252c22','#909064'],['#c2cdd2','#334450','#6a8190'],
 ['#833533','#1b222b','#d3ab76'],['#1d3548','#396582','#ebc272'],['#484a50','#30343c','#ebba64']
];
export function stencil(c,id){
 const [a,b,d]=liveries[id]||liveries[0];let seed=3412+id;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 c.fillStyle=a;c.fillRect(0,0,512,320);c.save();
 if([3,10,11,12].includes(id)){
  const digital=id===12||id===3;
  for(let i=0;i<(digital?68:36);i++){
   c.fillStyle=i%3?b:d;let x=Math.floor(random()*40)*14-30,y=Math.floor(random()*27)*14-30;
   if(digital){for(let k=0;k<6;k++){c.fillRect(x,y,28,14);x+=(random()>.5?14:-14);y+=random()>.5?14:-14}}
   else{c.beginPath();for(let k=0;k<11;k++){const t=k*.571,r=16+random()*44;c.lineTo(x+Math.cos(t)*r*1.6+Math.sin(t)*r*.6,y+Math.sin(t)*r*.72)}c.closePath();c.fill()}
  }
 }else if(id===14){
  c.fillStyle=b;c.fillRect(0,0,512,320);
  for(let y=-90;y<425;y+=11){
   c.beginPath();for(let x=-2;x<=514;x+=4)c.lineTo(x,y+Math.sin(x/42+y/31)*19+Math.cos(x/24-y/37)*7+Math.sin(x/84)*20);
   c.strokeStyle=y%55===-35?d:a;c.lineWidth=y%55===-35?3:6;c.stroke()
  }
 }else if(id===15){
  for(let y=-6;y<320;y+=8)for(let x=-6;x<512;x+=8){c.fillStyle=((x+y)/8|0)%2?b:'#414348';c.fillRect(x,y,7,15)}
  c.transform(1,0,-.63,1,0,0);for(const x of [220,527]){c.fillStyle=d;c.fillRect(x,0,18,320);c.fillRect(x+27,0,4,320)}
 }else{
  c.transform(1,0,id%2?-.68:.5,1,id%2?0:-168,0);
  for(let x=0;x<820;x+=155){c.fillStyle=b;c.fillRect(x,0,id===13?96:54,320);c.fillStyle=d;c.fillRect(x+5,0,id===7?20:5,320);if(id===13||id===9)c.fillRect(x+16,0,2,320)}
 }
 c.restore()
}
