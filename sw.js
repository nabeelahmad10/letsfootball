// KEEP holds your saved resume files and the jobs you have already seen.
const KEEP=['pd-files','pd-seen','pd-tex'];
// FEED is filled in for the online copy, whose list comes from another address.
const FEED='https://yyzyfivnjqaqyjhkgljh.supabase.co/functions/v1/jobs',V='pd-19',SHELL=['./','style.css','app.js','icons.js','logos.js','match.js','alerts.js','resume.js','resume.css','icon.svg','files.js','maker.js','tex-fill.js','InterVariable.woff2','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL).then(()=>c.add(FEED).catch(()=>{}))).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&!KEEP.includes(x)).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||/\/tex\/.*\.gz$/.test(e.request.url)||new URL(e.request.url).origin!==location.origin&&e.request.url!==FEED)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(V).then(x=>x.put(e.request,c)))}return r}).catch(async()=>{const r=await caches.match(e.request);if(!r)return Response.error();const h=new Headers(r.headers);h.set('x-offline','1');return new Response(r.body,{headers:h})}))});

// An alert arrives empty. Compare the live list with what this phone has already seen, then say what is new.
const ids=d=>[...d.jobs.map(j=>j.id),...d.health.filter(h=>h.page).map(h=>h.key+'|'+h.page.mark)];
self.addEventListener('push',e=>e.waitUntil((async()=>{let title='Foothold',body='The job list has changed. Open to see it.';
 try{const d=await(await fetch(FEED,{cache:'no-store'})).json(),c=await caches.open('pd-seen'),old=await c.match('seen'),seen=new Set(old?await old.json():[]),jobs=d.jobs.filter(j=>!seen.has(j.id)),pages=d.health.filter(h=>h.page&&!seen.has(h.key+'|'+h.page.mark));
  if(old&&jobs.length){title=jobs.length===1?'New job at '+jobs[0].company:jobs.length+' new jobs';body=jobs.slice(0,4).map(j=>j.company+': '+j.title.replace(/_\s*/g,' ')).join('\n')+(jobs.length>4?'\nand '+(jobs.length-4)+' more':'')}
  else if(old&&pages.length){title='Official page changed';body=pages.map(h=>h.name+(h.page.state==='open'?': mentions the 2027 batch':'')).slice(0,4).join('\n')}
  await c.put('seen',new Response(JSON.stringify(ids(d))))}catch{}
 await self.registration.showNotification(title,{body,icon:'icon-192.png',badge:'badge-96.png',tag:'jobs',renotify:true})})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():clients.openWindow('./')))});
