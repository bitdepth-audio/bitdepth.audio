import {makeWorldRules} from './world-rules.js';
import {mkdir,writeFile,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'.generated');
async function evolve(){
 let rules=makeWorldRules(Math.floor(Date.now()/90000));
 await mkdir(dir,{recursive:true});
 for(let [name,content] of [['world.json',JSON.stringify(rules)],['world.js','export default '+JSON.stringify(rules)+';\n']]){
  await writeFile(path.join(dir,name+'.tmp'),content);await rename(path.join(dir,name+'.tmp'),path.join(dir,name));
 }
}
await evolve();
setInterval(()=>evolve().catch(()=>{}),90000);
