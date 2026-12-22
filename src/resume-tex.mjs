// Fills the ORIGINAL templates in vendor/ with profile details. Set-up code is read from the original files, never retyped.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {SKILLS} from '../public/match.js';import {normalise,safeUrl} from '../public/resume.js';
export const vendor=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','vendor');
const lines=t=>String(t||'').split('\n').map(s=>s.replace(/^\s*[-•*]\s+/,'').trim()).filter(Boolean);
const has=o=>Object.values(o||{}).some(v=>String(v||'').trim());
const ACC={'\u0300':'`','\u0301':"'",'\u0302':'^','\u0303':'~','\u0308':'"','\u0327':'c','\u030c':'v','\u0304':'='};
const MAP={'\\':'\\textbackslash{}','{':'\\{','}':'\\}','$':'\\$','&':'\\&','#':'\\#','%':'\\%','_':'\\_','~':'\\textasciitilde{}','^':'\\textasciicircum{}','“':'``','”':"''",'‘':'`','’':"'",'–':'--','—':'---','…':'...','•':'\\textbullet{}','₹':'Rs. ','×':'$\\times$','→':'$\\rightarrow$','≥':'$\\geq$','≤':'$\\leq$','°':'$^{\\circ}$','<':'$<$','>':'$>$','|':'$|$','\u00a0':' ','\u2011':'-','[':'{[}',']':'{]}'};
// Templates with modern fonts take these characters directly; the LaTeX spellings only work in the older fonts.
const UNI={...MAP,'<':'<','>':'>','|':'|','“':'“','”':'”','‘':'‘','’':'’',"'":'’','–':'–','—':'—','…':'…'};
export function tex(s,lost,uni){const M=uni?UNI:MAP;return [...String(s??'').normalize('NFD').replace(/\s+/g,' ').trim()].reduce((o,ch)=>{
  if(ACC[ch]&&o.length){const b=o.pop();o.push(`\\${ACC[ch]}{${b}}`);return o}
  if(M[ch]!=null)o.push(M[ch]);else if(ch>=' '&&ch<='~')o.push(ch);else lost?.add(ch);return o},[]).join('').replace(/"([^"]*)"/g,uni?'“$1”':"``$1''")}
const rich=(s,l,u)=>String(s).split(/\*\*(.+?)\*\*/).map((x,i)=>{const t=tex(x,l,u);return i%2?`\\textbf{${t}}`:(/^\s/.test(x)?' ':'')+t+(/\s$/.test(x)&&x.trim()?' ':'')}).join('');
const url=u=>{const h=safeUrl(u);return h&&h.replace(/[\\{}^`<> ]/g,encodeURIComponent).replace(/[%#&]/g,'\\$&')};
const short=u=>safeUrl(u).replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,'');
const handle=u=>short(u).split('/').filter(Boolean).pop();
const site=u=>{const h=new URL(safeUrl(u)).hostname.replace(/^www\./,'');return{'leetcode.com':'LeetCode','codeforces.com':'Codeforces','codechef.com':'CodeChef','hackerrank.com':'HackerRank'}[h]||h};
const groups={'Languages':'Languages','Web and mobile':'Frameworks','Data and AI':'Data and AI','Cloud and systems':'Developer Tools','CS basics':'CS Fundamentals'};
export function skillRows(p){const r=Object.entries(SKILLS).map(([g,l])=>[groups[g],l.filter(s=>p.skills.includes(s))]).filter(x=>x[1].length);const o=String(p.other||'').split(',').map(s=>s.trim()).filter(Boolean);if(o.length)r.push(['Other',o]);return r}
const school=p=>[p.class12&&`Class 12: ${p.class12}`,p.class10&&`Class 10: ${p.class10}`].filter(Boolean).join(', ');
const read=(k,f)=>fs.readFileSync(path.join(vendor,k,f),'utf8');
export const preamble=(k,f='resume.tex')=>{const s=read(k,f);return s.slice(0,s.indexOf('\\begin{document}'))};
// pdfTeX-only text-copy switches, defined as no-ops for this engine. No effect on layout.
const SHIM='\\ifdefined\\pdfglyphtounicode\\else\\def\\pdfglyphtounicode#1#2{}\\newcount\\pdfgentounicode\\fi\n';
export function makeTex(key,raw){
  const p=normalise(raw),lost=new Set(),uni=key==='deedy'||key==='awesome',t=s=>tex(s,lost,uni),r=s=>rich(s,lost,uni),ex=p.experience.filter(has),pr=p.projects.filter(has),ach=lines(p.achievements),sk=skillRows(p),sch=school(p);
  const items=(b,cmd=x=>`\\resumeItem{${r(x)}}`)=>lines(b).length?`\\resumeItemListStart\n${lines(b).map(cmd).join('\n')}\n\\resumeItemListEnd\n`:'';
  const href=(u,l)=>`\\href{${url(u)}}{${l}}`;let b='';
  if(key==='jake'){
    const L=[p.linkedin,p.github,p.coding,p.site],wide=[p.phone,p.email,...L.filter(safeUrl).map(short)].join(' | ').length>92; // keeps the contact line on one line, as in the original
    const c=[p.phone&&t(p.phone),p.email&&`\\href{mailto:${tex(p.email)}}{\\underline{${t(p.email)}}}`,...L.map((u,i)=>safeUrl(u)&&href(u,`\\underline{${t(wide&&i>1?(i===2?site(u):'Portfolio'):short(u))}}`))].filter(Boolean);
    b=`\\begin{center}\n    \\textbf{\\Huge \\scshape ${t(p.name)}} \\\\ \\vspace{1pt}\n    \\small ${c.join(' $|$ ')}\n\\end{center}\n`;
    if(p.college||p.degree||sch)b+=`\\section{Education}\n  \\resumeSubHeadingListStart\n${p.college||p.degree?`\\resumeSubheading{${t(p.college)}}{${t(p.collegePlace)}}{${t([p.degree,p.cgpa&&`CGPA: ${p.cgpa}/10`].filter(Boolean).join(', '))}}{${t(p.years)}}\n`:''}${sch?`\\resumeSubheading{${t(p.school||'School')}}{}{${t(sch)}}{}\n`:''}  \\resumeSubHeadingListEnd\n`;
    if(ex.length)b+=`\\section{Experience}\n  \\resumeSubHeadingListStart\n${ex.map(x=>`\\resumeSubheading{${t(x.role||x.org)}}{${t(x.dates)}}{${t(x.role?x.org:'')}}{${t(x.place)}}\n${items(x.bullets)}`).join('\n')}  \\resumeSubHeadingListEnd\n`;
    if(pr.length)b+=`\\section{Projects}\n    \\resumeSubHeadingListStart\n${pr.map(x=>`\\resumeProjectHeading{\\textbf{${safeUrl(x.link)?href(x.link,`\\underline{${t(x.name||'Project')}}`):t(x.name||'Project')}}${x.tech?` $|$ \\emph{${t(x.tech)}}`:''}}{${t(x.dates)}}\n${items(x.bullets)}`).join('\n')}    \\resumeSubHeadingListEnd\n`;
    if(sk.length)b+=`\\section{Technical Skills}\n \\begin{itemize}[leftmargin=0.15in, label={}]\n    \\small{\\item{\n${sk.map(([g,l])=>`     \\textbf{${t(g)}}{: ${t(l.join(', '))}}`).join(' \\\\\n')}\n    }}\n \\end{itemize}\n`;
    if(ach.length)b+=`\\section{Achievements}\n\\begin{itemize}[leftmargin=36.9pt,itemsep=2pt,parsep=2pt]\n${ach.map(x=>`\\resumeItem{${r(x)}}`).join('\n')}\n\\end{itemize}\n`;
    return{tex:SHIM+preamble('jake')+'\\begin{document}\n'+b+'\\end{document}\n',lost}}
  if(key==='algo'){
    const ic=(i,u,l)=>`\\href{${u}}{\\raisebox{-0.2\\height}\\${i}\\ \\underline{${l}}}`;
    const c=[p.phone&&`\\raisebox{-0.1\\height}\\faPhone\\ ${t(p.phone)}`,p.email&&ic('faEnvelope','mailto:'+tex(p.email),t(p.email)),safeUrl(p.linkedin)&&ic('faLinkedin',url(p.linkedin),'LinkedIn'),safeUrl(p.github)&&ic('faGithub',url(p.github),'Github'),safeUrl(p.coding)&&ic('faCode',url(p.coding),t(site(p.coding))),safeUrl(p.site)&&ic('faGlobe',url(p.site),'Portfolio')].filter(Boolean);
    b=`\\begin{center}\n  {\\Huge \\scshape ${t(p.name)}} \\\\ \\vspace{5pt}\n  \\small ${c.join(' ~\n  ')}\n  \\vspace{-8pt}\n\\end{center}\n\n\\vspace{-10pt}\n`;
    if(p.college||p.degree||sch)b+=`\\section{Education}\n\\resumeSubHeadingListStart\n${p.college||p.degree?`\\resumeSubheading\n{${t(p.college)}}{${t(p.years)}}{${t(p.degree)}}{${p.cgpa?t(p.cgpa+'/10 CGPA'):''}}\n`:''}${sch?`\\resumeSubheading\n{${t(p.school||'School')}}{}{${t(sch)}}{}\n`:''}\\resumeSubHeadingListEnd\n\\vspace{-15pt}\n`;
    if(ex.length)b+=`\\section{Work Experience}\n\\resumeSubHeadingListStart\n${ex.map(x=>`\\resumeSubheading\n{${t(x.org||x.role)}}{${t(x.dates)}}\n{${t(x.org?x.role:'')}}{${t(x.place)}}\n${items(x.bullets)}`).join('\n')}\\resumeSubHeadingListEnd\n\\vspace{-16pt}\n`;
    if(pr.length)b+=`\\section{Projects}\n\\vspace{-5pt}\n\\resumeSubHeadingListStart\n${pr.map(x=>`\\resumeProjectHeading{\\textbf{${t(x.name||'Project')}${x.tech?': '+t(x.tech):''}}}{${safeUrl(x.link)?href(x.link,'\\underline{Source Code}'):t(x.dates)}}\n${items(x.bullets)}${lines(x.bullets).length?'\\vspace{-13pt}\n':''}`).join('\n')}\n\\resumeSubHeadingListEnd\n\\vspace{-3pt}\n`;
    if(sk.length)b+=`\\section{Technical Skills}\n\\begin{itemize}[leftmargin=0.15in, label={}]\n  \\item{\n${sk.map(([g,l])=>`        \\textbf{${t(g)}}{: ${t(l.join(', '))}} \\\\`).join('\n')}\n\n        }\n\\end{itemize}\n\\vspace{-15pt}\n`;
    if(ach.length)b+=`\\section{Algorithmic Competitions/Achievements}\n${items(p.achievements)}`;
    return{tex:SHIM+preamble('algo')+'\\begin{document}\n'+b+'\\end{document}\n',lost}}
  const [first,...rest]=t(p.name).split(' '),last=rest.join(' ');
  // \mbox{} after the last column keeps the columns where the official PDF has them; newer LaTeX drops that space.
  if(key==='deedy'){
    const c=[[p.site,p.coding].filter(safeUrl).map(u=>href(u,t(short(u)))).join(' | '),[p.email&&`\\href{mailto:${tex(p.email)}}{${t(p.email)}}`,p.phone&&t(p.phone),p.city&&t(p.city)].filter(Boolean).join(' | ')].filter(Boolean);
    const wrap=x=>t(x).replace(/ /g,'\\hfil\\penalty0\\hfilneg\\ '); // long names wrap without stretched words; the spacing of short ones is untouched
    let hack=true;const li=x=>{const l=lines(x);if(!l.length)return'';const h=hack?'\\vspace{\\topsep} % Hacky fix for awkward extra vertical space\n':'';hack=false;return`${h}\\begin{tightemize}\n${l.map(i=>`\\item ${r(i)}`).join('\n')}\n\\end{tightemize}\n`};
    b=`${p.name.trim().length>17?'\\color{date}':'\\lastupdated'}\n\\namesection{${first}}{${last}}{ \\urlstyle{same}${c.join('\\\\\n')}\n}\n\\begin{minipage}[t]{0.33\\textwidth} \\raggedright\\hyphenpenalty=10000\n`;
    if(p.college||p.degree||sch)b+=`\\section{Education} \n${p.college||p.degree?`\\subsection{${wrap(p.college||p.degree)}}\n${p.college&&p.degree?`\\descript{${t(p.degree)}}\n`:''}${p.years||p.collegePlace?`\\location{${[p.years,p.collegePlace].filter(Boolean).map(t).join(' | ')}}\n`:''}${p.cgpa?`\\location{CGPA: ${p.cgpa} / 10}\n`:''}\\sectionsep\n\n`:''}${sch?`\\subsection{${wrap(p.school||'School')}}\n\\location{${[p.class12&&`Class 12: ${t(p.class12)}`,p.class10&&`Class 10: ${t(p.class10)}`].filter(Boolean).join(' \\\\ ')}}\n\\sectionsep\n\n`:''}`;
    const ln=[['Github',p.github],['LinkedIn',p.linkedin]].filter(x=>safeUrl(x[1]));if(ln.length)b+=`\\section{Links} \n${ln.map(([n,u])=>`${n}:// \\href{${url(u)}}{\\bf ${t(handle(u))}} \\\\`).join('\n')}\n\\sectionsep\n\n`;
    if(sk.length)b+=`\\section{Skills}\n${sk.map(([g,l])=>`\\subsection{${t(g)}}\n${l.map(t).join(' \\textbullet{} ')} \\\\\n\\sectionsep`).join('\n\n')}\n`;
    b+=`\\end{minipage} \n\\hfill\n\\begin{minipage}[t]{0.66\\textwidth} \n`;
    if(ex.length)b+=`\\section{Experience}\n${ex.map(x=>`\\runsubsection{${t(x.org||x.role)}}\n\\descript{${x.org&&x.role?'| '+t(x.role):''} }\n${x.dates||x.place?`\\location{${[x.dates,x.place].filter(Boolean).map(t).join(' | ')}}\n`:''}${li(x.bullets)}\\sectionsep\n`).join('\n')}\n`;
    if(pr.length)b+=`\\section{Projects}\n${pr.map(x=>`\\runsubsection{${safeUrl(x.link)?href(x.link,t(x.name||'Project')):t(x.name||'Project')}}\n\\descript{${x.dates?'| '+t(x.dates):''} }\n${x.tech?`\\location{${t(x.tech)}}\n`:''}${li(x.bullets)}\\sectionsep\n`).join('\n')}\n`;
    if(ach.length)hack=true,b+=`\\section{Awards} \n${li(p.achievements)}\\sectionsep\n`;
    return{tex:preamble('deedy','deedy_resume-openfont.xtx')+'\\begin{document}\n'+b+'\\end{minipage} \\mbox{}\n\\end{document}\n',lost}}
  if(key==='awesome'){
    const s=preamble('awesome'),from=s.search(/^\\name\{/m);if(from<0)throw new Error('Awesome CV original changed');
    const gi=x=>lines(x).length?`\n      \\begin{cvitems}\n${lines(x).map(i=>`        \\item {${r(i)}}`).join('\n')}\n      \\end{cvitems}\n    `:'';
    const entry=(a,o,l,d,x)=>`  \\cventry\n    {${a}}\n    {${o}}\n    {${l}}\n    {${d}}\n    {${gi(x)}}\n`,sec=(n,x)=>`\\cvsection{${n}}\n\\begin{cventries}\n${x.join('\n')}\\end{cventries}\n\n`;
    const head=[`\\name{${first}}{${last}}`,p.degree&&`\\position{${t(p.degree)}}`,p.city&&`\\address{${t(p.city)}}`,p.phone&&`\\mobile{${t(p.phone)}}`,p.email&&`\\email{${t(p.email)}}`,safeUrl(p.site)&&`\\homepage{${t(short(p.site))}}`,safeUrl(p.github)&&`\\github{${t(handle(p.github))}}`,safeUrl(p.linkedin)&&`\\linkedin{${t(handle(p.linkedin))}}`,safeUrl(p.coding)&&`\\extrainfo{\\href{${url(p.coding)}}{${t(short(p.coding))}}}`].filter(Boolean).join('\n');
    if(p.college||p.degree||sch)b+=sec('Education',[(p.college||p.degree)&&entry(t([p.college&&p.degree,p.cgpa&&`CGPA: ${p.cgpa}/10`].filter(Boolean).join(', ')),t(p.college||p.degree),t(p.collegePlace),t(p.years),''),sch&&entry(t(sch),t(p.school||'School'),'','','')].filter(Boolean));
    if(sk.length)b+=`\\cvsection{Skills}\n\\begin{cvskills}\n${sk.map(([g,l])=>`  \\cvskill\n    {${t(g)}}\n    {${t(l.join(', '))}}\n`).join('\n')}\\end{cvskills}\n\n`;
    if(ex.length)b+=sec('Work Experience',ex.map(x=>entry(t(x.org?x.role:''),t(x.org||x.role),t(x.place),t(x.dates),x.bullets)));
    if(pr.length)b+=sec('Projects',pr.map(x=>entry(t(x.tech),safeUrl(x.link)?href(x.link,t(x.name||'Project')):t(x.name||'Project'),'',t(x.dates),x.bullets)));
    if(ach.length)b+=`\\cvsection{Honors \\& Awards}\n\\begin{cvhonors}\n${ach.map(x=>`  \\cvhonor\n    {${r(x)}}\n    {}\n    {}\n    {}\n`).join('\n')}\\end{cvhonors}\n`;
    return{tex:s.slice(0,from)+head+`\n\\begin{document}\n\\makecvheader[C]\n\\makecvfooter\n  {\\today}\n  {${t(p.name)}~~~·~~~Résumé}\n  {\\thepage}\n\n`+b+'\\end{document}\n',lost}}
  throw new Error('Unknown template')}
