import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import {sleep} from './collectors.mjs';import {findSkills,findCgpa} from '../public/match.js';import {checkOne,key,tidy} from './check.mjs';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),p=f=>path.join(root,'data',f);
const read=(f,d)=>{try{return JSON.parse(fs.readFileSync(p(f),'utf8'))}catch{return d}};
const save=(f,v)=>{fs.mkdirSync(p(''),{recursive:true});fs.writeFileSync(p(f+'.tmp'),JSON.stringify(v));fs.renameSync(p(f+'.tmp'),p(f))};
let running=null;
export const isRunning=()=>!!running;
export const load=()=>({jobs:read('jobs.json',{}),health:read('health.json',{}),skipped:read('skipped.json',{}),closed:read('closed.json',{})});
export function run(opts={}){return running??=go(opts).finally(()=>running=null)}
async function go({log=()=>{},only,skip=new Set()}={}){
  const companies=JSON.parse(fs.readFileSync(path.join(root,'config/companies.json'),'utf8')).filter(c=>!only||c.source===only);
  const {jobs,health,skipped,closed}=load(),cache=read('cache.json',{}),known=new Set(companies.map(key));
  if(!only){for(const k in health)if(!known.has(k))delete health[k];for(const k in jobs)if(!known.has(jobs[k].src))delete jobs[k]}
  // Give jobs saved before skill matching existed their skills from the stored descriptions.
  for(const j of Object.values(jobs))if(!j.skills){const d=cache[j.src]?.details?.[j.id.slice(j.src.length+1)]?.d;if(d){j.skills=findSkills(j.title+'\n'+d);j.cgpa=findCgpa(d)}}
  const COOL=2*36e5,since=t=>t?Date.now()-Date.parse(t):Infinity;
  const persist=()=>{save('jobs.json',jobs);save('health.json',health);save('skipped.json',skipped);save('closed.json',tidy(closed,jobs));save('cache.json',cache)};
  async function one(c){const k=key(c);if(skip.has(k)||health[k]?.v===2&&since(health[k].lastOk)<20*6e4)return;if(c.source!=='workday'&&since(health[k]?.limitedAt)<COOL)return;
    if(await checkOne(c,{jobs,closed,skipped,health:health[k]??={},cache:cache[k]??={}},{log})==='limited')return'limited'}
  const q=companies.filter(c=>c.source!=='workday');
  const fast=Promise.all(Array.from({length:6},async()=>{while(q.length)await one(q.shift())}));
  // Workday: oldest first, stop as soon as it asks us to slow down, continue next round.
  const slow=(async()=>{if(companies.some(c=>c.source==='workday'&&since(health[key(c)]?.limitedAt)<COOL)){log('Workday is cooling down');return}
    const w=companies.filter(c=>c.source==='workday'&&!skip.has(key(c))).sort((a,b)=>(health[key(a)]?.lastTry||'').localeCompare(health[key(b)]?.lastTry||''));
    let lim=0;for(const c of w){const last=health[key(c)]?.lastOk;if(last&&Date.now()-Date.parse(last)<2.5*36e5)continue;const r=await one(c);if(r==='limited'){persist();if(++lim>=2){log('Workday asked us to slow down; continuing next round');break}await sleep(20000)}persist()}
    for(const c of w)health[key(c)]??={name:c.name,source:c.source,group:c.group,ok:null,error:'waiting for its turn'}})();
  await fast;persist();log('-- fast sources done');await slow;persist();
  return {jobs:Object.keys(jobs).length};
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)run({log:console.log,only:process.argv[2]}).then(r=>console.log(r));
