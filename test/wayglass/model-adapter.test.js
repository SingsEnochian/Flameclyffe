import test from 'node:test';
import assert from 'node:assert/strict';
import {createOllamaModelAdapter} from '../../lib/wayglass-model-adapter.js';

const route={model:()=> 'qwen3.5:4b'};
test('Ollama adapter keeps CPU setting and returns model provenance',async()=>{
  const calls=[];
  const adapter=createOllamaModelAdapter({endpoint:'http://localhost:11434/api/chat',computeMode:'cpu',
    fetchImpl:async(url,init)=>{
      calls.push({url,body:JSON.parse(init.body)});
      return {ok:true,json:async()=>({model:'qwen3.5:4b',message:{content:'An open question.'},
        done_reason:'stop',prompt_eval_count:12,eval_count:4})};
    }});
  const result=await adapter.generate({route,messages:[{role:'user',content:'What if?'}]});
  assert.equal(calls[0].url,'http://localhost:11434/api/chat');
  assert.equal(calls[0].body.options.num_gpu,0);
  assert.equal(calls[0].body.options.num_ctx,2048);
  assert.equal(result.kind,'message');
  assert.equal(result.returned_model,'qwen3.5:4b');
  assert.equal(result.usage.completion_tokens,4);
});

test('Ollama tool proposals remain proposals for the Broker',async()=>{
  const adapter=createOllamaModelAdapter({fetchImpl:async()=>({ok:true,json:async()=>({
    model:'fixture',message:{content:'',tool_calls:[{function:{name:'observe',arguments:{subject:'light'}}}]}})})});
  const result=await adapter.generate({route,messages:[{role:'user',content:'Observe light'}]});
  assert.deepEqual({kind:result.kind,tool_id:result.tool_id,arguments:result.arguments},
    {kind:'tool_intent',tool_id:'observe',arguments:{subject:'light'}});
});

test('adapter discovery and resource usage use existing Ollama endpoints',async()=>{
  const seen=[];
  const adapter=createOllamaModelAdapter({fetchImpl:async url=>{
    seen.push(url);return {ok:true,json:async()=>({models:[{name:'qwen3.5:4b'}]})};
  }});
  assert.equal((await adapter.discover_models())[0].name,'qwen3.5:4b');
  assert.equal((await adapter.report_resource_usage())[0].name,'qwen3.5:4b');
  assert.deepEqual(seen,['http://127.0.0.1:11434/api/tags','http://127.0.0.1:11434/api/ps']);
});

test('model inspection distinguishes reported metadata from unknown running memory',async()=>{
  const adapter=createOllamaModelAdapter({fetchImpl:async url=>({ok:true,json:async()=>url.endsWith('/show')
    ? {details:{family:'qwen35',format:'gguf',quantization_level:'Q4_K_M'},capabilities:['completion','tools'],
      model_info:{'general.architecture':'qwen35','general.parameter_count':4205751296,
        'qwen35.context_length':262144,'general.license':'apache-2.0'}}
    : {models:[{name:'qwen3.5:4b',digest:'fixture-digest',size:3300000000}]}})});
  const descriptor=await adapter.inspect_model({route});
  assert.equal(descriptor.parameter_count,4205751296);
  assert.equal(descriptor.context_capacity,262144);
  assert.equal(descriptor.licensing,'apache-2.0');
  assert.equal(descriptor.resource_estimates.running_bytes,null);
});

test('streaming handles split UTF-8 frames and cancellation uses the caller signal',async()=>{
  const encoded=new TextEncoder().encode('{"model":"fixture","message":{"content":"💎"},"done":false}\n{"model":"fixture","done":true,"eval_count":1}\n');
  const split=encoded.indexOf(0xf0)+2;
  const adapter=createOllamaModelAdapter({fetchImpl:async()=>({ok:true,body:new ReadableStream({start(controller){
    controller.enqueue(encoded.slice(0,split));controller.enqueue(encoded.slice(split));controller.close();
  }})})});
  const events=[];
  for await(const event of adapter.stream_generate({route,messages:[{role:'user',content:'Hi'}]}))events.push(event);
  assert.equal(events[0].content,'💎');
  assert.equal(events[1].type,'done');
  const controller=new AbortController();adapter.cancel_generation(controller);
  assert.equal(controller.signal.aborted,true);
});
