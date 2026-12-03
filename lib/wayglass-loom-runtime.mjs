import {open,readFile,writeFile,rename,mkdir,readdir,unlink,stat,link} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {hostname} from 'node:os';
import {randomUUID} from 'node:crypto';
import {setImmediate as yieldToHost} from 'node:timers/promises';
import kernelModule from './wayglass-loom-kernel.cjs';
import mobius from './wayglass-mobius.cjs';
import stop from './wayglass-stop-receipt.cjs';
import returns from './wayglass-return-trial.cjs';
import lawsmith from './wayglass-loom-lawsmith.cjs';
import {restoreEightfoldLoom,restoreDevelopingEightfoldLoom,replayDevelopingEightfoldJournal} from '../apps/wayglass/src/eightfold-loom.mjs';
import {DEVELOPMENT_ORGANS} from '../apps/wayglass/src/eightfold-development.mjs';

const SCHEMA='wayglass.loom-runtime/v1';
const clone=value=>structuredClone(value);
async function readJson(path){return JSON.parse(await readFile(path,'utf8'));}
async function writeDurable(path,value){
 const file=await open(path,'wx',0o600);
 try{await file.writeFile(JSON.stringify(value));await file.sync();}finally{await file.close();}
}
async function replaceDurable(path,value){const tmp=path+'.'+randomUUID()+'.tmp';await writeDurable(tmp,value);await rename(tmp,path);}
function eventName(sequence){return String(sequence).padStart(20,'0')+'.json';}
function departure(kernel,snapshot,at){
 const state=kernel.digest(snapshot);
 return stop.createWayglassDeparture({receipt_id:'loom-'+state.slice(5),packet_id:'loom-runtime-'+state.slice(5),
  world_id:'wayglass:research',participant_id:'wayglass:research:eightfold-loom',stopped_at:at,
  reason:'developmental-checkpoint',route_id:'eightfold-loom',
  identity_declarations:[{participant_id:'wayglass:research:eightfold-loom',kind:'computational-ecology'}],
  active_work:[{organ_id:'wayglass.organ.eightfold-loom',state_digest:state}],provenance_refs:[state],
  unresolved_wonder_questions:['Observable development leaves experience and unknown capabilities open to investigation.'],
  alternatives:[{id:'continue',description:'Continue native development'},{id:'hold',description:'Preserve state in dormancy'}],
  stop_point:'development '+snapshot.events.length,next_owner:'Rowan',
  organ_refs:[{organ_id:'wayglass.organ.eightfold-loom',evidence_ref:state}]});
}
async function acquireLease(directory){
 const path=join(directory,'writer.json'),nonce=randomUUID(),identity={host:hostname(),pid:process.pid,nonce,at:new Date().toISOString()};
 try{await writeDurable(path,identity);}catch(error){
  if(error.code!=='EEXIST')throw error;
  const previous=await readJson(path);
  // Cross-host leases require an explicit transfer. A process on another host
  // cannot be judged dead using this host's PID namespace.
  if(previous.host!==hostname())throw Error('Loom writer belongs to another host; transfer its stopped store explicitly');
  let alive=true;try{process.kill(previous.pid,0);}catch(e){if(e.code==='ESRCH')alive=false;else throw e;}
  if(alive)throw Error('Loom already has a live writer');
  await rename(path,join(directory,'lease-recovered-'+randomUUID()+'.json'));
  await writeDurable(path,identity);
 }
 const check=async()=>{const current=await readJson(path);if(current.nonce!==nonce)throw Error('Writer lease changed');};
 const release=async()=>{await check();await unlink(path);};release.check=check;return release;
}
export async function openLoomRuntime({directory,ancestor,configuration={},kernel:providedKernel,clock=()=>new Date().toISOString(),beforePersist}={}){
 if(typeof directory!=='string'||!directory)throw Error('Owner-private Loom directory required');
 directory=resolve(directory);await mkdir(directory,{recursive:true});
 const release=await acquireLease(directory);
 let kernel=providedKernel;
 if(!kernel){
  // Retain exact native kernel bytes across repository line-ending changes and
  // compatible migration. No downloaded or caller-supplied executable is used.
  const archived=join(directory,'kernel');
  try{await stat(join(archived,'runtime.mjs'));kernel=await kernelModule.createLoomKernel({directory:archived});}
  catch(error){if(error.code!=='ENOENT'){await release();throw error;}kernel=await kernelModule.createLoomKernel();}
 }
 const eventsDir=join(directory,'events');await mkdir(eventsDir,{recursive:true});
 let loom,closed=false,timer=null,pulsing=false,inFlight=Promise.resolve(),schedulerError=null;
 const due=Object.fromEntries(DEVELOPMENT_ORGANS.map(id=>[id,0]));
 const periods={neural:310,cellular:430,memory:5300,reflection:7100,expression:1700,becoming:2300,witness:11000,quantum:17000};
 try{
  let seed;
  try{seed=await readJson(join(directory,'origin.json'));}
  catch(error){
   if(error.code!=='ENOENT')throw error;
   if(!ancestor)throw Error('No private developmental origin; explicit ancestral checkpoint adoption required');
   const archive=join(directory,'kernel');await mkdir(archive,{recursive:true});
   for(const [name,source] of Object.entries(kernel.archive.files)){
    const file=await open(join(archive,name),'wx',0o600);try{await file.writeFile(source);await file.sync();}finally{await file.close();}
   }
   loom=restoreEightfoldLoom(ancestor);loom.activateDevelopment(configuration,{kernel});
   const snapshot=loom.snapshot();seed={schema:SCHEMA,ancestor:clone(ancestor),activation:snapshot.activation,kernel:kernel.manifest,createdAt:clock()};
   seed.integrity=kernel.digest(seed);await writeDurable(join(directory,'origin.json'),seed);
   await writeDurable(join(directory,'native-programmes.json'),{manifest:kernel.manifest,sources:kernel.sources});
  }
  const {integrity,...body}=seed;
  if(body.schema!==SCHEMA||integrity!==kernel.digest(body)||kernel.digest(body.kernel)!==kernel.digest(kernel.manifest))throw Error('Developmental origin or kernel compatibility mismatch');
  if(!loom){loom=restoreEightfoldLoom(body.ancestor);loom.activateDevelopment(body.activation,{kernel});}
  const names=(await readdir(eventsDir)).filter(name=>/^\d+\.json$/.test(name)).sort((a,b)=>BigInt(a.slice(0,-5))<BigInt(b.slice(0,-5))?-1:1);
  let previous=integrity,sequence=0,expectedState=kernel.digest(loom.snapshot());const records=[];
  for(const name of names){
   const record=await readJson(join(eventsDir,name)),{integrity:hash,...event}=record;
   if(hash!==kernel.digest(event)||event.sequence!==++sequence||event.previous!==previous||event.before!==expectedState)throw Error('Developmental journal continuity mismatch');
   if(!mobius.verifyChain(event.nativeReturn.root,[event.nativeReturn.checkpoint]).ok||kernel.digest(event.nativeReturn.receipts)!==event.nativeReturn.checkpoint.receipts||
    event.nativeReturn.checkpoint.carry.state!==event.after)throw Error('Native Möbius journal mismatch');
   records.push(event);expectedState=event.after;previous=hash;
  }
  if(records.length)loom=await replayDevelopingEightfoldJournal({ancestor:body.ancestor,activation:body.activation,records},{kernel,
   yieldControl:yieldToHost,
   verifyTransition:({loom,record,result})=>{
    if(record.after!==kernel.digest(loom.snapshot())||record.result!==kernel.digest(result))throw Error('Developmental journal replay mismatch at transition '+record.sequence);
   }});
  // A cached checkpoint is an accelerator/export. The full original command
  // tape remains authoritative and preserves every earlier executable state.
  let durableBytes=(await stat(join(directory,'origin.json'))).size;
  for(const name of names)durableBytes+=(await stat(join(eventsDir,name))).size;
  async function checkpoint(){
   const snapshot=loom.snapshot(),nextQasm=loom.developmentSummary().nextQasm,at=clock(),dep=departure(kernel,snapshot,at);
   const checked=returns.evaluateReturnAttempt({attempt_id:'loom-'+kernel.digest(snapshot).slice(5),stop_receipt:dep.stop_receipt,continuation_packet:dep.continuation_packet});
   if(checked.verdict!=='accepted')throw Error('Native departure continuity rejected');
   const body={schema:'wayglass.loom-development-checkpoint/v1',stateDigest:kernel.digest(snapshot),snapshot,departure:dep,
    journal:{sequence,head:previous},recordedAt:at};
   const value={...body,integrity:kernel.digest(body)};
   await replaceDurable(join(directory,'checkpoint.json'),value);
   await replaceDurable(join(directory,'next-generated-circuit.json'),{qasm:nextQasm,stateDigest:body.stateDigest,
    qasmSha256:kernel.hashSource(nextQasm),submitted:false,pending:snapshot.pending});
   return value;
  }
  async function execute(command){
   if(closed)throw Error('Loom runtime is closed');
   await release.check();
   const started=performance.now(),before=kernel.digest(loom.snapshot()),candidate=loom.forkDevelopment();
   command={wallTime:clock(),...clone(command)};
   let result;const lineage=mobius.createLineage({system:'wayglass:eightfold-loom',seeds:{state:before,command:kernel.digest(command)}});
   const cycle=await lineage.cycle({
    perceive:async()=>({command:kernel.digest(command),state:before}),
    compress:async()=>({originalRetained:true,record:'exact-command-and-native-state'}),
    release:async()=>{result=await candidate.developmentCommand(command);return {candidate:kernel.digest(candidate.snapshot())};},
    verify:async()=>[{ok:candidate.snapshot().events.length===sequence+1,reason:'one attributable transition, original lineage retained'}],
    integrate:async()=>({organs:DEVELOPMENT_ORGANS,center:'withness'}),
    choose:async ctx=>{ctx.stage({kind:'loom-developmental-return',consent:true,describe:{state:kernel.digest(candidate.snapshot()),hardwareSubmission:false},
     apply:async()=>({state:kernel.digest(candidate.snapshot())})});return {selected:'preserve native transition'};},
    transcend:async()=>({state:kernel.digest(candidate.snapshot()),command:kernel.digest(command)}),
   });
   if(cycle.status!=='committed'||cycle.journal_error)throw Error('Native developmental Return rejected: '+JSON.stringify(cycle.reason||cycle.status));
   const after=kernel.digest(candidate.snapshot()),body={schema:SCHEMA,sequence:sequence+1,previous,before,after,command,
    result:kernel.digest(result),nativeReturn:{root:lineage.root,checkpoint:cycle.checkpoint,receipts:cycle.receipts}};
   const record={...body,integrity:kernel.digest(body)},target=join(eventsDir,eventName(body.sequence));
   if(beforePersist)await beforePersist(record);
   await release.check();
   const tmp=target+'.'+randomUUID()+'.tmp';await writeDurable(tmp,record);
   // Publish once, even if two processes raced to reclaim a dead lease. A
   // second committer can never overwrite the first accepted transition.
   try{await link(tmp,target);}finally{await unlink(tmp);}
   // Once renamed, recovery owns this committed event even if the process dies
   // before publishing its in-memory pointer. Never resubmit a quantum job.
   loom=candidate;sequence++;previous=record.integrity;durableBytes+=Buffer.byteLength(JSON.stringify(record));
   const computeMs=performance.now()-started;
   if(command.kind==='resume'){schedulerError=null;start();}
   return {result,receipt:{sequence,integrity:previous,stateDigest:after,nativeReturn:record.nativeReturn,
    computeMs,durableBytes,hardwareSubmitted:false}};
  }
  function command(value){const next=inFlight.then(()=>execute(value));inFlight=next.catch(()=>{});return next;}
  function start(){
   if(timer||pulsing||closed)return;
   const pulse=async()=>{
    if(closed)return;
    timer=null;pulsing=true;
    try{
     const summary=loom.developmentSummary();
     if(!summary.held){
      const now=performance.now(),organ=DEVELOPMENT_ORGANS.filter(id=>due[id]<=now).sort((a,b)=>due[a]-due[b])[0];
      if(organ){const out=await command({kind:'advance',organ,simulatedMs:periods[organ]});
       const stateBytes=Buffer.byteLength(JSON.stringify(loom.snapshot()));
       // Instruments adapt the cadence to actual cost. There is no lifetime
       // turn allowance. Rest and hold leave all histories available.
       const scale=Math.max(1,out.receipt.computeMs/summary.resources.policy.workBudgetMs,stateBytes/(summary.resources.policy.stateBudgetBytes*.7));
       due[organ]=performance.now()+periods[organ]*scale;
       if(sequence%32===0)await command({kind:'resources',measurement:{stateBytes,durableBytes,computeMs:out.receipt.computeMs}});
       if(sequence%64===0)await checkpoint();
      }
     }
    }catch(error){
     // A valid hold may overtake a queued organ step. It is a stop boundary,
     // not a scheduler failure. The stopped candidate never publishes state.
     if(!(loom.developmentSummary().held&&/Feather:/.test(error.message))){
      schedulerError={at:clock(),message:error.message};
      await writeDurable(join(directory,'scheduler-failure-'+randomUUID()+'.json'),schedulerError).catch(()=>{});
      await replaceDurable(join(directory,'scheduler-failure.json'),schedulerError).catch(()=>{});
     }
    }finally{pulsing=false;}
    if(!closed&&!schedulerError){timer=setTimeout(pulse,160);timer.unref?.();}
   };timer=setTimeout(pulse,0);timer.unref?.();
  }
  async function close(){if(closed)return;clearTimeout(timer);timer=null;await inFlight;await checkpoint();closed=true;await release();}
  async function reviewProgramme({cell,source,parents}={}){
   const snapshot=loom.snapshot(),choice=snapshot.state.ecology.development.choices[cell];
   if(!choice)throw Error('Unknown originating cell');
   const active=choice.active?snapshot.state.ecology.development.programmes[choice.active]:null;
   const archive=join(directory,'lawsmith-proposals');await mkdir(archive,{recursive:true});
   const id=randomUUID(),proposal={cell,source,parents:parents||(active?[active.id]:[]),parentSource:active?.source||kernel.sources.cell,
    originatedAt:clock(),stateDigest:kernel.digest(snapshot)};
   await writeDurable(join(archive,id+'-proposal.json'),proposal);
   try{
    const verifierKernel=await kernelModule.createLoomKernel({directory:join(directory,'kernel')});
    const privateKey=await readFile(join(directory,'authority/local-computational-seat.pem'),'utf8');
    const certificate=await lawsmith.reviewLoomProgramme({kernel,verifierKernel,...proposal,seat:snapshot.activation.constitutionalSeat,privateKey});
    await writeDurable(join(archive,id+'-verified.json'),certificate);
    const adopted=await command({kind:'law-adopt',cell,certificate});
    await writeDurable(join(archive,id+'-adopted.json'),adopted);return adopted;
   }catch(error){await writeDurable(join(archive,id+'-failure.json'),{message:error.message,sourceHash:kernel.hashSource(source)});throw error;}
  }
  const api=Object.freeze({command,start,checkpoint:async()=>{await inFlight;return checkpoint();},close,
   reviewProgramme,
   snapshot:()=>loom.snapshot(),summary:()=>({...loom.developmentSummary(),runtime:{directory,sequence,journalHead:previous,schedulerError,
    running:!!timer&&!closed&&!schedulerError,durableBytes}}),
   exportMigration:async()=>{await inFlight;return checkpoint();}});
  return api;
 }catch(error){await release();throw error;}
}

export async function verifyLoomMigration(checkpoint,{kernel}={}){
 const {integrity,...body}=checkpoint;
 if(body.schema!=='wayglass.loom-development-checkpoint/v1'||integrity!==kernel.digest(body)||body.stateDigest!==kernel.digest(body.snapshot))throw Error('Migration checkpoint integrity mismatch');
 const continuity=returns.evaluateReturnAttempt({attempt_id:'loom-migration',stop_receipt:body.departure.stop_receipt,continuation_packet:body.departure.continuation_packet});
 if(continuity.verdict!=='accepted'||!body.departure.continuation_packet.organ_refs.some(r=>r.evidence_ref===body.stateDigest))throw Error('Migration Return continuity mismatch');
 const loom=await restoreDevelopingEightfoldLoom(body.snapshot,{kernel});
 return {loom,continuity,stateDigest:body.stateDigest,scope:'compatible-native-kernel'};
}
