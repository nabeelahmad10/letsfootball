// Builds the online copy into site/: the app's pages, which read the list from the online checker. No profile, resume or tracker data exists here.
import fs from 'node:fs';
const FEED=process.env.FEED_URL||JSON.parse(fs.readFileSync('config/feed.json')).url;
fs.rmSync('site',{recursive:true,force:true});fs.cpSync('public','site',{recursive:true});
const h=fs.readFileSync('site/index.html','utf8'),x=h.replace('<meta charset="utf-8">',`<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; frame-src blob:; connect-src 'self' ${new URL(FEED).origin}; base-uri 'none'; form-action 'none'"><meta name="pd-online" content="${FEED}">`);if(x===h)throw new Error('index.html changed');
fs.writeFileSync('site/index.html',x);const w=fs.readFileSync('site/sw.js','utf8'),y=w.replace("FEED='api/data'",`FEED='${FEED}'`);if(w===y)throw new Error('sw.js changed');fs.writeFileSync('site/sw.js',y);fs.writeFileSync('site/.nojekyll','');console.log('site ready, list from '+new URL(FEED).host);
