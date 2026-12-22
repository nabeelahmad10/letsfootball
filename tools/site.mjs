// Builds the online copy into site/: the app's pages plus the latest list. No profile, resume or tracker data exists here.
import fs from 'node:fs';import path from 'node:path';import {load} from '../src/collect.mjs';
const l=load(),health=Object.values(l.health);if(!health.some(h=>h.lastOk))throw new Error('No feed data, so nothing is published.');
fs.rmSync('site',{recursive:true,force:true});fs.cpSync('public','site',{recursive:true});fs.mkdirSync('site/api');fs.mkdirSync('site/state');
fs.writeFileSync('site/api/data',JSON.stringify({jobs:Object.values(l.jobs).map(({src,...j})=>j),health,skipped:l.skipped,closed:l.closed,drives:JSON.parse(fs.readFileSync('config/drives.json')),checking:false}));
for(const f of ['jobs','health','skipped','closed'])fs.writeFileSync(path.join('site/state',f+'.json'),JSON.stringify(l[f]));
const h=fs.readFileSync('site/index.html','utf8'),x=h.replace('<meta charset="utf-8">',`<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'; base-uri 'none'; form-action 'none'"><meta name="pd-online" content="1">`);if(x===h)throw new Error('index.html changed');
fs.writeFileSync('site/index.html',x);fs.writeFileSync('site/.nojekyll','');console.log(`site: ${Object.keys(l.jobs).length} jobs, ${health.filter(h=>h.ok).length}/${health.length} feeds`);
