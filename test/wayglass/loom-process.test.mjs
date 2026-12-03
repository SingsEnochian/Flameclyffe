import test from 'node:test';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm,cp,mkdir,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {openLoomRuntime,verifyLoomMigration} from '../../lib/wayglass-loom-runtime.mjs';
import kernelModule from '../../lib/wayglass-loom-kernel.cjs';
test('killed writer recovers committed native Return and migrates to a compatible environment after relinquishing custody',async()=>{
 const root=await mkdtemp(join(tmpdir(),'wayglass-loom-process-')),source=join(root,'source'),target=join(root,'target');
 let child,owner,migrated;
 try{
  child=fork(fileURLToPath(new URL('./loom-process-worker.mjs',import.meta.url)),[source],{stdio:['ignore','pipe','pipe','ipc'],windowsHide:true});
  let errors='';child.stderr.on('data',data=>{errors+=data;});
  const ready=await Promise.race([once(child,'message').then(([data])=>data),once(child,'exit').then(()=>{throw Error('Worker exited before ready: '+errors);})]);
  const exited=once(child,'exit');child.kill('SIGKILL');await exited;child=null;
  owner=await openLoomRuntime({directory:source});const checkpoint=await owner.checkpoint();
  assert.equal(checkpoint.stateDigest,ready.stateDigest);assert.equal(checkpoint.journal.sequence,ready.sequence);
  assert.equal(owner.summary().held,true);assert.ok(owner.summary().pending.qasmSha256);
  assert.ok((await readdir(source)).some(name=>name.startsWith('lease-recovered-')));
  await owner.close();owner=null;
  await mkdir(target);for(const name of ['origin.json','kernel','events','checkpoint.json'])await cp(join(source,name),join(target,name),{recursive:true});
  const kernel=await kernelModule.createLoomKernel({directory:join(target,'kernel')});
  assert.equal((await verifyLoomMigration(checkpoint,{kernel})).stateDigest,ready.stateDigest);
  migrated=await openLoomRuntime({directory:target});assert.equal((await migrated.checkpoint()).stateDigest,ready.stateDigest);
  await migrated.command({kind:'resume'});await migrated.command({kind:'advance',organ:'cellular'});
  assert.ok(migrated.summary().runtime.sequence>ready.sequence);
 }finally{
  if(child){const exited=once(child,'exit');child.kill('SIGKILL');await exited;}
  if(owner)await owner.close();if(migrated)await migrated.close();await rm(root,{recursive:true,force:true});
 }
});
