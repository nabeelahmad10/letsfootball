import zlib from 'node:zlib';import fs from 'node:fs';
const ch=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(zlib.crc32(b));return Buffer.concat([l,b,c])};
for(const n of [192,512]){const raw=Buffer.alloc(n*(n*3+1));for(let y=0;y<n;y++)for(let x=0;x<n;x++){const X=x*64/n,Y=y*64/n;let c=[94,23,235];if(Y<48&&((X>=16&&X<24&&Y>=35)||(X>=28&&X<36&&Y>=26)))c=[255,255,255];if(Y<48&&X>=40&&X<48&&Y>=16)c=[212,243,107];raw.set(c,y*(n*3+1)+1+x*3)}
const h=Buffer.alloc(13);h.writeUInt32BE(n);h.writeUInt32BE(n,4);h.set([8,2,0,0,0],8);fs.writeFileSync(`public/icon-${n}.png`,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',h),ch('IDAT',zlib.deflateSync(raw)),ch('IEND',Buffer.alloc(0))]))}
