import {cp,mkdir,readdir,unlink} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
await mkdir(root+'dist',{recursive:true});
for(const name of ['app.js','core.js']){
  if((await readdir(root+'dist')).includes(name))await unlink(root+'dist/'+name);
}
await cp(root+'public/index.html',root+'dist/index.html');
console.log('Static prototype built in dist/');
