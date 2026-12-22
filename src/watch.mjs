// Watches an official fresher hiring page and says, in the page's own words, which batch it is for.
import {strip,batches,BATCH} from './filter.mjs';
export function readPage(html,c){
  const text=strip(html.replace(/<(script|style|nav|footer|noscript)\b[\s\S]*?<\/\1>/g,'')),lines=[...new Set(text.split('\n').map(s=>s.trim()).filter(s=>s.length>12&&s.length<400))];
  if(text.length<150||/scheduled maintenance|access denied|captcha/i.test(text.slice(0,1500)))throw new Error('the page could not be read');
  const about=l=>/batch|year of passing|\byop\b|graduating|applications? for our|registration (is|are|open|clos)|last date to register|placement (team|cell)/i.test(l),key=lines.filter(about),ys=batches(key.join('\n'));
  const shut=lines.find(l=>/(applications?|registrations?)[^.]{0,60}(currently |now )?closed/i.test(l)),viaCollege=lines.find(l=>/college placement (team|cell|office)|through your (college|campus)/i.test(l));
  const has=ys.includes(BATCH),state=has?(shut?'closed':'open'):shut?'closed':ys.length?'other':viaCollege?'college':'none';
  const line=(has?key.find(l=>batches(l).includes(BATCH)):shut||key.find(l=>batches(l).length)||viaCollege)||null;
  return{state,years:ys,line:line&&line.slice(0,220),mark:[state,ys.join(),line?.slice(0,120)||''].join('|')}}
export async function watch(c,h,get=fetch){
  const r=await get(c.url,{headers:{'user-agent':'PlacementDesk/0.1 (personal job tracker)','accept-language':'en'},signal:AbortSignal.timeout(30000)});if(!r.ok)throw new Error('HTTP '+r.status);
  const now=new Date().toISOString(),p=readPage(await r.text(),c),old=h.page;h.page={...p,url:c.url,changedAt:old&&old.mark!==p.mark?now:old?.changedAt||null};return!!old&&old.mark!==p.mark}
