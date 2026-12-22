// Checks one company and updates its jobs. Used by the laptop app and by the online checker, so both follow the same rules.
import {collect,RateLimited} from './collectors.mjs';import {findSkills,findCgpa} from '../public/match.js';import {watch} from './watch.mjs';import {classify,inIndia,titleGate} from './filter.mjs';
export const key=c=>c.source+':'+c.slug+(c.source==='workday'?':'+c.site:'');
// Jobs that disappeared from a feed we could read. Kept for 60 days so you can see what came and went.
export function close(closed,j,now){closed[j.id]={id:j.id,company:j.company,title:j.title,type:j.type,location:j.location,url:j.url,firstSeen:j.firstSeen,closedAt:now}}
export const tidy=(closed,jobs,now=Date.now())=>{for(const k in closed)if(jobs[k]||now-Date.parse(closed[k].closedAt)>60*864e5)delete closed[k];return closed};
export async function checkOne(c,{jobs,closed,skipped,health:h,cache},{log=()=>{},until,get=collect}={}){
  const k=key(c),now=new Date().toISOString();Object.assign(h,{key:k,name:c.name,source:c.source,group:c.group,every:c.every,lastTry:now});
  if(c.source==='watch'){try{const changed=await watch(c,h);Object.assign(h,{ok:true,lastOk:now,error:null});log('ok   '+c.name+': '+h.page.state);return changed?'changed':'ok'}catch(e){Object.assign(h,{ok:false,error:e.message});log(`FAIL ${c.name}: ${e.message}`);return'fail'}}
  try{const list=await get(c,cache,until);const seen=new Set(),drop=[],listed=new Set(list.map(j=>k+':'+j.id)),before=Object.values(jobs).filter(j=>j.src===k);let india=0,match=0;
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
    skipped[c.name]=drop.slice(0,60);Object.assign(h,{ok:true,v:2,limitedAt:null,lastOk:now,error:null,read:list.length,india,match,partial:c.form!=='cognizant'&&list.some(j=>j.detailFailed)});log(`ok   ${c.name}: ${list.length} read, ${india} India, ${match} match`);return 'ok';
  }catch(e){const limited=e instanceof RateLimited;Object.assign(h,{ok:false,error:limited?'site asked us to slow down, will retry':e.message,...(limited&&{limitedAt:now})});log(`FAIL ${c.name}: ${e.message}`);return limited?'limited':'fail'}}
