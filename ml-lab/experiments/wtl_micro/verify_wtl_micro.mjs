// Usage: node verify_wtl_micro.mjs OUTPUT_DIR
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createWyrdruneRuntime} from '../../../lib/wyrdrune/runtime.mjs';
const p=process.argv[2],read=n=>JSON.parse(fs.readFileSync(path.join(p,n),'utf8'));
const d=read('corpus.json'), samples=read('completions.json');
const runtime=createWyrdruneRuntime({hashSource:x=>crypto.createHash('sha256').update(x).digest('hex')});
async function check(r) {
  try {
    const result=await runtime.execute(runtime.compile(r.source));
    const valid=result.receipts.length===8&&result.output.length===1;
    return {valid,correct:valid&&typeof result.output[0]==='number'&&Math.abs(result.output[0]-r.expected)<1e-10};
  } catch {return {valid:false,correct:false};}
}
const corpus={},generation={};
for(const [split,rows] of Object.entries(d)){
  const c={total:rows.length,valid:0,correct:0};
  for(const r of rows){const result=await check(r);c.valid+=result.valid;c.correct+=result.correct;}
  corpus[split]=c;
  if(c.correct!==c.total)throw Error('Synthetic source failed verification');
}
for(const model of ['bigram','neural']){
  const rows=samples.filter(r=>r.model===model),c={total:rows.length,valid:0,correct:0,ended:0,exact:0};
  for(const r of rows){const result=await check(r);c.valid+=result.valid;c.correct+=result.correct;c.ended+=r.ended;c.exact+=r.exact;}
  generation[model]=c;
}
const report={corpus,generation};
console.log(JSON.stringify(report,null,2));
