// Reads the original templates from vendor/ for the laptop. The filling itself is shared with the browser: public/tex-fill.js.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {fillTex} from '../public/tex-fill.js';
export {tex,skillRows} from '../public/tex-fill.js';
export const vendor=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','vendor');
export const preamble=(k,f=k==='deedy'?'deedy_resume-openfont.xtx':'resume.tex')=>{const s=fs.readFileSync(path.join(vendor,k,f),'utf8');return s.slice(0,s.indexOf('\\begin{document}'))};
export const makeTex=(key,raw)=>fillTex(key,raw,preamble);
