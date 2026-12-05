const { test } = require('node:test');
const assert = require('node:assert/strict');
const { callOllama } = require('../wayglass/router.js');

test('local Wayglass response can bypass CUDA for one request', async () => {
  let request;
  const route = { model: () => 'qwen3.5:4b', endpoint: () => 'http://localhost:11434/api/chat' };
  const fetchImpl = async (_url, init) => {
    request = JSON.parse(init.body);
    return { ok: true, json: async () => ({ model: 'qwen3.5:4b', message: { content: 'Hello, Rowan.' }, done_reason: 'stop' }) };
  };
  const result = await callOllama(route, { input: 'Hello', character_id: 'wayglass', local_compute_mode: 'cpu' }, null, fetchImpl);
  assert.equal(request.options.num_gpu, 0);
  assert.equal(request.options.num_ctx, 2048);
  assert.match(request.messages[0].content, /Ship Voice of Wayglass OS/);
  assert.match(request.messages[0].content, /state the operational decision in the first sentence/);
  assert.match(request.messages[0].content, /do not invent biometric/);
  assert.doesNotMatch(request.messages[0].content, /begin with: This could be false/);
  assert.equal(result.local_compute_mode, 'cpu');
  assert.equal(result.output, 'Hello, Rowan.');
  assert.equal(result.returned_model, 'qwen3.5:4b');
  await callOllama(route, { input: 'Hello' }, null, fetchImpl);
  assert.equal(Object.hasOwn(request.options, 'num_gpu'), false);
});
