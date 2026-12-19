import {cp,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
await mkdir(root+'dist',{recursive:true});
for(const name of ['index.html','app.js','core.js'])await cp(root+'public/'+name,root+'dist/'+name);
console.log('Static prototype built in dist/');
