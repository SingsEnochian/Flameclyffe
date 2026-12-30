import fs from 'node:fs';import crypto from 'node:crypto';import {createWyrdruneRuntime} from '../../../lib/wyrdrune/runtime.mjs';
const rows=JSON.parse(fs.readFileSync(process.argv[2]+'/tests.json','utf8'));
const runtime=createWyrdruneRuntime({hashSource:x=>crypto.createHash('sha256').update(x).digest('hex')});
let report={};for(const k of ['reference','context24','context64']){
 let valid=0,correct=0;for(const r of rows){
  try{const res=await runtime.execute(runtime.compile(r[k]));if(res.receipts.length===8&&res.output.length===1){valid++;correct+=Math.abs(res.output[0]-r.expected)<1e-9;}}catch(e){console.error(k,r.day,e.message)}
 }report[k]={total:rows.length,valid,correct};
}
console.log(JSON.stringify(report,null,2));fs.writeFileSync(process.argv[2]+'/runtime.json',JSON.stringify(report,null,2));
