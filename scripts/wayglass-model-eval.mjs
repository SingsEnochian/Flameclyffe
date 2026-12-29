import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url);
const {evaluateFrozen}=require('../lib/wayglass-model-eval.cjs');

const flags=Object.fromEntries(process.argv.slice(2).reduce((pairs,item,index,all)=>{
  if(item.startsWith('--')&&all[index+1]&&!all[index+1].startsWith('--'))pairs.push([item.slice(2),all[index+1]]);
  return pairs;
},[]));
if(!flags.tasks||!flags.candidates||!flags.keys||!flags.experiment){
  console.error('Usage: node scripts/wayglass-model-eval.mjs --tasks tasks.jsonl --candidates frozen.jsonl --keys keys.jsonl --experiment ID [--output receipt.json]');
  process.exitCode=2;
}else{
  const parseJsonl=(data,file)=>data.split(/\r?\n/).filter(Boolean).map((line,index)=>{
    try{return JSON.parse(line);}catch(error){throw new SyntaxError(file+':'+(index+1)+': '+error.message);}
  });
  // Preserve the candidate file digest before opening evaluation keys.
  const candidateBytes=await readFile(flags.candidates,'utf8');
  const candidateFileDigest='sha256:'+createHash('sha256').update(candidateBytes).digest('hex');
  const candidates=parseJsonl(candidateBytes,flags.candidates);
  const tasks=parseJsonl(await readFile(flags.tasks,'utf8'),flags.tasks);
  const keys=parseJsonl(await readFile(flags.keys,'utf8'),flags.keys);
  const receipt=evaluateFrozen({tasks,candidates,keys,experiment_id:flags.experiment,candidate_file_digest:candidateFileDigest});
  if(flags.output)await writeFile(flags.output,JSON.stringify(receipt,null,2)+'\n');
  console.log(JSON.stringify(receipt));
}
