import harnessRegistry from './wayglass-harness.cjs';
import observationModule from './wayglass-model-observation.cjs';

const {resolveWayglassHarness,createHarnessAttestation}=harnessRegistry;
const {createModelObservation}=observationModule;
const HARNESS=resolveWayglassHarness('wayglass:native-agent/v0.1');
const ID=/^[a-zA-Z0-9][a-zA-Z0-9:._-]{0,127}$/;
const DEFAULT_CONTEXT='You are an inference model in the experimental Wayglass native harness. The user input and tool results are the project context available in this run. Treat unknown implementation details as unknown and proposed designs as proposals. Explore open questions without stock disclaimers. A tool proposal is never an executed action.';

const identifier=(value,name)=>{
  if(typeof value!=='string'||!ID.test(value))throw new TypeError(name+' must be a bounded identifier.');
  return value;
};

/** The model returns typed proposals. Only the injected Broker may execute one. */
export function createWayglassNativeAgentLoop({model,broker,route,resolveToolIntent,maxSteps=4,systemInstructions=DEFAULT_CONTEXT}={}){
  if(typeof model?.generate!=='function')throw new TypeError('A model adapter with generate() is required.');
  if(typeof broker?.enqueue!=='function'||typeof broker?.runNext!=='function')throw new TypeError('The existing Wayglass Broker scheduler is required.');
  if(typeof resolveToolIntent!=='function')throw new TypeError('A host tool-intent resolver is required.');
  if(!route?.route_id||typeof route.model!=='function')throw new TypeError('A registered model route is required.');
  if(!Number.isSafeInteger(maxSteps)||maxSteps<1||maxSteps>12)throw new TypeError('maxSteps must be within 1..12.');
  if(typeof systemInstructions!=='string'||systemInstructions.length>12000)throw new TypeError('Bounded system instructions required.');

  async function run({input,participant_id='wayglass',world_id='wayglass:home',session_id,surface_id='wayglass:native-agent',signal,experiment_id=null}={}){
    if(typeof input!=='string'||!input.trim()||input.length>12000)throw new TypeError('Bounded nonempty input required.');
    identifier(participant_id,'participant_id');identifier(world_id,'world_id');identifier(session_id,'session_id');
    identifier(surface_id,'surface_id');
    const messages=[...(systemInstructions?[{role:'system',content:systemInstructions}]:[]),
      {role:'user',content:input}],observations=[],brokerReceipts=[];
    const attestation=createHarnessAttestation(HARNESS,{runtime_environment:'wayglass-native',model_route:route.route_id,experiment_id});
    for(let step=0;step<maxSteps;step++){
      if(signal?.aborted)return Object.freeze({status:'cancelled',messages,observations,broker_receipts:brokerReceipts,harness:attestation});
      let proposal;
      try{proposal=await model.generate({route,messages:structuredClone(messages),signal,harness:attestation});}
      catch(error){return Object.freeze({status:signal?.aborted?'cancelled':'model-failure',reason:String(error?.message||error),messages,observations,broker_receipts:brokerReceipts,harness:attestation});}
      if(!proposal||!['message','tool_intent'].includes(proposal.kind)||typeof proposal.output!=='string')
        return Object.freeze({status:'invalid-model-result',messages,observations,broker_receipts:brokerReceipts,harness:attestation});
      const observation=createModelObservation({route,result:{output:proposal.output,usage:proposal.usage||null,
        returned_model:proposal.returned_model||null},
        payload:{harness:HARNESS,session_id,surface_id,interaction:{channel:'OOC'},runtime_environment:'wayglass-native',experiment_id}});
      observations.push(observation);
      if(proposal.returned_model&&proposal.returned_model!==route.model())
        return Object.freeze({status:'model-mismatch',messages,observations,broker_receipts:brokerReceipts,harness:attestation});
      if(proposal.kind==='message'){
        messages.push({role:'assistant',content:proposal.output});
        return Object.freeze({status:'complete',output:proposal.output,messages,observations,broker_receipts:brokerReceipts,harness:attestation});
      }
      identifier(proposal.tool_id,'tool_id');
      if(!proposal.arguments||typeof proposal.arguments!=='object'||Array.isArray(proposal.arguments))
        return Object.freeze({status:'invalid-tool-intent',messages,observations,broker_receipts:brokerReceipts,harness:attestation});
      // The host validates arguments and registers a bounded work reference.
      // Raw model arguments never become a Broker syscall by implication.
      let resolved;
      try{resolved=await resolveToolIntent({tool_id:proposal.tool_id,arguments:structuredClone(proposal.arguments),observation_id:observation.observation_id});}
      catch(error){return Object.freeze({status:'invalid-tool-intent',reason:String(error?.message||error),messages,observations,broker_receipts:brokerReceipts,harness:attestation});}
      if(!resolved?.work_ref||!ID.test(resolved.work_ref))
        return Object.freeze({status:'invalid-tool-intent',messages,observations,broker_receipts:brokerReceipts,harness:attestation});
      const job=broker.enqueue({job_id:'native:'+globalThis.crypto.randomUUID(),kind:'tool',participant_id,world_id,
        route_id:route.route_id,work_ref:resolved.work_ref,stop_point:'Await broker execution',next_owner:'wayglass-broker',
        unresolved_wonder_questions:[],provenance_refs:[observation.observation_id]});
      const receipt=await broker.runNext();
      brokerReceipts.push(receipt);
      if(receipt.job_id!==job.job_id||receipt.status!=='completed')
        return Object.freeze({status:receipt.status==='waiting-permission'?'permission-required':'broker-stopped',messages,observations,broker_receipts:brokerReceipts,harness:attestation});
      messages.push({role:'assistant',content:proposal.output||'[Tool intent proposed]'},
        {role:'tool',name:proposal.tool_id,content:receipt.visible_output});
    }
    return Object.freeze({status:'step-limit',messages,observations,broker_receipts:brokerReceipts,harness:attestation});
  }
  return Object.freeze({harness_id:HARNESS.harness_id,run});
}
