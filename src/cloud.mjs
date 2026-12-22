// The online checker, run by Supabase. Each call checks one company, so one slow site cannot hold up the rest.
import {checkOne,key,tidy} from './check.mjs';import {companies,drives} from './cloud-config.mjs';import {mark,send} from './push.mjs';
const MIN=6e4,json=(x,s=200,h={})=>new Response(JSON.stringify(x),{status:s,headers:{'content-type':'application/json',...h}});
const env=k=>globalThis.Deno.env.get(k);
export function db(path,{method='GET',body,prefer}={}){const k=env('SUPABASE_SERVICE_ROLE_KEY')??Object.values(JSON.parse(env('SUPABASE_SECRET_KEYS')))[0];
  return fetch(env('SUPABASE_URL')+'/rest/v1/'+path,{method,headers:{apikey:k,...(k.startsWith('ey')&&{authorization:'Bearer '+k}),'content-type':'application/json',...(prefer&&{prefer})},body:body&&JSON.stringify(body)}).then(async r=>{const t=await r.text();if(!r.ok)throw new Error('database '+r.status+' '+t.slice(0,200));return t?JSON.parse(t):null})}
const b64=a=>{let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s)};
export const pack=async o=>b64(new Uint8Array(await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()));
export const unpack=async s=>s?JSON.parse(await new Response(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text()):{};
export const wait=(r,c,h)=>r==='limited'?120:c.source==='workday'?(h.partial?60:180):h.partial?15:c.every||30;
async function work(kind){const row=(await db('rpc/claim_feed',{method:'POST',body:{kind}}))?.[0];if(!row)return'nothing due';
  const c=row.company,s={jobs:row.jobs,closed:row.closed,skipped:row.skipped,health:row.health,cache:await unpack(row.cache)};
  const had=!!row.health.lastOk,known=new Set([...Object.keys(row.jobs),...Object.keys(row.closed)]);
  const r=await checkOne(c,s,{until:Date.now()+95e3,log:console.log});
  await db('feed?key=eq.'+encodeURIComponent(row.key),{method:'PATCH',body:{jobs:s.jobs,closed:tidy(s.closed,s.jobs),skipped:s.skipped,health:s.health,cache:Object.keys(s.cache).length?await pack(s.cache):null,next_at:new Date(Date.now()+wait(r,c,s.health)*MIN).toISOString()}});
  // A company read for the first time brings old jobs too, so only later finds send an alert.
  if(had&&(r==='changed'||Object.keys(s.jobs).some(k=>!known.has(k))))await mark();
  // Workday counts requests on each of its servers, so one "slow down" pauses every company on that server.
  if(r==='limited'&&c.source==='workday')await db('feed?source=eq.workday&company->>host=eq.'+encodeURIComponent(c.host)+'&next_at=lt.'+encodeURIComponent(new Date(Date.now()+120*MIN).toISOString()),{method:'PATCH',body:{next_at:new Date(Date.now()+120*MIN).toISOString()}});
  return row.key+' '+r}
async function sync(){const keep=companies.map(key),have=await db('feed?select=key');
  await db('feed?on_conflict=key',{method:'POST',prefer:'resolution=merge-duplicates',body:companies.map(c=>({key:key(c),source:c.source,company:c}))});
  for(const {key:k} of have)if(!keep.includes(k))await db('feed?key=eq.'+encodeURIComponent(k),{method:'DELETE'});return`${keep.length} companies`}
export async function check(q){if(q.method!=='POST')return json({error:'Not allowed'},405);
  const t=q.headers.get('x-check-token')||'';if(!/^[0-9a-f-]{36}$/.test(t)||await db('rpc/check_token',{method:'POST',body:{t}})!==true)return json({error:'Not allowed'},403);
  const b=await q.json().catch(()=>({})),job=b.sync?sync():b.notify?send():work(b.kind==='workday'?'workday':'fast');
  if(b.wait)return json({result:await job});globalThis.EdgeRuntime.waitUntil(job.catch(e=>console.error(e.message)));return json({started:true})}
// Asked for when someone opens or refreshes the app. The database decides which companies are due, so refreshing often cannot overload a site.
export async function refresh(q){const cors={'access-control-allow-origin':'*'};if(q.method==='OPTIONS')return new Response(null,{headers:cors});if(q.method!=='POST')return json({error:'Not allowed'},405,cors);
  try{return json({checking:await db('rpc/refresh_due',{method:'POST',body:{}})},200,cors)}catch(e){console.error(e.message);return json({error:'Could not start a check.'},500,cors)}}
export async function jobs(q){const cors={'access-control-allow-origin':'*'};if(q.method==='OPTIONS')return new Response(null,{headers:cors});if(q.method!=='GET')return json({error:'Not allowed'},405,cors);
  try{const rows=await db('feed?select=key,company,jobs,health,skipped,closed'),out={jobs:[],health:[],skipped:{},closed:{},drives,checking:false};
    for(const r of rows){out.jobs.push(...Object.values(r.jobs));out.health.push(r.health.lastTry?r.health:{key:r.key,name:r.company.name,source:r.company.source,group:r.company.group,ok:null,error:'waiting for its turn'});for(const [k,l] of Object.entries(r.skipped))out.skipped[k]=l.filter(x=>x.reason!=='not CSE/IT');Object.assign(out.closed,r.closed)}
    return json(out,200,{...cors,'cache-control':'public, max-age=60'})}catch(e){console.error(e.message);return json({error:'The list could not be read.'},500,cors)}}
