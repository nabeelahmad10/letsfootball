// Asks the background worker to fill an original template and make the PDF, all inside this browser.
import {fillTex} from './tex-fill.js';
let w,n=0,pre,idle;const jobs=new Map(),stop=()=>{w?.terminate();w=null};
function start(){w=new Worker('tex/worker.js');const all=f=>{for(const j of jobs.values())f(j)};
  w.onmessage=({data:d})=>{if(d.get!=null)return all(j=>j.step(`Getting the resume maker, once only: ${Math.round(d.get*100)}% of ${Math.ceil(d.mb)} MB`));const j=jobs.get(d.id);if(!j)return;if(d.step!=null)return j.step('Making your resume...');
    jobs.delete(d.id);clearTimeout(idle);if(!jobs.size)idle=setTimeout(stop,60000);d.error?j.no(new Error(d.error)):j.ok(d)};
  w.onerror=e=>{e.preventDefault();stop();all(j=>j.no(new Error('This browser could not run the resume maker. Update it, or use Chrome.')));jobs.clear()}}
export async function makePdf(key,profile,step=()=>{}){
  if(typeof WebAssembly!=='object'||typeof DecompressionStream!=='function')throw new Error('This browser is too old to make a resume. Update it, or use Chrome.');
  pre??=fetch('tex/preambles.json').then(r=>{if(!r.ok)throw 0;return r.json()}).catch(()=>{pre=null;throw new Error('The first resume needs internet once.')});const all=await pre,t=fillTex(key,profile,k=>all[k]);clearTimeout(idle);if(!w)start();step('Making your resume...');
  const r=await new Promise((ok,no)=>{const id=++n;jobs.set(id,{ok,no,step});w.postMessage({id,key,tex:t.tex})});return{blob:new Blob([r.pdf],{type:'application/pdf'}),pages:r.pages,lost:[...t.lost].join(' ')}}
