import { presencePage } from '../presence/presence-registry.js';

export const HEALTH_OBJECT = '__game_health__:v1';
export const ISSUE_TYPES = new Set(['error','rejection','entry','disconnect','stall','cover']);
const LIMIT=240, WINDOW=3600000, MINUTE=60000;
const dimension=value=>Number.isInteger(value)&&value>=100&&value<=8192?value:0;

// Only these fixed fields can cross the boundary into the owner report.
// No free text, credentials, room codes, URLs, or persistent browser IDs.
export function incident(data,release){
 const path=String(data.route||'/').split(/[?#]/)[0].replace(/\.html$/,'');
 const page=presencePage(path==='/race'?'/carrom':path==='/chaos'?'/uno':path);
 const width=dimension(data.width),height=dimension(data.height);
 return {page:page.page,label:page.label,release,type:data.type,
   size:width&&height?width+' × '+height:'—'};
}

export class StabilityReport{
 constructor(ctx){
  this.storage=ctx.storage;
  this.rows=new Map();
  this.ready=this.storage.get('recent').then(rows=>{if(Array.isArray(rows))this.rows=new Map(rows);});
  this.lastWrite=0;this.dirty=false;
 }
 async fetch(request,now=Date.now()){
  const path=new URL(request.url).pathname;
  const record=path==='/record'&&request.method==='POST';
  if(!record&&(path!=='/summary'||request.method!=='GET'))return new Response(null,{status:404});
  const item=record?await request.json():null;
  await this.ready;
  for(const [key,row] of this.rows)if(row.last<=now-WINDOW){this.rows.delete(key);this.dirty=true;}
  if(record){
   const key=[item.page,item.type,item.size,item.release,Math.floor(now/MINUTE)].join('|');
   const count=(this.rows.get(key)?.count||0)+1;
   this.rows.delete(key);
   this.rows.set(key,{...item,count,last:now});
   if(this.rows.size>LIMIT)this.rows.delete(this.rows.keys().next().value);
   this.dirty=true;
  }
  // The live map is authoritative. Limit snapshot writes during an incident.
  if(this.dirty&&(!record||!this.lastWrite||now-this.lastWrite>=30000)){
   this.lastWrite=now;this.dirty=false;
   try{await this.storage.put('recent',[...this.rows]);}catch{this.lastWrite=0;this.dirty=true;}
  }
  if(record)return new Response(null,{status:202});
  const groups=new Map();
  for(const row of this.rows.values()){
   const key=[row.page,row.type,row.size,row.release].join('|');
   const prev=groups.get(key);
   groups.set(key,{...row,count:(prev?.count||0)+row.count});
  }
  const rows=[...groups.values()].sort((a,b)=>b.count-a.count||b.last-a.last);
  return Response.json({ok:true,now,rows,limited:this.rows.size>=LIMIT},{headers:{'cache-control':'no-store'}});
 }
}
