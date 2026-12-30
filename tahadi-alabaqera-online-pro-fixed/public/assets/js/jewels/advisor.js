/* Visible-board advice only: no refill seed, rival state or hidden future tiles. */
import { adjacent, findGroups, legalSwaps, specialFor } from '../engines/jewels-duel-engine.js?v=33.59.41-nova1';
export function analyzeJewelsSwap(board,a,b,powerRules=2,extraRules=0){
  if(!Array.isArray(board)||board.length!==64||!adjacent(a,b)||!board[a]||!board[b])return null;
  const first=board[a],second=board[b];
  const swapped=board.slice();[swapped[a],swapped[b]]=[swapped[b],swapped[a]];
  const groups=findGroups(swapped);
  if(extraRules===1&&first.c!==second.c&&(first.s||second.s)&&groups.some(g=>g.runs.some(r=>r.axis===2&&(r.cells.includes(a)||r.cells.includes(b))))){
    return {pair:[a,b],rank:1020,label:'مربّع ٢×٢ مع قوة · حركة إضافية'};
  }
  if(first.s&&second.s)return {pair:[a,b],rank:1000,label:'اجمع الجوهرتين الخاصتين لضربة مشتركة'};
  if(first.s==='bolt'||second.s==='bolt')return {pair:[a,b],rank:625,label:'فعّل صاعقة تضرب 8 جواهر'};
  if(first.s==='crystal'||second.s==='crystal'){const c=first.s==='crystal'?first.c:second.c;return {pair:[a,b],rank:650+board.filter(t=>t.c===c).length,label:'فعّل البلورة لمسح لونها'};}
  if(first.s==='ball'||second.s==='ball'){
    const color=first.s==='ball'?second.c:first.c,count=board.filter(tile=>tile?.c===color).length;
    return {pair:[a,b],rank:650+count,label:'فعّل جوهرة النور لمسح لون كامل'};
  }
  if(!groups.some(g=>g.cells.includes(a)||g.cells.includes(b))){
    if(extraRules===1&&(first.s||second.s))return {pair:[a,b],rank:90,label:'بدّل القوة لتفعيلها مباشرة'};
    return null;
  }
  const clear=new Set(groups.flatMap(g=>g.cells)).size;let rank=clear,label='طابق '+clear+' جواهر لبدء سلسلة';
  for(const group of groups){const sp=specialFor(group,powerRules),weights={bolt:700,crystal:500,ball:500,bomb:300,rh:100,rv:100},labels={bolt:'اصنع صاعقة بسبع جواهر متصلة',crystal:'اصنع بلورة بست جواهر متصلة',ball:'طابق خمس جواهر لصنع جوهرة نور',bomb:powerRules===2?'اصنع قنبلة بخمس جواهر':'اصنع قنبلة بتطابق على شكل L أو T',rh:'طابق أربع جواهر لصنع سهم',rv:'طابق أربع جواهر لصنع سهم'};if(sp&&rank<weights[sp]+clear){rank=weights[sp]+clear;label=labels[sp];}}
  if(groups.some(g=>g.runs.some(r=>r.axis===2))&&rank===clear)label='أكمل مربّع ٢×٢';
  if(extraRules===1&&groups.some(g=>g.cells.length>=4&&(g.cells.includes(a)||g.cells.includes(b)))){rank+=800;label+=" · حركة إضافية";}
  return {pair:[a,b],rank,clear,label};
}
export function suggestJewelsSwap(board,powerRules=2,extraRules=0){
  if(!Array.isArray(board)||board.length!==64)return null;let best=null;
  for(const[a,b]of legalSwaps({board:board.slice(),extraRules})){const hint=analyzeJewelsSwap(board,a,b,powerRules,extraRules);if(hint&&(!best||hint.rank>best.rank))best=hint;}
  return best;
}
