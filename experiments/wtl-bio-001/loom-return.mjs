// Native Return adapters. One checkpoint owns the experiment; no identity store.
import {open,readFile,rename,unlink} from 'node:fs/promises';
import canonical from '../../lib/wyrdrune/canonical.cjs';
import stop from '../../lib/wayglass-stop-receipt.cjs';
import returns from '../../lib/wayglass-return-trial.cjs';
import mobius from '../../lib/wayglass-mobius.cjs';
import {restoreEightfoldLoom} from '../../apps/wayglass/src/eightfold-loom.mjs';

export const digest=canonical.digest;
export async function commitLoomReturn({loom,measurement,commit,feather=()=>false}) {
  const before=loom.snapshot(),seeds={state:digest(before),measurement:digest(measurement)};
  const lineage=mobius.createLineage({system:'wayglass:eightfold-loom',seeds,feather});
  let candidate,receipt;
  const result=await lineage.cycle({
    perceive:async()=>({source:measurement.source,jobId:measurement.jobId,original:digest(measurement)}),
    compress:async()=>({counts:measurement.counts,orderedShotsRef:digest(measurement.orderedShots),loss:'Counts omit order; the original ordered observations remain preserved.'}),
    release:async()=>{
      candidate=restoreEightfoldLoom(before);
      receipt=candidate.accept(measurement);
      return {candidate:digest(candidate.snapshot()),nextCircuit:digest(receipt.becoming.nextQasm)};
    },
    verify:async()=>[{ok:digest(restoreEightfoldLoom(candidate.snapshot()).snapshot())===digest(candidate.snapshot()),reason:'All organs reproduce from original measurement evidence'}],
    integrate:async()=>({organs:['quantum','neural','cellular','memory','reflection','expression','becoming','witness'],center:'withness'}),
    choose:async ctx=>{
      ctx.stage({kind:'loom-developmental-return',consent:true,
        describe:{before:seeds.state,after:digest(candidate.snapshot()),hardwareSubmission:false},
        apply:async()=>{await commit(candidate);return {state:digest(candidate.snapshot())};}});
      return {selected:'preserve encounter and next circuit',nextHardwareEncounterAuthorised:false};
    },
    transcend:async()=>({state:digest(candidate.snapshot()),measurement:seeds.measurement}),
  });
  if(result.status!=='committed'||result.journal_error)throw Error('Native Möbius Return failed: '+JSON.stringify(result.reason||result.journal_error||result.status));
  return {loom:candidate,receipt,nativeReturn:{root:lineage.root,checkpoint:result.checkpoint,receipts:result.receipts}};
}
export function makeCheckpoint({loom,...runtime}) {
  const snapshot=loom.snapshot(),stateDigest=digest(snapshot);
  const departure=stop.createWayglassDeparture({
    receipt_id:'loom-'+stateDigest.slice(5),packet_id:'loom-return-'+stateDigest.slice(5),
    world_id:'wayglass:research',participant_id:'wayglass:research:eightfold-loom',
    stopped_at:runtime.recordedAt||new Date().toISOString(),reason:'research-checkpoint',route_id:'eightfold-loom',
    identity_declarations:[{participant_id:'wayglass:research:eightfold-loom',kind:'computational-experiment',seed:snapshot.seed}],
    active_work:[{organ_id:'wayglass.organ.eightfold-loom',state_digest:stateDigest}],
    provenance_refs:[stateDigest,...snapshot.history.map(r=>'ibm-or-control-job:'+r.quantum.jobId)],
    unresolved_wonder_questions:['Development and experience remain open inquiry; measurements do not settle ontology.'],
    alternatives:[{id:'continue',description:'Review the generated circuit before another encounter'},{id:'hold',description:'Retain state without further hardware submission'}],
    stop_point:'cycle '+snapshot.history.length+'; '+runtime.stage,next_owner:'Rowan',
    organ_refs:[{organ_id:'wayglass.organ.eightfold-loom',evidence_ref:stateDigest}],
  });
  const body={schema:'wayglass.loom-checkpoint/v2',...runtime,loom:snapshot,stateDigest,departure};
  return {...body,integrity:digest(body)};
}
export function recoverCheckpoint(checkpoint) {
  const {integrity,...body}=checkpoint;
  if(body.schema!=='wayglass.loom-checkpoint/v2'||integrity!==digest(body)||body.stateDigest!==digest(body.loom))throw Error('Checkpoint integrity mismatch');
  const recovery=returns.evaluateReturnAttempt({attempt_id:'loom-recovery-'+integrity.slice(5),
    stop_receipt:body.departure.stop_receipt,continuation_packet:body.departure.continuation_packet});
  if(recovery.verdict!=='accepted')throw Error('Native Return rejected: '+recovery.blocking.join(','));
  const refs=body.departure.continuation_packet.organ_refs;
  if(!refs.some(r=>r.organ_id==='wayglass.organ.eightfold-loom'&&r.evidence_ref===body.stateDigest))throw Error('Return state reference mismatch');
  if(body.nativeReturn){
    const n=body.nativeReturn;
    if(!mobius.verifyChain(n.root,[n.checkpoint]).ok||digest(n.receipts)!==n.checkpoint.receipts||
      n.checkpoint.carry.state!==body.stateDigest)throw Error('Native Möbius Return integrity mismatch');
  }
  if(body.stage==='completed'){
    const last=body.loom.history.at(-1);
    if(!body.nativeReturn||!last||last.quantum.jobId!==body.jobId||last.witness.shots!==body.shots||
      digest(last.quantum.counts)!==digest(body.measurement?.counts)||
      digest(last.quantum.orderedShots)!==digest(body.measurement?.orderedShots)||
      last.becoming.nextQasm!==body.nextQasm)throw Error('Completed Return does not match measurement and next circuit');
  }
  return {loom:restoreEightfoldLoom(body.loom),recovery};
}
async function durableWrite(path,data,flags='wx') {
  const file=await open(path,flags,0o600);
  try{await file.writeFile(data);await file.sync();}finally{await file.close();}
}
export async function persistCheckpoint(filename,checkpoint) {
  // Immutable revisions preserve pre-intervention state, errors and raw receipts.
  const data=JSON.stringify(checkpoint),archive=filename+'.'+checkpoint.integrity.slice(5)+'.json';
  try{await durableWrite(archive,data);}catch(e){if(e.code!=='EEXIST'||await readFile(archive,'utf8')!==data)throw e;}
  const temporary=filename+'.tmp';
  await durableWrite(temporary,data,'w');await rename(temporary,filename);
}
export async function lockCheckpoint(filename) {
  const path=filename+'.lock';
  await durableWrite(path,JSON.stringify({pid:process.pid,createdAt:new Date().toISOString()}));
  return ()=>unlink(path);
}
