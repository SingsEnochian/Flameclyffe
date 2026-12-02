import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {createEightfoldLoom} from '../../apps/wayglass/src/eightfold-loom.mjs';
import {readWayglassRouteObservation,recordWayglassRouteObservation} from '../../apps/wayglass/src/living-observer-model.js';
import {makeCheckpoint,recoverCheckpoint,persistCheckpoint,lockCheckpoint,commitLoomReturn} from './loom-return.mjs';
import {restoreEightfoldLoom} from '../../apps/wayglass/src/eightfold-loom.mjs';

export async function pythonTransport(request,onEvent,{python=process.env.PYTHON||'python',script=fileURLToPath(new URL('./ibm_transport.py',import.meta.url))}={}) {
  const child=spawn(python,[script],{stdio:['pipe','pipe','inherit']});
  const done=new Promise((resolve,reject)=>{
    child.on('error',reject);child.on('close',code=>code===0?resolve():reject(Error('IBM transport exit '+code)));
  });
  done.catch(()=>{});
  child.stdin.on('error',()=>{});
  child.stdin.end(JSON.stringify(request));
  let buffer='',result;
  try {
    const event=async line=>{
      if(!line.trim())return;
      const parsed=JSON.parse(line);
      if(parsed.type==='measurement')result=parsed;
      await onEvent(parsed);
    };
    for await(const chunk of child.stdout) {
      buffer+=chunk;
      let i;while((i=buffer.indexOf('\n'))>=0){await event(buffer.slice(0,i));buffer=buffer.slice(i+1);}
    }
    if(buffer.trim())await event(buffer);
    await done;
    if(!result)throw Error('Missing measurement result');
    return result;
  }catch(error){child.kill();await done.catch(()=>{});throw error;}
}

export async function runEncounter({backend,filename,shots=128,local=false,transport=pythonTransport}) {
  if(!backend||!filename||!Number.isSafeInteger(shots)||shots<1)throw Error('Backend, checkpoint and positive shot budget required');
  const unlock=await lockCheckpoint(filename);
  try {
    let saved;
    try{saved=JSON.parse(await readFile(filename,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
    const recovered=saved?recoverCheckpoint(saved):null;
    let loom=recovered?.loom||createEightfoldLoom();
    let runtime=saved?Object.fromEntries(Object.entries(saved).filter(([k])=>!['schema','loom','integrity','stateDigest','departure'].includes(k))):
      {stage:'prepared',backend,shots,local,intentId:'loom-'+randomUUID(),jobId:null,measurement:null,observer:[]};
    if(runtime.backend!==backend||runtime.shots!==shots||runtime.local!==local)throw Error('Resume with original backend, transport and shots');
    if(runtime.stage==='completed')return {status:'already-completed',checkpoint:saved,recovery:recovered.recovery};
    if(runtime.stage==='returned')loom=restoreEightfoldLoom(runtime.returnBase);
    const request=loom.prepare();
    async function persist(){const c=makeCheckpoint({loom,...runtime});await persistCheckpoint(filename,c);return c;}
    // This is the original state and request, before any external action.
    await persist();
    try {
      if(!runtime.measurement) {
        const mode=local?'local':runtime.stage==='prepared'?'submit':'recover';
        // A resumed submitting intent may only retrieve, never submit again.
        runtime.stage='submitting';await persist();
        recordWayglassRouteObservation({status:'started',routeId:'eightfold-loom',provider:backend,model:local?'local-control':'ibm-runtime'});
        runtime.observer.push(readWayglassRouteObservation());await persist();
        await transport({...request,backend,shots,mode,intentId:runtime.intentId,jobId:runtime.jobId},async event=>{
          if(event.type==='job') {
            if(typeof event.jobId!=='string'||!event.jobId||runtime.jobId&&runtime.jobId!==event.jobId)throw Error('Mismatched provider job');
            runtime.jobId=event.jobId;runtime.stage='submitted';await persist();
          } else if(event.type==='measurement') {
            if(runtime.jobId&&runtime.jobId!==event.jobId||event.backend!==backend&&!local||
              (local?event.source!=='local-control':event.source!=='ibm-runtime')||
              !Array.isArray(event.orderedShots)||event.orderedShots.length!==shots)throw Error('Measurement does not match encounter');
            runtime.jobId=event.jobId;runtime.measurement=event;runtime.stage='measured';await persist();
          } else throw Error('Unexpected transport event');
        });
      }
      if(!runtime.measurement)throw Error('Transport failed to preserve measurement');
      runtime.returnBase=loom.snapshot();await persist();
      const returned=await commitLoomReturn({loom,measurement:{...runtime.measurement,cycle:request.cycle},commit:async candidate=>{
        loom=candidate;runtime.stage='returned';await persist();
      }});
      loom=returned.loom;runtime.nativeReturn=returned.nativeReturn;
      const receipt=returned.receipt;
      runtime.stage='completed';runtime.nextQasm=receipt.becoming.nextQasm;
      recordWayglassRouteObservation({status:'completed',routeId:'eightfold-loom',provider:backend,
        model:runtime.measurement.source,receipt:{epistemic_register:local?'local-control-and-local-computation':'hardware-measurement-and-local-computation'}});
      runtime.observer.push(readWayglassRouteObservation());
      delete runtime.lastError;
      const checkpoint=await persist();
      const recovery=recoverCheckpoint(checkpoint).recovery;
      return {status:'completed',checkpoint,recovery};
    }catch(error) {
      runtime.lastError={message:error.message,recordedAt:new Date().toISOString()};
      recordWayglassRouteObservation({status:'failed',routeId:'eightfold-loom',provider:backend,model:local?'local-control':'ibm-runtime'});
      runtime.observer.push(readWayglassRouteObservation());await persist();throw error;
    }
  }finally{await unlock();}
}

if(process.argv[1]===fileURLToPath(import.meta.url)) {
  const [backend,filename,shotArg='128',mode]=process.argv.slice(2);
  const result=await runEncounter({backend,filename,shots:Number(shotArg),local:mode==='--local'});
  console.log(JSON.stringify({status:result.status,jobId:result.checkpoint.jobId,shots:result.checkpoint.shots,
    recovery:result.recovery.verdict,checkpoint:filename,nextQasm:result.checkpoint.nextQasm}));
}
