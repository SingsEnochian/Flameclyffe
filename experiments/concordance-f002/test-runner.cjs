'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const {canonical}=require('./runner.cjs');
const sha=s=>crypto.createHash('sha256').update(s,'utf8').digest('hex');
const entries=Array.from({length:37},(_,i)=>({
 case_id:'C005',variant_id:'synthetic-'+String(i).padStart(2,'0'),
 model_kind:'function',inputs:{domain:[0,1],table:[0,1]}
}));
const source=canonical({cases:entries,corpus_id:'synthetic-not-the-private-benchmark',version:'test-only'});
test('Node runner writes 37 hashed, exact outputs and an execution receipt',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'f002-smoke-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const [input,out,receipt]=['corpus.json','results.json','receipt.json'].map(f=>path.join(dir,f));
 fs.writeFileSync(input,source);
 const r=spawnSync(process.execPath,[path.join(__dirname,'runner.cjs'),input,out,receipt,'synthetic-source-pin'],{encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);
 const outputBytes=fs.readFileSync(out,'utf8'),result=JSON.parse(outputBytes);
 const recorded=JSON.parse(fs.readFileSync(receipt,'utf8'));
 assert.equal(result.results.length,37);
 assert.equal(result.corpus_sha256,sha(source));
 assert.equal(recorded.results_sha256,sha(outputBytes));
 assert.equal(recorded.oracle_read_by_runner,false);
 assert.equal(recorded.case_count,37);
 for(let i=0;i<37;i++){
  assert.equal(result.results[i].input_sha256,sha(canonical(entries[i])));
  assert.deepEqual(result.results[i].answer,{status:'solved',fixed_points:[0,1],selection:'unspecified'});
 }
});
test('noncanonical corpus is rejected, not reinterpreted',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'f002-guard-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const input=path.join(dir,'bad.json');fs.writeFileSync(input,source+'\n');
 const r=spawnSync(process.execPath,[path.join(__dirname,'runner.cjs'),input,path.join(dir,'r.json'),path.join(dir,'receipt.json'),'synthetic-pin'],{encoding:'utf8'});
 assert.notEqual(r.status,0);
 assert.match(r.stderr,/not canonical/);
});
