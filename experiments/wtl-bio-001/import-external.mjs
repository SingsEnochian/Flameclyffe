import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {createEightfoldLoom} from '../../apps/wayglass/src/eightfold-loom.mjs';
import {digest,makeCheckpoint,recoverCheckpoint,persistCheckpoint,lockCheckpoint,commitLoomReturn} from './loom-return.mjs';

export async function importExternal({filename,archive,record}) {
 const archiveSha256=createHash('sha256').update(await readFile(archive)).digest('hex');
 const {jobId,backend,counts,orderedShots}=record;
 const width=record.width??record.qubits,qasm=record.qasm??record.transpiledQasm;
 if(!Number.isSafeInteger(width)||typeof qasm!=='string')throw Error('Missing circuit or register width');
 if(record.archiveSha256!==archiveSha256||!Array.isArray(orderedShots)||!orderedShots.length)throw Error('Original archive or ordered evidence mismatch');
 const unlock=await lockCheckpoint(filename);
 try {
  let saved;
  try{saved=JSON.parse(await readFile(filename,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
  const evidenceDigest=digest(record);
  if(saved&&(saved.evidenceDigest!==evidenceDigest||saved.submissionTransport!=='external-replay'))throw Error('Checkpoint belongs to another encounter');
  if(saved){const recovered=recoverCheckpoint(saved);if(saved.stage==='completed')return {status:'already-completed',checkpoint:saved,recovery:recovered.recovery};}
  const loom=saved?recoverCheckpoint(saved).loom:createEightfoldLoom({width});
  const p=saved?loom.prepare():loom.prepareExternal({qasm,archiveSha256,jobId});
  const measurement={cycle:p.cycle,jobId,backend,source:'imported',counts,orderedShots,transport:{archiveSha256,evidenceDigest,verification:'archive-digest-and-record-consistency; independent decoding required',originalCircuitKind:record.transpiledQasm?'transpiled':'declared'}};
  const runtime={stage:'measured',backend,shots:orderedShots.length,local:false,jobId,measurement,evidenceDigest,submissionTransport:'external-replay',observer:[]};
  await persistCheckpoint(filename,makeCheckpoint({loom,...runtime}));
  // Native Return stages the candidate; only the complete receipt is persisted.
  const returned=await commitLoomReturn({loom,measurement,commit:async()=>{}});
  const checkpoint=makeCheckpoint({loom:returned.loom,...runtime,stage:'completed',nativeReturn:returned.nativeReturn,nextQasm:returned.receipt.becoming.nextQasm});
  const {recovery}=recoverCheckpoint(checkpoint);
  await persistCheckpoint(filename,checkpoint);
  return {status:'completed',checkpoint,recovery};
 }finally{await unlock();}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const [filename,archive,recordFile]=process.argv.slice(2);
 if(!filename||!archive||!recordFile)throw Error('Usage: import-external.mjs PRIVATE_CHECKPOINT ORIGINAL_ZIP VERIFIED_RECORD_JSON');
 const result=await importExternal({filename,archive,record:JSON.parse(await readFile(recordFile,'utf8'))});
 console.log(JSON.stringify({status:result.status,jobId:result.checkpoint.jobId,recovery:result.recovery.verdict}));
}
