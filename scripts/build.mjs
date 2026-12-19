import {cp,mkdir,readdir,unlink} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
await mkdir(root+'dist',{recursive:true});
for(const name of ['app.js','core.js']){
  if((await readdir(root+'dist')).includes(name))await unlink(root+'dist/'+name);
}
for(const name of ['index.html','desktop.html','mobile.html'])await cp(root+'public/'+name,root+'dist/'+name);
console.log('Static prototype built in dist/');
