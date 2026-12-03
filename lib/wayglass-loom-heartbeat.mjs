import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';

export function createQuantumHeartbeat({runtime,directory,python,transportScript,adapters=[]}={}){
 const available=new Map([['local-qiskit',{kind:'local-simulation',execute:localQiskit}],['ibm-runtime',{kind:'ibm-hardware',execute:localQiskit}]]);
 for(const adapter of adapters){
  if(!adapter?.id||available.has(adapter.id)||adapter.kind!=='local-simulation'||typeof adapter.execute!=='function')throw Error('Unique local substrate adapter required; hardware authority is absent');
  available.set(adapter.id,adapter);
 }
 let active=false;
 async function localQiskit(intent,{shots,archive,hardware=false,recover=false,jobId}){
  if(!python||!transportScript)throw Error('Existing pinned local Qiskit Python and reviewed transport path required');
  const request={mode:hardware?(recover?'recover':'submit'):'local',qasm:intent.qasm,shots,
    ...(hardware?{intentId:'loom-'+intent.intentId.slice(5),backend:intent.hardwarePermit.decision.backend,...(jobId?{jobId}:{})}:{})};
  await writeFile(join(archive,'request.json'),JSON.stringify(request),{flag:'wx',mode:0o600});
  const child=spawn(python,[resolve(transportScript)],{windowsHide:true,stdio:['pipe','pipe','pipe']});
  let stdout='',stderr='';
  child.stdout.setEncoding('utf8');child.stderr.setEncoding('utf8');
  child.stdout.on('data',data=>{stdout+=data;});child.stderr.on('data',data=>{stderr+=data;});
  child.stdin.on('error',()=>{});child.stdin.end(JSON.stringify(request));
  let timer;
  try{
   await new Promise((yes,no)=>{timer=setTimeout(()=>{child.kill();no(Error('Local Qiskit encounter timed out; pending intent retained'));},120000);
    child.once('error',no);child.once('exit',code=>code===0?yes():no(Error('Local Qiskit failed with code '+code)));});
  }catch(error){
   const job=stdout.split(/\r?\n/).flatMap(line=>{try{return [JSON.parse(line)];}catch{return [];}}).find(record=>record.type==='job');
   if(job)error.providerJobId=job.jobId;throw error;
  }finally{clearTimeout(timer);await writeFile(join(archive,'stdout.jsonl'),stdout,{flag:'wx',mode:0o600});await writeFile(join(archive,'stderr.txt'),stderr,{flag:'wx',mode:0o600});}
  const records=stdout.trim().split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line));
  const measurement=records.findLast(record=>record.type==='measurement');
  if(!measurement||measurement.source!==(hardware?'ibm-runtime':'local-control'))throw Error('Adapter did not return its ordered measurement receipt');
  return measurement;
 }
 async function encounter({adapter='local-qiskit',shots=128,recover=false,jobId}={}){
  if(active)throw Error('An encounter is already in progress');
  if(!Number.isSafeInteger(shots)||shots<1||shots>100000)throw Error('Invalid per-encounter shot instrument');
  const selected=available.get(adapter);if(!selected)throw Error('Substrate adapter unavailable; additional IBM hardware work is not authorised');
  const hardware=selected.kind==='ibm-hardware',pending=runtime.summary().pending;
  if(hardware&&(!pending?.hardwarePermit||pending.hardwarePermit.decision.shots!==shots||(!recover&&pending.hardwareBegan)||(recover&&!pending.hardwareBegan)))
   throw Error('Explicit exact owner hardware permit required; no provider call made');
  active=true;let archive;
  try{
   let prepared=(await runtime.command({kind:'prepare'})).result;
   if(hardware&&!recover){await runtime.command({kind:'begin-hardware'});prepared=runtime.summary().pending;}
   archive=join(directory,'encounters',randomUUID());await mkdir(archive,{recursive:true});
   await writeFile(join(archive,'prepared-intent.json'),JSON.stringify(prepared),{flag:'wx',mode:0o600});
   const measurement=await selected.execute(prepared,{shots,archive,hardware,recover,jobId});
   if(measurement.orderedShots?.length!==shots)throw Error('Adapter returned another shot budget');
   await writeFile(join(archive,'measurement-receipt.json'),JSON.stringify(measurement),{flag:'wx',mode:0o600});
   const accepted=await runtime.command({kind:'accept',measurement:{...measurement,cycle:prepared.cycle}});
   await writeFile(join(archive,'developmental-return.json'),JSON.stringify(accepted),{flag:'wx',mode:0o600});
   await runtime.command({kind:'advance',organ:'neural'});await runtime.command({kind:'advance',organ:'cellular'});
   await runtime.command({kind:'advance',organ:'becoming'});const checkpoint=await runtime.checkpoint();
   await writeFile(join(archive,'post-encounter-checkpoint.json'),JSON.stringify(checkpoint),{flag:'wx',mode:0o600});
   return {adapter,shots,archive,measurement,return:accepted.receipt,stateDigest:checkpoint.stateDigest,nextQasm:runtime.summary().nextQasm,hardwareSubmitted:hardware&&!recover};
  }catch(error){
   if(archive)await writeFile(join(archive,'failure.json'),JSON.stringify({message:error.message,hardwareAttempted:hardware&&!recover,providerJobId:error.providerJobId||null}),{flag:'wx',mode:0o600});
   await runtime.command({kind:'provider-failure',provider:adapter,error:error.message,archive:archive||null}).catch(()=>{});
   throw error;
  }finally{active=false;}
 }
 return Object.freeze({encounter,adapters:()=>[...available].map(([id,value])=>({id,kind:value.kind})),
  replay:jobId=>runtime.command({kind:'replay',jobId}),hardwareAuthorised:()=>!!runtime.summary().pending?.hardwarePermit});
}
