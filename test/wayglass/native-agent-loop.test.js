import test from 'node:test';
import assert from 'node:assert/strict';
import {createWayglassNativeAgentLoop} from '../../lib/wayglass-native-agent-loop.js';
import {createWayglassBrokerWorkScheduler} from '../../apps/arcsweep/src/wayglass-broker-work-scheduler.js';

const route={route_id:'local:fixture',provider:'ollama',model:()=> 'fixture:1',lineage:{kind:'external-seed',native_wayglass:false}};
const input={input:'Explore this question.',session_id:'fixture:session'};

test('native loop routes a validated model proposal through the existing Broker',async()=>{
  let calls=0,executions=0;
  const broker=createWayglassBrokerWorkScheduler({authorize:async()=>({admitted:true}),execute:async job=>{
    executions++;assert.equal(job.work_ref,'work:approved-reading');
    return {type:'complete',public_text:'Observed pattern A.'};
  }});
  const model={generate:async({messages})=>{
    calls++;
    return calls===1?{kind:'tool_intent',output:'I would inspect the pattern.',tool_id:'observe',arguments:{subject:'pattern A'}}
      :{kind:'message',output:'What if pattern A has another cause? '+messages.at(-1).content};
  }};
  const loop=createWayglassNativeAgentLoop({model,broker,route,resolveToolIntent:async intent=>{
    assert.equal(intent.tool_id,'observe');assert.equal(intent.arguments.subject,'pattern A');
    return {work_ref:'work:approved-reading'};
  }});
  const result=await loop.run(input);
  assert.equal(result.status,'complete');assert.equal(executions,1);
  assert.equal(result.observations.length,2);
  assert.equal(result.observations[0].harness.harness_kind,'agent-loop');
  assert.equal(result.broker_receipts[0].status,'completed');
});

test('Broker denial stops the loop without executing or inventing a result',async()=>{
  let executed=false;
  const broker=createWayglassBrokerWorkScheduler({authorize:async()=>({admitted:false}),execute:async()=>{executed=true;}});
  const loop=createWayglassNativeAgentLoop({model:{generate:async()=>({kind:'tool_intent',output:'May I inspect?',tool_id:'observe',arguments:{}})},broker,route,
    resolveToolIntent:async()=>({work_ref:'work:approved-reading'})});
  const result=await loop.run(input);
  assert.equal(result.status,'permission-required');assert.equal(executed,false);
  assert.equal(result.broker_receipts[0].status,'waiting-permission');
});

test('unresolved arguments never reach Broker',async()=>{
  let queued=false;
  const loop=createWayglassNativeAgentLoop({model:{generate:async()=>({kind:'tool_intent',output:'Run it',tool_id:'observe',arguments:{dangerous:true}})},
    broker:{enqueue(){queued=true;},runNext(){throw Error('must not run');}},route,
    resolveToolIntent:async()=>{throw Error('Host did not validate this request.');}});
  const result=await loop.run(input);
  assert.equal(result.status,'invalid-tool-intent');assert.equal(queued,false);
});

test('native context marks unknown implementation status and detects returned-model mismatch',async()=>{
  let seen;
  const loop=createWayglassNativeAgentLoop({model:{generate:async({messages})=>{
    seen=messages;return {kind:'message',output:'Unverified design.',returned_model:'wrong-model'};
  }},broker:{enqueue(){throw Error('No tool expected');},runNext(){throw Error('No tool expected');}},route,
    resolveToolIntent:async()=>{throw Error('No tool expected');}});
  const result=await loop.run(input);
  assert.match(seen[0].content,/unknown implementation details as unknown/);
  assert.equal(result.status,'model-mismatch');
  assert.equal(result.observations[0].source.returned_model,'wrong-model');
});
