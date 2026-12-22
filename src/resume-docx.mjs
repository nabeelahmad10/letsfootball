// Fills Harvard's original Word file. Page set-up, styles and paragraph spacing stay as they are in the original.
import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';
import {vendor,skillRows} from './resume-tex.mjs';import {normalise,safeUrl} from '../public/resume.js';
const lines=t=>String(t||'').split('\n').map(s=>s.replace(/^\s*[-•*]\s+/,'').trim()).filter(Boolean),has=o=>Object.values(o||{}).some(v=>String(v||'').trim());
const X=s=>String(s??'').replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
export function unzip(b){let e=b.length-22;while(e>=0&&b.readUInt32LE(e)!==0x06054b50)e--;let n=b.readUInt16LE(e+10),o=b.readUInt32LE(e+16);const f=[];while(n--){const m=b.readUInt16LE(o+10),z=b.readUInt32LE(o+20),nl=b.readUInt16LE(o+28),l=b.readUInt32LE(o+42),name=b.toString('utf8',o+46,o+46+nl),s=l+30+b.readUInt16LE(l+26)+b.readUInt16LE(l+28),d=b.subarray(s,s+z);f.push([name,m?zlib.inflateRawSync(d):Buffer.from(d)]);o+=46+nl+b.readUInt16LE(o+30)+b.readUInt16LE(o+32)}return f}
export function zip(files){const a=[],c=[];let o=0;for(const [name,d] of files){const n=Buffer.from(name),z=zlib.deflateRawSync(d),h=Buffer.alloc(26);h.writeUInt16LE(20,0);h.writeUInt16LE(0x800,2);h.writeUInt16LE(8,4);h.writeUInt16LE(0x21,8);h.writeUInt32LE(zlib.crc32(d),10);h.writeUInt32LE(z.length,14);h.writeUInt32LE(d.length,18);h.writeUInt16LE(n.length,22);
  a.push(Buffer.from('PK\x03\x04'),h,n,z);const t=Buffer.alloc(14);t.writeUInt32LE(o,10);c.push(Buffer.from('PK\x01\x02\x14\x00'),h,t,n);o+=30+n.length+z.length}
  const cd=Buffer.concat(c),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(files.length,8);e.writeUInt16LE(files.length,10);e.writeUInt32LE(cd.length,12);e.writeUInt32LE(o,16);return Buffer.concat([...a,cd,e])}
const run=(t,b,i)=>`<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>${b?'<w:b/>':''}${i?'<w:i/>':''}</w:rPr>${t==='\t'?'<w:tab/>':`<w:t xml:space="preserve">${X(t)}</w:t>`}</w:r>`;
const rich=s=>String(s).split(/\*\*(.+?)\*\*/).map((x,i)=>x&&run(x,i%2)).join('');
export function makeDocx(raw){
  const p=normalise(raw),files=unzip(fs.readFileSync(path.join(vendor,'harvard','2025-template_bullet.docx'))),doc=files.find(f=>f[0]==='word/document.xml'),x=doc[1].toString('utf8'),re=/<w:p[ >][\s\S]*?<\/w:p>/g,P=x.match(re);
  if(P.length!==50||!/Firstname/.test(P[1])||!/Harvard/.test(P[9]))throw new Error('Harvard original changed');
  const start=x.indexOf(P[0]),end=x.lastIndexOf(P[49])+P[49].length;
  // Same paragraph, new words. Right-hand text uses a right tab at the original edge, so any length lines up.
  const fill=(i,runs,right)=>{let ppr=(P[i].match(/<w:pPr>[\s\S]*?<\/w:pPr>/)||[''])[0].replace(/<w:sectPr[\s\S]*?<\/w:sectPr>/,'');if(right){ppr=ppr.replace(/<w:tabs>[\s\S]*?<\/w:tabs>/,'<w:tabs><w:tab w:val="right" w:pos="10680"/></w:tabs>');}return`<w:p>${ppr}${runs}</w:p>`};
  const two=(i,a,b,bold)=>a||b?fill(i,run(a||'',bold)+(b?run('\t')+run(b):''),true):'',gap=P[21].replace(/<w:sectPr[\s\S]*?<\/w:sectPr>/,''),head=t=>fill(8,run(t));
  const mail=p.email?`<w:hyperlink r:id="rId11">${run(p.email)}</w:hyperlink>`:'';
  const c=[p.city&&run(p.city),mail,p.phone&&run(p.phone),...[p.linkedin,p.github,p.coding,p.site].filter(safeUrl).map(u=>run(safeUrl(u).replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,'')))].filter(Boolean).join(run(' • '));
  const o=[P[0],fill(1,run(p.name,true)),...P.slice(2,6),fill(6,c),P[7]];
  const sch=[p.class12&&`Class 12: ${p.class12}`,p.class10&&`Class 10: ${p.class10}`].filter(Boolean).join(', ');
  if(p.college||p.degree||sch){o.push(head('Education'));if(p.college||p.degree)o.push(two(9,p.college||p.degree,p.collegePlace,true),two(10,[p.college&&p.degree,p.cgpa&&`CGPA: ${p.cgpa}/10`].filter(Boolean).join('. '),p.years));if(sch)o.push(gap,two(16,p.school||'School','',true),two(17,sch,''));o.push(gap)}
  const ex=p.experience.filter(has),pr=p.projects.filter(has),bul=t=>lines(t).map(b=>fill(24,rich(b)));
  if(ex.length){o.push(head('Experience'));for(const e of ex)o.push(two(22,e.org||e.role,e.place,true),two(23,e.org?e.role:'',e.dates,true),...bul(e.bullets),gap)}
  if(pr.length){o.push(head('Projects'));for(const e of pr){const u=safeUrl(e.link);o.push(two(22,e.name||'Project',u?u.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,''):'',true),two(23,e.tech,e.dates,true),...bul(e.bullets),gap)}}
  if(lines(p.achievements).length)o.push(head('Honors & Achievements'),...bul(p.achievements),gap);
  const sk=skillRows(p);if(sk.length)o.push(fill(43,run('Skills',true)).replace('<w:ind w:left="3951"/>','<w:jc w:val="center"/>'),...sk.map(([g,l])=>fill(44,run(g+': ',true)+run(l.join(', ')))));
  // The original's first section sets page 1's margins, so the whole resume uses it. The later breaks only split the sample text.
  doc[1]=Buffer.from(x.slice(0,start)+o.join('')+x.slice(end).replace(/<w:sectPr[\s\S]*?<\/w:sectPr>/,()=>x.match(/<w:sectPr[\s\S]*?<\/w:sectPr>/)[0]));
  const edit=(n,f)=>{const q=files.find(z=>z[0]===n);if(q)q[1]=Buffer.from(f(q[1].toString('utf8')))};
  for(const n of ['word/_rels/document.xml.rels','docProps/app.xml'])edit(n,s=>s.replaceAll('mailto:youremail@college.harvard.edu',()=>'mailto:'+X(encodeURI(p.email||''))));
  edit('docProps/core.xml',s=>s.replace(/(<dc:creator>)[^<]*/,(_,a)=>a+X(p.name)).replace(/(<cp:lastModifiedBy>)[^<]*/,(_,a)=>a+X(p.name)));
  return zip(files)}
