// Runs LaTeX (XeTeX, then xdvipdfmx) inside the browser. The same LaTeX files as the app on the computer, so the PDF is the same.
const CNF=`TEXMF=/t
TEXINPUTS=.:/t
TEXFORMATS=.:/t
TFMFONTS=/t
VFFONTS=/t
T1FONTS=.:/t
OPENTYPEFONTS=.:/t
TTFONTS=.:/t
ENCFONTS=/t
MISCFONTS=/t
TEXFONTMAPS=/t
DVIPDFMXINPUTS=/t
CMAPFONTS=/t
main_memory=5000000
extra_mem_bot=2000000
font_mem_size=8000000
pool_size=6250000
buf_size=200000
hash_extra=600000
max_strings=500000
string_vacancies=90000
save_size=100000
stack_size=10000
nest_size=1000
param_size=20000
trie_size=1000000
hyph_size=8191
trie_op_size=35111
expand_depth=10000
max_in_open=15
shell_escape=f
openout_any=p
openin_any=p
`;
// One program run in a fresh memory. files: {name: bytes}; plain names go in /t, others keep their path.
async function texRun(busytex,wasm,args,files){let log='';const cfg={thisProgram:'/bin/busytex',noInitialRun:true,preRun:[()=>Object.assign(cfg.ENV,{TEXMFCNF:'/t',FONTCONFIG_PATH:'/t',TEXMFLOG:'/tmp/x.log'})],print:t=>log+=t+'\n',printErr:t=>log+=t+'\n',instantiateWasm(i,ok){WebAssembly.instantiate(wasm,i).then(ok);return{}},onAbort:e=>log+='ABORT '+e};
  const M=await busytex(cfg),FS=M.FS,dir=d=>d.split('/').slice(1).reduce((a,x)=>{a+='/'+x;if(!FS.analyzePath(a).exists)FS.mkdir(a);return a},'');
  for(const d of ['/bin','/t','/w'])dir(d);FS.writeFile('/bin/busytex','');FS.chmod('/bin/busytex',0o755);FS.writeFile('/t/texmf.cnf',CNF);
  for(const [n,b] of Object.entries(files)){const p=n[0]==='/'?n:'/t/'+n;dir(p.slice(0,p.lastIndexOf('/')));FS.writeFile(p,b)}FS.chdir('/w');
  let code;try{code=M.callMain(args)}catch(e){code=-1;log+=e?.message||e}try{M._flush_streams?.()}catch{}
  return{code,log,read:n=>FS.analyzePath(n).exists?FS.readFile(n):null}}
// The page count sits in the last block of LaTeX's own output file.
function pageCount(x){const v=new DataView(x.buffer,x.byteOffset,x.length);let i=x.length-1;while(x[i]===223)i--;return v.getUint16(v.getUint32(i-4)+27)}
const same=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((x,i)=>x===b[i]);
async function texToPdf(busytex,wasm,files,tex,step=()=>{}){const f={...files,'/w/r.tex':new TextEncoder().encode(tex)};let xdv;
  for(let i=0;i<4;i++){step(i);const r=await texRun(busytex,wasm,['xelatex','--no-shell-escape','-interaction=nonstopmode','-halt-on-error','-no-pdf','-fmt','/t/xelatex.fmt','r.tex'],f);xdv=r.read('/w/r.xdv');
    if(!xdv||r.code)throw new Error((r.log.match(/^!.*$/m)||['LaTeX stopped'])[0]);let stable=true;for(const e of ['/w/r.aux','/w/r.out']){const b=r.read(e);if(b){if(!same(f[e],b))stable=false;f[e]=b}}if(stable)break}
  const r=await texRun(busytex,wasm,['xdvipdfmx','-o','r.pdf','r.xdv'],{...f,'/w/r.xdv':xdv}),pdf=r.read('/w/r.pdf');if(!pdf||r.code)throw new Error('The PDF could not be written.');
  return{pdf,pages:pageCount(xdv),log:r.log}}
// Pack: 4-byte length, JSON list of [name,size], then the files.
function unpack(u){const n=new DataView(u.buffer,u.byteOffset).getUint32(0),l=JSON.parse(new TextDecoder().decode(u.subarray(4,4+n))),o={};let p=4+n;for(const [k,s] of l){o[k]=u.subarray(p,p+s);p+=s}return o}
if(typeof module!=='undefined')module.exports={texRun,texToPdf,unpack};
