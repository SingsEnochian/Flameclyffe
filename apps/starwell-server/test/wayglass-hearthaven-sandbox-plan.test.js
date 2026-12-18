'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { planHearthavenSandbox } = require('../wayglass/hearthaven-sandbox-plan');
const first = '6b466808-092a-4eb2-a273-4bd934b37dce';
const second = '1248cc1e-d4cd-421f-a5f5-560e98265737';
const imageId = 'sha256:' + 'e'.repeat(64);
const plan = (roomId, status='active', operation='workspace-check', image=imageId) =>
  planHearthavenSandbox({ authorizedRoom:{roomId,status}, imageId:image, operation });

test('different rooms receive different disposable containers with no shared mounts', () => {
  const a = plan(first);
  const b = plan(second);
  assert.ok(a.argv.includes('--name=wg-room-'+first));
  assert.ok(b.argv.includes('--name=wg-room-'+second));
  assert.ok(!a.argv.some(x=>/^(-v|--volume|--mount|--device|--env-host|--privileged)(=|$)/.test(x)));
  assert.equal(a.argv.filter(x=>x.startsWith('--tmpfs=')).length,1);
  assert.equal(Object.isFrozen(a.argv),true);
});
test('reject non-active rooms, malicious-looking or malformed arguments, and mutable images', () => {
  for (const status of ['offered','paused','closed']) assert.throws(()=>plan(first,status));
  for (const roomId of ['../../home','--privileged','']) assert.throws(()=>plan(roomId));
  assert.throws(()=>plan(first,'active','--privileged'));
  assert.throws(()=>plan(first,'active','workspace-check','latest'));
});
test('always pin limits, executable and offline options', () => {
  const { argv } = plan(first);
  for (const required of ['--pull=never','--network=none','--read-only',
    '--user=65532:65532','--cap-drop=ALL','--security-opt=no-new-privileges',
    '--unsetenv-all','--http-proxy=false','--pids-limit=32','--memory=128m',
    '--memory-swap=128m','--cpus=0.5','--timeout=15','--log-driver=none'])
    assert.ok(argv.includes(required),required);
  assert.deepEqual(argv.slice(-3),['--entrypoint=/usr/local/bin/hearthaven-worker',imageId,'workspace-check']);
});
