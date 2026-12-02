import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,readdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {runEncounter} from './run-loom.mjs';
import {makeCheckpoint,recoverCheckpoint,digest,commitLoomReturn,persistCheckpoint} from './loom-return.mjs';
import {createEightfoldLoom} from '../../apps/wayglass/src/eightfold-loom.mjs';

const result={type:'measurement',jobId:'fixture-job',backend:'fixture-qpu',source:'ibm-runtime',counts:{'000':64,'111':64},orderedShots:[...Array(64).fill('000'),...Array(64).fill('111')]};
async function temporary(fn){const dir=await mkdtemp(join(tmpdir(),'loom-test-'));try{await fn(join(dir,'checkpoint.json'),dir);}finally{await rm(dir,{recursive:true,force:true});}}
test('Composer preparation cannot overwrite an existing organ checkpoint',()=>temporary(async filename=>{
  const checkpoint=makeCheckpoint({loom:createEightfoldLoom(),stage:'prepared'});
  await persistCheckpoint(filename,checkpoint);const original=await readFile(filename,'utf8');
  await assert.rejects(promisify(execFile)(process.execPath,[fileURLToPath(new URL('./composer-encounter.mjs',import.meta.url)),'prepare',filename,'ibm_kingston']),/already exists/);
  assert.equal(await readFile(filename,'utf8'),original);
}));
test('completion is idempotent across process recovery; preserves ordered shots and next circuit',()=>temporary(async filename=>{
  let calls=0;
  const transport=async(req,emit)=>{calls++;assert.equal(req.mode,'submit');await emit({type:'job',jobId:result.jobId});await emit(result);};
  const first=await runEncounter({backend:result.backend,filename,transport});
  const second=await runEncounter({backend:result.backend,filename,transport});
  assert.equal(calls,1);assert.equal(first.recovery.verdict,'accepted');assert.equal(second.status,'already-completed');
  assert.deepEqual(second.checkpoint.measurement.orderedShots,result.orderedShots);
  assert.equal(first.checkpoint.nextQasm,second.checkpoint.nextQasm);
  assert.ok(first.checkpoint.observer.some(x=>x.status==='completed'));
  assert.deepEqual(first.checkpoint.nativeReturn.receipts.map(x=>x.phase),['perceive','compress','release','verify','integrate','choose','return','transcend']);
  assert.equal(first.checkpoint.nativeReturn.checkpoint.center,'withness');
}));
test('Feather before native Return preserves the original state',async()=>{
  const loom=createEightfoldLoom(),p=loom.prepare(),before=loom.snapshot();let committed=false;
  await assert.rejects(commitLoomReturn({loom,measurement:{...result,cycle:p.cycle},feather:()=>true,commit:async()=>{committed=true;}}),/Return failed/);
  assert.equal(committed,false);assert.deepEqual(loom.snapshot(),before);
});
test('interruption after Return regenerates the native phase receipt without another provider encounter',()=>temporary(async filename=>{
  const first=await runEncounter({backend:result.backend,filename,transport:async(req,emit)=>emit(result)});
  const {integrity,...body}=first.checkpoint;
  body.stage='returned';delete body.nativeReturn;delete body.nextQasm;
  await persistCheckpoint(filename,{...body,integrity:digest(body)});
  const recovered=await runEncounter({backend:result.backend,filename,transport:()=>assert.fail('must not resubmit')});
  assert.deepEqual(recovered.checkpoint.loom,first.checkpoint.loom);
  assert.deepEqual(recovered.checkpoint.nativeReturn,first.checkpoint.nativeReturn);
}));
test('ambiguous interrupted submission only recovers; never automatically resubmits',()=>temporary(async filename=>{
  await assert.rejects(runEncounter({backend:result.backend,filename,transport:async()=>{throw Error('crash after submission');}}));
  const saved=JSON.parse(await readFile(filename));assert.equal(saved.stage,'submitting');
  await runEncounter({backend:result.backend,filename,transport:async(req,emit)=>{
    assert.equal(req.mode,'recover');assert.equal(req.intentId,saved.intentId);await emit(result);
  }});
}));
test('raw measurement survives interruption before developmental acceptance',()=>temporary(async(filename,dir)=>{
  await assert.rejects(runEncounter({backend:result.backend,filename,transport:async(req,emit)=>{
    await emit({type:'job',jobId:result.jobId});await emit(result);throw Error('interrupted after receipt');
  }}));
  const saved=JSON.parse(await readFile(filename));assert.equal(saved.stage,'measured');assert.equal(saved.loom.history.length,0);
  const r=await runEncounter({backend:result.backend,filename,transport:()=>{throw Error('must not contact provider');}});
  assert.equal(r.checkpoint.loom.history.length,1);assert.ok((await readdir(dir)).length>5);
}));
test('Return rejects content corruption, identity changes and missing organ references',()=>{
  const checkpoint=makeCheckpoint({loom:createEightfoldLoom(),stage:'prepared'});
  const altered=structuredClone(checkpoint);altered.loom.seed=9;assert.throws(()=>recoverCheckpoint(altered),/integrity/);
  for(const mutate of [c=>c.departure.continuation_packet.identity_declarations[0].participant_id='other',c=>c.departure.continuation_packet.organ_refs=[]]){
    const c=structuredClone(checkpoint);mutate(c);const {integrity,...body}=c;c.integrity=digest(body);
    assert.throws(()=>recoverCheckpoint(c),/Return/);
  }
});
test('checkpoint lock and mismatched resume budget prevent external work',()=>temporary(async filename=>{
  await writeFile(filename+'.lock','held');
  await assert.rejects(runEncounter({backend:result.backend,filename,transport:()=>assert.fail('locked')}),{code:'EEXIST'});
  await rm(filename+'.lock');
  await assert.rejects(runEncounter({backend:result.backend,filename,transport:async()=>{throw Error('hold');}}));
  await assert.rejects(runEncounter({backend:result.backend,filename,shots:256,transport:()=>assert.fail('budget')}),/original/);
}));
