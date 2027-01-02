// Workshop tokens are local, earned through play and never real money or global coins.
export const SHOP_ITEMS=Object.freeze({
 trim:Object.freeze([
  {name:'القطعة الأصلية',cost:0,rank:1,tone:'#9ca9b1',rarity:'أساسي',desc:'هيئة المصنع الأصلية'},
  {name:'Titan Alloy',cost:90,rank:1,tone:'#a9b9c1',rarity:'نادر',desc:'ألواح تيتانيوم خارجية بخامة معدنية'},
  {name:'Obsidian',cost:140,rank:2,tone:'#808098',rarity:'ملحمي',desc:'ألواح فحمية بتفاصيل داكنة'},
  {name:'Sunforge',cost:220,rank:4,tone:'#dbb579',rarity:'أسطوري',desc:'صفائح ذهبية مصقولة وشارة لامعة'},
  {name:'Glacier',cost:180,rank:3,tone:'#8ed9ed',rarity:'ملحمي',desc:'زينة جليدية وإضاءة سماوية'},
  {name:'كربون',cost:110,rank:1,tone:'#39d5b8',rarity:'نادر',desc:'شرائح فيروزية للهيكل والبرج'},
  {name:'ياقوت',cost:195,rank:4,tone:'#ec4769',rarity:'ملحمي',desc:'صفائح حمراء لامعة'}
 ]),
 trail:Object.freeze([
  {name:'العادم الأصلي',cost:0,rank:1,tone:'#71defa',rarity:'أساسي',desc:'أثر الدفع المعتاد'},
  {name:'Ion Blue',cost:70,rank:1,tone:'#30b9ff',rarity:'نادر',desc:'أثر ضوء أزرق عند تشغيل النيترو'},
  {name:'Ember',cost:120,rank:2,tone:'#ff7c3c',rarity:'ملحمي',desc:'أثر ناري برتقالي عند الاندفاع'},
  {name:'Spectral',cost:160,rank:3,tone:'#b886fd',rarity:'ملحمي',desc:'أثر طيفي بنفسجي عند الاندفاع'},
  {name:'Royal Gold',cost:220,rank:5,tone:'#ffcd65',rarity:'أسطوري',desc:'أثر ذهبي خاص عند الاندفاع'},
  {name:'الشفق القطبي',cost:90,rank:1,tone:'#45ffd2',rarity:'نادر',desc:'مسار نيترو أخضر متوهج'},
  {name:'كسوف',cost:190,rank:4,tone:'#ff518f',rarity:'ملحمي',desc:'توهج وردي عند الاندفاع'}
 ])
});
export const SHOP_FIELDS=Object.keys(SHOP_ITEMS);
export function cleanOwned(input){
 const out={};
 for(const k of SHOP_FIELDS){const a=Array.isArray(input?.[k])?input[k]:[];out[k]=[0,...new Set(a.filter(i=>Number.isInteger(i)&&i>0&&i<SHOP_ITEMS[k].length))].sort((a,b)=>a-b);}
 return out;
}
export function workshopFunds(data){
 const earned=120+Math.floor(Math.max(0,Math.min(1000000,Number(data?.xp)||0))*1.2);
 let spent=0;const owned=cleanOwned(data?.owned);
 for(const k of SHOP_FIELDS)for(const i of owned[k])spent+=SHOP_ITEMS[k][i].cost;
 return Math.max(0,earned-spent-tuningSpent(data?.tuning));
}
export function buyOffer(data,field,id){
 const item=SHOP_ITEMS[field]?.[id],owned=cleanOwned(data?.owned);
 if(!item||!Number.isInteger(id)||id<=0)return {ok:false,reason:'invalid'};
 if(owned[field].includes(id))return {ok:false,reason:'owned'};
 if(item.rank>data.rank)return {ok:false,reason:'rank'};
 if(item.cost>workshopFunds(data))return {ok:false,reason:'funds'};
 owned[field].push(id);return {ok:true,data:{...data,owned}};
}
export function equipOffer(data,field,id){
 if(!SHOP_ITEMS[field]?.[id]||!Number.isInteger(id)||!cleanOwned(data?.owned)[field].includes(id))return {ok:false};
 const kit={...data.kit};if(id===0)delete kit[field];else kit[field]=id;
 return {ok:true,data:{...data,kit}};
}

// Earned campaign-only upgrades. These are arcade balancing values, never
// transmitted as a room kit or accepted from an online player.
export const TUNING_COSTS=Object.freeze([50,85,130]);
export const TUNING_RANKS=Object.freeze([1,3,5]);
const TUNING_COUNTS={gun:7,engine:6};
export function cleanTuning(input){
 const out={};for(const field of Object.keys(TUNING_COUNTS)){const src=Array.isArray(input?.[field])?input[field]:[];out[field]=Array.from({length:TUNING_COUNTS[field]},(_,i)=>Number.isInteger(src[i])?Math.max(0,Math.min(3,src[i])):0);}return out;
}
export function tuningSpent(input){const t=cleanTuning(input);return Object.values(t).flat().reduce((n,lv)=>n+TUNING_COSTS.slice(0,lv).reduce((s,c)=>s+c,0),0);}
export function upgradeTuning(data,field,index){
 if(!Object.hasOwn(TUNING_COUNTS,field)||!Number.isInteger(index)||index<0||index>=TUNING_COUNTS[field])return {ok:false,reason:'invalid'};
 const tuning=cleanTuning(data.tuning),lv=tuning[field][index];
 if(lv>=3)return {ok:false,reason:'max'};
 if(data.rank<TUNING_RANKS[lv])return {ok:false,reason:'rank'};
 if(workshopFunds(data)<TUNING_COSTS[lv])return {ok:false,reason:'funds'};
 tuning[field][index]=lv+1;return {ok:true,data:{...data,tuning}};
}
export function tuningBonus(input,kit){
 const t=cleanTuning(input),gun=t.gun[kit?.gun||0]||0,engine=t.engine[kit?.engine||0]||0;
 return {gun,engine,damage:1+gun*.05,cooldown:1-gun*.04,speed:1+engine*.04,health:engine*8};
}
