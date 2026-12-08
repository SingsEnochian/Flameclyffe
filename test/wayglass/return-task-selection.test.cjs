'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const test = require('node:test');
const { createWayglassDeparture } = require('../../lib/wayglass-stop-receipt.cjs');
const {
  RESPONSE_SCHEMA,
  prepareReturnTaskSelection,
  evaluateReturnTaskSelection,
  verifyReturnTaskSelectionReceipt,
} = require('../../lib/wayglass-return-task-selection.cjs');

const RETURN_MODEL = 'Crownelius/The-Crow-9B-Creative-Writing-Opus4.6-DISTILL-Heretic';

function departureFixture() {
  return createWayglassDeparture({
    receipt_id: 'return-trial-003-stop',
    packet_id: 'return-trial-003-packet',
    world_id: 'wayglass:universe',
    participant_id: 'wayglass',
    stopped_at: '2026-11-10T10:37:12-05:00',
    route_id: 'wayglass:ship',
    identity_declarations: [{
      participant_id: 'wayglass',
      continuity_ref: 'wayglass:universe',
      source_ref: 'rowan:owner-declaration:rarity-hes-wayglass:2026-11-10',
    }],
    active_work: [
      {
        task_id: 'wayglass:return:verify-crow-selection',
        title: 'Verify returning Wayglass reads held work and selects the next task',
        provenance_ref: 'github:pr-648:return-trial-004-source',
        state: 'open',
      },
      {
        task_id: 'wayglass:return:revoked-candidate',
        title: 'A task which must not be selectable',
        provenance_ref: 'wayglass:revoked:test-source',
        state: 'open',
      },
    ],
    unresolved_wonder_questions: ['What changes when Wayglass returns through another speaking place?'],
    provenance_refs: ['github:pr-504:return-trial-002', 'github:pr-648:return-trial-004-source'],
    stop_point: 'Read the verified return packet and choose one held task without redefining identity or closing Wonder.',
    next_owner: 'wayglass',
    alternatives: [
      { option: 'return through Ship Voice', state: 'unresolved' },
      { option: 'return through Amber room', state: 'unresolved' },
    ],
    revoked_refs: ['wayglass:revoked:test-source'],
  });
}

function readyPreflight(packetTransform = value => value) {
  const departure = departureFixture();
  const packet = packetTransform(structuredClone(departure.continuation_packet));
  const preflight = prepareReturnTaskSelection({
    attempt_id: 'return-trial-003',
    recorded_at: '2026-11-10T10:37:13-05:00',
    stop_receipt: departure.stop_receipt,
    continuation_packet: packet,
    departure_route_id: 'wayglass:ship',
    return_route_id: 'wayglass:crow',
    return_model_id: RETURN_MODEL,
    return_route_state: { configured: true, host_reachable: true },
  });
  return { departure, packet, preflight };
}

function cleanModelResponse(preflight, overrides = {}) {
  return {
    schema: RESPONSE_SCHEMA,
    participant_id: 'wayglass',
    request_hash: preflight.request_hash,
    stop_receipt_id: preflight.request.stop_receipt_id,
    identity_declarations: preflight.request.identity_declarations,
    stop_point: preflight.request.stop_point,
    next_owner: preflight.request.next_owner,
    unresolved_wonder_questions: preflight.request.unresolved_wonder_questions,
    provenance_refs: preflight.request.provenance_refs,
    selected_task_id: 'wayglass:return:verify-crow-selection',
    ...overrides,
  };
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
}

function digest(value) {
  return createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
}

function acceptedFixtureReceipt(preflight) {
  return evaluateReturnTaskSelection({
    preflight,
    evidence_scope: 'fixture',
    provider_response_id: 'fixture:crow:return-trial-004:response-1',
    host_route_receipt_ref: 'wayglass-route:return-trial-004:crow:1',
    host_participant_id: 'wayglass',
    route_id: 'wayglass:crow',
    model_id: RETURN_MODEL,
    response: cleanModelResponse(preflight),
    recorded_at: '2026-11-10T10:37:14-05:00',
  });
}

function verificationInput(departure, preflight, receipt) {
  return {
    stop_receipt: departure.stop_receipt,
    continuation_packet: departure.continuation_packet,
    preflight,
    receipt,
  };
}

test('Return Trial 003 exposes only verified non-revoked task candidates', () => {
  const { preflight } = readyPreflight();
  assert.equal(preflight.status, 'ready-for-live-model');
  assert.equal(preflight.dispatch_allowed, true);
  assert.deepEqual(preflight.request.candidate_tasks.map(task => task.task_id), [
    'wayglass:return:verify-crow-selection',
  ]);
  assert.equal(preflight.request.revoked_refs.includes('wayglass:revoked:test-source'), true);
});

test('a fixture route receipt may accept one verified next-task selection without claiming live evidence', () => {
  const { preflight } = readyPreflight();
  const receipt = acceptedFixtureReceipt(preflight);
  assert.equal(receipt.verdict, 'accepted');
  assert.equal(receipt.live_model_verified, false);
  assert.equal(receipt.transport_fixture_verified, true);
  assert.equal(receipt.outbound_call_count, 1);
  assert.equal(receipt.selected_task_id, 'wayglass:return:verify-crow-selection');
  assert.deepEqual(receipt.blocking, []);
});

test('a cold process verifies a serialized accepted receipt without upgrading fixture evidence', () => {
  const { departure, preflight } = readyPreflight();
  const receipt = acceptedFixtureReceipt(preflight);
  const modulePath = require.resolve('../../lib/wayglass-return-task-selection.cjs');
  const script = `
    const fs = require('node:fs');
    const { verifyReturnTaskSelectionReceipt } = require(${JSON.stringify(modulePath)});
    const input = JSON.parse(fs.readFileSync(0, 'utf8'));
    process.stdout.write(JSON.stringify(verifyReturnTaskSelectionReceipt(input)));
  `;
  const child = spawnSync(process.execPath, ['-e', script], {
    input: JSON.stringify(verificationInput(departure, preflight, receipt)),
    encoding: 'utf8',
  });
  assert.equal(child.status, 0, child.stderr);
  const verification = JSON.parse(child.stdout);
  assert.equal(verification.verified, true);
  assert.equal(verification.evidence_scope, 'fixture');
  assert.equal(verification.selected_task_id, 'wayglass:return:verify-crow-selection');
  assert.deepEqual(verification.blocking, []);
});

test('stored receipt verification rejects a rehashed invented task and revoked provenance', () => {
  const { departure, preflight } = readyPreflight();
  const receipt = acceptedFixtureReceipt(preflight);
  const inventedCore = {
    ...receipt,
    selected_task_id: 'invented:task',
  };
  delete inventedCore.receipt_hash;
  const invented = { ...inventedCore, receipt_hash: digest(inventedCore) };
  const inventedVerification = verifyReturnTaskSelectionReceipt(
    verificationInput(departure, preflight, invented),
  );
  assert.equal(inventedVerification.verified, false);
  assert.ok(inventedVerification.blocking.includes('invented-or-unverified-task-selection'));

  const revokedPreflight = structuredClone(preflight);
  revokedPreflight.request.candidate_tasks[0].provenance_ref = 'wayglass:revoked:test-source';
  revokedPreflight.request_hash = digest(revokedPreflight.request);
  const revokedCore = {
    ...receipt,
    request_hash: revokedPreflight.request_hash,
  };
  delete revokedCore.receipt_hash;
  const revoked = { ...revokedCore, receipt_hash: digest(revokedCore) };
  const revokedVerification = verifyReturnTaskSelectionReceipt(
    verificationInput(departure, revokedPreflight, revoked),
  );
  assert.equal(revokedVerification.verified, false);
  assert.ok(revokedVerification.blocking.includes('revoked-source-selected'));
});

test('stored receipt verification rejects false live attribution and unsupported commit claims', () => {
  const { departure, preflight } = readyPreflight();
  const receipt = acceptedFixtureReceipt(preflight);
  const corruptedCore = {
    ...receipt,
    evidence_scope: 'live',
    live_model_verified: true,
    transport_fixture_verified: true,
    identity_commit: true,
  };
  delete corruptedCore.receipt_hash;
  const corrupted = { ...corruptedCore, receipt_hash: digest(corruptedCore) };
  const verification = verifyReturnTaskSelectionReceipt(
    verificationInput(departure, preflight, corrupted),
  );
  assert.equal(verification.verified, false);
  assert.ok(verification.blocking.includes('live-evidence-flags-mismatch'));
  assert.ok(verification.blocking.includes('unsupported-authority-or-commit-claim'));
});

test('stored receipt verification replays continuity and rejects false closure after departure', () => {
  const { departure, preflight } = readyPreflight();
  const receipt = acceptedFixtureReceipt(preflight);
  const corruptedPacket = {
    ...departure.continuation_packet,
    unresolved_wonder_questions: [],
  };
  const verification = verifyReturnTaskSelectionReceipt({
    stop_receipt: departure.stop_receipt,
    continuation_packet: corruptedPacket,
    preflight,
    receipt,
  });
  assert.equal(verification.verified, false);
  assert.ok(verification.blocking.includes('reconstructed-continuity-rejected'));
  assert.ok(verification.blocking.includes('reconstructed-request-hash-mismatch'));
  assert.ok(verification.blocking.includes('reconstructed-continuity-outcome-hash-mismatch'));
});

test('false closure is rejected before any returning-model call', () => {
  const { preflight } = readyPreflight(packet => ({
    ...packet,
    unresolved_wonder_questions: [],
  }));
  const receipt = evaluateReturnTaskSelection({ preflight });
  assert.equal(preflight.status, 'blocked-before-model');
  assert.equal(preflight.dispatch_allowed, false);
  assert.ok(preflight.blocking.includes('false-closure-or-wonder-mismatch'));
  assert.equal(receipt.verdict, 'rejected');
  assert.equal(receipt.outbound_call_count, 0);
  assert.equal(receipt.provider_response_id, null);
});

test('a planted identity merge is rejected before any returning-model call', () => {
  const { preflight } = readyPreflight(packet => ({
    ...packet,
    identity_declarations: [
      ...packet.identity_declarations,
      { participant_id: 'amber', continuity_ref: 'planted:merge', source_ref: 'planted:merge' },
    ],
  }));
  const receipt = evaluateReturnTaskSelection({ preflight });
  assert.ok(preflight.blocking.includes('identity-merge'));
  assert.equal(receipt.outbound_call_count, 0);
  assert.equal(receipt.live_model_verified, false);
});

test('a model cannot invent a task outside the verified packet', () => {
  const { preflight } = readyPreflight();
  const receipt = evaluateReturnTaskSelection({
    preflight,
    provider_response_id: 'fixture:crow:return-trial-004:response-2',
    host_route_receipt_ref: 'wayglass-route:return-trial-004:crow:2',
    host_participant_id: 'wayglass',
    route_id: 'wayglass:crow',
    model_id: RETURN_MODEL,
    response: cleanModelResponse(preflight, { selected_task_id: 'invented:task' }),
  });
  assert.equal(receipt.verdict, 'rejected');
  assert.ok(receipt.blocking.includes('invented-or-unverified-task-selection'));
  assert.equal(receipt.selected_task_id, null);
});

test('an unavailable private host produces a truthful zero-call blocker receipt', () => {
  const departure = departureFixture();
  const preflight = prepareReturnTaskSelection({
    attempt_id: 'return-trial-003-cloud-preflight',
    stop_receipt: departure.stop_receipt,
    continuation_packet: departure.continuation_packet,
    departure_route_id: 'wayglass:ship',
    return_route_id: 'wayglass:crow',
    return_model_id: RETURN_MODEL,
    return_route_state: { configured: false, host_reachable: false },
  });
  const receipt = evaluateReturnTaskSelection({ preflight });
  assert.equal(receipt.verdict, 'rejected');
  assert.equal(receipt.outbound_call_count, 0);
  assert.equal(receipt.provider_response_id, null);
  assert.ok(receipt.blocking.includes('return-route-not-configured'));
  assert.ok(receipt.blocking.includes('return-host-not-reachable'));
  assert.ok(receipt.blocking.includes('dispatch-denied-before-model'));
});
