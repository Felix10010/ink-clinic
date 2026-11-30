// The editable ESM game in dist/ is also the source of the static deployment.
import {cpSync,existsSync,mkdirSync,realpathSync,rmSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const project=realpathSync(fileURLToPath(new URL('../',import.meta.url)));
const source=path.join(project,'dist'),destination=path.resolve(project,'site');
if(path.dirname(destination)!==project||path.basename(destination)!=='site')throw Error('Unexpected build destination');
if(!existsSync(path.join(source,'index.html')))throw Error('dist/index.html is missing');
if(existsSync(destination)){
 if(realpathSync(destination)!==destination)throw Error('Refusing to replace a linked build directory');
 rmSync(destination,{recursive:true,force:true});
}
mkdirSync(destination,{recursive:true});
cpSync(source,destination,{recursive:true});
console.log('Static site built at site/ (entry: site/index.html).');
