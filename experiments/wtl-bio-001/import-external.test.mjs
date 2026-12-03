import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {importExternal} from './import-external.mjs';
test('external replay commits native Return and resumes without submission',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'loom-external-'));
 try{
  const archive=join(dir,'fixture.bin'),filename=join(dir,'checkpoint.json');
  const bytes=Buffer.from('synthetic archive fixture, not hardware evidence');
  await writeFile(archive,bytes);
  const record={width:9,qasm:'OPENQASM 3.0;\nqubit[9] q;\nbit[9] c;\nc = measure q;\n',jobId:'fixture-002',backend:'synthetic',archiveSha256:createHash('sha256').update(bytes).digest('hex'),counts:{'100111111':2,'000000000':1},orderedShots:['100111111','000000000','100111111']};
  const args={filename,archive,record};
  const first=await importExternal(args);
  assert.equal(first.status,'completed');
  assert.equal(first.recovery.verdict,'accepted');
  assert.deepEqual(first.checkpoint.loom.history[0].quantum.orderedShots,record.orderedShots);
  assert.equal(first.checkpoint.loom.history[0].quantum.qasm,record.qasm);
  assert.equal(first.checkpoint.loom.history.length,1);
  const second=await importExternal(args);
  assert.equal(second.status,'already-completed');
  assert.equal(second.checkpoint.integrity,first.checkpoint.integrity);
  await assert.rejects(importExternal({...args,record:{...record,jobId:'other'}}),/another encounter/);
  await writeFile(archive,'changed');
  await assert.rejects(importExternal(args),/archive/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
