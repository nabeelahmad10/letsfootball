import {strip,titleGate,inIndia} from './filter.mjs';
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export class RateLimited extends Error{}
const UA={'user-agent':'PlacementDesk/0.1 (personal job tracker)','accept-language':'en'};
async function req(url,{body,form,text,tries=2}={}){
  for(let i=0;;i++){
    let r;try{r=await fetch(url,{method:body||form?'POST':'GET',headers:{...UA,...(body&&{'content-type':'application/json'})},body:form||body&&JSON.stringify(body),signal:AbortSignal.timeout(30000)})}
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
const slug=s=>{try{s=decodeURIComponent(s)}catch{}return s.replace(/-+/g,' ').trim().replace(/\b[a-z]/g,x=>x.toUpperCase())};
// The JobPosting details that company pages publish for search engines.
export function posting(h){for(let i=0;(i=h.indexOf('application/ld+json',i))>=0;){const a=h.indexOf('>',i)+1,b=h.indexOf('</script>',a);i=b<0?h.length:b;try{const j=JSON.parse(h.slice(a,b)),p=(j['@graph']||[j].flat()).find(x=>x?.['@type']==='JobPosting');if(p)return p}catch{}}return null}
const place=p=>[p.jobLocation].flat().filter(Boolean).map(l=>{const a=l.address||{},c=a.addressCountry?.name||a.addressCountry;return[a.addressLocality,/^(in|ind|india)$/i.test(c||'')?'India':c].filter(Boolean).join(', ')}).join('; ');
const readPosting=async(url,j)=>{const p=posting(await req(url,{text:true}));if(!p)throw new Error('no job details on the page');j.title=strip(p.title)||j.title;j.location=place(p)||j.location;j.posted=day(p.datePosted);j.deadline=day(p.validThrough);if(/intern/i.test([p.employmentType].flat().join()))j.internHint=true;return p.description};
// Job pages made by SAP SuccessFactors show the place as a label followed by its value.
const readSF=async(u,j)=>{const h=await req(u,{text:true}),i=h.indexOf('itemprop="description"'),t=strip(h.replace(/<(script|style)[\s\S]*?<\/\1>/g,'')),after=l=>t.match(new RegExp('(?:^|\\n)\\s*'+l+'\\s*:?\\s*\\n?\\s*([A-Z][^\\n]{1,60})'))?.[1]?.trim();
  // The menus also list countries, so the place is read only from the job's own header, just above the Apply button.
  if(j.where){const m=t.match(/\n([A-Z][^\n]{2,40})\nApply now\nJob Description\n[^\n]+\n([^\n]{2,60})/);if(!m)throw new Error('place not found');j.location=(/,/.test(m[2])?m[2]+', ':'')+m[1].trim()}j.posted=day((after('(?:Posting Start Date|Posted Date|Date Posted|Date)')||'')+' UTC');if(i<0)throw new Error('no job details on the page');return h.slice(h.indexOf('>',i)+1,i+15000).split('#body.unify')[0]};
// Reads one JSON object that starts at the first { after the given name.
export function embedded(h,name){const i=h.indexOf('"'+name+'"');if(i<0)return null;let k=h.indexOf('{',i),d=0,s=false,e=k;for(;e<h.length;e++){const c=h[e];if(s){if(c==='\\')e++;else if(c==='"')s=false}else if(c==='"')s=true;else if(c==='{')d++;else if(c==='}'&&!--d)break}return JSON.parse(h.slice(k,e+1))}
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
  for(const q of c.slug==='microsoft.com'?['intern','university graduate']:['2027','intern','university'])for(let s=0;s<30;s+=10){await sleep(3000);
   const j=await req(`https://${c.host}/api/pcsx/search?domain=${c.slug}&query=${enc(q)}&location=India&start=${s}`),l=j.data?.positions||[];
   out.push(...l.map(x=>({id:x.id,title:x.name,location:(l=>l+(!inIndia(l)&&(x.standardizedLocations||[]).some(z=>/\bIN$/.test(z))?', India':''))((x.locations?.length?x.locations:x.standardizedLocations||[]).join('; ')),url:`https://${c.host}${x.positionUrl}`,posted:day(x.postedTs*1000),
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
 // Company sites that publish a sitemap of their open jobs. jobs/ pages carry the full details.
 async sitemap(c){const x=await req(c.map||`https://${c.slug}/sitemap.xml`,{text:true}),out=[];
  if(c.form==='sf'){for(const m of x.matchAll(/<loc>\s*([^<\s]+)/g)){const u=m[1].replace(/&amp;/g,'&'),p=u.match(/\/job\/([^/]+)\/(\d+)\/?$/);if(!p||!ENTRY.test(slug(p[1])))continue;
    const g=p[1].match(/^([A-Za-z]+)-(.+)-([A-Z]{3})(?:-[\w-]*)?$/);if(g&&g[3]!=='IND'&&g[3]!=='DPO')continue;
    out.push({id:p[2],title:slug(g?g[2]:p[1]),location:g?slug(g[1])+', India':'',where:!g,url:u,posted:null,detail:o=>readSF(u,o)})}return out}
  // Cognizant's job pages refuse automatic visits, so only its published list of titles is used. Its India site also lists some jobs abroad.
  if(c.form==='cognizant'){for(const m of x.matchAll(/<loc>\s*(https:\/\/careers\.cognizant\.com\/india-en\/jobs\/(\w+)\/([^<\s/]+)\/?)/g)){const t=slug(m[3]);if(ENTRY.test(t)&&!/trizetto|hybrid|speaker/i.test(t))out.push({id:m[2],title:t,location:'Listed on its India site, country not confirmed',url:m[1],posted:null,detailFailed:true})}return out}
  for(const m of x.matchAll(/<loc>\s*([^<\s]+)/g)){const u=m[1].replace(/&amp;/g,'&').replace(/^http:/,'https:'),p=new URL(u).pathname.split('/').filter(Boolean),i=p.indexOf('job');if(i<0||p.length<i+2)continue;
   const j=c.form==='title-first'?{title:slug(p[i-1]||''),location:'',where:true}:c.form==='expedia'?{title:slug(p[i+1]),location:slug(p[i+2]||'')}:c.form==='msci'?{title:slug(p[i+3]||''),location:slug(p[i+2]||'')}:{title:slug(p[i+2]||''),location:slug(p[i+1])};
   out.push({...j,id:p.at(-1),url:u,posted:null,detail:o=>readPosting(u,o)})}
  return out},
 // Career sites made by Phenom. Reads every India job, two pages at a time. Jobs can shift between pages while we read,
 // so entry-level words are searched separately and a job must be missing for 5 hours before it counts as gone.
 async phenom(c,cache){const seen={},now=Date.now();
  for(const q of ['sortBy=Most%20recent','keywords=intern','keywords=graduate','keywords=trainee','keywords=2027']){let n=1;
   for(let p=0;p<n&&p<50;p+=p?2:1){const o=await Promise.all((p?[p,p+1]:[0]).filter(x=>x<n).map(async x=>embedded(await req(`https://${c.slug}/search-results?qcountry=India&${q}&from=${x*10}`,{text:true}),'eagerLoadRefineSearch')));
    if(!o[0]?.data)throw new Error('page opened but no job list found');if(!p)n=Math.min(Math.ceil(o[0].totalHits/10),q[0]==='s'?50:3);
    for(const x of o.flatMap(y=>y?.data?.jobs||[]))if(/india/i.test(x.country||''))seen[x.jobSeqNo]={id:x.jobId||x.jobSeqNo,title:strip(x.title),location:[...new Set([x.multi_location||x.location].flat())].join('; ')+', India',posted:day(x.postedDate),t:now};
    await sleep(1000)}}
  for(const [k,x] of Object.entries(cache.list||{}))if(!seen[k]&&now-x.t<5*36e5)seen[k]=x;cache.list=seen;
  return Object.entries(seen).map(([k,{t,...x}])=>{const url=`https://${c.slug}/job/${enc(k)}`;return{...x,url,detail:async o=>{const {title,location}=o,d=await readPosting(url,o);Object.assign(o,{title,location});return d}}})},
 // Accenture's own India job search, limited to 0-2 years. Its words "Experience: 0-2 years" do not by themselves mean freshers.
 async accenture(){const out=[];for(const area of ACC)for(let s=0;s<400;s+=50){const f=new FormData();
   for(const [k,v] of Object.entries({startIndex:s,maxResultSize:50,jobKeyword:'',jobCountry:'India',jobLanguage:'en',countrySite:'in-en',sortBy:2,searchType:'vectorSearch',enableQueryBoost:true,minScore:0.6,getFeedbackJudgmentEnabled:true,useCleanEmbedding:true,score:true,totalHits:true,debugQuery:false,jobFilters:JSON.stringify([{fieldName:'yearsOfExperience.keyword',items:['Experience: 0-2 years'],multiSelect:false},{fieldName:'areaOfInterestTitle.keyword',items:[area],multiSelect:false}])}))f.append(k,v);
   const j=await req('https://www.accenture.com/api/accenture/elastic/findjobs',{form:f}),l=j.data||[];
   out.push(...l.map(x=>({id:x.requisitionId,title:x.title,location:[x.location].flat().join('; ')+', India',url:x.jobDetailUrl.replace('{0}','in-en'),posted:day(x.updateDate),description:cut([x.jobDescription,x.qualification].join('\n'))})));
   await sleep(1500);if(l.length<50)break}return out},
 async deutsche(){const out=[];for(let s=1;s<600;s+=100){const q={LanguageCode:'EN',SearchParameters:{FirstItem:s,CountItem:100,MatchedObjectDescriptor:['PositionID','PositionTitle','PositionURI','PositionLocation.CityName','PositionLocation.CountryName','PublicationStartDate','PositionFormattedDescription.Content'],Sort:[{Criterion:'PublicationStartDate',Direction:'DESC'}]},SearchCriteria:[{CriterionName:'PositionLocation.Country',CriterionValue:[81]}]};
   const r=(await req('https://api-deutschebank.beesite.de/search/?data='+enc(JSON.stringify(q)))).SearchResult,l=r.SearchResultItems||[];
   out.push(...l.map(({MatchedObjectId:id,MatchedObjectDescriptor:x})=>({id,title:strip(x.PositionTitle),location:[x.PositionLocation].flat().map(p=>p?.CityName).filter(Boolean).join('; ')+', India',url:`https://careers.db.com/professionals/search-roles/#/professional/job/${enc(id)}`,posted:day(x.PublicationStartDate||x.PublicationChannel?.[0]?.StartDate),description:cut([x.PositionFormattedDescription].flat().map(p=>p?.Content||'').join('\n'))})));
   if(s+100>r.SearchResultCountAll||!l.length)break}return out},
 // Wells Fargo publishes one file with every job, without a place, so the place comes from the text.
 async wells(){const x=await req('https://www.wellsfargojobs.com/en/jobs/xml/?rss=true',{text:true}),out=[];for(let i=0;(i=x.indexOf('<item>',i))>=0;){const e=x.indexOf('</item>',i),t=x.slice(i,e<0?undefined:e);i+=6;const g=n=>{const a=t.indexOf('<'+n+'>');return a<0?'':t.slice(a+n.length+2,t.indexOf('</'+n+'>',a)).replace(/^<!\[CDATA\[|\]\]>$/g,'')};
   const u=strip(g('link'));const d=strip(g('description')),l=[...new Set(d.match(/\b(Hyderabad|Bengaluru|Bangalore|Chennai)\b/g)||[])];
   out.push({id:g('guid')||u,title:strip(g('title')),location:l.length?l.join('; ')+', India':/Wells Fargo India/.test(d)?'India (city not stated)':'',url:u,posted:day(g('pubDate')),description:cut(d)})}return out},
 // Workday counts requests per visitor on each of its servers. The published sitemap lists every job in one request.
 async workday(c,cache){const b=`https://${c.slug}.${c.host}.myworkdayjobs.com`,api=`${b}/wday/cxs/${c.slug}/${c.site}`,out=[];
  try{const x=await req(`${b}/${c.site}/siteMap.xml`,{text:true});for(const m of x.matchAll(/<loc>\s*([^<\s]+)/g)){const p=new URL(m[1]).pathname,i=p.indexOf('/job/');if(i<0)continue;const [l,t]=p.slice(i+5).split('/'),k=(t||'').lastIndexOf('_');if(k<1)continue;
     out.push({id:t.slice(k+1),title:slug(t.slice(0,k)),location:slug(l),url:m[1],posted:null,detail:async o=>{await sleep(3000);const d=(await req(api+p.slice(i))).jobPostingInfo;o.title=d.title||o.title;o.location=[d.location,...(d.additionalLocations||[])].filter(Boolean).join('; ')+(/^india$/i.test(d.country?.descriptor||'')?', India':'');o.posted=day(d.startDate);o.deadline=day(d.endDate);return d.jobDescription}})}
   if(out.length)return out}catch(e){if(e instanceof RateLimited)throw e}
  const post=async body=>{await sleep(3500);return req(api+'/jobs',{body})};
  let f=cache.facet;
  if(f===undefined){const j=await post({appliedFacets:{},limit:20,offset:0,searchText:''});const w=(a,p)=>{for(const x of a||[]){if(x.facetParameter)w(x.values,x.facetParameter);else if(/^india$/i.test(x.descriptor||'')&&/countr/i.test(p))f??={[p]:[x.id]}}};w(j.facets);cache.facet=f??=null}
  for(const q of ['intern','graduate'])for(let o=0;o<40;o+=20){const j=await post({appliedFacets:f||{},limit:20,offset:o,searchText:f?q:q+' India'});
   out.push(...(j.jobPostings||[]).filter(x=>x.title&&x.externalPath).map(x=>({id:x.bulletFields?.[0]||x.externalPath,title:x.title,location:f?(x.locationsText||'')+', India':/^\d+ locations/i.test(x.locationsText||'')?x.externalPath.split('/')[2]:x.locationsText,url:`${b}/${c.site}${x.externalPath}`,posted:null,
    detail:async o2=>{await sleep(3000);const i=(await req(api+x.externalPath)).jobPostingInfo;o2.posted=day(i.startDate);o2.deadline=day(i.endDate);return i.jobDescription}})));
   if((j.jobPostings||[]).length<20||o+20>=(j.total||1e9))break}return out},
};
const ENTRY=/trainee|graduate|fresher|\bintern(ship)?\b|\bcampus\b(?! network)|2027|\bjunior\b|apprentice|\belite\b|\bturbo\b|\bgenc\b|entry level|associate software|project engineer/i;
const ACC=['Artificial Intelligence (AI) & Data Science','Software Engineering','Technology','Technology Platforms','Engineering & Manufacturing'];
const FIRST=/intern|graduate|grad\b|trainee|2027|campus|fresher|junior|early career|\bi\b|\b1\b|associate|analyst/i,CAP={sitemap:40,phenom:40,workday:15};
// until: stop reading descriptions at this time. The rest are read on the next check.
export async function collect(c,cache={},until=Infinity){
  const raw=uniq((await C[c.source](c,cache)).filter(j=>j.id&&j.title&&/^https:\/\//.test(j.url||'')));
  if(!raw.length)throw new Error('returned no jobs, needs a different source');
  cache.details??={};const keep={};
  const need=raw.filter(j=>j.detail&&(j.where||inIndia(j.location))&&!titleGate(j.title)).sort((a,b)=>FIRST.test(b.title)-FIRST.test(a.title));
  let left=CAP[c.source]??1e9,stop=false;
  const one=async j=>{const k=j.id;let v=cache.details[k];if(!v){if(stop||Date.now()>until||left--<=0){j.detailFailed=true;return}try{const d=cut(await j.detail(j));v=cache.details[k]={d,posted:j.posted,deadline:j.deadline,...(c.source in CAP&&{title:j.title,location:j.location,internHint:j.internHint})}}catch(e){if(e instanceof RateLimited){if(c.source in CAP)stop=true;else throw e}j.detailFailed=true;return}}
   keep[k]=v;j.description=v.d;j.posted??=v.posted;j.deadline??=v.deadline;if(v.title){j.title=v.title;j.location=v.location;j.internHint??=v.internHint}};
  if(c.source==='workday'||c.pace){for(const j of need){const n=left;await one(j);if(c.pace&&left<n)await sleep(c.pace)}}else for(let i=0;i<need.length;i+=5)await Promise.all(need.slice(i,i+5).map(one));
  cache.details=keep;
  return raw.map(({detail,where,...j})=>({...j,company:c.name.replace(/ (Futureforce.*|University|\(campus\))$/,''),group:c.group}));
}
