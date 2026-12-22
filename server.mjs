import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {run,load,isRunning} from './src/collect.mjs';import {buildResume} from './src/resume-build.mjs';import {merge} from './src/merge.mjs';import {TEMPLATES} from './public/resume.js';
const root=path.dirname(fileURLToPath(import.meta.url)),pub=path.join(root,'public'),PORT=+process.env.PORT||4270,EVERY=30*60e3;
const T={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain'};
let lastRun=null,lastLocal=0,remote=null;
// The online checker keeps working while this computer is off. This app fills in only the companies it could not read lately.
const FEED=process.env.FEED_URL??JSON.parse(fs.readFileSync(path.join(root,'config/feed.json'))).url,at=h=>Date.parse(h?.lastOk)||0;
async function refresh(){try{if(FEED){const r=await fetch(FEED,{signal:AbortSignal.timeout(2e4),cache:'no-store'});const d=r.ok&&await r.json();if(d&&Array.isArray(d.jobs)&&Array.isArray(d.health))remote=d}}catch{}
  if(Date.now()-lastLocal<EVERY-6e4||isRunning())return;lastLocal=Date.now();
  const skip=new Set((remote?.health||[]).filter(h=>Date.now()-at(h)<(h.source==='workday'?6:h.every?h.every/60+1:1.5)*36e5).map(h=>h.key));
  await run({log:s=>console.log(s),skip}).then(()=>lastRun=new Date().toISOString()).catch(e=>console.error('collect failed',e))}
// Makes the resume file. Details are used for this one file and never saved. Only this app's own page may ask.
async function resume(q,s){const fail=(c,m)=>{s.statusCode=c;s.setHeader('content-type',T['.json']);s.end(JSON.stringify({error:m}))};
  if(!HOSTS.includes(q.headers.host)||q.headers.origin!=='http://'+q.headers.host||!/^application\/json\b/.test(q.headers['content-type']||''))return fail(403,'Not allowed.');
  let b=[],n=0;try{for await(const c of q){n+=c.length;if(n>2e5)return fail(413,'Your details are too long.');b.push(c)}}catch{return}
  let key,p;try{({key,profile:p}=JSON.parse(Buffer.concat(b)));if(!Object.hasOwn(TEMPLATES,key)||!p||typeof p!=='object'||!String(p.name||'').trim())throw 0;p=clean(p)}catch{return fail(400,'Some details could not be read.')}
  try{const r=await buildResume(key,p);s.setHeader('content-type',r.type==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document');s.setHeader('cache-control','no-store');s.setHeader('x-pages',String(r.pages));s.setHeader('x-lost',encodeURIComponent(r.lost.join(' ')));s.end(r.data)}
  catch(e){console.error('resume failed',key,e.code||'build error');fail(500,'This resume could not be made.')}}
const HOSTS=[`localhost:${PORT}`,`127.0.0.1:${PORT}`],txt=v=>typeof v==='string'?v.slice(0,5000):typeof v==='number'?String(v):'';
const row=o=>Object.fromEntries(Object.entries(o&&typeof o==='object'?o:{}).map(([k,v])=>[k,txt(v)]));
const clean=p=>({...row(Object.fromEntries(['name','email','phone','city','linkedin','github','coding','site','college','collegePlace','degree','years','cgpa','school','class12','class10','other','achievements'].map(k=>[k,p[k]]))),skills:(Array.isArray(p.skills)?p.skills:[]).filter(x=>typeof x==='string').slice(0,200),experience:(Array.isArray(p.experience)?p.experience:[]).slice(0,20).map(row),projects:(Array.isArray(p.projects)?p.projects:[]).slice(0,20).map(row)});
http.createServer((q,s)=>{
  const u=new URL(q.url,'http://x');
  if(u.pathname==='/api/refresh'){const ok=q.method==='POST'&&HOSTS.includes(q.headers.host)&&q.headers.origin==='http://'+q.headers.host;s.setHeader('content-type',T['.json']);if(!ok){s.statusCode=403;return s.end('{}')}
    return void fetch(FEED.replace(/jobs$/,'refresh'),{method:'POST',signal:AbortSignal.timeout(15000)}).then(r=>r.json()).catch(()=>({checking:0})).then(r=>{setTimeout(()=>refresh().catch(()=>{}),15000);s.end(JSON.stringify(r))})}
  s.setHeader('x-content-type-options','nosniff');s.setHeader('content-security-policy',"default-src 'self'; img-src 'self' data:; style-src 'self'; frame-src blob:; frame-ancestors 'none'");
  if(u.pathname==='/api/data'){s.setHeader('content-type',T['.json']);s.setHeader('cache-control','no-store');
    return s.end(JSON.stringify({...merge(load(),remote),drives:JSON.parse(fs.readFileSync(path.join(root,'config/drives.json'))),checking:isRunning(),lastRun}))}
  if(u.pathname==='/api/resume'&&q.method==='POST')return resume(q,s);
  if(q.method!=='GET'){s.statusCode=405;return s.end()}
  let f;try{f=path.join(pub,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname))}catch{s.statusCode=400;return s.end()}
  if(!f.startsWith(pub+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){s.statusCode=404;return s.end('Not found')}
  s.setHeader('content-type',T[path.extname(f)]||'application/octet-stream');s.setHeader('cache-control','no-cache');fs.createReadStream(f).pipe(s);
}).listen(PORT,'127.0.0.1',()=>{console.log(`Placement Desk: http://localhost:${PORT}`);if(!process.env.NO_COLLECT){refresh();setInterval(refresh,10*60e3)}});
