import {readdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,relative,extname} from 'node:path';
import {createHash} from 'node:crypto';

const root=fileURLToPath(new URL('..',import.meta.url)),images=[];
async function walk(directory){
  for(const entry of await readdir(directory,{withFileTypes:true})){
    const file=resolve(directory,entry.name);
    if(entry.isDirectory()){await walk(file);continue;}
    if(!/\.(png|jpe?g|webp|svg)$/i.test(entry.name))continue;
    const data=await readFile(file),path=relative(root,file).replaceAll('\\','/');
    const item={path,kind:path.startsWith('docs/evidence/')?(entry.name.startsWith('material-')?'original generated texture export':'game verification capture'):'original editable artwork',bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')};
    if(extname(file)==='.png'&&data.length>=24){item.width=data.readUInt32BE(16);item.height=data.readUInt32BE(20);}
    images.push(item);
  }
}
await walk(resolve(root,'assets'));await walk(resolve(root,'docs/evidence'));
images.sort((a,b)=>a.path.localeCompare(b.path));
await writeFile(resolve(root,'docs/IMAGE-MANIFEST.json'),JSON.stringify({generatedAt:new Date().toISOString(),description:'Tracked source artwork, exported procedural maps and retained verification captures. See IMAGE-REGISTER.md and VERIFICATION.md for provenance and test context.',images},null,2)+'\n');
console.log(`Indexed ${images.length} image files with SHA-256 checksums.`);
