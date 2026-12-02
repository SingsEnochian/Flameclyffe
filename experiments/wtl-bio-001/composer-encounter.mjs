// Owner-session fallback when the Windows Qiskit account store is unavailable.
// Prepare once; bind the actual provider job; import its original ZIP, never counts alone.
import {readFile,writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createEightfoldLoom} from '../../apps/wayglass/src/eightfold-loom.mjs';
import {makeCheckpoint,persistCheckpoint,recoverCheckpoint,lockCheckpoint} from './loom-return.mjs';
import {runEncounter,pythonTransport} from './run-loom.mjs';

const [action,filename,value]=process.argv.slice(2);
if(!filename||!['prepare','bind','import','verify'].includes(action))throw Error('Usage: composer-encounter.mjs prepare|bind|import|verify PRIVATE_CHECKPOINT BACKEND|JOB_ID|ARCHIVE');
if(action==='import'){
  const saved=JSON.parse(await readFile(filename,'utf8'));recoverCheckpoint(saved);
  if(!saved.jobId)throw Error('Bind the observed provider job ID first');
  const result=await runEncounter({backend:saved.backend,filename,shots:saved.shots,
    transport:(request,emit)=>pythonTransport({...request,mode:'import-composer',archive:value,jobId:saved.jobId},emit)});
  console.log(JSON.stringify({status:result.status,jobId:result.checkpoint.jobId,recovery:result.recovery.verdict,integrity:result.checkpoint.integrity}));
}else{
  const unlock=await lockCheckpoint(filename);
  try{
    if(action==='prepare'){
      // Exclusive creation avoids replacing or authorising a second intent.
      try{await readFile(filename);throw Error('Checkpoint already exists; recover the original encounter');}
      catch(error){if(error.code!=='ENOENT')throw error;}
      await writeFile(filename+'.intent',value,{flag:'wx',mode:0o600});
      const loom=createEightfoldLoom();const request=loom.prepare();
      const checkpoint=makeCheckpoint({loom,stage:'browser-prepared',backend:value,shots:128,local:false,
        intentId:'loom-'+randomUUID(),jobId:null,measurement:null,observer:[],submissionTransport:'ibm-composer-executor-owner-session'});
      await persistCheckpoint(filename,checkpoint);await writeFile(filename+'.qasm',request.qasm,{flag:'wx',mode:0o600});
      console.log(JSON.stringify({status:'prepared-no-submission',intentId:checkpoint.intentId,qasmFile:filename+'.qasm',qasm:request.qasm}));
    }else{
      const saved=JSON.parse(await readFile(filename,'utf8'));const {loom,recovery}=recoverCheckpoint(saved);
      if(action==='verify')console.log(JSON.stringify({status:saved.stage,jobId:saved.jobId,recovery:recovery.verdict,integrity:saved.integrity,nextQasm:saved.nextQasm}));
      else{
        if(!/^[a-z0-9]{20}$/.test(value||''))throw Error('Observed IBM job ID required');
        if(saved.jobId&&saved.jobId!==value)throw Error('An encounter cannot be rebound to another provider job');
        if(saved.stage==='completed')throw Error('Encounter already completed');
        const {schema,integrity,stateDigest,departure,loom:oldLoom,...runtime}=saved;
        await persistCheckpoint(filename,makeCheckpoint({loom,...runtime,stage:'submitted',jobId:value}));
        console.log(JSON.stringify({status:'bound-no-submission',jobId:value}));
      }
    }
  }finally{await unlock();}
}
