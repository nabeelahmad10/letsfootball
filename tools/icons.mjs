// Draws the Foothold mark as PNG files: a white F whose lime middle bar is the foothold. Same shapes as public/icon.svg.
import zlib from 'node:zlib';import fs from 'node:fs';
const ch=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(zlib.crc32(b));return Buffer.concat([l,b,c])};
const stem=(x,y)=>x>=19&&y>=14&&(x<28&&y<50||x<46&&y<23),flag=(x,y)=>x>=31&&x<43&&y>=28&&y<37;
function png(file,n,color){const S=4,raw=Buffer.alloc(n*(n*4+1));for(let y=0;y<n;y++)for(let x=0;x<n;x++){const s=[0,0,0,0];
  for(let i=0;i<S;i++)for(let j=0;j<S;j++){const c=color((x+(i+.5)/S)*64/n,(y+(j+.5)/S)*64/n);for(let k=0;k<4;k++)s[k]+=c[k]/S/S}raw.set(s.map(Math.round),y*(n*4+1)+1+x*4)}
  const h=Buffer.alloc(13);h.writeUInt32BE(n);h.writeUInt32BE(n,4);h.set([8,6,0,0,0],8);fs.writeFileSync('public/'+file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',h),ch('IDAT',zlib.deflateSync(raw)),ch('IEND',Buffer.alloc(0))]))}
const full=(x,y)=>stem(x,y)?[255,255,255,255]:flag(x,y)?[212,243,107,255]:[94,23,235,255];
png('icon-192.png',192,full);png('icon-512.png',512,full);
// Android shows only the shape of a notification badge, so this one is plain white on clear.
png('badge-96.png',96,(x,y)=>[255,255,255,stem(x*.7+9.6,y*.7+9.6)||flag(x*.7+9.6,y*.7+9.6)?255:0]);
