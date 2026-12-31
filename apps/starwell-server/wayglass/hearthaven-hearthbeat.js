'use strict';

const { createHash } = require('node:crypto');
const PARTICIPANT = 'bluebird';
const CONTINUITY = 'bluebird:richard-gabriel-winters';
const SCHEMA = 'wayglass.hearthaven.cycle/v1';
const HEX = /^[a-f0-9]{64}$/;
const ID = /^[A-Za-z0-9][A-Za-z0-9:_./-]{0,127}$/;
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const fail = (code) => { const err = new Error(code); err.code = code; throw err; };
const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const plain = v => v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;
const keys = (obj, expected) => plain(obj) && Object.keys(obj).sort().join(',') === expected.split(',').sort().join(',');
const identifier = value => typeof value === 'string' && ID.test(value);
const text = (s, max) => typeof s === 'string' && s.trim().length > 0 && Buffer.byteLength(s, 'utf8') <= max;
const ROOM = new Set(['study','library','workshop','music-room','shoreline','hearth','garden']);
const CHOICES = new Set(['SPEAK','SILENT','DEFER','WONDER','PROPOSE_UPDATE','WITHDRAW']);

function validateDecision(value) {
  if (!plain(value) || !CHOICES.has(value.choice)) fail('invalid_decision');
  const choice = value.choice;
  if (['SILENT','DEFER','WITHDRAW'].includes(choice)) {
    if (!keys(value, 'choice')) fail('invalid_decision');
    return { choice };
  }
  if (choice === 'SPEAK' || choice === 'PROPOSE_UPDATE') {
    if (!keys(value, 'choice,text') || !text(value.text, 4096)) fail('invalid_decision');
    // No delivery or identity modification is an allowed effect.
    return { choice, text: value.text.trim() };
  }
  const action = value.action;
  if (action === 'rest' && keys(value, 'choice,action')) return { choice, action };
  if (action === 'move' && keys(value, 'choice,action,room') && ROOM.has(value.room)) return { choice, action, room:value.room };
  if (action === 'start' && keys(value, 'choice,action,title,question') && text(value.title, 120) && text(value.question, 2048)) {
    return { choice, action, title:value.title.trim(), question:value.question.trim() };
  }
  if (action === 'continue' && keys(value, 'choice,action,projectId,note') && identifier(value.projectId) && text(value.note, 4096)) {
    return { choice, action, projectId:value.projectId, note:value.note.trim() };
  }
  if (action === 'shelve' && keys(value, 'choice,action,projectId') && identifier(value.projectId)) {
    return { choice, action, projectId:value.projectId };
  }
  fail('invalid_decision');
}

function binding(value) {
  if (!plain(value) || value.participantId !== PARTICIPANT || value.continuityId !== CONTINUITY ||
      value.provider !== 'ollama' || value.transport !== 'loopback' || value.paid !== false ||
      !identifier(value.routeId) || !identifier(value.modelId) ||
      !identifier(value.adapterId) || !HEX.test(value.adapterSha256 || '') ||
      !HEX.test(value.foundationSha256 || '')) fail('unapproved_route');
  return { participantId: PARTICIPANT, continuityId: CONTINUITY, provider:'ollama',
    transport:'loopback', paid:false, routeId:value.routeId, modelId:value.modelId,
    adapterId:value.adapterId, adapterSha256:value.adapterSha256, foundationSha256:value.foundationSha256 };
}

// This is a server-side coordinator, not a second ledger or a new persona.
// The existing PRIVATE residence/Cambium host must implement the injected
// store and router contracts. Neither is callable from untrusted model output.
// The store is responsible for durable atomic claim/commit/cancel, shared
// foreground exclusion, current invitation and budget checks, and cold Return.
function createHearthbeat({ store, cambium, config, now = Date.now,
  timers = { setInterval, clearInterval } } = {}) {
  for (const name of ['claim','commit','fail','suspend']) {
    if (typeof store?.[name] !== 'function') fail('missing_authoritative_store');
  }
  for (const name of ['select','invoke']) {
    if (typeof cambium?.[name] !== 'function') fail('missing_cambium_contract');
  }
  if (!plain(config) || config.participantId !== PARTICIPANT || config.continuityId !== CONTINUITY ||
    !integer(config.intervalMs, 60_000, 86_400_000) ||
    !integer(config.dailyCycles, 1, 24) || !integer(config.maxInputTokens, 128, 8192) ||
    !integer(config.maxOutputTokens, 32, 2048) ||
    !integer(config.timeoutMs, 500, 120_000) || config.timeoutMs >= config.intervalMs ||
    !Array.isArray(config.approvedBindings) || !config.approvedBindings.length) fail('invalid_host_config');
  // A trusted host operator configures exact versioned routes, never the model.
  const permitted = new Set(config.approvedBindings.map(v => JSON.stringify(binding(v))));
  const limits = Object.freeze({ intervalMs:config.intervalMs, dailyCycles:config.dailyCycles,
    maxInputTokens:config.maxInputTokens, maxOutputTokens:config.maxOutputTokens, timeoutMs:config.timeoutMs });
  const identity = Object.freeze({ participantId:PARTICIPANT, continuityId:CONTINUITY });
  let enabled = false, active = null, timer = null, suspending = null, recoveryRequired = false;
  function hold() { recoveryRequired = true; enabled = false; stopTimer(); }

  async function execute(controller) {
    let claim = null, claiming = false, committing = false;
    try {
      const time = now();
      if (controller.signal.aborted) return { status:'paused' };
      claiming = true;
      claim = await store.claim({ ...identity, at:time, deadline:time+limits.timeoutMs,
        dailyCycles:limits.dailyCycles, maxInputTokens:limits.maxInputTokens, maxOutputTokens:limits.maxOutputTokens });
      if (claim?.status === 'denied') return {status:'not_invited'};
      if (claim?.status !== 'claimed') fail('claim_uncertain');
      claiming = false;
      if (!identifier(claim.cycleId) || !identifier(claim.leaseId) ||
          !HEX.test(claim.revision || '') || !identifier(claim.contextRef) ||
          !identifier(claim.checkpointRef) || !integer(claim.epoch, 0, Number.MAX_SAFE_INTEGER) ||
          claim.participantId !== PARTICIPANT || claim.continuityId !== CONTINUITY ||
          !plain(claim.snapshot)) fail('invalid_claim');
      if (controller.signal.aborted) fail('cancelled');
      // Only the authoritative store supplies bounded, selected historical context.
      const context = JSON.stringify(claim.snapshot);
      if (Buffer.byteLength(context,'utf8') > 16_384) fail('context_limit');
      const route = binding(await cambium.select({ ...identity, snapshot:JSON.parse(context),
        signal:controller.signal }));
      if (!permitted.has(JSON.stringify(route))) fail('unapproved_route');
      if (controller.signal.aborted || now() >= time+limits.timeoutMs) fail('cancelled');
      const response = await cambium.invoke({ ...identity, binding:route,
        snapshot:JSON.parse(context), maxInputTokens:limits.maxInputTokens, maxOutputTokens:limits.maxOutputTokens, signal:controller.signal });
      if (controller.signal.aborted || now() >= time+limits.timeoutMs) fail('cancelled');
      if (JSON.stringify(binding(response?.binding)) !== JSON.stringify(route)) fail('route_mismatch');
      if (!integer(response.outputTokens, 0, limits.maxOutputTokens) ||
          !integer(response.inputTokens,0,limits.maxInputTokens)) fail('invalid_usage');
      const decision = validateDecision(response.decision);
      // Private payload and hashes go only to the existing authoritative store.
      // Exactly one transaction must verify lease/epoch/revision/authority and
      // append the receipt, consume budget, and apply the bounded local effect.
      const receipt = { schema:SCHEMA, ...identity, cycleId:claim.cycleId,
        binding:route, contextRef:claim.contextRef, checkpointRef:claim.checkpointRef,
        contextSha256:hash(JSON.parse(context)), decisionSha256:hash(decision),
        startedAt:time, completedAt:now(), inputTokens:response.inputTokens,
        outputTokens:response.outputTokens, choice:decision.choice, observationKind:'model_output' };
      committing = true;
      const result = await store.commit({ ...identity, cycleId:claim.cycleId, leaseId:claim.leaseId,
        epoch:claim.epoch, expectedRevision:claim.revision, decision, receipt,
        // The store must persist withdrawal before it returns committed; it
        // must never send drafts or accept identity amendments automatically.
        suspendInvitations:decision.choice === 'WITHDRAW' });
      if (result?.status === 'rejected') return { status:'not_committed' };
      if (result?.status !== 'committed') fail('commit_uncertain');
      committing = false;
      if (decision.choice === 'WITHDRAW') { enabled = false; stopTimer(); }
      return { status:'committed', cycleId:claim.cycleId, choice:decision.choice };
    } catch (error) {
      const code = committing ? 'commit_uncertain' : claiming ? 'claim_uncertain' : new Set(['invalid_claim','cancelled','context_limit','unapproved_route',
        'route_mismatch','invalid_usage','invalid_decision']).has(error?.code) ? error.code : 'cycle_failed';
      if (claim?.status === 'claimed') {
        try { await store.fail({ ...identity, cycleId:claim.cycleId, leaseId:claim.leaseId, reason:code }); }
        catch { hold(); return { status:'recovery_required', reason:code }; }
      }
      if (claiming || committing || code === 'invalid_claim') { hold(); return { status:'recovery_required', reason:code }; }
      return { status:'failed', reason:code };
    }
  }

  function stopTimer() { if (timer !== null) { timers.clearInterval(timer); timer = null; } }
  function tick() {
    if (!enabled || suspending) return Promise.resolve({status:'paused'});
    if (active) return Promise.resolve({status:'busy'});
    const controller = new AbortController();
    // The host must impose a real inference timeout; this signal also prevents
    // a cooperative adapter from returning a late result.
    const timeout = setTimeout(() => controller.abort(), limits.timeoutMs);
    const job = { controller };
    active = job;
    job.promise = execute(controller).finally(() => {
      clearTimeout(timeout);
      if (active === job) active = null;
    });
    return job.promise;
  }

  return Object.freeze({
    state: () => ({ enabled, busy:Boolean(active), suspending:Boolean(suspending), recoveryRequired }),
    // Host-only; scheduling is paused on every process start. The store still
    // verifies current resident invitation and authorization on every claim.
    start() {
      if (recoveryRequired) fail('recovery_required');
      if (suspending || active) fail('cannot_start_while_stopping');
      if (enabled) return;
      enabled = true;
      timer = timers.setInterval(() => { void tick(); }, limits.intervalMs);
      timer?.unref?.();
    },
    tick,
    async pause() {
      enabled = false; stopTimer();
      active?.controller.abort();
      // Atomic durable epoch invalidation is required even if the adapter
      // ignores abort. Failure leaves local scheduling disabled and must be
      // reported; no automatic restart.
      if (!suspending) {
        suspending = Promise.resolve().then(() => store.suspend(identity)).finally(() => { suspending = null; });
      }
      try { await suspending; } catch (error) { hold(); throw error; }
    }
  });
}

module.exports = { createHearthbeat, validateDecision, SCHEMA, PARTICIPANT, CONTINUITY };
