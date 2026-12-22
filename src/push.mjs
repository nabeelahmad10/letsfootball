// Phone alerts. Only the browser's own push address is stored, never a name or profile. The alert itself carries no text:
// the phone wakes up, reads the public job list and writes the message itself.
import {db} from './cloud.mjs';
const u8=b=>{let s='';for(const x of new Uint8Array(b))s+=String.fromCharCode(x);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'')},txt=o=>u8(new TextEncoder().encode(JSON.stringify(o)));
const HOSTS=[/^fcm\.googleapis\.com$/,/^(updates\.)?push\.services\.mozilla\.com$/,/^web\.push\.apple\.com$/,/^[a-z0-9-]+\.notify\.windows\.com$/],EC={name:'ECDSA',namedCurve:'P-256'};
export const okEndpoint=e=>{try{const u=new URL(e);return typeof e==='string'&&e.length<1000&&u.protocol==='https:'&&!u.port&&!u.username&&HOSTS.some(h=>h.test(u.hostname))}catch{return false}};
export async function newKeys(){const k=await crypto.subtle.generateKey(EC,true,['sign','verify']);return{jwk:await crypto.subtle.exportKey('jwk',k.privateKey),pub:u8(await crypto.subtle.exportKey('raw',k.publicKey))}}
export async function header(endpoint,{jwk,pub},now=Date.now()){const k=await crypto.subtle.importKey('jwk',jwk,EC,false,['sign']),t=txt({typ:'JWT',alg:'ES256'})+'.'+txt({aud:new URL(endpoint).origin,exp:Math.floor(now/1000)+43200,sub:'https://nabeelahmad10.github.io/letsfootball/'});
  return`vapid t=${t}.${u8(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},k,new TextEncoder().encode(t)))}, k=${pub}`}
async function keys(){let r=(await db('push_state?select=jwk,pub'))[0];if(r?.jwk)return r;await db('push_state?on_conflict=id',{method:'POST',prefer:'resolution=ignore-duplicates',body:{id:true,...await newKeys()}});return(await db('push_state?select=jwk,pub'))[0]}
export const mark=()=>db('push_state?id=is.true',{method:'PATCH',body:{pending:true}});
// Sends at most one alert per run, however many jobs were found since the last one.
export async function send(){const was=await db('push_state?id=is.true&pending=is.true',{method:'PATCH',prefer:'return=representation',body:{pending:false,sent_at:new Date().toISOString()}});if(!was?.length)return'nothing new';
  const k=await keys(),all=await db('push?select=endpoint,fails'),n={sent:0,gone:0,failed:0};
  for(let i=0;i<all.length;i+=20)await Promise.all(all.slice(i,i+20).map(async({endpoint:e,fails})=>{const at='push?endpoint=eq.'+encodeURIComponent(e);let s=0;
    try{s=(await fetch(e,{method:'POST',redirect:'error',headers:{authorization:await header(e,k),ttl:'86400',urgency:'high'},signal:AbortSignal.timeout(15000)})).status}catch{}
    if(s>=200&&s<300){n.sent++;if(fails)await db(at,{method:'PATCH',body:{fails:0}})}else if(s===404||s===410||fails>=20){n.gone++;await db(at,{method:'DELETE'})}else{n.failed++;await db(at,{method:'PATCH',body:{fails:fails+1}})}}));
  return JSON.stringify(n)}
export async function push(q){const H={'access-control-allow-origin':'https://nabeelahmad10.github.io','access-control-allow-headers':'content-type','access-control-allow-methods':'GET, POST','content-type':'application/json'},out=(x,s=200)=>new Response(JSON.stringify(x),{status:s,headers:H});
  if(q.method==='OPTIONS')return new Response(null,{headers:H});
  try{if(q.method==='GET')return out({key:(await keys()).pub});if(q.method!=='POST')return out({error:'Not allowed'},405);
    const t=await q.text();if(t.length>1500)return out({error:'Too long'},413);let b;try{b=JSON.parse(t)}catch{return out({error:'Not understood'},400)}
    if(!okEndpoint(b?.endpoint))return out({error:'Not a push address'},400);
    if(b.on===false){await db('push?endpoint=eq.'+encodeURIComponent(b.endpoint),{method:'DELETE'});return out({on:false})}
    if((await db('push?select=endpoint&limit=500')).length>=500)return out({error:'Alerts are full right now'},503);
    await db('push?on_conflict=endpoint',{method:'POST',prefer:'resolution=merge-duplicates',body:{endpoint:b.endpoint,fails:0}});return out({on:true})
  }catch(e){console.error(e.message);return out({error:'Alerts could not be changed. Try again later.'},500)}}
