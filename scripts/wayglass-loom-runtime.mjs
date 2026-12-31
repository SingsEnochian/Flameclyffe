import {readFile,writeFile,mkdir,copyFile,access} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {generateKeyPairSync,createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {openLoomRuntime} from '../lib/wayglass-loom-runtime.mjs';
import {createQuantumHeartbeat} from '../lib/wayglass-loom-heartbeat.mjs';
import {recoverCheckpoint} from '../experiments/wtl-bio-001/loom-return.mjs';
import {runGenesisExperiment} from '../lib/wayglass-genesis-bridge.mjs';
const [action,directory,argument]=process.argv.slice(2);
if(!directory||!['adopt','status','develop','hold','resume','replay','simulate','serve','genesis'].includes(action))throw Error('Usage: wayglass:loom adopt|status|develop|hold|resume|replay|simulate|serve|genesis OWNER_DIRECTORY [checkpoint|jobId|steps]');
let ancestor,configuration={};
if(action==='adopt'){
 try{await access(resolve(directory,'origin.json'));throw Error('Existing developmental origin must be resumed, never replaced');}catch(error){if(error.code!=='ENOENT')throw error;}
 const checkpoint=JSON.parse(await readFile(resolve(argument),'utf8'));
 ancestor=recoverCheckpoint(checkpoint).loom.snapshot();
 if(!/^[a-zA-Z0-9_-]+$/.test(checkpoint.jobId))throw Error('Expected original provider job identity');
 const archiveRoot=resolve(directory,'ancestry');await mkdir(archiveRoot,{recursive:true});
 const originals=dirname(resolve(argument)),files=['ibm-encounter.json','measurement-receipt.json','developmental-state.json','native-return.json',
  'eightfold-receipt.json','next-generated-circuit.qasm','job-'+checkpoint.jobId+'.zip'];
 const manifest=[];
 for(const name of files){const bytes=await readFile(join(originals,name));await writeFile(join(archiveRoot,name),bytes,{flag:'wx',mode:0o600});
  manifest.push({path:name,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}
 await writeFile(join(archiveRoot,'manifest.json'),JSON.stringify({source:originals,checkpointIntegrity:checkpoint.integrity,files:manifest}),{flag:'wx',mode:0o600});
 const authority=resolve(directory,'authority');await mkdir(authority,{recursive:true});
 const {publicKey,privateKey}=generateKeyPairSync('ed25519');
 await writeFile(join(authority,'local-computational-seat.pem'),privateKey.export({type:'pkcs8',format:'pem'}),{flag:'wx',mode:0o600});
 configuration={constitutionalSeat:{seatId:'wayglass:loom:local-computational-delegate',keyId:'loom-local-v1',publicKeyPem:publicKey.export({type:'spki',format:'pem'})},
  ancestry:{checkpointIntegrity:checkpoint.integrity,providerArchiveSha256:manifest.find(f=>f.path.endsWith('.zip')).sha256,hardwareJobId:checkpoint.jobId}};
}
const runtime=await openLoomRuntime({directory:resolve(directory),ancestor,configuration});
let receipt;
try{
 if(action==='genesis'){
  const result=await runGenesisExperiment(runtime,{steps:Number(argument||8)});
  const target=resolve(directory,'genesis-'+result.world.receipts.at(-1).digest+'.json');
  await writeFile(target,JSON.stringify(result),{flag:'wx',mode:0o600});
  receipt={experiment:target,ancestor:result.ancestor,head:result.world.receipts.at(-1).digest};
 }
 if(action==='replay')receipt=await runtime.command({kind:'replay',jobId:argument});
 if(['hold','resume'].includes(action))receipt=await runtime.command({kind:action});
 if(action==='develop'){
  const steps=Number(argument||16);if(!Number.isSafeInteger(steps)||steps<1||steps>10000)throw Error('Explicit execution batch must be 1..10000 steps; this is not a lifetime limit');
  for(let i=0;i<steps;i++)receipt=await runtime.command({kind:'advance',organ:i%3===0?'cellular':i%3===1?'neural':'becoming',simulatedMs:200});
 }
 if(action==='simulate')receipt=await createQuantumHeartbeat({runtime,directory:resolve(directory),python:process.env.WAYGLASS_LOOM_PYTHON,
  transportScript:fileURLToPath(new URL('../experiments/wtl-bio-001/ibm_transport.py',import.meta.url))}).encounter({shots:128});
 if(action==='serve'){
  runtime.start();console.log(JSON.stringify({started:true,pid:process.pid,directory:resolve(directory)}));
  const interval=setInterval(()=>{},60000);
  await new Promise(resolve=>{process.once('SIGINT',resolve);process.once('SIGTERM',resolve);});clearInterval(interval);
 }
 const checkpoint=await runtime.checkpoint();
 const output={action,summary:runtime.summary(),stateDigest:checkpoint.stateDigest,receipt:receipt||null,hardwareSubmitted:false};
 await writeFile(resolve(directory,'latest-execution.json'),JSON.stringify(output),{mode:0o600});
 console.log(JSON.stringify(output));
}finally{await runtime.close();}
