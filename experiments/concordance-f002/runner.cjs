#!/usr/bin/env node
'use strict';
// Node 22+, no external packages. Oracle is never opened by this program.
const fs=require('node:fs');
const crypto=require('node:crypto');
const {solveCase}=require('./solver.cjs');
const sha=s=>crypto.createHash('sha256').update(s,'utf8').digest('hex');
const canonical=value=>{
 if(value===null)return 'null';
 if(typeof value==='string'){if(!/^[\x20-\x7E]*$/.test(value))throw Error('only printable ASCII accepted');return JSON.stringify(value);}
 if(typeof value==='boolean')return value?'true':'false';
 if(typeof value==='number'){if(!Number.isSafeInteger(value))throw Error('unsafe integer');return String(value);}
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(typeof value==='object')return '{'+Object.keys(value).sort().map(k=>canonical(k)+':'+canonical(value[k])).join(',')+'}';
 throw Error('unsupported JSON value');
};
const parseFrozen=path=>{
 const raw=fs.readFileSync(path,'utf8'),parsed=JSON.parse(raw);
 if(raw!==canonical(parsed))throw Error('corpus not canonical: reject duplicate keys, unsupported fields or formatting');
 if(!parsed||!Array.isArray(parsed.cases)||parsed.cases.length!==37)throw Error('unexpected corpus shape/count');
 const seen=new Set();
 for(const x of parsed.cases){
   if(Object.keys(x).sort().join(',')!=='case_id,inputs,model_kind,variant_id')throw Error('unexpected case keys');
   const key=x.case_id+'/'+x.variant_id;
   if(seen.has(key))throw Error('duplicate case identity');
   seen.add(key);
 }
 return {raw,parsed};
};
const run=corpusPath=>{
 const {raw,parsed}=parseFrozen(corpusPath);
 const results=parsed.cases.map(c=>{
   const out=solveCase(c);
   return {...out,input_sha256:sha(canonical(c))};
 });
 return {corpus_sha256:sha(raw),results};
};
const main=()=>{
 const [corpusPath,outPath,receiptPath,sourceCommit]=process.argv.slice(2);
 if(!sourceCommit||!corpusPath||!outPath||!receiptPath){
   console.error('usage: node runner.cjs corpus.json results.json receipt.json pinned_source_commit');
   process.exitCode=2;return;
 }
 const result=run(corpusPath),bytes=canonical(result);
 fs.writeFileSync(outPath,bytes,'utf8');
 const receipt={
  scope:'Wayglass-side F002 execution (oracle not loaded)',
  reference_commit:'953d4b3e759ec42479c87f222f45dafdef2ebcf9',
  source_commit:sourceCommit,
  runtime:process.version,platform:process.platform,arch:process.arch,
  command:'node experiments/concordance-f002/runner.cjs <frozen-corpus> <results> <receipt> <source-commit>',
  timestamp_utc:new Date().toISOString(),
  corpus_sha256:result.corpus_sha256,
  results_sha256:sha(bytes),
  case_count:result.results.length,error_count:0,oracle_read_by_runner:false,
  dependencies:'Node built-ins only'
 };
 fs.writeFileSync(receiptPath,canonical(receipt),'utf8');
 console.log(JSON.stringify({case_count:receipt.case_count,corpus_sha256:receipt.corpus_sha256,
   results_sha256:receipt.results_sha256,receipt:receiptPath},null,2));
};
if(require.main===module)main();
module.exports={run,canonical,parseFrozen};
