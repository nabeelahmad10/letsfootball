// FEED is filled in for the online copy, whose list comes from another address.
const FEED='api/data',V='pd-8',SHELL=['./','style.css','app.js','match.js','resume.js','resume.css','icon.svg','InterVariable.woff2','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL).then(()=>c.add(FEED).catch(()=>{}))).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin&&e.request.url!==FEED)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(V).then(x=>x.put(e.request,c)))}return r}).catch(async()=>{const r=await caches.match(e.request);if(!r)return Response.error();const h=new Headers(r.headers);h.set('x-offline','1');return new Response(r.body,{headers:h})}))});
