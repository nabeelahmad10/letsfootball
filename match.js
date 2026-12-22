// Shared by the collector (reads job descriptions) and the page (scores them against the profile).
const D={
 Languages:{'C':/(?<![\w+#.])C(?=\s*(?:,|\/|\bprogramming\b|and C\+\+|or C\+\+|language))(?!\+|#)/,'C++':/\bC\+\+/i,'C#':/\bC#/i,'Java':/\bjava\b(?!\s*script)/i,'Python':/\bpython\b/i,'JavaScript':/\bjava\s?script\b|\bES6\b/i,'TypeScript':/\btypescript\b/i,'Go':/\bgolang\b|\bGo\b(?=\s*(?:,|\/|\)|or\b|and (?:Java|Python|Rust)))/,'Rust':/\bRust\b/,'Kotlin':/\bkotlin\b/i,'Swift':/\bSwift\b/,'Scala':/\bscala\b/i,'PHP':/\bPHP\b/,'Ruby':/\bruby\b/i,'R':/\bR\b(?=\s*(?:,|\/|or Python|and Python|programming))/,'MATLAB':/\bmatlab\b/i,'Perl':/\bperl\b/i,'Shell scripting':/\b(?:shell|bash)\b(?: script\w*)?/i},
 'Web and mobile':{'HTML/CSS':/\bhtml5?\b|\bcss3?\b/i,'React':/\breact(?:\.?js)?\b(?! (?:to|quickly))/i,'Angular':/\bangular\b/i,'Vue':/\bvue(?:\.?js)?\b/i,'Node.js':/\bnode(?:\.?js)\b/i,'Spring Boot':/\bspring\b(?!\s*20)(?=\s*(?:boot|framework|mvc|,|\/))/i,'Django':/\bdjango\b/i,'Flask/FastAPI':/\bflask\b|\bfastapi\b/i,'.NET':/(?<!\w)\.net\b/i,'REST APIs':/\brest(?:ful)?\s*(?:ful)?\s*(?:api|service|web)s?|\bRESTful\b/i,'GraphQL':/\bgraphql\b/i,'Android':/\bandroid\b/i,'iOS':/\biOS\b/},
 'Data and AI':{'SQL':/\bsql\b|\bmysql\b|\bpostgres\w*/i,'NoSQL':/\bnosql\b|\bmongodb\b|\bcassandra\b|\bdynamodb\b/i,'Machine learning':/\bmachine learning\b|\bML\b/,'Deep learning':/\bdeep learning\b|\bneural network/i,'PyTorch/TensorFlow':/\bpytorch\b|\btensorflow\b|\bkeras\b/i,'NLP':/\bNLP\b|natural language processing/i,'LLMs / GenAI':/\bLLMs?\b|generative ai|\bgen ?ai\b|large language model/i,'Computer vision':/computer vision|\bopencv\b/i,'Pandas/NumPy':/\bpandas\b|\bnumpy\b/i,'Statistics':/\bstatistic(?:s|al)\b/i,'Spark':/\b(?:py)?spark\b/i,'Kafka':/\bkafka\b/i,'Airflow':/\bairflow\b/i,'Power BI/Tableau':/\bpower ?bi\b|\btableau\b/i,'Excel':/\b(?:ms|microsoft|advanced) excel\b|\bExcel\b(?=\s*(?:,|\/|and|\)))/},
 'Cloud and systems':{'AWS':/\baws\b|amazon web services/i,'Azure':/\bazure\b/i,'Google Cloud':/\bgcp\b|google cloud/i,'Docker':/\bdocker\b/i,'Kubernetes':/\bkubernetes\b|\bk8s\b/i,'Terraform':/\bterraform\b/i,'CI/CD':/\bci\s*\/\s*cd\b|\bjenkins\b|continuous integration/i,'Git':/\bgit(?:hub|lab)?\b/i,'Linux':/\blinux\b|\bunix\b/i,'Microservices':/\bmicro-?services?\b/i,'Networking':/\bTCP\/IP\b|computer network|networking (?:concepts|protocols|fundamentals)/i,'Security':/\bcyber ?security\b|application security|penetration test|\bOWASP\b/i,'Embedded':/\bembedded\b|\bfirmware\b|\bRTOS\b/i,'Verilog/VLSI':/\bverilog\b|\bVHDL\b|\bVLSI\b/i},
 'CS basics':{'Data structures and algorithms':/data structures?|\balgorithms\b|\bDSA\b/i,'OOP':/object[- ]oriented|\bOOPS?\b/i,'Operating systems':/operating systems?/i,'DBMS':/\bDBMS\b|\bdatabases?\b/i,'System design':/system design|distributed systems?/i,'Testing':/\bunit test\w*|test automation|\bselenium\b|\bjunit\b/i}};
export const SKILLS=Object.fromEntries(Object.entries(D).map(([g,o])=>[g,Object.keys(o)]));
const ALL=Object.values(D).flatMap(Object.entries);
export const findSkills=t=>ALL.filter(([,re])=>re.test(t||'')).map(([n])=>n);
export function findCgpa(t){const m=String(t||'').match(/(?:cgpa|gpa)[^.\n\d]{0,30}(\d(?:\.\d{1,2})?)(?!\d)|(\d(?:\.\d{1,2})?)\s*\+?\s*(?:cgpa|gpa)/i),v=m&&+(m[1]||m[2]);return v>=5&&v<=10?v:null}
const days=d=>d?Math.max(0,Math.round((Date.now()-Date.parse(d))/864e5)):null;
export function score(j,p){
  if(!p?.skills?.length)return null;
  const need=j.skills||[],have=need.filter(s=>p.skills.includes(s)),miss=need.filter(s=>!p.skills.includes(s));
  if(need.length<2)return{pct:null,have,miss,chance:null,why:['The listing names too few skills to compare.']};
  const pct=Math.round(have.length/need.length*100),why=[`You have ${have.length} of ${need.length} skills named`],age=days(j.posted),low=j.cgpa&&p.cgpa&&p.cgpa<j.cgpa;
  if(low)why.push(`it asks for ${j.cgpa} CGPA and yours is ${p.cgpa}`);
  if(j.cgpa&&!p.cgpa)why.push(`it asks for ${j.cgpa} CGPA, add yours to compare`);
  if(j.level!=='confirmed')why.push('eligibility is not fully confirmed');
  if(age!=null)why.push(age<=30?'it was posted recently':`it was posted ${age} days ago`);
  const chance=low||pct<35?'Low':pct>=70&&j.level==='confirmed'&&age!=null&&age<=30?'High':'Medium';
  return{pct,have,miss,chance,why};
}
