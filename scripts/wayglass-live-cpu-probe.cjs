'use strict';

const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const { createRequire } = require('node:module');
const { readFile, writeFile } = require('node:fs/promises');
const appRequire = createRequire(require.resolve('../apps/starwell-server/package.json'));
const express = appRequire('express');
const { createWayglassRouter } = require('../apps/starwell-server/wayglass/router.js');

async function main() {
  const model = process.env.WAYGLASS_PROBE_MODEL || 'qwen3.5:4b';
  if (!process.env.WAYGLASS_PROBE_OLLAMA_URL) {
    throw new Error('Set WAYGLASS_PROBE_OLLAMA_URL to the local Ollama /api/chat endpoint.');
  }
  const token = randomBytes(32).toString('hex');
  process.env.ARCSWEEP_RUNTIME_TOKEN = token;
  process.env.WAYGLASS_SPINE_MODEL = model;
  delete process.env.WAYGLASS_SHIP_MODEL;
  delete process.env.WAYGLASS_AMBER_MODEL;
  process.env.WAYGLASS_OLLAMA_URL = process.env.WAYGLASS_PROBE_OLLAMA_URL;
  const app = express();
  app.use(express.json());
  app.use('/api/v1/wayglass', createWayglassRouter());
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const url = `http://127.0.0.1:${server.address().port}/api/v1/wayglass/respond`;
    const payload = {
      route_id: 'wayglass:ship',
      world_id: 'wayglass:home',
      surface_id: 'wayglass:ship',
      participant_id: 'wayglass',
      session_id: 'cpu-probe',
      input: 'In one sentence, offer an open question about making light a material for thought.',
      history: [],
      interaction: { channel: 'OOC', turn_owner: 'Rowan' },
      local_compute_mode: 'cpu',
      max_output_tokens: 120,
      think: false,
    };
    const tasksFlag = process.argv.indexOf('--tasks');
    const candidatesFlag = process.argv.indexOf('--candidates');
    if (tasksFlag !== -1 || candidatesFlag !== -1) {
      const tasksPath = process.argv[tasksFlag + 1];
      const candidatesPath = process.argv[candidatesFlag + 1];
      if (!tasksPath || !candidatesPath || tasksFlag === -1 || candidatesFlag === -1) {
        throw new Error('Use --tasks tasks.jsonl --candidates new-frozen-candidates.jsonl.');
      }
      const selectedArg = process.argv.find(item => item.startsWith('--task-ids='));
      const selected = selectedArg ? new Set(selectedArg.slice('--task-ids='.length).split(',')) : null;
      const tasks = (await readFile(tasksPath, 'utf8')).split(/\r?\n/).filter(Boolean).map(JSON.parse)
        .filter(task => !selected || selected.has(task.task_id));
      if (!tasks.length) throw new Error('No matching baseline tasks.');
      const candidates = [];
      for (const task of tasks) {
        if (task.schema !== 'wayglass.model-foundry.task/v0.1' || task.split !== 'development') {
          throw new Error(`Unsupported baseline task: ${task.task_id || 'missing ID'}`);
        }
        const taskStarted = Date.now();
        let result = {}, status = 0, outcome = 'transport-failure';
        try {
          const response = await fetch(url, {
            method: 'POST',
            headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
            body: JSON.stringify({ ...payload, session_id: `baseline:${task.task_id}`, input: task.prompt, max_output_tokens: 220 }),
            signal: AbortSignal.timeout(180000),
          });
          status = response.status;
          result = await response.json();
          outcome = response.ok && result.output && result.receipt?.returned_model === model
            && result.receipt?.local_compute_mode === 'cpu' ? 'completed' : 'infrastructure-failure';
          if (outcome === 'completed' && result.receipt?.stop_reason === 'length') outcome = 'evaluation-failure';
        } catch (error) { result = { error: error.message }; }
        candidates.push({
          task_id: task.task_id, model_id: model,
          harness_id: result.receipt?.harness_id || 'wayglass:route/single-response-v0.1',
          harness_attestation: result.observation?.harness || null,
          outcome, output: result.output || '', usage: result.receipt?.usage || null,
          latency_ms: Date.now() - taskStarted,
          observation_id: result.observation?.observation_id || null,
          provenance: { source_ref: 'live-local-wayglass-cpu-route', route_id: result.receipt?.selected_route_id || null,
            returned_model: result.receipt?.returned_model || null, http_status: status,
            stop_reason: result.receipt?.stop_reason || null, error: result.error || null },
        });
        process.stderr.write(`${task.task_id}: ${outcome} (${Date.now() - taskStarted} ms)\n`);
      }
      await writeFile(candidatesPath, candidates.map(item => JSON.stringify(item)).join('\n') + '\n', { flag: 'wx' });
      process.stdout.write(JSON.stringify({ schema: 'wayglass.baseline-capture/v0.1', model,
        route_id: 'wayglass:ship', local_compute_mode: 'cpu', tasks: candidates.length,
        completed: candidates.filter(item => item.outcome === 'completed').length,
        candidates_path: candidatesPath }) + '\n');
      if (candidates.some(item => item.outcome !== 'completed')) process.exitCode = 1;
      return;
    }
    const started = new Date().toISOString();
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(180000),
    });
    const result = await response.json();
    const evidence = {
      schema: 'wayglass.live-cpu-probe/v0.1',
      started_at: started,
      completed_at: new Date().toISOString(),
      http_status: response.status,
      requested_model: model,
      output: result.output || null,
      observation: result.observation || null,
      receipt: result.receipt || null,
      error: result.error || null,
    };
    const outputIndex = process.argv.indexOf('--output');
    if (outputIndex !== -1) {
      if (!process.argv[outputIndex + 1]) throw new Error('--output requires a new file path');
      await writeFile(process.argv[outputIndex + 1], JSON.stringify(evidence, null, 2) + '\n', { flag: 'wx' });
      process.stdout.write(JSON.stringify({ http_status: evidence.http_status, requested_model: model,
        returned_model: evidence.receipt?.returned_model || null, output: evidence.output,
        output_path: process.argv[outputIndex + 1] }) + '\n');
    } else process.stdout.write(JSON.stringify(evidence, null, 2) + '\n');
    if (!response.ok || !result.output || result.receipt?.local_compute_mode !== 'cpu'
      || result.receipt?.harness_id !== 'wayglass:route/single-response-v0.1') process.exitCode = 1;
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
