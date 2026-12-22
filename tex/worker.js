// Makes the PDF away from the page, so the app stays smooth. Your details stay in this browser.
importScripts('packs.js','engine.js','busytex.js');
const CACHE='pd-tex';let wasm;const have=new Map();
async function get(names){const c=await caches.open(CACHE).catch(()=>null),keep=new Set(Object.values(PACKS).map(p=>new URL(p.file,location).href)),need=[];
  if(c)for(const q of await c.keys())if(!keep.has(q.url))c.delete(q);
  for(const n of names){if(have.has(n))continue;const r=c&&await c.match(PACKS[n].file);if(r)have.set(n,await open(new Uint8Array(await r.arrayBuffer()),n));else need.push(n)}
  const total=need.reduce((a,n)=>a+PACKS[n].size,0);let got=0;
  for(const n of need){const r=await fetch(PACKS[n].file);if(!r.ok)throw new Error('The resume maker could not be downloaded. Try again.');const b=new Uint8Array(PACKS[n].size);let at=0;const rd=r.body.getReader();
    for(;;){const {done,value}=await rd.read();if(done)break;if(at+value.length>b.length)throw new Error('The download was damaged. Try again.');b.set(value,at);at+=value.length;got+=value.length;postMessage({get:got/total,mb:total/1048576})}
    if(at!==b.length)throw new Error('The download stopped early. Try again.');const x=await open(b,n);have.set(n,x);await c?.put(PACKS[n].file,new Response(b)).catch(()=>{})}}
async function open(b,n){const u=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());return n==='engine'?u:unpack(u)}
let line=Promise.resolve();
onmessage=e=>{const {id,key,tex}=e.data;line=line.then(async()=>{try{await get(['engine','base',...(PACKS[key]?[key]:[])]);if(!wasm){wasm=await WebAssembly.compile(have.get('engine'));have.set('engine',true)}
  const files={...have.get('base'),...(PACKS[key]?have.get(key):{})},r=await texToPdf(busytex,wasm,files,tex,i=>postMessage({id,step:i}));postMessage({id,pdf:r.pdf,pages:r.pages})}
  catch(x){postMessage({id,error:!navigator.onLine&&!have.has('base')?'You are offline. The first resume needs internet once.':x.message||'This resume could not be made.'})}})};
