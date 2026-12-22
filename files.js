// Finished resume files kept in this browser, so Apply can download one at once. They are never uploaded.
const mem=new Map(),open=()=>caches.open('pd-files');
export async function loadFiles(){try{const c=await open();for(const q of await c.keys()){const r=await c.match(q),k=new URL(q.url).searchParams.get('resume');if(k)mem.set(k,{url:URL.createObjectURL(await r.blob()),name:decodeURIComponent(r.headers.get('x-name')||'Resume.pdf'),made:r.headers.get('x-made')||'',pages:+r.headers.get('x-pages')||0})}}catch{}}
export const fileFor=k=>mem.get(k);export const fileKeys=()=>[...mem.keys()];
// made: mark of the details the app made it from. Empty for a file you added yourself.
export async function saveFile(k,f,made='',pages=0){if(f.size>5e6)throw new Error('This file is over 5 MB. Choose a smaller one.');const head=new Uint8Array(await f.slice(0,4).arrayBuffer()),pdf=String.fromCharCode(...head)==='%PDF',doc=head[0]===80&&head[1]===75&&/\.docx$/i.test(f.name);if(!pdf&&!doc)throw new Error('Choose a PDF or Word file.');
  await(await open()).put('./?resume='+k,new Response(f,{headers:{'content-type':pdf?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document','x-name':encodeURIComponent(f.name),...(made&&{'x-made':made,'x-pages':String(pages)})}}));drop(k);mem.set(k,{url:URL.createObjectURL(f),name:f.name,made,pages})}
const drop=k=>{const o=mem.get(k);if(o)URL.revokeObjectURL(o.url);mem.delete(k)};
export async function removeFile(k){await(await open()).delete('./?resume='+k);drop(k)}
