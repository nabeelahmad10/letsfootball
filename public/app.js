import {score} from './match.js';
import {canAlert,isOnline,alertsOn,turnOn,turnOff,seen} from './alerts.js';import {loadFiles,fileFor,fileKeys,saveFile,removeFile} from './files.js';
import {fresh,normalise,profileForm,resumeView,recommend,downloadResume,notes,isReady,TEMPLATES} from './resume.js';
const $=s=>document.querySelector(s),el=(t,p={},...k)=>{const e=document.createElement(t);for(const [a,v] of Object.entries(p))if(v!=null&&v!==false)a==='class'?e.className=v:a.startsWith('on')?e.addEventListener(a.slice(2),v):e.setAttribute(a,v===true?'':v);e.append(...k.filter(x=>x!=null&&x!==false));return e};
const store=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
let data=null,saved=store('saved',{}),applied=store('applied',{}),profile=normalise(store('profile',{}));
// Line icons drawn for this app, all on a 24 px grid.
const PATHS={jobs:'M4 8h16v11H4zM9 8V5h6v3M4 13h16',programs:'M3 9l9-4 9 4-9 4zM7 11v5c3 2 7 2 10 0v-5M21 9v6',tracker:'M5 4h14v16H5zM9 9h6M9 13h6M9 17h3',resume:'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',profile:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-5 4-7 8-7s7 2 8 7',sources:'M4 6h16M4 12h16M4 18h16',save:'M6 4h12v16l-6-4-6 4z',again:'M20 11a8 8 0 10-2 6M20 5v6h-6',done:'M5 13l4 4L19 7'};
const icon=(n,fill)=>{const N='http://www.w3.org/2000/svg',v=document.createElementNS(N,'svg'),p=document.createElementNS(N,'path');v.setAttribute('viewBox','0 0 24 24');v.setAttribute('aria-hidden','true');v.setAttribute('class','ic'+(fill?' full':''));p.setAttribute('d',PATHS[n]);v.append(p);return v};
const tabs={all:['Jobs','jobs'],mass:['Programs','programs'],tracker:['Tracker','tracker'],resume:['Resume','resume'],profile:['Profile','profile'],sources:['Sources','sources']},KINDS={all:'All',internships:'Internships',freshers:'Fresher jobs'};
// Title and one line of help for every page.
const HEAD={mass:['Fresher programs','Company hiring programs such as TCS NQT, Accenture ASE and Capgemini Exceller.'],tracker:['Your tracker','Jobs you saved or applied to. This list stays on this device.'],resume:['Your resume','Pick a template and your details fill in by themselves.'],profile:['Your profile','Fill this once. It makes your resume and compares you with every job. It stays on this device.'],sources:['Sources','Where the jobs come from, and which companies need a look by hand.']};
const tab=()=>{const h=location.hash.slice(1);return tabs[h]||KINDS[h]?h:'all'};
const ago=t=>{if(!t)return'never';const m=Math.round((Date.now()-Date.parse(t))/6e4);return m<1?'just now':m<60?`${m} min ago`:m<1440?`${Math.round(m/60)} h ago`:`${Math.round(m/1440)} d ago`};
const date=d=>new Date(d+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
const link=u=>/^https:\/\//.test(u)?u:'#';
function toggle(m,name,j){if(m[j.id])delete m[j.id];else m[j.id]={...j,at:new Date().toISOString()};try{localStorage.setItem(name,JSON.stringify(m))}catch{}render()}
const place=l=>{const a=[...new Set(l.split(/;\s*/).filter(x=>!/,\s*IN\b/.test(x)||!/;/.test(l)))];return a.length>2?`${a.slice(0,2).join('; ')} and ${a.length-2} more`:a.join('; ')};
const clean=t=>t.replace(/_\s*/g,' ');
const isNew=j=>Date.now()-Date.parse(j.firstSeen)<864e5;
function job(j,gone){const ap=applied[j.id],sv=!!saved[j.id];return el('li',{class:'job','data-id':j.id},
  el('div',{class:'what'},el('p',{class:'co'},j.company,isNew(j)&&el('span',{class:'new'},'New')),el('h3',{},el('a',{href:link(j.url),target:'_blank',rel:'noopener noreferrer'},clean(j.title))),
   el('p',{class:'meta'},[j.type==='internship'?'Internship':'Fresher job',place(j.location)].join(', ')),
   el('p',{class:'meta'},[j.posted&&'Posted '+date(j.posted),j.deadline&&'Apply by '+date(j.deadline)].filter(Boolean).join('. ')),
   gone?el('p',{class:'note'},'No longer listed by the company.'):j.level==='confirmed'?el('p',{class:'yes'},'Confirmed for the 2027 batch'):el('p',{class:'note'},'Check first: '+j.notes.join(', ').toLowerCase().replace(/cse\/it/g,'CSE/IT').replace("master's","Master's")+'.'),
   fit(j)),
  el('div',{class:'acts'},el('button',{class:'btn','aria-label':`Apply for ${j.title} at ${j.company}`,onclick:()=>applyBox(j)},ap?'Apply again':'Apply'),
   el('button',{class:'tool','aria-pressed':String(sv),onclick:()=>toggle(saved,'saved',j)},icon('save',sv),sv?'Saved':'Save'),el('button',{class:'tool','aria-pressed':String(!!ap),onclick:()=>toggle(applied,'applied',j)},icon('done'),ap?'Applied':'Mark applied'),
   el('p',{class:'meta send'},ap?.resume?'Sent: ':'Resume: ',TEMPLATES[ap?.resume||recommend(j,profile).key]?.name||'')))}
// Which file Apply will send: one saved in this browser, or one the app on the computer makes.
function resumeFor(j){const rec=recommend(j,profile),have=fileKeys();if(fresh(rec.key,profile))return{...rec,rec:rec.key,saved:true};if(!isOnline()&&isReady(profile))return{...rec,rec:rec.key};
  if(isOnline()&&isReady(profile)){const k=rec.key==='harvard'?['jake','algo'].find(k=>fresh(k,profile))||'jake':rec.key;return{...rec,key:k,rec:rec.key,saved:fresh(k,profile),make:!fresh(k,profile),...(k!==rec.key&&{why:`Harvard suits this job best, but it is made only in the app on your computer. ${TEMPLATES[k].name} is a safe choice here.`})}}
  if(have.length)return{key:have[0],rec:rec.key,saved:true,why:`${TEMPLATES[rec.key].name} suits this job best, but it is not saved here, so you are sending ${TEMPLATES[have[0]].name}.`};return{...rec,rec:rec.key,none:true}}
const give=k=>{const f=fileFor(k),a=el('a',{href:f.url,download:f.name});document.body.append(a);a.click();a.remove();return f.name};
async function send(key,say){if(fileFor(key)&&(fresh(key,profile)||!isReady(profile))){say.textContent='Downloaded '+give(key)+'. Upload it on the company page.';return}
  say.textContent='Making your resume...';try{say.textContent='Downloaded. '+notes(await downloadResume(el,profile,key,s=>say.textContent=s),key)}catch(e){say.textContent=e.message}}
// Apply downloads the resume and opens the company page in one tap. This box stays behind for the next steps.
function applyBox(j){
  const r=resumeFor(j),m=score(j,profile),say=el('p',{class:'say',role:'status'}),why=el('p',{class:'sub'},r.why);let key=r.key;
  // A resume that is not made yet is made first, because phones pause a page you leave.
  if(r.make)send(key,say);else if(!r.none){send(key,say);window.open(link(j.url),'_blank','noopener,noreferrer')}
  const choices=Object.keys(TEMPLATES).filter(k=>fresh(k,profile)||isReady(profile)&&(!isOnline()||k!=='harvard'));
  const sel=el('select',{id:'ap-t',onchange:e=>{key=e.target.value;why.textContent=key===r.rec?recommend(j,profile).why:'Watch out: '+TEMPLATES[key].care}},...choices.map(k=>el('option',{value:k,selected:k===key},TEMPLATES[k].name+(k===r.rec?' (recommended)':''))));
  const page=t=>el('a',{class:'btn'+(r.none||r.make?'':' quiet'),href:link(j.url),target:'_blank',rel:'noopener noreferrer'},t);
  const d=el('dialog',{class:'apply','aria-labelledby':'ap-h',onclose:()=>d.remove(),onclick:e=>e.target===d&&d.close()},el('div',{},
   el('h2',{id:'ap-h'},'Apply to '+j.company),el('p',{class:'sub'},j.title.replace(/_\s*/g,' ')),
   j.level!=='confirmed'&&el('p',{class:'warnline'},'Check first: '+j.notes.join('. ')+'.'),
   r.none?el('div',{},el('b',{},'No resume saved here yet'),el('p',{class:'sub'},'Fill your details once. The app then makes your resume and Apply downloads it.'),el('p',{},el('a',{href:'#profile',onclick:()=>d.close()},'Add your details')),page('Open company page'))
    :el('div',{},say,why,m?.miss.length>0&&el('p',{class:'sub'},'The listing also asks for '+m.miss.slice(0,6).join(', ')+'. Add these to your profile only if you know them.'),
     choices.length>1&&el('div',{class:'swap'},el('label',{class:'field',for:'ap-t'},el('span',{},'Send a different resume'),sel),el('button',{class:'btn quiet',onclick:()=>send(key,say)},'Download')),page(r.make?'Open company page':'Open company page again')),
   el('div',{class:'done'},el('b',{},'Finished applying?'),el('p',{class:'sub'},'Your tracker will remember which resume you sent.'),el('div',{class:'two'},el('button',{class:'btn',onclick:()=>{delete applied[j.id];toggle(applied,'applied',{...j,...(!r.none&&{resume:key})});d.close()}},applied[j.id]?'Update my tracker':'Mark as applied'),el('button',{class:'btn quiet close',onclick:()=>d.close()},'Close')))));
  document.body.append(d);d.showModal()}
// Resume files saved in this browser.
function filesBox(){const say=el('p',{class:'sub',role:'status'});
  return el('div',{class:'files'},el('h2',{},isOnline()?'Files Apply can send':'Files for one-tap Apply'),el('p',{class:'sub'},isOnline()?'Resumes you make above are kept here. You can also add your own file. They stay on this device.':'The app makes these for you, so this is optional. Add a file here if you want Apply to send your own version.'),
   el('ul',{class:'closed'},...Object.entries(TEMPLATES).map(([k,t])=>el('li',{},el('b',{},t.name),el('span',{class:'meta'},fileFor(k)?.name||'Not added'),el('label',{class:'btn quiet pickfile'},fileFor(k)?'Replace':'Add file',el('input',{type:'file',class:'vh',accept:'.pdf,.docx',onchange:async e=>{const f=e.target.files[0];if(!f)return;try{await saveFile(k,f);showResume()}catch(x){say.textContent=x.message}}})),fileFor(k)&&el('button',{class:'btn quiet',onclick:async()=>{await removeFile(k);showResume()}},'Remove')))),say)}
// Alerts switch, shown on the first page of the online copy.
let alertBox=null;
async function alerts(){if(!isOnline())return;const say=el('p',{class:'sub',role:'status'}),on=await alertsOn().catch(()=>false);
  const act=async(b,f,t)=>{b.disabled=true;say.textContent='One moment...';try{await f();await alerts();render();}catch(e){say.textContent=e.message;b.disabled=false}};
  const old=alertBox;alertBox=el('div',{class:'alertbox'+(on?' on':'')},!canAlert()?el('p',{},el('b',{},'Want alerts for new jobs? '),'Add this app to your home screen first. On iPhone: Share, then "Add to Home Screen". Then open it from there.')
   :on?el('p',{},el('b',{},'Job alerts are on. '),'You will hear about new jobs even when this app is closed. ',el('button',{class:'linky',onclick:e=>act(e.target,turnOff)},'Turn off')):el('div',{},el('p',{},el('b',{},'Get an alert when a new job comes'),el('span',{class:'more'},'It works even when this app is closed.')),el('button',{class:'btn',onclick:e=>act(e.target,turnOn)},'Turn on alerts')),say);if(old?.isConnected)old.replaceWith(alertBox)}
function fit(j){const s=score(j,profile);if(!s)return el('p',{class:'fit'},el('a',{href:'#profile'},'Add your skills'),' to see your match.');
  if(s.pct==null)return el('p',{class:'fit'},s.why[0]);
  return el('details',{class:'fit'},el('summary',{},el('b',{},s.pct+'% skill match'),el('span',{class:'chance '+s.chance.toLowerCase()},'Reply chance: '+s.chance)),el('p',{},s.why.join('; ')+'.'),s.have.length>0&&el('p',{},el('b',{},'You have: '),s.have.join(', ')),s.miss.length>0&&el('p',{},el('b',{},'Missing: '),s.miss.join(', ')),el('p',{class:'meta'},'The reply chance is our estimate. Companies do not publish real reply rates.'))}
const keep=p=>{profile=p;try{localStorage.setItem('profile',JSON.stringify(p));return true}catch{return false}};

function showProfile(){const y=scrollY;$('#view').replaceChildren(...(alertBox?[alertBox]:[]),profileForm(el,()=>profile,keep,()=>{showProfile();scrollTo(0,y)}))}
let wantResume=false;addEventListener('submit',e=>{if(e.target.matches('.profile'))wantResume=true},true);
function showResume(){const y=scrollY,x=resumeView(el,profile,k=>{keep({...profile,template:k});showResume();scrollTo(0,y);$('.temp[aria-pressed=true]').focus({preventScroll:true})},{start:wantResume,done:()=>$('.files')?.replaceWith(filesBox())});wantResume=false;$('#view').replaceChildren(...x,filesBox())}
const section=(h,s,l,f)=>l.length?[el('h2',{},`${h} (${l.length})`),s&&el('p',{class:'sub'},s),el('ul',{class:'list'},...l.map(j=>job(j,f?.(j))))]:[];
const empty=t=>el('div',{class:'empty'},el('p',{},t));
function pick(l){const q=$('#q').value.trim().toLowerCase().split(/\s+/).filter(Boolean),g=$('#group').value;return l.filter(j=>(!g||j.group===g)&&(!$('#confirmed').checked||j.level==='confirmed')&&q.every(w=>(j.company+' '+j.title+' '+j.location).toLowerCase().includes(w))).sort((a,b)=>$('#sort').value==='match'?(score(b,profile)?.pct??-1)-(score(a,profile)?.pct??-1):$('#sort').value==='company'?a.company.localeCompare(b.company):(b.posted||b.firstSeen).localeCompare(a.posted||a.firstSeen))}
const split=l=>[...section('Confirmed for 2027','The listing itself matches your batch and, for internships, your dates.',l.filter(j=>j.level==='confirmed')),...section('Check eligibility','These look right, but the company left something out. Read the listing first.',l.filter(j=>j.level!=='confirmed'))];
const gone=()=>{const l=Object.values(data.closed||{}).sort((a,b)=>b.closedAt.localeCompare(a.closedAt));return l.length?[el('h2',{},`Recently closed (${l.length})`),el('p',{class:'sub'},'These were open earlier. The company has since removed them.'),el('ul',{class:'closed'},...l.slice(0,50).map(j=>el('li',{},el('b',{},j.company),' '+j.title.replace(/_\s*/g,' '),el('span',{class:'meta'},`Seen ${ago(j.firstSeen)}, closed ${ago(j.closedAt)}`))))]:[]};
const S={'not-announced':'Not announced','unclear':'Reports conflict','unknown':'Not confirmed','open':'Open','closed':'Closed','college':'Through your college'};
const W={open:['good','Page mentions 2027'],closed:['warn','Page says closed'],other:['warn','Page is for other batches'],college:['warn','Page says apply through college'],none:['','Page names no batch']};
// What the official page itself said at the last automatic check.
function watched(x){const h=x.watch&&data.health.find(h=>h.key==='watch:'+x.watch);if(!h)return null;if(!h.page)return el('p',{class:'meta'},h.lastTry?'The official page could not be read. Open it by hand.':'The official page is waiting for its first check.');
  const [c,t]=W[h.page.state];return el('div',{class:'watch'},el('p',{class:'state '+c},t+(h.page.changedAt&&Date.now()-Date.parse(h.page.changedAt)<7*864e5?', changed '+ago(h.page.changedAt):'')),h.page.line&&el('p',{class:'quote'},'"'+h.page.line+'"'),el('p',{class:'meta'},'Official page checked '+ago(h.lastOk)+(h.ok?'':', and it did not open since')))}
function mass(){const d=data.drives,l=pick(data.jobs.filter(j=>j.group==='mass'));return[el('p',{class:'sub'},`Official pages are read by themselves every hour. The written notes were checked by hand on ${date(d.checkedOn)}.`),el('ul',{class:'list'},...d.drives.map(x=>el('li',{class:'job'},el('div',{class:'what'},el('p',{class:'co'},x.company),el('h3',{},x.program),watched(x)||el('p',{class:'state'+(x.status==='open'?' good':'')},S[x.status]),el('p',{class:'body'},x.note)),el('div',{class:'acts'},el('a',{class:'btn',href:link(x.official),target:'_blank',rel:'noopener noreferrer'},'Official page'),x.source&&el('a',{class:'tool',href:link(x.source),target:'_blank',rel:'noopener noreferrer'},'Where we read this'))))),...section('Open listings from these companies','',l)]}
// Opens LinkedIn's own job search. f_JT=I means internships, f_E=1,2 means internship and entry level, f_TPR is the last 7 days.
const li=(words,more='')=>'https://www.linkedin.com/jobs/search/?keywords='+encodeURIComponent(words)+'&location=India'+more+'&f_TPR=r604800';
const out=(href,text)=>el('a',{href,target:'_blank',rel:'noopener noreferrer'},text);
const feeds=()=>data.health.filter(h=>h.source!=='watch');
function sources(){const h=[...feeds()].sort((a,b)=>(a.ok===true)-(b.ok===true)||a.name.localeCompare(b.name)),sk=Object.entries(data.skipped).flatMap(([c,l])=>l.map(x=>({c,...x}))).filter(x=>x.reason!=='not CSE/IT');
  const table=(heads,rows)=>el('div',{class:'scroll'},el('table',{},el('thead',{},el('tr',{},...heads.map(t=>el('th',{},t)))),el('tbody',{},...rows)));
  return[el('h2',{},'Search on LinkedIn'),el('p',{class:'sub'},'These open LinkedIn with the search filled in. Turn on "Set alert" there and LinkedIn will tell you about new jobs.'),el('p',{class:'links'},out(li('software intern 2027','&f_JT=I'),'Software internships'),out(li('software engineer 2027 batch','&f_E=1%2C2'),'2027 batch fresher jobs'),out(li('data analyst intern','&f_JT=I'),'Data internships'),out(li('off campus drive 2027','&f_E=1%2C2'),'Off-campus drives')),el('h2',{},'Company feeds'),el('p',{class:'sub'},'Problems are listed first. Use the LinkedIn link for those companies until their feed works.'),table(['Company','Status','Last checked','India jobs','Matches'],h.map(x=>el('tr',{},el('td',{class:'who'},x.name),el('td',{class:x.ok?'ok':'bad'},x.ok?'Working':(x.error||'Waiting')+' ',!x.ok&&out(li(x.name.replace(/ (\(campus\)|Futureforce.*)$/,'')+' intern OR graduate','&f_E=1%2C2'),'LinkedIn')),el('td',{class:'when'},ago(x.lastTry||x.lastOk)),el('td',{class:'n','data-l':'India jobs'},String(x.india??'-')),el('td',{class:'n','data-l':'Matches'},String(x.match??'-'))))),
  el('h2',{},'Entry-level roles left out'),el('p',{class:'sub'},'The filter rejected these. Check here if something you expected is missing.'),table(['Company','Role','Why'],sk.map(x=>el('tr',{},el('td',{},x.c),el('td',{},el('a',{href:link(x.url),target:'_blank',rel:'noopener noreferrer'},x.title)),el('td',{},x.reason))))]}
const nav=Object.entries(tabs).map(([k,[t,i]])=>el('a',{href:'#'+k,'data-k':k},icon(i),el('span',{},t)));$('#nav').append(...nav);
const kinds=Object.entries(KINDS).map(([k,t])=>el('a',{href:'#'+k,'data-k':k},el('b',{}),el('span',{},t)));$('#kinds').append(...kinds);
function render(only){const t=tab(),jobsPage=!!KINDS[t],here=(a,k)=>k?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');for(const a of nav)here(a,a.dataset.k===(jobsPage?'all':t));for(const a of kinds)here(a,a.dataset.k===t);
  document.body.dataset.tab=t;$('#kinds').hidden=!jobsPage;$('.live').hidden=!jobsPage&&t!=='mass'&&t!=='sources';$('#filters').hidden=!jobsPage&&t!=='mass';$('#lead').textContent=HEAD[t]?.[0]||(data?`${data.jobs.length} open roles for 2027`:'Jobs for the 2027 batch');$('#about').textContent=HEAD[t]?.[1]||'CSE and IT in India. January to May 2027 internships and fresher jobs.';
  if(!data)return;const n={all:data.jobs.length,internships:data.jobs.filter(j=>j.type==='internship').length};n.freshers=n.all-n.internships;for(const a of kinds)a.firstChild.textContent=n[a.dataset.k];
  const good=feeds().filter(h=>h.ok).length,last=data.health.map(h=>h.lastOk||'').sort().at(-1);$('#status').textContent=data.offline?'You are offline. This is the last saved list.':say||`Checked ${ago(last)}, ${good} of ${feeds().length} sites`;if(only===true)return;
  const v=$('#view');if(t==='profile'){if(!v.querySelector('.profile'))showProfile();return}if(t==='resume'){if(!v.querySelector('.files'))showResume();return}let k;const open=new Set([...v.querySelectorAll('details[open]')].map(d=>d.closest('li')?.dataset.id));if(t==='mass')k=mass();else if(t==='sources')k=sources();else if(t==='tracker'){const live=new Set(data.jobs.map(j=>j.id)),gone=j=>!live.has(j.id);k=[...section('Applied','',Object.values(applied),gone),...section('Saved','',Object.values(saved).filter(j=>!applied[j.id]),gone)];if(!k.length)k=[empty('Nothing here yet. Save a job or mark it applied and it will appear here. This list stays on this device.')]}
  else{k=split(pick(data.jobs.filter(j=>t==='all'||(t==='internships')===(j.type==='internship'))));if(!k.length)k=[empty('No jobs match these filters right now. Clear a filter, or check the Sources page to see which feeds are working.')];if(t==='all'){k.push(...gone());if(alertBox&&!alertBox.classList.contains('on'))k.unshift(alertBox)}}
  const at=v.contains(document.activeElement)&&document.activeElement,row=at&&at.closest('li')?.dataset.id,nth=row&&[...at.closest('li').querySelectorAll('a,button,summary')].indexOf(at);v.replaceChildren(...k.filter(Boolean));if(row)[...v.querySelectorAll('li')].find(l=>l.dataset.id===row)?.querySelectorAll('a,button,summary')[nth]?.focus({preventScroll:true});for(const d of v.querySelectorAll('details'))d.open=open.has(d.closest('li').dataset.id)}
const online=$('meta[name=pd-online]')?.content;
async function refresh(){try{const r=await fetch(online||'api/data',{cache:'no-store'});if(!r.ok)throw 0;data=await r.json();data.offline=r.headers.has('x-offline');render();if(!data.offline)seen(data).catch(()=>{})}catch{$('#status').textContent='Could not load jobs. Check your internet, then reload.'}}
for(const i of ['q','group','sort','confirmed'])$('#'+i).addEventListener('input',render);
addEventListener('hashchange',()=>{render();scrollTo(0,0)});// A refresh asks the checker to visit the companies that are due, then shows results as they arrive.
let asking=false,say='';
async function again(){if(asking)return;asking=true;const b=$('#again');b.disabled=true;b.classList.add('spin');say='Asking for a fresh check';render(true);
  try{const r=await fetch(online?online.replace(/jobs$/,'refresh'):'api/refresh',{method:'POST'}),n=r.ok?(await r.json()).checking:0;say=n?`Checking ${n} ${n===1?'company':'companies'} now`:'Nothing is due for a check yet';render(true);
    for(const s of n?[7,10,15]:[2]){await new Promise(r=>setTimeout(r,s*1000));await refresh()}}catch{say='Could not start a check. Check your internet.';render(true);await new Promise(r=>setTimeout(r,3000))}
  say='';asking=false;b.disabled=false;b.classList.remove('spin');render(true)}
let left=0;document.addEventListener('visibilitychange',()=>{if(document.hidden)left=Date.now();else if(left&&Date.now()-left>3e5)refresh().then(()=>data&&!data.offline&&again())});
$('#again').append(icon('again'),el('span',{},'Refresh'));$('#again').addEventListener('click',again);
loadFiles().then(async()=>{await alerts();render();await refresh();if(data&&!data.offline)again()});setInterval(()=>document.hidden||refresh(),online?3e5:6e4);
let ask;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('#install').hidden=false});$('#install').addEventListener('click',()=>{ask?.prompt();$('#install').hidden=true});
navigator.serviceWorker?.register('sw.js');
