// For each company, uses whichever copy was read more recently: this computer's or the online one.
const at=h=>Date.parse(h?.lastOk)||0;
export function merge(local,remote){const far=new Map((remote?.health||[]).map(h=>[h.key,h])),health=[],mine=new Set();
  for(const k of new Set([...Object.keys(local.health),...far.keys()])){const a=local.health[k],b=far.get(k),here=a&&(!b||at(a)>at(b));if(here)mine.add(k);health.push({...(here?a:b),key:k})}
  const jobs=[...Object.values(local.jobs).filter(j=>mine.has(j.src)),...(remote?.jobs||[]).filter(j=>!mine.has(j.src))],open=new Set(jobs.map(j=>j.id)),skipped={};
  for(const h of health){const l=h.name&&(mine.has(h.key)?local:remote).skipped?.[h.name];if(l)skipped[h.name]=l}
  return{jobs,health,skipped,closed:Object.fromEntries(Object.entries({...local.closed,...remote?.closed}).filter(([id])=>!open.has(id)))}}
