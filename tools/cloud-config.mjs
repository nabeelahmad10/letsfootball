// Writes the company list and hand-checked drives into a form the online checker can load.
import fs from 'node:fs';const r=f=>JSON.stringify(JSON.parse(fs.readFileSync('config/'+f+'.json','utf8')));
fs.writeFileSync('src/cloud-config.mjs','export const companies='+r('companies')+';\nexport const drives='+r('drives')+';\n');
