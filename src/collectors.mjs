import {strip,titleGate,inIndia} from './filter.mjs';
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export class RateLimited extends Error{}
const UA={'user-agent':'PlacementDesk/0.1 (personal job tracker)','accept-language':'en'};
async function req(url,{body,text,tries=2}={}){
  for(let i=0;;i++){
    let r;try{r=await fetch(url,{method:body?'POST':'GET',headers:{...UA,...(body&&{'content-type':'application/json'})},body:body&&JSON.stringify(body),signal:AbortSignal.timeout(30000)})}
    catch(e){if(i+1<tries){await sleep(1500);continue}throw new Error('no response ('+(e.cause?.code||e.name)+')')}
    if(r.status===429)throw new RateLimited('rate limited');
    if(r.status>=500&&i+1<tries){await sleep(2000);continue}
    if(!r.ok)throw new Error('HTTP '+r.status);
    return text?r.text():r.json();
  }
}
const day=v=>{const d=new Date(v);return v&&!isNaN(d)?d.toISOString().slice(0,10):null};
const uniq=a=>[...new Map(a.map(x=>[x.id,x])).values()];
const enc=encodeURIComponent;
const QUERIES=['intern','graduate','trainee','2027'];
const cut=s=>strip(s).slice(0,20000);
// Every collector returns {jobs,total}. Jobs lacking a description carry detail(), called only for plausible titles.
const C={
 async greenhouse(c){const j=await req(`https://boards-api.greenhouse.io/v1/boards/${c.slug}/jobs?content=true`);
  return j.jobs.map(x=>({id:x.id,title:x.title,location:[x.location?.name,...(x.offices||[]).map(o=>o.location||'')].filter(inIndia).join('; ')||x.location?.name,url:x.absolute_url,posted:day(x.first_published||x.updated_at),description:cut(x.content)}))},
 async lever(c){const j=await req(`https://api.lever.co/v0/postings/${c.slug}?mode=json`);
  return j.map(x=>({id:x.id,title:x.text,location:[...new Set([x.categories?.location,...(x.categories?.allLocations||[]),x.country==='IN'?'India':''])].filter(Boolean).join(', '),url:x.hostedUrl,posted:day(x.createdAt),internHint:/intern/i.test(x.categories?.commitment||''),description:cut([x.descriptionPlain,...(x.lists||[]).map(l=>l.text+'\n'+l.content),x.additionalPlain].join('\n'))}))},
 async ashby(c){const j=await req(`https://api.ashbyhq.com/posting-api/job-board/${c.slug}`);
  return j.jobs.map(x=>({id:x.id,title:x.title,location:[x.location,x.address?.postalAddress?.addressCountry,...(x.secondaryLocations||[]).map(l=>l.location)].filter(Boolean).join(', '),url:x.jobUrl,posted:day(x.publishedAt),internHint:x.employmentType==='Intern',description:cut(x.descriptionPlain||x.descriptionHtml)}))},
 async smartrecruiters(c){const out=[];for(let o=0;o<1000;o+=100){const j=await req(`https://api.smartrecruiters.com/v1/companies/${c.slug}/postings?country=in&limit=100&offset=${o}`);
   out.push(...j.content.map(x=>({id:x.id,title:x.name,location:(x.location?.fullLocation||x.location?.city)+', India',url:`https://jobs.smartrecruiters.com/${x.company.identifier}/${x.id}`,posted:day(x.releasedDate),internHint:/intern/i.test(x.typeOfEmployment?.label||''),freshHint:x.experienceLevel?.id==='entry_level',
    detail:async()=>{const d=await req(`https://api.smartrecruiters.com/v1/companies/${c.slug}/postings/${x.id}`);return Object.values(d.jobAd?.sections||{}).map(s=>s.text||'').join('\n')}})));
   if(out.length>=j.totalFound||!j.content.length)break}return out},
 async oracle(c){const base=`https://${c.host}/hcmRestApi/resources/latest/`,out=[];
  for(const q of ['India intern','India graduate','India 2027','India trainee','India software engineer','India analyst'])for(let o=0;o<100;o+=50){
   const j=await req(`${base}recruitingCEJobRequisitions?onlyData=true&expand=requisitionList.secondaryLocations&finder=findReqs;siteNumber=${c.site},keyword=${enc(q)},limit=50,offset=${o},sortBy=POSTING_DATES_DESC`);
   const l=j.items?.[0]?.requisitionList||[];
   out.push(...l.map(x=>({id:x.Id,title:x.Title,location:[x.PrimaryLocation,...(x.secondaryLocations||[]).map(s=>s.Name)].join('; ')+(x.PrimaryLocationCountry==='IN'?', India':''),url:`https://${c.host}/hcmUI/CandidateExperience/en/sites/${c.site}/job/${enc(x.Id)}`,posted:day(x.PostedDate),deadline:day(x.PostingEndDate),
    detail:async()=>{const d=(await req(`${base}recruitingCEJobRequisitionDetails?expand=all&onlyData=true&finder=ById;Id=%22${enc(x.Id)}%22,siteNumber=${c.site}`)).items?.[0]||{};return [d.ExternalDescriptionStr,d.ExternalQualificationsStr,d.ExternalResponsibilitiesStr].join('\n')}})));
   if(l.length<50)break}return out},
 async eightfold(c){const out=[];
  for(const q of c.slug==='microsoft.com'?['intern','university graduate']:['intern','graduate','university','2027','software engineer'])for(let s=0;s<(c.slug==='microsoft.com'?30:60);s+=10){await sleep(2000);
   const j=await req(`https://${c.host}/api/pcsx/search?domain=${c.slug}&query=${enc(q)}&location=India&start=${s}`),l=j.data?.positions||[];
   out.push(...l.map(x=>({id:x.id,title:x.name,location:[...(x.locations||[]),...(x.standardizedLocations||[])].join('; ')+((x.standardizedLocations||[]).some(z=>/\bIN$/.test(z))?', India':''),url:`https://${c.host}${x.positionUrl}`,posted:day(x.postedTs*1000),
    detail:async()=>{await sleep(2000);return (await req(`https://${c.host}/api/pcsx/position_details?position_id=${x.id}&domain=${c.slug}&hl=en`)).data?.jobDescription}})));
   if(l.length<10)break}return out},
 async amazon(){const out=[];for(const q of ['intern','graduate','university','2027','software development engineer','associate','trainee'])for(let o=0;o<300;o+=100){
   const j=await req(`https://www.amazon.jobs/en/search.json?base_query=${enc(q)}&normalized_country_code%5B%5D=IND&result_limit=100&offset=${o}&sort=recent`);
   out.push(...j.jobs.map(x=>({id:x.id_icims,title:x.title,location:x.normalized_location+', India',url:'https://www.amazon.jobs'+x.job_path,posted:day(x.posted_date+' UTC'),description:cut([x.description,x.basic_qualifications,x.preferred_qualifications].join('\n'))})));
   if(j.jobs.length<100)break}return out},
 async google(){const out=[];for(const lv of ['INTERN_AND_APPRENTICE','EARLY'])for(let p=1;p<=5;p++){
   const h=await req(`https://www.google.com/about/careers/applications/jobs/results/?location=India&target_level=${lv}&page=${p}`,{text:true});
   const m=[...h.matchAll(/jobs\/results\/(\d{10,})-([a-z0-9-]+)[^"]*"[^>]*aria-label="Learn more about ([^"]+)"/g)];
   out.push(...m.map(x=>({id:x[1],title:strip(x[3]),location:'India',url:`https://www.google.com/about/careers/applications/jobs/results/${x[1]}-${x[2]}`,posted:null,internHint:/\bintern\b/i.test(x[3]),freshHint:false,
    detail:async()=>{const t=strip((await req(`https://www.google.com/about/careers/applications/jobs/results/${x[1]}-${x[2]}`,{text:true})).replace(/<(script|style)[\s\S]*?<\/\1>/g,''));const i=t.search(/Minimum qualifications/i);return i<0?t:t.slice(i,i+9000)}})));
   if(m.length<10)break}
  if(!out.length)throw new Error('page opened but no jobs could be read');return out},
 async ibm(){const j=await req('https://www-api.ibm.com/search/api/v2',{body:{appId:'careers',scopes:['careers2'],query:{bool:{must:[]}},post_filter:{bool:{must:[{term:{field_keyword_05:'India'}},{terms:{field_keyword_18:['Internship','Entry Level']}}]}},size:100,_source:['title','url','description','field_keyword_18','field_keyword_19']}});
  return j.hits.hits.map(({_id,_source:x})=>({id:_id,title:x.title,location:(x.field_keyword_19||'')+', India',url:x.url,posted:null,internHint:x.field_keyword_18==='Internship',freshHint:true,description:cut(x.description)}))},
 async infosys(){const j=await req('https://intapgateway.infosysapps.com/careersci/search/intapjbsrch/getCareerSearchJobs?sourceId=1,21&searchText=ALL');
  return j.filter(x=>/india/i.test(x.country||'')).map(x=>({id:x.referenceCode,title:x.postingTitle.trim(),location:x.location.trim()+', India',url:`https://career.infosys.com/jobdesc?jobReferenceCode=${enc(x.referenceCode)}`,posted:day(x.createdOn),deadline:day(x.expiryDate),minExp:x.minExperienceLevel,freshHint:x.minExperienceLevel===0&&x.maxExperienceLevel<=2,description:cut([x.educationalRequirement,x.postingDescription,x.rolesResponsibilities,x.technicalRequirement,x.additionalResponsibility].join('\n'))}))},
 async successfactors(c){const out=[];let seen=0;for(const q of ['intern','graduate','trainee','fresher','2027'])for(let s=0;s<75;s+=25){
   const h=await req(`https://${c.host}${c.site}?q=${q}&locationsearch=India&startrow=${s}`,{text:true}),rows=h.split('class="data-row"').slice(1);if(/data-row|searchResults|noresults/i.test(h))seen++;
   for(const r of rows){const m=r.match(/href="([^"]+)"[^>]*class="jobTitle-link"[^>]*>([^<]+)|class="jobTitle-link"[^>]*href="([^"]+)"[^>]*>([^<]+)/);if(!m)continue;const href=strip(m[1]||m[3]),url=new URL(href,`https://${c.host}`).href;
    out.push({id:href.match(/\/(\d+)\/?$/)?.[1]||href,title:strip(m[2]||m[4]),location:strip(r.match(/class="jobLocation">([^<]+)/)?.[1]||''),url,posted:day(strip(r.match(/class="jobDate[^"]*">([^<]+)/)?.[1]||'')+' UTC'),
     detail:async()=>{const p=await req(url,{text:true});return p.match(/class="jobdescription"[^>]*>([\s\S]*?)<\/span>\s*<\/div>/)?.[1]||p.match(/class="jobdescription"[^>]*>([\s\S]{0,15000})/)?.[1]||''}})}
   if(rows.length<25)break}
  if(!seen)throw new Error('page opened but no job list found');return out},
 // Workday limits by visitor, so all Workday companies run one after another with pauses.
 async workday(c,cache){const b=`https://${c.slug}.${c.host}.myworkdayjobs.com`,api=`${b}/wday/cxs/${c.slug}/${c.site}`,out=[];const post=async body=>{await sleep(3500);return req(api+'/jobs',{body})};
  let f=cache.facet;
  if(f===undefined){const j=await post({appliedFacets:{},limit:20,offset:0,searchText:''});const w=(a,p)=>{for(const x of a||[]){if(x.facetParameter)w(x.values,x.facetParameter);else if(/^india$/i.test(x.descriptor||'')&&/countr/i.test(p))f??={[p]:[x.id]}}};w(j.facets);cache.facet=f??=null}
  for(const q of ['intern','graduate'])for(let o=0;o<40;o+=20){const j=await post({appliedFacets:f||{},limit:20,offset:o,searchText:f?q:q+' India'});
   out.push(...(j.jobPostings||[]).filter(x=>x.title&&x.externalPath).map(x=>({id:x.bulletFields?.[0]||x.externalPath,title:x.title,location:f?(x.locationsText||'')+', India':/^\d+ locations/i.test(x.locationsText||'')?x.externalPath.split('/')[2]:x.locationsText,url:`${b}/${c.site}${x.externalPath}`,posted:null,
    detail:async o2=>{await sleep(3000);const i=(await req(api+x.externalPath)).jobPostingInfo;o2.posted=day(i.startDate);o2.deadline=day(i.endDate);return i.jobDescription}})));
   if((j.jobPostings||[]).length<20||o+20>=(j.total||1e9))break}return out},
};
// until: stop reading descriptions at this time. The rest are read on the next check.
export async function collect(c,cache={},until=Infinity){
  const raw=uniq((await C[c.source](c,cache)).filter(j=>j.id&&j.title&&/^https:\/\//.test(j.url||'')));
  if(!raw.length)throw new Error('returned no jobs, needs a different source');
  cache.details??={};const keep={};
  const need=raw.filter(j=>j.detail&&inIndia(j.location)&&!titleGate(j.title));
  const one=async j=>{const k=j.id;let v=cache.details[k];if(!v){if(Date.now()>until){j.detailFailed=true;return}try{const d=cut(await j.detail(j));v=cache.details[k]={d,posted:j.posted,deadline:j.deadline}}catch(e){if(e instanceof RateLimited)throw e;j.detailFailed=true;return}}
   keep[k]=v;j.description=v.d;j.posted??=v.posted;j.deadline??=v.deadline};
  if(c.source==='workday'){for(const j of need)await one(j)}else for(let i=0;i<need.length;i+=5)await Promise.all(need.slice(i,i+5).map(one));
  cache.details=keep;
  return raw.map(({detail,...j})=>({...j,company:c.name.replace(/ (Futureforce.*|University|\(campus\))$/,''),group:c.group}));
}
