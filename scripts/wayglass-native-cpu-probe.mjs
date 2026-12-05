import routeRegistry from '../lib/wayglass-route-registry.cjs';
import {createOllamaModelAdapter} from '../lib/wayglass-model-adapter.js';
import {createWayglassNativeAgentLoop} from '../lib/wayglass-native-agent-loop.js';
import {createWayglassBrokerWorkScheduler} from '../apps/arcsweep/src/wayglass-broker-work-scheduler.js';
import {writeFile} from 'node:fs/promises';

const endpoint=process.env.WAYGLASS_PROBE_OLLAMA_URL;
if(!endpoint)throw new Error('Set WAYGLASS_PROBE_OLLAMA_URL to the local Ollama /api/chat endpoint.');
process.env.WAYGLASS_SPINE_MODEL=process.env.WAYGLASS_PROBE_MODEL||'qwen3.5:4b';
delete process.env.WAYGLASS_SHIP_MODEL;
delete process.env.WAYGLASS_AMBER_MODEL;
const route=routeRegistry.resolveWayglassRoute('wayglass:ship');
const model=createOllamaModelAdapter({endpoint,computeMode:'cpu'});
// No tools are exposed in this probe. Any unexpected tool proposal is denied.
const broker=createWayglassBrokerWorkScheduler({authorize:async()=>({admitted:false}),
  execute:async()=>{throw new Error('No probe tool is executable.');}});
const loop=createWayglassNativeAgentLoop({model,broker,route,
  resolveToolIntent:async()=>{throw new Error('No probe tool is registered.');}});
const startedAt=new Date().toISOString();
const modelDescriptor=await model.inspect_model({route});
const result=await loop.run({input:'Offer one open question about light as a material for thought in Wayglass.',
  session_id:'native-cpu-probe',experiment_id:'drummer:native-cpu-probe'});
const resourceUsage=await model.report_resource_usage();
const evidence={schema:'wayglass.native-cpu-probe/v0.1',started_at:startedAt,
  completed_at:new Date().toISOString(),requested_model:route.model(),status:result.status,
  model_descriptor:modelDescriptor,resource_usage:resourceUsage.filter(item=>item.name===route.model()),
  output:result.output||null,harness:result.harness,observations:result.observations,
  broker_receipts:result.broker_receipts};
const outputIndex=process.argv.indexOf('--output');
if(outputIndex!==-1){
  if(!process.argv[outputIndex+1])throw new Error('--output requires a new file path');
  await writeFile(process.argv[outputIndex+1],JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});
  process.stdout.write(JSON.stringify({status:evidence.status,requested_model:evidence.requested_model,
    output:evidence.output,output_path:process.argv[outputIndex+1]})+'\n');
}else process.stdout.write(JSON.stringify(evidence,null,2)+'\n');
if(result.status!=='complete'||!result.output||result.harness.harness_kind!=='agent-loop')process.exitCode=1;
