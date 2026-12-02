import {spawn} from 'node:child_process';
import {readFile,writeFile,rename} from 'node:fs/promises';
import {createEightfoldLoom,restoreEightfoldLoom} from '../../apps/wayglass/src/eightfold-loom.mjs';
import {fileURLToPath} from 'node:url';
const [backend,filename,shotArg='128']=process.argv.slice(2);
const shots=Number(shotArg);
if(!backend||!filename||!Number.isSafeInteger(shots)||shots<1)throw Error('Usage: node run-loom.mjs BACKEND CHECKPOINT SHOTS');
let saved;
try{saved=JSON.parse(await readFile(filename,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
const loom=saved?restoreEightfoldLoom(saved.loom):createEightfoldLoom();
let jobId=saved?.jobId;
async function persist(){await writeFile(filename+'.tmp',JSON.stringify({loom:loom.snapshot(),jobId,backend,shots}),{mode:0o600});await rename(filename+'.tmp',filename);}
if(saved?.jobId&&(saved.backend!==backend||saved.shots!==shots))throw Error('Resume with original backend and shots');
const request=loom.prepare();await persist();
const child=spawn(process.env.PYTHON||'python',[fileURLToPath(new URL('./ibm_transport.py',import.meta.url))],{stdio:['pipe','pipe','inherit']});
const done=new Promise((resolve,reject)=>{child.on('error',reject);child.on('close',code=>code===0?resolve():reject(Error('IBM transport exit '+code)));});
done.catch(()=>{});
child.stdin.end(JSON.stringify({...request,backend,shots,jobId}));
let buffer='',result;
for await(const chunk of child.stdout){buffer+=chunk;let i;while((i=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,i);buffer=buffer.slice(i+1);const event=JSON.parse(line);if(event.counts)result=event;else{jobId=event.jobId;await persist();}}}
await done;
if(!result)throw Error('Missing measurement result');
const receipt=loom.accept({...result,cycle:request.cycle});jobId=undefined;await persist();
console.log(JSON.stringify({cycle:request.cycle,jobId:result.jobId,nextQasm:receipt.becoming.nextQasm}));
