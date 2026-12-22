// Strict rules: CSE/IT, India, and either a Jan-May 2027 internship or a 2027-batch fresher role.
export const BATCH=2027;
export const strip=h=>String(h||'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/<(br|\/p|\/li|\/div|\/h\d)[^>]*>/gi,'\n').replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/&#39;|&rsquo;/g,"'").replace(/&quot;/g,'"').replace(/&ndash;|&#8211;/g,'-').replace(/[ \t\u00a0]+/g,' ').replace(/\s*\n\s*/g,'\n').trim();
const INDIA=/\bindia\b|bengaluru|bangalore|hyderabad|\bpune\b|gurgaon|gurugram|noida|mumbai|chennai|new delhi|\bdelhi\b|kolkata|ahmedabad|jaipur|kochi|coimbatore|trivandrum|thiruvananthapuram|indore|mysore|mysuru|chandigarh|mohali|bhubaneswar|vadodara|nagpur|visakhapatnam|, IN\b/i;
export const inIndia=l=>INDIA.test(l||'');
const SENIOR=/\b(senior|sr|snr|lead|leader|manager|mgr|staff|principal|director|architect|head|vp|vice president|avp|president|chief|expert|experienced|specialist ii+|ii|iii|iv|l[3-9]|sde[- ]?[2-9]|[2-9]\+? ?(yrs|years))\b|\bengineer[- ]?[2-9]\b/i;
const INTERN=/\bintern(ship)?s?\b|\bco-?op\b|\bapprentice(ship)?\b|industrial trainee/i;
const FRESH=/\bfreshers?\b|\b(new|recent|college|university|fresh)[- ]?(grad|graduate|hire)s?\b|\bgraduates?\b|\bcampus\b|\bearly[- ]careers?\b|\bentry[- ]level\b|\btrainee\b|\bjunior\b|\b(engineer|developer|analyst|scientist|sde)[\s-]*(i|1)\b|\bsde[- ]?(i|1)\b|\bget\b|\buniversity\b|\b2027\b|\bassociate (software|engineer|developer|data)|\belite\b|\bturbo\b|\bgenc\b|\bexceller\b|\bninja\b/i;
const TECH=/software|\bsde\b|\bswe\b|developer|programmer|full[- ]?stack|back[- ]?end|front[- ]?end|\bweb\b|android|\bios\b|mobile app|devops|\bsre\b|site reliability|cloud|cyber|security|data (scien|engineer|analy|platform)|analytics|machine learning|deep learning|\bml\b|\bai\b|\bnlp\b|artificial intelligence|\bllm|computer|technolog|\btech\b|information system|\bit\b|network|firmware|embedded|\bqa\b|\bsdet\b|test(ing)? engineer|quality engineer|quant|algorithm|database|\bsql\b|java\b|python|\.net|systems? engineer|platform|infrastructure|application|product engineer|forward deployed|\bengineer(ing)?\b|research(er)? intern|digital|automation|\bcompiler|\bvlsi|\basic\b|silicon|\bsap\b/i;
const NONTECH=/\b(sales|marketing|hr|human resources?|recruit\w*|talent|legal|counsel|account(ing|ant|s)?|audit|tax|payroll|civil|mechanical|chemical|electrical|manufactur\w*|supply chain|procurement|logistics|warehouse|content|copywrit\w*|graphic|video|social media|customer (success|service)|business development|clinical|pharma\w*|nurs\w*|finance (?!tech)|financial analyst|ca article|facilit\w*|safety|brand|events?|communications|voice process|bpo|patent|data cent(?:er|re) security|secretary|executive assistant|collections|field engineer)\b/i;
const BANKPROG=/analyst|summer|program(me)?|graduate|intern|associate/i;

const norm=t=>String(t||'').replace(/_/g,' ').replace(/\bEngr\b/gi,'Engineer').replace(/\s+/g,' ');
export function titleGate(title){title=norm(title); // cheap check before fetching the full description
  if(SENIOR.test(title)&&!/\bintern(ship)?\b|graduate|trainee|fresher/i.test(title))return 'senior title';
  return null;
}
export function batches(text){
  const ys=new Set();const add=(a,b)=>{a=+a;b=+(b||a);if(b<100)b+=2000;for(let y=a;y<=b&&y<a+6;y++)if(y>=2020&&y<=2032)ys.add(y)};
  const Y='(20[23]\\d)(?:\\s*(?:-|–|to|\\/|&|and|or|,)\\s*(20[23]\\d))?(?:\\s*(?:&|and|or|,|\\/)\\s*(20[23]\\d))?';
  const take=m=>{const range=/-|–|to/.test(m[0].slice(m[0].indexOf(m[1])+4,m[0].indexOf(m[1])+10));if(m[2]&&range)add(m[1],m[2]);else{add(m[1]);if(m[2])add(m[2])}if(m[3])add(m[3])};
  for(const re of [new RegExp(Y+"\\s*(?:'s\\s*)?(?:year\\s*)?(?:batch|pass[- ]?(?:ing )?outs?|passed out|grad(?:uate|uating|uates|s)?\\b|campus|freshers?)",'gi'),
    new RegExp('(?:batch|pass(?:ing|ed)?[- ]?outs?|graduat\\w*|class of|degree completion|completing)(?:[^.\\n\\d]{0,70})'+Y,'gi')])
    for(const m of text.matchAll(re))take(m);
  return [...ys].sort();
}
export function minYears(text){ // smallest explicit experience requirement, or null
  const v=[];for(const m of text.matchAll(/(\d{1,2})(?:\.\d)?\s*\+?\s*(?:(?:-|–|to)\s*(\d{1,2})\s*\+?\s*)?(?:years?|yrs?)(?![- ]old)([^.\n]{0,60})/gi)){
    const before=text.slice(Math.max(0,m.index-50),m.index);
    if(/experience|exp\b|hands[- ]on|relevant|industry|working|professional/i.test(m[3]+' '+before)&&+m[1]<=20)v.push(+m[1]);}
  return v.length?Math.min(...v):null;
}
export function classify(j){
  const title=norm(j.title),d=j.description||'',text=title+'\n'+d,no=r=>({ok:false,reason:r});
  if(!inIndia(j.location))return no('outside India');
  const tg=titleGate(title);if(tg)return no(tg);
  if(/\bph\.?\s?d\b|postdoc|post-doc/i.test(title))return no('PhD role');
  const nont=NONTECH.test(title),strongTech=/software|developer|data (scien|engineer)|machine learning|\bai\b|\bml\b|cyber|cloud|\bsde\b/i.test(title);
  if(/\bdata operations\b|\bdata associate\b|data cent(er|re) security/i.test(title)||(nont&&!strongTech))return no('not CSE/IT');
  const cseDesc=/computer science|information technology|computer engineering|\bCSE\b|software (engineering|development)|B\.?\s?Tech|programming/i.test(d);
  const tech=TECH.test(title)||(j.group==='finance'&&BANKPROG.test(title)&&cseDesc)||(cseDesc&&(INTERN.test(title)||FRESH.test(title)));
  // IT service companies hire freshers through general programmes whose titles do not name a branch.
  const programme=!tech&&j.group==='mass'&&/graduate (engineer|trainee|program)|engineer trainee|\bcampus\b|\belite\b|\bturbo\b|\bgenc\b|\bexceller\b/i.test(title);
  if(!tech&&!programme)return no('not CSE/IT');
  const named=title.match(/\b20(2\d)\b/g)||[];if(named.length&&!named.some(y=>+y>=BATCH))return no('for batch '+named.join(', '));
  const b=batches(text),intern=INTERN.test(title)||j.internHint===true,yrs=j.minExp??minYears(d);
  if(b.length&&!b.includes(BATCH))return no('for batch '+b.join(', '));
  const fresh=!intern&&(FRESH.test(title)||b.includes(BATCH)||j.freshHint===true||yrs===0||/\bfreshers?\b|recent graduate|new graduate|no (prior |work )?experience (is )?(required|needed)/i.test(d));
  if(!intern&&!fresh)return no('needs experience or level not stated');
  if(yrs>=1&&!b.includes(BATCH)&&!intern)return no(`needs ${yrs}+ years`);
  const notes=programme?['Branch not stated']:[];const age=j.posted?(Date.now()-Date.parse(j.posted))/864e5:null;
  if(age>365)return no('listing is over a year old');
  let level=b.includes(BATCH)?'confirmed':'check';
  if(!b.length)notes.push(named.includes(String(BATCH))?'Title says 2027':'Batch not stated');if(programme)level='check';
  if(intern){
    const janMay=/\b(jan(uary)?|feb(ruary)?|spring|winter)\b[^.\n]{0,30}2027|2027[^.\n]{0,15}\b(jan(uary)?|spring|winter)\b|six[- ]month|\b6[- ]?months?\b|semester (long )?intern/i.test(text);
    const other=/\b(summer|fall|autumn)\b[^.\n]{0,12}20(26|27|28)|20(26|27|28)[^.\n]{0,12}\b(summer|fall|autumn)\b|\b(may|june|july)\b[^.\n]{0,12}2027[^.\n]{0,20}(start|to |-)/i.test(text)||/\bsummer\b/i.test(title);
    if(other&&!janMay)return no('internship is not Jan-May 2027');
    if(!janMay){notes.push('Internship dates not stated');level='check'}
  }
  if(/\bHW\b|hardware|\bvlsi\b|\basic\b|silicon/i.test(title)){notes.push('Hardware role: check CSE/IT eligibility');level='check'}
  if(text.split(/\n|\.\s/).some(l=>/\(master'?s\)|(graduat\w*|completing|pursuing)[^\n]{0,90}\bmaster['’]?s\b/i.test(l)&&!/bachelor|\bb\.?\s?(tech|e|sc)\b|undergraduate/i.test(l))){notes.push("Asks for a Master's degree");level='check'}
  if(age>150){notes.push('Old listing, may be filled');level='check'}
  return {ok:true,type:intern?'internship':'fresher',level,batches:b,notes};
}
