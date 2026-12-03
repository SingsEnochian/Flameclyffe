import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {parseEnv} from 'node:util';
const origin=process.env.WAYGLASS_LOOM_BROWSER_URL||'http://127.0.0.1:4189',action=process.argv[2]||'status';
if(!['status','checkpoint','hold','resume','lawsmith'].includes(action))throw Error('Explicit local Loom exercise action required');
if(!process.env.WAYGLASS_LOOM_BROWSER_AUTH_FILE)throw Error('Existing private House environment file required');
const env=parseEnv(await readFile(process.env.WAYGLASS_LOOM_BROWSER_AUTH_FILE,'utf8'));
const signed=await fetch(origin+'/api/v1/house/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({credential:env.ARCSWEEP_STEWARD_KEY||env.ARCSWEEP_RUNTIME_TOKEN})});
if(signed.status!==201)throw Error('Existing House sign-in failed');
const cookie=signed.headers.get('set-cookie')?.split(';')[0];
async function request(route,body){
 const response=await fetch(origin+'/api/v1/wayglass/loom/'+route,{method:body?'POST':'GET',headers:{cookie,...(body?{'Content-Type':'application/json'}:{})},
  ...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(120000)});
 const result=await response.json();if(!response.ok)throw Error(result.error);return result;
}
let result;
if(action==='status')result=await request('status');
if(action==='checkpoint')result=await request('checkpoint');
if(['hold','resume'].includes(action))result=await request('command',{kind:action});
if(action==='lawsmith'){
 await request('command',{kind:'hold'});
 const before=await request('checkpoint'),state=before.snapshot.state;
 const cell=state.core.state.map((_,i)=>state.ecology.tissue.cells?.[i]).find(Boolean)||state.ecology.tissue.cells[0];
 const id=cell.id,dev=state.ecology.development,parent=dev.programmes[dev.choices[id].active];
 if(!parent?.source)throw Error('Existing native programme required');
 const node=state.development.nodes[0],gain=.5+Math.abs(node.fast-node.slow),alternate=.5+Math.abs(cell.twist-.5);
 const target=Math.max(1,state.core.state.length-1);
 const source=parent.source.replace(/operator personal_signal\(x\) = [^;]+;/,
  'operator personal_signal(x) = when x < 0 then x * '+alternate+' else x * '+gain+';')
  .replace('wants_division: may_divide','wants_division: may_divide, structure: {kind: "synapse", from: 0, to: '+target+', weight: 0.17}, programme_gain: '+gain);
 await request('command',{kind:'resume'});
 const adoption=await request('lawsmith/propose',{cell:id,source,parents:[parent.id]});
 const deadline=Date.now()+300000;let observed;
 do{await new Promise(resolve=>setTimeout(resolve,2000));observed=await request('status');}
 while(!observed.state.cellular.structures?.some(item=>item.cell===id&&item.programme===adoption.result.id)&&Date.now()<deadline);
 const after=await request('checkpoint');
 const structures=after.snapshot.state.development.cellularStructures||[],selected=after.snapshot.state.ecology.development.choices[id].active;
 if(!structures.some(item=>item.cell===id&&item.programme===adoption.result.id&&item.status==='integrated'))throw Error('Adopted operator did not produce an attributable native structure');
 if(selected===adoption.result.id)throw Error('Programme did not originate its subsequent revision');
 result={schema:'wayglass.loom-live-lawsmith-exercise/v1',sourceGeneration:'engineering exercise derived from actual cell twist and fast/slow neural context',
  cell:id,parent:parent.id,adopted:adoption.result.id,subsequentProgramme:selected,before:before.stateDigest,after:after.stateDigest,
  structures:structures.filter(item=>item.programme===adoption.result.id),nativeReturn:adoption.receipt,hardwareSubmitted:false};
}
const output=process.env.WAYGLASS_LOOM_EXERCISE_OUTPUT;
if(output){await mkdir(resolve(output,'..'),{recursive:true});await writeFile(output,JSON.stringify(result),{mode:0o600});}
console.log(JSON.stringify(action==='status'?{schema:result.schema,organs:result.state.organs,quantum:result.state.quantum,runtime:result.state.runtime,held:result.state.held,cells:result.state.cellular.cells.length}:
 action==='checkpoint'?{schema:result.schema,stateDigest:result.stateDigest,journal:result.journal}:result));
