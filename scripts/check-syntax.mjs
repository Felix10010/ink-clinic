import {readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const root=fileURLToPath(new URL('../dist/',import.meta.url));
function scriptsAt(directory){return readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
 const file=path.join(directory,entry.name);
 if(entry.isDirectory())return scriptsAt(file);
 return entry.isFile()&&/\.(?:js|mjs)$/.test(entry.name)?[file]:[];
});}
const files=scriptsAt(root).sort();
for(const file of files){
 const result=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});
 if(result.error||result.status!==0){console.error(result.stderr||result.error?.message||`Syntax check failed: ${file}`);process.exit(result.status||1);}
}
console.log(`Syntax checked all ${files.length} application modules (including nested vendor modules).`);
