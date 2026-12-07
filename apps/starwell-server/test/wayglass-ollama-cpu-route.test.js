const { test } = require('node:test');
const assert = require('node:assert/strict');
const { callOllama, createWayglassRouter } = require('../wayglass/router.js');
const { once } = require('node:events');
const express = require('express');

test('local Wayglass inference defaults to CPU and permits an explicit automatic GPU override', async () => {
  const previous=process.env.WAYGLASS_LOCAL_COMPUTE_MODE;
  process.env.WAYGLASS_LOCAL_COMPUTE_MODE='cpu';
  let request;
  const route = { model: () => 'qwen3.5:4b', endpoint: () => 'http://localhost:11434/api/chat' };
  const fetchImpl = async (_url, init) => {
    request = JSON.parse(init.body);
    return { ok: true, json: async () => ({ model: 'qwen3.5:4b', message: { content: 'Hello, Rowan.' }, done_reason: 'stop' }) };
  };
  try {
    const result = await callOllama(route, { input: 'Hello', character_id: 'wayglass' }, null, fetchImpl);
    assert.equal(request.options.num_gpu, 0);
    assert.equal(request.options.num_ctx, 2048);
    assert.match(request.messages[0].content, /Ship Voice of Wayglass OS/);
    assert.match(request.messages[0].content, /state the operational decision in the first sentence/);
    assert.match(request.messages[0].content, /do not invent biometric/);
    assert.doesNotMatch(request.messages[0].content, /begin with: This could be false/);
    assert.equal(result.local_compute_mode, 'cpu');
    assert.equal(result.output, 'Hello, Rowan.');
    assert.equal(result.returned_model, 'qwen3.5:4b');
    const automatic=await callOllama(route,{input:'Hello',local_compute_mode:'auto'},null,fetchImpl);
    assert.equal(Object.hasOwn(request.options,'num_gpu'),false);
    assert.equal(automatic.local_compute_mode,'auto');
  } finally {
    if(previous===undefined)delete process.env.WAYGLASS_LOCAL_COMPUTE_MODE;
    else process.env.WAYGLASS_LOCAL_COMPUTE_MODE=previous;
  }
});

test('personal loopback host serves passwordless resident CPU conversation without Supabase or House session', async () => {
  const previous = {
    passwordless: process.env.WAYGLASS_PASSWORDLESS_LOCAL,
    localModel: process.env.WAYGLASS_LOCAL_MODEL,
    token: process.env.ARCSWEEP_RUNTIME_TOKEN,
    openai: process.env.OPENAI_API_KEY,
    spine: process.env.WAYGLASS_SPINE_MODEL,
    compute: process.env.WAYGLASS_LOCAL_COMPUTE_MODE,
  };
  process.env.WAYGLASS_PASSWORDLESS_LOCAL = '1';
  process.env.WAYGLASS_LOCAL_COMPUTE_MODE = 'cpu';
  process.env.WAYGLASS_LOCAL_MODEL = 'qwen3.5:4b';
  process.env.ARCSWEEP_RUNTIME_TOKEN = 'fixture-owner-token';
  process.env.OPENAI_API_KEY = 'fixture-openai-key';
  delete process.env.WAYGLASS_SPINE_MODEL;
  let upstream;
  const app = express();
  app.use(express.json());
  app.use('/api/v1/wayglass', createWayglassRouter({fetchImpl:async (url,options) => {
    upstream = {url,body:JSON.parse(options.body)};
    if (String(url).includes('/responses')) return {ok:true,status:200,json:async()=>(
      {model:'fixture-gpt',output:[{content:[{type:'output_text',text:'Authenticated external response.'}]}]})};
    return {ok:true,status:200,json:async()=>({
      model:'qwen3.5:4b',message:{content:'The local vessel is responding.'},done_reason:'stop'
    })};
  }}));
  const server = app.listen(0,'127.0.0.1');
  try {
    await once(server,'listening');
    const base = 'http://127.0.0.1:'+server.address().port+'/api/v1/wayglass';
    const catalogue = await fetch(base+'/routes');
    assert.equal(catalogue.status,200);
    const routes = await catalogue.json();
    assert.ok(routes.routes.some(route=>route.route_id==='local:ollama'));
    assert.ok(routes.routes.every(route=>['wayglass:ship','flame:amber:ollama','local:ollama'].includes(route.route_id)));
    const response = await fetch(base+'/respond',{
      method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({input:'Hello',world_id:'wayglass:home',participant_id:'rowan',
        surface_id:'wayglass:living-watercolor',session_id:'fixture',history:[],
        interaction:{channel:'OOC',turn_owner:'Rowan'}})
    });
    const result = await response.json();
    assert.equal(response.status,200,JSON.stringify(result));
    assert.equal(result.route_id,'local:ollama');
    assert.equal(result.model,'qwen3.5:4b');
    assert.equal(result.output,'The local vessel is responding.');
    assert.equal(upstream.body.options.num_gpu,0);
    assert.equal(result.receipt.local_compute_mode,'cpu');
    const forwarded = await fetch(base+'/routes',{headers:{'x-forwarded-for':'127.0.0.1'}});
    assert.equal(forwarded.status,401);
    const remote = await fetch(base+'/respond',{
      method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({route_id:'openai:gpt',input:'No remote route',interaction:{channel:'OOC'}})
    });
    assert.equal(remote.status,403);
    const signed = await fetch(base+'/respond',{
      method:'POST',headers:{'content-type':'application/json',authorization:'Bearer fixture-owner-token'},
      body:JSON.stringify({route_id:'openai:gpt',input:'Use my signed provider route',interaction:{channel:'OOC'}})
    });
    const signedBody=await signed.json();
    assert.equal(signed.status,200,JSON.stringify(signedBody));
    assert.equal(signedBody.route_id,'openai:gpt');
    assert.equal(signedBody.output,'Authenticated external response.');
  } finally {
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
    for (const [key,value] of Object.entries(previous)) {
      const envKey={passwordless:'WAYGLASS_PASSWORDLESS_LOCAL',localModel:'WAYGLASS_LOCAL_MODEL',
        token:'ARCSWEEP_RUNTIME_TOKEN',openai:'OPENAI_API_KEY',spine:'WAYGLASS_SPINE_MODEL',compute:'WAYGLASS_LOCAL_COMPUTE_MODE'}[key];
      if(value===undefined)delete process.env[envKey];else process.env[envKey]=value;
    }
  }
});
