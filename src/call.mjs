// The phone agent. Rings one phone when a new job suits the 2027 batch, tells what the listing says, and answers simple questions in Hindi or English.
// It only reads out facts we have. It never applies. The phone number and Twilio keys are kept as function secrets, never in the database or this code.
import {db} from './cloud.mjs';import {recommend} from '../public/advice.js';
const env=k=>globalThis.Deno?.env.get(k),VOICE='voice="Polly.Kajal-Neural" language="hi-IN"',NAMES={jake:'Jake Ryan',algo:'Algo University',harvard:'Harvard',awesome:'Awesome CV',deedy:'Deedy'};
const MON=['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'],day=d=>`${+d.slice(8,10)} ${MON[+d.slice(5,7)-1]}`;
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
const title=j=>j.title.replace(/_\s*/g,' ').replace(/\s[-–|]\s/g,', ');
const cities=j=>{if(/not confirmed/i.test(j.location))return'';const a=[...new Set(j.location.split(/;\s*/).map(x=>x.split(',')[0].trim()).filter(x=>x&&!/^india$/i.test(x)))];return a.length>3?a.slice(0,3).join(', ')+' और कुछ और शहर':a.join(', ')};
const resume=j=>NAMES[recommend(j,{}).key];
// What a kind of role usually means. Said as general knowledge, not as the company's words.
const ROLE=[[/machine learning|\bml\b|\bai\b|artificial|deep learning|\bllm|data scien/i,'AI और डेटा से मॉडल बनाने का'],[/data (engineer|analy|platform)|analytics|\banalyst\b/i,'डेटा को समझने और रिपोर्ट बनाने का'],[/security|cyber/i,'सिस्टम को सुरक्षित रखने का'],[/\bqa\b|\bsdet\b|test/i,'सॉफ्टवेयर को टेस्ट करने का'],[/cloud|devops|\bsre\b|infrastructure|network/i,'क्लाउड और सर्वर संभालने का'],[/embedded|firmware|vlsi|silicon|hardware|\basic\b/i,'चिप या डिवाइस के अंदर के सॉफ्टवेयर का'],[/software|developer|engineer|\bsde\b|\bswe\b|full|web|programmer/i,'कोडिंग करके सॉफ्टवेयर बनाने का']];
const NOTE={'Batch not stated':'कंपनी ने बैच नहीं लिखा है','Internship dates not stated':'इंटर्नशिप की तारीखें नहीं लिखी हैं','Branch not stated':'ब्रांच नहीं लिखी है','Full description could not be read':'पूरी डिटेल पढ़ी नहीं जा सकी',"Asks for a Master's degree":"Master's डिग्री मांगी है",'Old listing, may be filled':'लिस्टिंग पुरानी है, सीट भर चुकी हो सकती है','Hardware role: check CSE/IT eligibility':'ये हार्डवेयर वाला रोल है, CSE वाले चलेंगे या नहीं ये देख लीजिए','Title says 2027':'टाइटल में 2027 लिखा है'};
const say={
 skills:j=>j.skills?.length?`इसमें ${j.skills.slice(0,8).join(', ')} मांगा है।`:'स्किल्स कंपनी ने साफ़ नहीं बताई हैं।',
 place:j=>cities(j)?`जगह ${cities(j)} है।`:'जगह कंपनी ने साफ़ नहीं बताई है।',
 date:j=>[j.posted?`ये ${day(j.posted)} को डाली गई थी।`:'',j.deadline?`आख़िरी तारीख ${day(j.deadline)} है।`:'आख़िरी तारीख कंपनी ने नहीं बताई है, इसलिए जल्दी देख लीजिए।'].filter(Boolean).join(' '),
 who:j=>[j.level==='confirmed'?'लिस्टिंग में 2027 बैच साफ़ लिखा है।':'',j.notes?.length?'ध्यान दीजिए, '+j.notes.map(n=>NOTE[n]||n).join(', और ')+'।':'',j.cgpa?`CGPA ${j.cgpa} मांगा है।`:'CGPA की कोई शर्त मुझे नहीं दिखी।'].filter(Boolean).join(' '),
 role:j=>{const r=ROLE.find(([re])=>re.test(j.title));return`रोल का नाम है ${title(j)}। ${j.type==='internship'?'ये इंटर्नशिप है।':'ये फ्रेशर जॉब है।'}${r?` ऐसे रोल में आम तौर पर ${r[1]} काम होता है।`:''}`},
 resume:j=>`मेरे हिसाब से इसमें ${resume(j)} वाला रिज्यूमे लगाना सही रहेगा।`,
 pay:()=>'सैलरी मेरे पास नहीं है। कंपनी के पेज पर देखनी पड़ेगी।',
 type:j=>j.type==='internship'?'ये इंटर्नशिप है सर, फुल टाइम जॉब नहीं।'+(j.notes?.includes('Internship dates not stated')?' इसकी तारीखें कंपनी ने नहीं लिखी हैं।':''):'ये फुल टाइम फ्रेशर जॉब है सर, इंटर्नशिप नहीं।',
 long:j=>j.type==='internship'?'कितने महीने की है, ये जानकारी मेरे पास नहीं है। कंपनी के पेज पर देखनी पड़ेगी।':'ये इंटर्नशिप नहीं, फुल टाइम जॉब है सर।',
 home:j=>(/remote|work from home/i.test(j.location)?'लिस्टिंग में रिमोट लिखा है। ':'घर से काम होगा या ऑफिस से, ये मेरे पास नहीं है। ')+say.place(j),
 company:j=>`कंपनी का नाम ${j.company} है। रोल है ${title(j)}।`,
 exp:()=>'हमारी लिस्ट में सिर्फ़ इंटर्नशिप और फ्रेशर जॉब आती हैं सर। ये भी वही है।',
 other:()=>'इसकी जानकारी मेरे पास नहीं है सर। कंपनी के पेज पर मिल जाएगी। मैं स्किल्स, जगह, तारीख, और इंटर्नशिप है या फुल टाइम, ये बता सकती हूं।',
 apply:()=>'अप्लाई आप ख़ुद कीजिएगा सर। ये जॉब आपके Foothold ऐप में है, वहीं से हो जाएगा।'};
const intro=(j,k,n)=>`${k?'अगली जॉब।':''} ${j.company} में ${title(j)} की ${j.type==='internship'?'इंटर्नशिप':'फ्रेशर जॉब'} आई है${cities(j)?', '+cities(j)+' में':''}। ${j.skills?.length?`इसमें ${j.skills.slice(0,4).join(', ')} मांगा है।`:''} ${say.resume(j)}`;
const ask=(i,n)=>i+1<n?'और डिटेल बताऊं, अगली जॉब सुनाऊं, या अभी रहने दूं?':'और डिटेल बताऊं, या अभी रहने दूं?';
const DETAIL=[j=>say.role(j)+' '+say.skills(j),j=>say.who(j)+' '+say.date(j)];
// Speech comes back in Hindi or English letters, so both are matched. Order matters: "samajh nahi aaya" is not a no.
const HEAR=[['repeat',/हेलो|हैलो|\bhello\b|फिर से|फिरसे|दोबारा|दुबारा|वापस बता|समझ (?:में )?नहीं|सुनाई नहीं|क्या बोल|repeat|again|dobara|phir se|samajh nahi/i],
 ['bye',/रहने दो|रहने दे|छोड़|छोड|देख(?:ता|ती|ते)? ?(?:हूं|हूँ|लूं|लूँ|लेंगे)|देखूं|देखूँ|बाद में|नहीं चाहिए|मत बता|काट|रख(?:ो|ता|ते|ती)? ?(?:दो|हूं|फोन)?$|(?<!\p{L})बस(?![\p{L}\p{M}])|बाय|धन्यवाद|शुक्रिया|और कुछ नहीं|\bbye\b|later|leave it|rehne|chhod|\bno\b|thank|stop/i],
 ['next',/अगल|दूसर|नेक्स्ट|\bnext\b|agl[ai]|dusr/i],['other',/इंटरव्यू|राउंड|प्रोसेस|एग्ज़?ाम|टेस्ट कब|बॉन्ड|बांड|वैकेंसी|सीट|interview|round|process|exam|\bbond\b|vacanc|seats?\b/i],
 ['long',/कितने (?:महीने|दिन|हफ्ते|साल)|कितना लंबा|ड्यूरेशन|duration|how long|kitne (?:mahine|din)/i],['home',/वर्क फ्रॉम|वर्क फ्रोम|घर से|घर बैठे|रिमोट|हाइब्रिड|ऑफिस|work from|remote|hybrid|office/i],
 ['pay',/सैलरी|सैलेरी|पैसे|पैसा|पैकेज|तनख|स्टाइपेंड|salary|package|stipend|\bpay\b|ctc/i],['apply',/अप्लाई|एप्लाई|अप्लाय|apply/i],['resume',/रिज्यू|रेज्यू|रिज़्यू|resume|\bcv\b/i],
 ['place',/कहां|कहाँ|जगह|लोकेशन|शहर|location|where|city|kahan/i],['date',/तारीख|डेट|कब|लास्ट|date|deadline|when|\bkab\b/i],['skills',/स्किल|क्या आना|रिक्वायरमेंट|skill|requirement/i],['who',/एलिजिब|योग्य|बैच|सीजीपीए|eligib|batch|cgpa|criteria/i],['exp',/एक्सपीरियंस|एक्सपीरिएंस|अनुभव|experience/i],
 ['type',/इ(?:ं|न्)टर्?न|इ(?:ं|न्)टर्?शिप|इ(?:ं|न्)टर्नल|फ[ुू]ल[ -]?ट[ाै][इय]म|पार्ट[ -]?ट[ाै][इय]म|परमानेंट|पर्मानेंट|नौकरी है|फ्रेशर|intern|full[ -]?time|part[ -]?time|permanent|fresher|type/i],['company',/कंपनी|कम्पनी|company/i],['role',/क्या काम|काम क्या|रोल|role|kaam/i],
 ['more',/डिटेल|डीटेल|और बता|बताओ|बताइए|बताइये|बता दो|हां|हाँ|(?<!\p{L})जी(?![\p{L}\p{M}])|ज़रूर|detail|more|tell|\byes\b|\bhaan?\b|batao/i],['other',/क्या|कैसे|कैसा|कैसी|कितन|कौन|क्यों|\b(?:what|how|which|why|who|kya|kaise|kitn\w)\b/i],['bye',/नहीं|ना$|ठीक है|ओके|\bok(?:ay)?\b|nahi|theek/i]];
// The same Hindi letter can be typed two ways; both sides are put in one form first.
const EARS=HEAR.map(([k,re])=>[k,new RegExp(re.source.normalize('NFC'),'iu')]);
export const understand=(t,digit)=>digit?({1:'more',2:'next',3:'bye',9:'repeat'})[digit]||'':EARS.find(([,re])=>re.test(String(t||'').normalize('NFC')))?.[0]||'';
const xml=(...x)=>`<?xml version="1.0" encoding="UTF-8"?><Response>${x.join('')}</Response>`,talk=(t,v=VOICE)=>`<Say ${v}>${esc(t.replace(/\s+/g,' ').trim())}</Say>`;
const HINTS='इंटर्नशिप है या फुल टाइम है, फुल टाइम, इंटर्नशिप, कितने महीने की है, वर्क फ्रॉम होम, और डिटेल बताओ, अभी रहने दो, मैं देखता हूँ, अगली जॉब, फिर से बोलो, सैलरी, लोकेशन, स्किल्स, रिज्यूमे';
// One turn of the call. i: which job, d: how much detail was given, n: turn, m: turns not understood in a row.
export function turn(call,url,heard,digit,{i=0,d=0,n=0,m=0}={}){
 const L=call.jobs,go=(t,o={})=>{const q={i,d,m:0,...o},u=url+'&'+new URLSearchParams({i:q.i,d:q.d,n:n+1,m:q.m});return xml(o.first||'',`<Gather input="speech dtmf" numDigits="1" language="hi-IN" speechTimeout="auto" timeout="6" actionOnEmptyResult="true" method="POST" hints="${esc(HINTS)}" action="${esc(u)}">${talk(t)}</Gather>`,talk('ठीक है सर, बाद में बात करते हैं।'),'<Hangup/>')};
 const end=t=>xml(talk(t),'<Hangup/>'),j=L[i=Math.min(Math.max(i|0,0),L.length-1)];
 // The opening is said before listening starts. Otherwise the "hello" people say on picking up cuts it off at once.
 if(!n)return go(ask(i,L.length),{first:talk(`नमस्ते सर, मैं Foothold से बोल रही हूं। ${call.total>1?`आपके लिए ${call.total} नई जॉब आई हैं।`:'आपके लिए एक नई जॉब आई है।'}`,VOICE)+talk(intro(j,0))});
 const w=understand(heard,digit);
 if(w==='bye')return end('अच्छा ठीक है सर। जॉब आपके ऐप में है, जब मन करे देख लीजिएगा। नमस्ते।');
 // Twilio's trial ends a call after ten steps, so the agent says goodbye itself before that.
 if(n>=8)return end((say[w]?say[w](j)+' ':'')+'बाकी सब आपके Foothold ऐप में है सर। नमस्ते।');
 if(!w)return m>=1?end('माफ़ कीजिए सर, आवाज़ साफ़ नहीं आ रही। जॉब आपके ऐप में है। नमस्ते।'):go('माफ़ कीजिए सर, ये मैं समझ नहीं पाई। आप स्किल्स, जगह, तारीख, या इंटर्नशिप है या फुल टाइम, ये पूछ सकते हैं। नहीं तो बोलिए, रहने दो।',{m:m+1});
 if(w==='repeat')return go(intro(j,0)+' '+ask(i,L.length));
 if(w==='next')return i+1<L.length?go(intro(L[i+1],1)+' '+ask(i+1,L.length),{i:i+1,d:0}):go('इसके बाद कोई नई जॉब नहीं है सर। इसी की और डिटेल बताऊं, या रहने दूं?');
 if(w==='more')return d<DETAIL.length?go(DETAIL[d](j)+(d+1<DETAIL.length?' और बताऊं?':' बस इतना ही लिखा है। कुछ और पूछना है?'),{d:d+1}):go('इससे ज़्यादा कंपनी ने नहीं लिखा है सर। कुछ और पूछना है, या रहने दूं?');
 return go(say[w](j)+' और कुछ बताऊं?')}
// A call is worth it for a confirmed 2027 job, or a recent one where only the batch or dates are missing. The rest come as ordinary alerts.
const SMALL=['Batch not stated','Internship dates not stated','Title says 2027'];
export const worthCall=(j,now=Date.now())=>(!j.deadline||Date.parse(j.deadline)+864e5>now)&&(j.level==='confirmed'||!!j.posted&&now-Date.parse(j.posted)<14*864e5&&(j.notes||[]).every(n=>SMALL.includes(n)));
const ist=(t=Date.now())=>new Date(t+198e5),PER_DAY=2;
export const goodHour=t=>{const h=ist(t).getUTCHours();return h>=9&&h<21};
const slim=j=>({company:j.company,title:j.title,location:j.location,type:j.type,level:j.level,skills:j.skills,posted:j.posted,deadline:j.deadline,cgpa:j.cgpa,notes:j.notes,group:j.group});
const all=async()=>(await db('feed?select=jobs')).flatMap(r=>Object.values(r.jobs));
async function ring(jobs,kind){const [sid,key,from,to]=['TWILIO_ACCOUNT_SID','TWILIO_AUTH_TOKEN','TWILIO_FROM','MY_PHONE'].map(k=>env(k)?.replace(/[\s-]/g,''));
 const call=(await db('calls',{method:'POST',prefer:'return=representation',body:{kind,jobs:{jobs:jobs.slice(0,3).map(slim),total:jobs.length},status:'starting'}}))[0],url=env('SUPABASE_URL')+'/functions/v1/call?c='+call.id;
 const post=async o=>{const r=await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`,{method:'POST',headers:{authorization:'Basic '+btoa(sid+':'+key),'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({To:to,From:from,StatusCallback:url+'&status=1',...o}),signal:AbortSignal.timeout(15000)});return{ok:r.ok,http:r.status,b:await r.json().catch(()=>({}))}};
 let r=await post({Url:url});
 // Some trial accounts refuse an outside address for the first step but accept the same words sent directly.
 if(!r.ok&&r.http===400&&![21211,21214,21219,21210,21608].includes(r.b.code))r=await post({Twiml:turn(call.jobs,url,'','',{})});
 const status=r.ok?'placed':'error '+(r.b.code||r.http);await db('calls?id=eq.'+call.id+'&status=eq.starting',{method:'PATCH',body:{status}});return status}
const claim=l=>l.length?db('called?on_conflict=job_id',{method:'POST',prefer:'resolution=ignore-duplicates,return=representation',body:l.map(j=>({job_id:j.id}))}):[];
export async function run({test}={}){if(!['TWILIO_ACCOUNT_SID','TWILIO_AUTH_TOKEN','TWILIO_FROM','MY_PHONE'].every(env))return'keys not added yet';
 const jobs=await all();if(test){const l=jobs.filter(j=>j.level==='confirmed').sort((a,b)=>(b.posted||'').localeCompare(a.posted||''));return ring((l.length?l:jobs).slice(0,2),'test')}
 const old=new Set((await db('called?select=job_id')).map(x=>x.job_id));if(!old.size){await claim(jobs);return'first run, old jobs skipped'}
 const now=Date.now(),fresh=jobs.filter(j=>!old.has(j.id)),good=fresh.filter(j=>worthCall(j,now));await claim(fresh.filter(j=>!good.includes(j)));
 if(!good.length)return'nothing to call about';if(!goodHour(now))return'waiting for daytime';
 const start=new Date(Math.floor((now+198e5)/864e5)*864e5-198e5).toISOString();if((await db('calls?select=id&kind=eq.new&created_at=gte.'+start)).length>=PER_DAY)return'enough calls today';
 const mine=new Set((await claim(good)).map(x=>x.job_id)),l=good.filter(j=>mine.has(j.id)).sort((a,b)=>(b.level==='confirmed')-(a.level==='confirmed'));return l.length?ring(l,'new'):'already taken'}
// How the last call went, by Twilio's own record: length, end state and error numbers. No phone number and no spoken words are returned.
async function last(){const sid=env('TWILIO_ACCOUNT_SID').trim(),at=p=>fetch('https://api.twilio.com/2010-04-01/Accounts/'+sid+p,{headers:{authorization:'Basic '+btoa(sid+':'+env('TWILIO_AUTH_TOKEN').trim())},signal:AbortSignal.timeout(15000)}).then(async r=>r.ok?r.json():{http:r.status,code:(await r.json().catch(()=>({}))).code});
 const [c,a,b]=await Promise.all([at('/Calls.json?PageSize=200'),at('.json'),at('/Balance.json')]),x=c.calls?.[0];if(!x)return c.http?c:{none:true};const n=await at('/Calls/'+x.sid+'/Notifications.json');
 const secs=c.calls.map(y=>+y.duration||0);
 return{calls:secs.length,totalSeconds:secs.reduce((p,y)=>p+y,0),wholeMinutes:secs.reduce((p,y)=>p+Math.ceil(y/60),0),lengths:secs,opened:a.date_created,balance:b.balance??b,currency:b.currency,prices:c.calls.map(y=>y.price),dates:c.calls.map(y=>y.start_time),account:a.type,status:x.status,seconds:x.duration,answeredBy:x.answered_by,errors:n.notifications?.map(e=>({code:e.error_code,level:e.log,text:String(e.message_text||'').replace(/\+?\d{7,}/g,'#').slice(0,400)}))??n}}
export async function call(q){const u=new URL(q.url),c=u.searchParams.get('c'),text=(x,s=200,t='text/plain')=>new Response(x,{status:s,headers:{'content-type':t+'; charset=utf-8'}});
 try{if(!c){const t=q.headers.get('x-check-token')||'';if(q.method!=='POST'||!/^[0-9a-f-]{36}$/.test(t)||await db('rpc/check_token',{method:'POST',body:{t}})!==true)return text('Not allowed',403);
   const b=await q.json().catch(()=>({}));if(b.last===true)return text(JSON.stringify(await last()));const r=await run({test:b.test===true});console.log(r);return text(r)}
  // Twilio's visits. The address holds a random id that works for one hour and opens only public job details.
  if(!/^[0-9a-f-]{36}$/.test(c))return text('Not found',404);const row=(await db('calls?select=id,jobs&id=eq.'+c+'&created_at=gte.'+new Date(Date.now()-36e5).toISOString()))[0];if(!row)return text('Not found',404);
  const f=new URLSearchParams(q.method==='POST'?(await q.text()).slice(0,8000):''),g=k=>Math.min(20,Math.max(0,parseInt(u.searchParams.get(k))||0));
  if(u.searchParams.get('status')){const s=f.get('CallStatus')||'';if(/^[a-z-]{4,12}$/.test(s))await db('calls?id=eq.'+c,{method:'PATCH',body:{status:s}});return text('ok')}
  // Only the meaning is logged, never the words.
  const heard=f.get('SpeechResult')||'';if(g('n'))console.log('turn',g('n'),heard?understand(heard)||'unclear':f.get('Digits')?'key':'silence');
  return text(turn(row.jobs,env('SUPABASE_URL')+'/functions/v1/call?c='+c,heard,f.get('Digits')||'',{i:g('i'),d:g('d'),n:g('n'),m:g('m')}),200,'text/xml')
 }catch(e){console.error(e.message);return c?text(xml(talk('माफ़ कीजिए सर, कुछ दिक्कत आ गई। जॉब आपके ऐप में है। नमस्ते।'),'<Hangup/>'),200,'text/xml'):text('Something went wrong',500)}}
