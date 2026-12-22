// Builds public/tex from BusyTeX and the LaTeX files the laptop app already uses: node tools/webtex.mjs <folder with busytex.js and busytex.wasm>
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import zlib from 'node:zlib';import crypto from 'node:crypto';import {createRequire} from 'node:module';import {vendor,preamble} from '../src/resume-tex.mjs';
const B=process.argv[2],out='public/tex',data=path.join(vendor,'tectonic/cache/bundles/data'),D=path.join(data,fs.readdirSync(data)[0]),read=f=>fs.readFileSync(path.join(D,f));
const js=fs.readFileSync(B+'/busytex.js','utf8'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'pd-tex-'));fs.writeFileSync(tmp+'/b.cjs',js+'\nmodule.exports=busytex;');fs.writeFileSync(tmp+'/e.cjs',fs.readFileSync(out+'/engine.js'));
const rq=createRequire(import.meta.url),busytex=rq(tmp+'/b.cjs'),E=rq(tmp+'/e.cjs'),wasm=await WebAssembly.compile(fs.readFileSync(B+'/busytex.wasm')),names=fs.readdirSync(D);
const ini=Object.fromEntries(names.filter(f=>/\.(ini|ltx|tex|cfg|def|fd|sty|dat|txt|tfm)$/.test(f)).map(f=>[f,read(f)]));ini['language.dat']=Buffer.from('english hyphen.tex\n=usenglish\n=USenglish\n=american\ndumylang dumyhyph.tex\nnohyphenation zerohyph.tex\n');
const f=await E.texRun(busytex,wasm,['xelatex','-ini','-etex','-interaction=nonstopmode','xelatex.ini'],ini),fmt=f.read('/w/xelatex.fmt');if(!fmt)throw new Error(f.log.slice(-800));
const font=/^(Roboto|SourceSans|FontAwesome)/,only=/^(hyph-|loadhyph-|dehyp|hyphen\.|latex\.ltx|expl3-code|UnicodeData|CaseFold|SpecialC|glyphtounicode|.*\.(pat|ini|bst|dat)$)/;
const base={'xelatex.fmt':fmt},awesome={'/w/awesome-cv.cls':fs.readFileSync(path.join(vendor,'awesome/awesome-cv.cls'))},deedy={'/w/deedy-resume-openfont.cls':fs.readFileSync(path.join(vendor,'deedy/deedy-resume-openfont.cls'))},algo={};
const pfb=new Set(names.filter(n=>n.endsWith('.pfb')));
for(const n of names){if(only.test(n))continue;const b=n==='pdftex.map'?Buffer.from(read(n).toString('latin1').split('\n').filter(l=>pfb.has((l.match(/<<?\[?([^\s<]+\.pfb)/)||[])[1])).join('\n')+'\n'):read(n);
  if(/^FontAwesome/.test(n)){algo[n]=awesome[n]=b}else if(font.test(n))awesome[n]=b;else base[n]=b}
base['glyphtounicode.tex']=Buffer.from('% not needed by XeTeX\n');
for(const d of ['lato','raleway'])for(const n of fs.readdirSync(path.join(vendor,'deedy/fonts',d)))deedy[`/w/fonts/${d}/${n}`]=fs.readFileSync(path.join(vendor,'deedy/fonts',d,n));
for(const o of fs.readdirSync(out))if(o.endsWith('.gz'))fs.unlinkSync(out+'/'+o);
const P={},save=(n,b)=>{const z=zlib.gzipSync(b,{level:9}),file=n+'-'+crypto.createHash('sha256').update(z).digest('hex').slice(0,10)+'.gz';fs.writeFileSync(out+'/'+file,z);P[n]={file,size:z.length};console.log(n,(z.length/1048576).toFixed(2)+' MB')};
const pack=o=>{const e=Object.entries(o),h=Buffer.from(JSON.stringify(e.map(([k,b])=>[k,b.length]))),l=Buffer.alloc(4);l.writeUInt32BE(h.length);return Buffer.concat([l,h,...e.map(x=>x[1])])};
save('engine',fs.readFileSync(B+'/busytex.wasm'));save('base',pack(base));save('algo',pack(algo));save('awesome',pack(awesome));save('deedy',pack(deedy));
fs.writeFileSync(out+'/busytex.js',js);fs.writeFileSync(out+'/packs.js','const PACKS='+JSON.stringify(P)+';\nif(typeof module!=="undefined")module.exports=PACKS;\n');fs.writeFileSync(out+'/preambles.json',JSON.stringify(Object.fromEntries(['jake','algo','awesome','deedy'].map(k=>[k,preamble(k)]))));
fs.rmSync(tmp,{recursive:true,force:true});
