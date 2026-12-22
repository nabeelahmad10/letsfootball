// Turns the filled original into a PDF with Tectonic. One at a time, in a throwaway folder that is deleted afterwards.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import zlib from 'node:zlib';import {spawn} from 'node:child_process';
import {vendor,makeTex} from './resume-tex.mjs';import {makeDocx} from './resume-docx.mjs';
const exe=path.join(vendor,'tectonic',process.platform==='win32'?'tectonic.exe':'tectonic'),cache=(process.platform==='win32'?'\\\\?\\':'')+path.join(vendor,'tectonic','cache');
const go=(dir,only)=>new Promise((ok,no)=>{const c=spawn(exe,['-X','compile','--untrusted',...(only?['--only-cached']:[]),'r.tex'],{cwd:dir,env:{...process.env,TECTONIC_CACHE_DIR:cache},windowsHide:true});let o='';const k=setTimeout(()=>c.kill(),60e3);c.stdout.on('data',d=>o+=d);c.stderr.on('data',d=>o+=d);c.on('error',e=>{clearTimeout(k);no(e)});c.on('close',n=>{clearTimeout(k);n===0?ok():no(new Error(o.split('\n').filter(l=>/^error|^!|caused/.test(l)).slice(0,4).join(' | ')||'stopped'))})});
export function pages(b){let i=0,m=0;const s=b.toString('latin1'),see=t=>{for(const d of t.matchAll(/<<[^<>]*\/Type\s*\/Pages\b[^<>]*>>/g))m=Math.max(m,+(d[0].match(/\/Count\s+(\d+)/)?.[1]||0))};see(s);while((i=s.indexOf('stream',i))>=0){if(s.slice(i-3,i)==='end'){i+=6;continue}let a=i+6;if(b[a]===13)a++;if(b[a]===10)a++;const e=s.indexOf('endstream',a);if(e<0)break;try{see(zlib.inflateSync(b.subarray(a,e),{finishFlush:zlib.constants.Z_SYNC_FLUSH}).toString('latin1'))}catch{}i=e+9}return m}
let queue=Promise.resolve();
export const buildResume=(key,profile)=>{const job=queue.then(()=>one(key,profile));queue=job.catch(()=>{});return job};
async function one(key,profile){
  if(key==='harvard')return{type:'docx',data:makeDocx(profile),pages:0,lost:[]};
  const t=makeTex(key,profile),dir=fs.mkdtempSync(path.join(os.tmpdir(),'pd-'));
  try{fs.writeFileSync(path.join(dir,'r.tex'),t.tex);
    if(key==='deedy'){fs.copyFileSync(path.join(vendor,'deedy','deedy-resume-openfont.cls'),path.join(dir,'deedy-resume-openfont.cls'));fs.cpSync(path.join(vendor,'deedy','fonts'),path.join(dir,'fonts'),{recursive:true})}
    if(key==='awesome')fs.copyFileSync(path.join(vendor,'awesome','awesome-cv.cls'),path.join(dir,'awesome-cv.cls'));
    try{await go(dir,true)}catch(e){if(e.code==='ENOENT')throw e;await go(dir,false)} // second try may fetch a missing font package; no profile details are sent
    const data=fs.readFileSync(path.join(dir,'r.pdf'));return{type:'pdf',data,pages:pages(data),lost:[...t.lost]}}
  finally{fs.rmSync(dir,{recursive:true,force:true})}}
