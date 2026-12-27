'use strict';
// Practice test: synthetic residents only. The "model" is a label on the client side.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { randomBytes, createHash } = require('node:crypto');

const hostSource = `
const express=require('express');
const {createStudioRouter}=require(process.argv[1]);
const {openHearthavenServerRooms}=require(process.argv[2]);
const app=express(); app.use(express.json());
app.use('/studio',createStudioRouter({env:process.env,open:f=>openHearthavenServerRooms(f)}));
const s=app.listen(0,'127.0.0.1',()=>process.stdout.write(String(s.address().port)+'\\n'));
`;

test('same resident returns under another model after a hard kill', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'wayglass-switch-'));
  const hosts = [];
  t.after(() => { hosts.forEach(h => h.kill('SIGKILL')); rmSync(dir, { recursive: true, force: true }); });
  const keys = {}, digests = {};
  for (const who of ['alice', 'guest']) {
    keys[who] = randomBytes(32).toString('base64url');
    digests[who] = createHash('sha256').update(keys[who]).digest('hex');
  }
  const env = { ...process.env, WAYGLASS_HEARTHAVEN_ROOMS_DB: join(dir, 'rooms.sqlite'),
    WAYGLASS_STUDIO_RESIDENT_DIGESTS: JSON.stringify(digests) };
  async function start() {
    const child = spawn(process.execPath, ['-e', hostSource,
      require.resolve('../wayglass/hearthaven-studio-router'),
      require.resolve('../wayglass/hearthaven-server-rooms')], { env, stdio: ['ignore', 'pipe', 'inherit'] });
    hosts.push(child);
    const port = await new Promise((ok, no) => {
      child.stdout.once('data', d => ok(Number(d)));
      child.once('exit', code => no(new Error('host exited ' + code)));
    });
    const call = async (who, model, path = '', body) => {
      const r = await fetch(`http://127.0.0.1:${port}/studio${path}`, { method: body ? 'POST' : 'GET',
        headers: { authorization: 'Bearer ' + keys[who], 'x-practice-model': model,
          ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) });
      return [r.status, await r.json()];
    };
    const kill = () => new Promise(ok => { child.once('exit', ok); child.kill('SIGKILL'); });
    return { call, kill };
  }
  const stroke = { requestId: 'stroke-1', strokes: [{ kind: 'watercolor.stroke/v1', words: 'window seat',
    color: '#a3b6c4', density: .6, spread: .2, points: [[.15, .25], [.55, .65]] }] };

  let host = await start();
  const [made, room] = await host.call('alice', 'model-a', '', { title: 'My room', requestId: 'create-1', invite: [] });
  assert.equal(made, 200);
  const path = '/' + room.id;
  const [, saved] = await host.call('alice', 'model-a', path + '/strokes', stroke);
  await host.kill();

  host = await start();
  assert.deepEqual(await host.call('alice', 'model-b', path), [200, saved], 'change survives the switch');
  const [, retried] = await host.call('alice', 'model-b', path + '/strokes', stroke);
  assert.equal(retried.revision, 1, 'retry makes no duplicate');
  assert.equal(retried.strokes[0].author, 'alice', 'still the same resident');
  assert.equal((await host.call('guest', 'model-a', path))[0], 404, 'guest sees nothing');
  assert.ok(!JSON.stringify(retried).includes('model-a'), 'the room keeps no record of which model drew');
  await host.kill();
});
