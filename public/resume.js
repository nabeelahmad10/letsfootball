// Profile form, resume templates and PDF output. Everything stays in this browser.
import {SKILLS,findSkills} from './match.js';import {icon} from './icons.js';import {fileFor,saveFile} from './files.js';
export const online=()=>!!document.querySelector('meta[name=pd-online]');
// A short mark of the details a resume was made from, so an old one is noticed after an edit.
export const stamp=p=>{let h=5381;for(const c of JSON.stringify({...p,template:0}))h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)};
// A saved file is usable if you added it yourself, or if it was made from your present details.
export const fresh=(k,p)=>{const f=fileFor(k);return !!f&&(!f.made||f.made===stamp(p))};
export const TEMPLATES={
 jake:{name:'Jake Ryan',by:'"Jake\'s Resume" by Jake Gutierrez, MIT licence',tag:'Best first choice',best:'Software jobs, internships and online applications',good:'Single column and plain, so application systems read it easily. Very widely used for software roles.',care:'Looks the same as many other resumes, so your projects must stand out.',ats:'Low risk'},
 algo:{name:'AlgoUniversity',by:'"AlgoUniversity Student Resume Template" by Naman Jain, CC BY 4.0',tag:'Strong for coders',best:'Students with coding ranks, contests and strong projects',good:'Single column, with CGPA up front and a full section for contests and achievements.',care:'Looks empty if you have no achievements to add.',ats:'Low risk'},
 harvard:{name:'Harvard',by:'"Bullet Point Resume Template" by Harvard College',tag:'Best for banks',best:'Banks, consulting and analyst roles',good:'Formal, classic and single column. Education comes first, which suits a final-year student.',care:'Technical skills sit at the bottom, so it is weaker for pure coding roles.',ats:'Low risk'},
 awesome:{name:'Awesome CV',by:'"Awesome-CV" by Claud D. Park (posquit0), LPPL 1.3c',tag:'Most stylish',best:'Startups, and sending directly to a person',good:'Modern look with colour, and still a single column.',care:'Uses more space, so it can spill onto a second page.',ats:'Low to medium risk'},
 deedy:{name:'Deedy',by:'"Deedy-Resume" by Debarghya Das, Apache 2.0',tag:'Fits the most',best:'A lot of content on one page, sent directly to a person',good:'Two columns pack skills and education beside your work.',care:'Some application systems mix up two columns. Avoid it for online portals.',ats:'Higher risk'}};
export const LISTS={experience:{title:'Internships and work',one:'internship or job',f:[['role','Role','Software Intern'],['org','Company',''],['place','City or remote',''],['dates','Dates','May 2026 - Jul 2026']]},projects:{title:'Projects',one:'project',f:[['name','Project name',''],['tech','Technology used','React, Node.js'],['link','Link',''],['dates','Dates','']]}};
const lines=t=>String(t||'').split('\n').map(s=>s.replace(/^\s*[-•*]\s+/,'').trim()).filter(Boolean);
const has=o=>Object.values(o||{}).some(v=>String(v||'').trim());
export function normalise(p){p={skills:[],experience:[],...p};if(typeof p.projects==='string')p.projects=p.projects.trim()?[{name:'My project',bullets:p.projects}]:[];p.projects??=[];p.template=TEMPLATES[p.template]?p.template:'jake';return p}
export const safeUrl=u=>{u=String(u||'').trim();if(!u)return null;if(!/^https?:\/\//i.test(u))u='https://'+u;try{const x=new URL(u);return x.hostname.includes('.')?x.href:null}catch{return null}};
export function tips(p){const t=[],b=[...p.experience,...p.projects].flatMap(x=>lines(x.bullets));
  if(!p.email)t.push('Add your email.');if(!p.phone)t.push('Add your phone number.');if(!p.college)t.push('Add your college.');if(!p.github&&!p.linkedin)t.push('Add your GitHub or LinkedIn.');
  if(p.projects.filter(has).length<2)t.push('Add at least 2 projects. As a fresher, they matter most.');
  if(p.projects.some(x=>has(x)&&!lines(x.bullets).length)||p.experience.some(x=>has(x)&&!lines(x.bullets).length))t.push('Every project and internship needs 2 to 4 points on what you did.');
  if(b.length&&!b.some(x=>/\d/.test(x)))t.push('Add real numbers where you have them, such as users, speed or accuracy. Do not invent them.');
  if(b.some(x=>/^(i |my |we )/i.test(x)))t.push('Start points with an action, such as "Built" or "Improved", not "I".');
  if(b.some(x=>x.length>220))t.push('Some points are long. Keep each one to 2 lines.');
  if(p.skills.length<4)t.push('Tick at least 4 skills.');return t}
// Which resume to send for a job. Deedy and Awesome CV are never suggested here, because these are all online portals.
export function recommend(j,p){
  const t=(j.title||'').replace(/_/g,' ').replace(/\bEngr\b/gi,'Engineer'),mgmt=/management train|graduate management/i.test(t),plain=!/analyst|consult|manage|business|strategy|operations/i.test(t);
  // A vague title such as "Intern" counts as coding when the listing itself asks for several technical skills.
  const code=!mgmt&&(plain&&(j.skills||[]).length>=3||/software|developer|\bsde\b|\bswe\b|engineer|devops|full[- ]?stack|back[- ]?end|front[- ]?end/i.test(t)),quant=/quant|trading|algorithm/i.test(t);
  const wins=lines(p?.achievements).length>0||!!p?.coding;
  if(!code&&!quant&&/analyst|consult|product manage|business|management|strategy|operations/i.test(t))return{key:'harvard',why:'This is an analyst, consulting or business style role, where a formal resume fits best.'};
  if(!code&&!quant&&j.group==='finance')return{key:'harvard',why:'This is a finance company and the role is not clearly a coding one, so the formal format is safer.'};
  if((code||quant)&&wins)return{key:'algo',why:'This is a coding role and you have contests or coding profiles to show. This template gives them their own section.'};
  return{key:'jake',why:code?'This is a coding role on an online portal. This plain single column format is the safest choice.':'This plain single column format is the safest choice for an online portal.'}}
// Asks the app's own server to fill the original template. The last few results are kept until the page closes.
const made=new Map();
export function makeResume(p,key,step){const id=key+JSON.stringify({...p,template:0}),old=made.get(id);if(old)return old;
  const w=(async()=>{let r;const file=(p.name.trim().replace(/[^\p{L}\p{N}]+/gu,'_')||'My')+'_Resume';
    if(online()){if(key==='harvard')throw new Error('Harvard is a Word file, made only in the app on your computer.');const {makePdf}=await import('./maker.js'),m=await makePdf(key,p,step),long=key==='deedy'&&m.pages>1;
      if(!long)await saveFile(key,new File([m.blob],file+'.pdf',{type:'application/pdf'}),stamp(p),m.pages);return{url:URL.createObjectURL(m.blob),pages:m.pages,word:false,lost:m.lost,tooLong:long,name:file+'.pdf'}}
    try{r=await fetch('api/resume',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key,profile:p})})}catch{throw new Error('The app is not running, so the resume cannot be made. Start it and try again.')}
    if(!r.ok)throw new Error((await r.json().catch(()=>({}))).error||'This resume could not be made.');
    const pages=+r.headers.get('x-pages'),word=key==='harvard';return{url:URL.createObjectURL(await r.blob()),pages,word,lost:decodeURIComponent(r.headers.get('x-lost')||''),tooLong:key==='deedy'&&pages>1,name:file+(word?'.docx':'.pdf')}})();
  made.set(id,w);w.catch(()=>made.delete(id));if(made.size>8){const [k,v]=made.entries().next().value;made.delete(k);v.then(x=>setTimeout(()=>URL.revokeObjectURL(x.url),6e4),()=>{})}return w}
export function notes(r,key){return[r.tooLong?'Too long for Deedy, which holds only 1 page. Shorten it or use Jake Ryan.':r.word?'Word file. Open it in Word or Google Docs, check it is 1 page, then save it as PDF.':r.pages>1?`This takes ${r.pages} pages. Freshers should aim for 1, so shorten it${key==='deedy'?'':' or try the Deedy template'}.`:'Fits on 1 page.',r.lost&&`These characters cannot be printed and were left out: ${r.lost}`].filter(Boolean).join(' ')}
export async function downloadResume(el,p,key,step){const r=await makeResume(p,key,step);if(r.tooLong)throw new Error(notes(r,key));const a=el('a',{href:r.url,download:r.name});document.body.append(a);a.click();a.remove();return r}
export const isReady=p=>!!(p.name&&p.email);
const SAMPLE={name:'Your Name',phone:'+91 00000 00000',email:'you@example.com',linkedin:'linkedin.com/in/you',github:'github.com/you',college:'Your College',collegePlace:'City, India',degree:'B.Tech in Computer Science',years:'2023 - 2027',cgpa:8,skills:['C++','Java','Python','React','Node.js','SQL','AWS','Docker','Git','Data structures and algorithms','OOP','DBMS'],experience:[{role:'Software Intern',org:'Company Name',place:'Bengaluru',dates:'May 2026 - Jul 2026',bullets:'What you built and the tools you used\nThe result it had, with a real number'}],projects:[{name:'Project One',tech:'React, Node.js',dates:'2026',bullets:'What it does and who uses it\nThe hardest problem you solved'},{name:'Project Two',tech:'Python, SQL',dates:'2025',bullets:'What it does\nWhat you improved'}],achievements:'A contest rank or coding rating\nA scholarship or award'};
export function profileForm(el,get,save,rerender){
  const p=get(),inp=(k,l,o={})=>el('label',{class:'field'},el('span',{},l),el('input',{'data-k':k,value:p[k]??'',...o})),area=(attrs,l,v)=>{const t=el('textarea',{rows:3,...attrs});t.value=v||'';return el('label',{class:'field'},el('span',{},l),t)};
  const msg=el('p',{class:'sub',role:'status'},'Saves by itself on this device.');
  const collect=()=>{const n={...get()};for(const i of form.querySelectorAll('[data-k]'))n[i.dataset.k]=i.value.trim();const c=parseFloat(n.cgpa);n.cgpa=c>0&&c<=10?c:null;n.skills=[...form.querySelectorAll('.chip input:checked')].map(x=>x.value);
    for(const l in LISTS)n[l]=[...form.querySelectorAll(`[data-list=${l}]`)].map(e=>Object.fromEntries([...e.querySelectorAll('[data-f]')].map(i=>[i.dataset.f,i.value.trim()])));return n};
  const bar=el('meter',{min:0,max:9,'aria-hidden':'true'}),left=el('p',{class:'meta'}),count=()=>{const n=get(),l=[['name',n.name],['email',n.email],['phone',n.phone],['college',n.college],['degree',n.degree],['years',n.years],['GitHub or LinkedIn',n.github||n.linkedin],['4 skills',n.skills.length>3],['2 projects',n.projects.filter(has).length>1]],no=l.filter(x=>!x[1]).map(x=>x[0]);bar.value=9-no.length;left.textContent=no.length?`${9-no.length} of 9 done. Still to add: ${no.join(', ')}.`:'All the important parts are filled.'};
  const panel=(i,h,t,...k)=>el('section',{class:'panel'},el('div',{class:'phead'},el('span',{class:'tile t0'},icon(i)),el('div',{},el('h2',{},h),t&&el('p',{class:'sub'},t))),el('div',{class:'pbody'},...k));
  const store=()=>{msg.textContent=save(collect())?'Saved on this device.':'Could not save. This browser is blocking storage.';count()};
  const change=f=>{const n=collect();f(n);save(n);rerender()};
  const list=k=>{const L=LISTS[k];return[...(p[k]||[]).map((x,i)=>el('div',{class:'entry','data-list':k,role:'group','aria-label':`${L.title} ${i+1}`},el('div',{class:'ehead'},el('b',{},(k==='projects'?'Project ':'Role ')+(i+1)),el('button',{type:'button',class:'btn quiet small',onclick:()=>change(n=>n[k].splice(i,1))},icon('bin'),'Remove')),el('div',{class:'fields'},...L.f.map(([f,l,h])=>el('label',{class:'field'},el('span',{},l),el('input',{'data-f':f,value:x[f]??'',placeholder:h})))),area({'data-f':'bullets',rows:4,placeholder:'Built ...\nImproved ...'},'What you did, one point per line. Put **stars** around words to make them bold.',x.bullets))),
    el('button',{type:'button',class:'btn quiet',onclick:()=>change(n=>n[k].push({}))},icon('plus'),`Add ${L.one}`)]};
  const paste=el('textarea',{id:'resume',rows:4,placeholder:'Paste old resume text here','aria-label':'Old resume text'}),chip=n=>el('label',{class:'chip'},el('input',{type:'checkbox',value:n,checked:p.skills.includes(n)}),el('span',{},n)),found=el('p',{class:'sub',role:'status'});
  const form=el('form',{class:'profile',oninput:store,onsubmit:e=>{e.preventDefault();store();location.hash='resume'}},
   el('div',{class:'progress panel'},el('b',{},'Your profile'),bar,left),
   panel('profile','About you','Shown at the top of your resume.',el('div',{class:'fields'},inp('name','Full name',{autocomplete:'name'}),inp('email','Email',{type:'email',autocomplete:'email'}),inp('phone','Phone',{type:'tel',autocomplete:'tel'}),inp('city','City'),inp('linkedin','LinkedIn link'),inp('github','GitHub link'),inp('coding','LeetCode or Codeforces link'),inp('site','Portfolio link'))),
   panel('school','Education','Companies check this for eligibility.',el('div',{class:'fields'},inp('college','College'),inp('collegePlace','College city',{placeholder:'Bengaluru, India'}),inp('degree','Degree and branch',{placeholder:'B.Tech in Computer Science'}),inp('years','Years',{placeholder:'2023 - 2027'}),inp('cgpa','CGPA (out of 10)',{type:'number',step:'0.01',min:'0',max:'10'}),inp('school','School'),inp('class12','Class 12 score',{placeholder:'92%'}),inp('class10','Class 10 score',{placeholder:'95%'}))),
   panel('code','Skills','Tick only what you can answer questions on. Every job is compared with these.',...Object.entries(SKILLS).map(([g,l])=>el('fieldset',{},el('legend',{},g),...l.map(chip))),el('div',{class:'fields'},inp('other','Other skills, separated by commas')),
   el('details',{class:'paste'},el('summary',{},'Tick skills from an old resume'),paste,el('button',{type:'button',class:'btn quiet',onclick:()=>{const f=findSkills(paste.value);for(const i of form.querySelectorAll('.chip input'))if(f.includes(i.value))i.checked=true;found.textContent=f.length?`Found ${f.length} skills: ${f.join(', ')}. Untick any that are wrong.`:'No known skills found in that text.';store()}},'Find my skills'),found)),
   panel('jobs',LISTS.experience.title,'Leave this empty if you have none.',...list('experience')),panel('folder',LISTS.projects.title,'As a fresher, these matter most. Add at least 2.',...list('projects')),
   panel('cup','Achievements','Contests, ranks, awards or positions.',area({'data-k':'achievements',rows:4,placeholder:'Solved 300+ problems on LeetCode'},'One per line',p.achievements)),
   el('div',{class:'savebar'},el('button',{class:'btn'},'Make my resume',icon('arrow')),msg));count();
  paste.addEventListener('input',e=>e.stopPropagation());return form}
const picker=(el,key,choose,ready)=>el('div',{class:'temps',role:'group','aria-label':'Choose a template'},...Object.entries(TEMPLATES).map(([k,x])=>el('button',{type:'button',class:'temp','aria-pressed':String(k===key),onclick:()=>choose(k)},el('span',{class:'thumb'},k==='harvard'?el('span',{class:'word'},icon('resume'),'Word file'):el('img',{src:'samples/'+k+'.png',alt:'',width:612,height:k==='awesome'?862:792,loading:'lazy'}),el('span',{class:'tick'},icon('done'))),el('b',{},x.name),el('span',{class:'tag '+(ready(k)?'good':k==='jake'?'type':'')},ready(k)?'Ready':x.tag))));
const facts=(el,T)=>el('dl',{class:'facts'},...[['Best for',T.best],['Good',T.good],['Watch out',T.care],['Online application systems',T.ats]].map(([a,b])=>el('div',{},el('dt',{},a),el('dd',{},b))));
const better=(el,t)=>el('div',{class:'better'},el('b',{},'Make it stronger'),el('ul',{},...t.map(x=>el('li',{},x))));
export function resumeView(el,p,choose,opt={}){
  if(online())return phoneView(el,p,choose,opt);
  const ready=isReady(p),key=p.template,T=TEMPLATES[key],word=key==='harvard',src=ready?p:{...normalise({}),...SAMPLE},note=el('p',{class:'sub',role:'status'},'Making your resume...'),t=tips(p);
  const pick=picker(el,key,choose,()=>false);
  const holder=el('div',{class:'paper'}),get=el('button',{type:'button',class:'btn',disabled:true,onclick:()=>downloadResume(el,p,key).catch(e=>note.textContent=e.message)},word?'Download Word file':'Download PDF'),open=el('a',{class:'btn quiet',target:'_blank',hidden:true},'Open full size');
  makeResume(src,key).then(r=>{note.textContent=notes(r,key);get.disabled=!ready||r.tooLong;if(r.word)holder.replaceChildren(el('div',{class:'empty'},el('p',{},'Harvard gives this template only as a Word file, so there is no preview here. '+(ready?'Download it to see it with your details.':'Add your details to download it.'))));
    else{open.href=r.url;open.hidden=false;holder.replaceChildren(navigator.pdfViewerEnabled===false||matchMedia('(max-width:600px)').matches?el('div',{class:'empty'},el('p',{},'Phones cannot show a PDF inside this page. Tap "Open full size" to see your resume.')):el('iframe',{src:r.url+'#toolbar=0&navpanes=0&view=FitH',title:`Resume in the ${T.name} template`}))}}).catch(e=>{note.textContent=e.message});
  return[pick,el('div',{class:'panel about'},el('h2',{},T.name),el('div',{class:'savebar dl'},get,open,el('a',{class:'btn quiet',href:'#profile'},'Edit details'),note),facts(el,T),!ready?el('p',{class:'better'},'This is a sample. ',el('a',{href:'#profile'},'Add your name and email'),' to make your own.'):t.length?better(el,t):null,el('p',{class:'meta'},'Original template: '+T.by+'. Its fonts, margins and spacing are kept.')),holder]}

// Website and phone: one button makes the PDF in this browser and keeps it for Apply.
function phoneView(el,p,choose,{start,done}){
  const key=p.template,T=TEMPLATES[key],word=key==='harvard',ready=isReady(p),t=tips(p),old=fileFor(key),ok=fresh(key,p),note=el('p',{class:'sub',role:'status'}),shown=el('div',{class:'paper'});
  const pick=picker(el,key,choose,k=>fresh(k,p));
  const bar=el('div',{class:'savebar dl'});
  const show=()=>{const f=fileFor(key);if(!f)return;const wide=navigator.pdfViewerEnabled!==false&&!matchMedia('(max-width:820px)').matches&&/\.pdf$/i.test(f.name);
    bar.replaceChildren(el('a',{class:'btn',href:f.url,download:f.name},icon('down'),'Download '+(word?'file':'PDF')),wide||!/\.pdf$/i.test(f.name)?'':el('a',{class:'btn quiet',href:f.url,target:'_blank'},'Open'),el('a',{class:'btn quiet',href:'#profile'},'Edit details'));
    if(wide)shown.replaceChildren(el('iframe',{src:f.url+'#toolbar=0&navpanes=0&view=FitH',title:'Your resume in the '+T.name+' template'}))};
  const make=async e=>{const b=e?.currentTarget||bar.querySelector('button');if(b)b.disabled=true;try{const r=await makeResume(p,key,s=>note.textContent=s);if(r.tooLong){note.textContent=notes(r,key);if(b)b.disabled=false;return}show();note.textContent='Your resume is ready. '+notes(r,key)+' Apply will now download it.';done?.()}catch(x){note.textContent=x.message;if(b)b.disabled=false}};
  if(ok){show();note.textContent=old.made?'Ready. Apply downloads this file.':'This is the file you added. Apply downloads it.'}
  else if(word)note.textContent='Harvard is a Word file, made only in the app on your computer. You can add it below.';
  else if(!ready)bar.append(el('a',{class:'btn',href:'#profile'},'Add your details first'));
  else{bar.append(el('button',{type:'button',class:'btn',onclick:make},'Make my resume',icon('arrow')),el('a',{class:'btn quiet',href:'#profile'},'Edit details'));note.textContent=old?'Your details changed after this resume was made. Make it again.':'Made on this device. Nothing is uploaded.';if(start)queueMicrotask(()=>make())}
  const shot=!ok&&!word&&el('figure',{class:'shot'},el('img',{src:'samples/'+key+'.png',alt:'Sample resume in the '+T.name+' template',width:612,height:key==='awesome'?862:792,loading:'lazy'}),el('figcaption',{class:'meta'},'Sample with made-up details'));
  return[pick,el('div',{class:'maker'},el('div',{class:'panel about'},el('h2',{},T.name),bar,note,facts(el,T),ready&&t.length?better(el,t):'',el('p',{class:'meta'},'Original template: '+T.by+'. Its fonts, margins and spacing are kept.')),shot||''),shown]}
