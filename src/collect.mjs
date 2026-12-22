import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import {collect,RateLimited,sleep} from './collectors.mjs';import {findSkills,findCgpa} from '../public/match.js';import {classify,inIndia,titleGate} from './filter.mjs';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),p=f=>path.join(root,'data',f);
const read=(f,d)=>{try{return JSON.parse(fs.readFileSync(p(f),'utf8'))}catch{return d}};
const save=(f,v)=>{fs.mkdirSync(p(''),{recursive:true});fs.writeFileSync(p(f+'.tmp'),JSON.stringify(v));fs.renameSync(p(f+'.tmp'),p(f))};
const key=c=>c.source+':'+c.slug+(c.source==='workday'?':'+c.site:'');
let running=null;
export const isRunning=()=>!!running;
export const load=()=>({jobs:read('jobs.json',{}),health:read('health.json',{}),skipped:read('skipped.json',{}),closed:read('closed.json',{})});
// Jobs that disappeared from a feed we could read. Kept for 60 days so you can see what came and went.
export function close(closed,j,now){closed[j.id]={id:j.id,company:j.company,title:j.title,type:j.type,location:j.location,url:j.url,firstSeen:j.firstSeen,closedAt:now}}
export const tidy=(closed,jobs,now=Date.now())=>{for(const k in closed)if(jobs[k]||now-Date.parse(closed[k].closedAt)>60*864e5)delete closed[k];return closed};
export function run(opts={}){return running??=go(opts).finally(()=>running=null)}
async function go({log=()=>{},only}={}){
  const companies=JSON.parse(fs.readFileSync(path.join(root,'config/companies.json'),'utf8')).filter(c=>!only||c.source===only);
  const {jobs,health,skipped,closed}=load(),cache=read('cache.json',{}),known=new Set(companies.map(key));
  if(!only){for(const k in health)if(!known.has(k))delete health[k];for(const k in jobs)if(!known.has(jobs[k].src))delete jobs[k]}
  // Give jobs saved before skill matching existed their skills from the stored descriptions.
  for(const j of Object.values(jobs))if(!j.skills){const d=cache[j.src]?.details?.[j.id.slice(j.src.length+1)]?.d;if(d){j.skills=findSkills(j.title+'\n'+d);j.cgpa=findCgpa(d)}}
  const COOL=2*36e5,since=t=>t?Date.now()-Date.parse(t):Infinity;
  const persist=()=>{save('jobs.json',jobs);save('health.json',health);save('skipped.json',skipped);save('closed.json',tidy(closed,jobs));save('cache.json',cache)};
  async function one(c){if(health[key(c)]?.v===2&&since(health[key(c)].lastOk)<20*6e4)return;if(c.source!=='workday'&&since(health[key(c)]?.limitedAt)<COOL)return;const k=key(c),now=new Date().toISOString(),h=health[k]={...health[k],name:c.name,source:c.source,group:c.group,lastTry:now};
    try{const list=await collect(c,cache[k]??={});const seen=new Set(),drop=[],listed=new Set(list.map(j=>k+':'+j.id)),before=Object.values(jobs).filter(j=>j.src===k);let india=0,match=0;
      for(const j of list){if(!inIndia(j.location))continue;india++;const r=classify(j),id=k+':'+j.id;
        if(!r.ok){if(!titleGate(j.title)&&/intern|trainee|graduate|fresher|2027|junior|associate|\b(i|1)\b|analyst/i.test(j.title))drop.push({title:j.title,url:j.url,reason:r.reason});continue}
        if(j.deadline&&j.deadline<now.slice(0,10))continue;
        match++;seen.add(id);const old=jobs[id];
        jobs[id]={id,src:k,company:j.company,group:c.group,title:j.title,location:j.location.replace(/(, India)+$/,', India').replace(/; IN(, India)?$/,''),url:j.url,posted:j.posted||null,deadline:j.deadline||null,type:r.type,level:r.level,batches:r.batches,skills:findSkills(j.title+'\n'+(j.description||'')),cgpa:findCgpa(j.description),notes:[...r.notes,...(j.detailFailed?['Full description could not be read']:[])],firstSeen:old?.firstSeen||now,lastSeen:now}}
      for(const id in jobs)if(jobs[id].src===k&&!seen.has(id))delete jobs[id];
      // Same role posted once per city: show it once.
      const by={};for(const id of seen){const t=(jobs[id].company+jobs[id].title+jobs[id].type).toLowerCase(),f=by[t];if(!f){by[t]=jobs[id];continue}for(const l of jobs[id].location.split('; '))if(!f.location.includes(l))f.location+='; '+l;delete jobs[id];match--}
      // Only a job the company itself took down counts as closed, not one our filter now rejects.
      for(const j of before)if(!listed.has(j.id))close(closed,j,now);
      skipped[c.name]=drop.slice(0,60);Object.assign(h,{ok:true,v:2,limitedAt:null,lastOk:now,error:null,read:list.length,india,match});log(`ok   ${c.name}: ${list.length} read, ${india} India, ${match} match`);
    }catch(e){Object.assign(h,{ok:false,error:e instanceof RateLimited?'site asked us to slow down, will retry':e.message,...(e instanceof RateLimited&&{limitedAt:now})});log(`FAIL ${c.name}: ${e.message}`);if(e instanceof RateLimited)return 'limited'}}
  const q=companies.filter(c=>c.source!=='workday');
  const fast=Promise.all(Array.from({length:6},async()=>{while(q.length)await one(q.shift())}));
  // Workday: oldest first, stop as soon as it asks us to slow down, continue next round.
  const slow=(async()=>{if(companies.some(c=>c.source==='workday'&&since(health[key(c)]?.limitedAt)<COOL)){log('Workday is cooling down');return}
    const w=companies.filter(c=>c.source==='workday').sort((a,b)=>(health[key(a)]?.lastTry||'').localeCompare(health[key(b)]?.lastTry||''));
    let lim=0;for(const c of w){const last=health[key(c)]?.lastOk;if(last&&Date.now()-Date.parse(last)<2.5*36e5)continue;const r=await one(c);if(r==='limited'){persist();if(++lim>=2){log('Workday asked us to slow down; continuing next round');break}await sleep(20000)}persist()}
    for(const c of w)health[key(c)]??={name:c.name,source:c.source,group:c.group,ok:null,error:'waiting for its turn'}})();
  await fast;persist();log('-- fast sources done');await slow;persist();
  return {jobs:Object.keys(jobs).length};
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)run({log:console.log,only:process.argv[2]}).then(r=>console.log(r));
