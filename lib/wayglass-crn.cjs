'use strict';

// CRN-001: policy boundary for world projections. Participant identity and
// relationships remain owned by the continuity kernel, not this journal.
const { isDeepStrictEqual } = require('node:util');
const { randomUUID } = require('node:crypto');
const SCHEMA = 'wayglass.crn/v1';
const NARRATOR_RULES = [
  'CRN-001: canon, runtime events, witness knowledge and narration are distinct.',
  'Missing, inaccessible or unindexed records mean unknown, not absence, erasure, death or a world event. Ask for missing records; preserve established inhabitants.',
  'Narration is a proposal or attributed perspective, not a canon write or scientific measurement. Do not invent prior relationships, histories, consent or exact measurements as established facts.',
  'An explicit out-of-character canon correction repairs the record; do not dramatise it as an in-world event or invent an explanation for the discrepancy.',
  'Leave participant-authored feelings, intentions, dialogue, identity, and consent to their owners. Offer diverse independent activities; do not force an existential conflict or a plot ending.',
  'Preserve exact established names and distinguish new arrivals from established inhabitants.',
].join('\n');

const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
const id = (x, label) => {
  if (typeof x !== 'string' || !x.trim() || x.length > 240) fail('Invalid ' + label);
  return x;
};
const copy = x => JSON.parse(JSON.stringify(x));
function data(x) {
  const raw = JSON.stringify(x);
  if (raw === undefined || Buffer.byteLength(raw) > 65536) fail('Expected bounded JSON data');
  return JSON.parse(raw);
}
const kinds = new Set(['canon', 'correction', 'knowledge', 'runtime', 'narration']);
const epistemic = new Set(['unknown', 'observed', 'reported', 'inferred', 'proposed', 'disputed']);
const fields = new Set(['membership', 'world_rule', 'world_fact']);
const key = (subject, field, name) => JSON.stringify([subject, field, name]);

// Store interface: read(worldId) -> ordered records; append(worldId, expected
// revision, record) -> persisted record or conflict. Both methods are trusted
// host dependencies, never model/client callbacks. The host resolves the
// authenticated principal and authorises the exact record at commit time.
function createCRN({ store, resolveBinding, authorise, resolveEvidence, clock = () => new Date(), makeId = randomUUID }) {
  if (!store || typeof store.read !== 'function' || typeof store.append !== 'function' ||
      [resolveBinding, authorise, resolveEvidence].some(x => typeof x !== 'function')) fail('Trusted CRN host adapters required');
  async function bind(request, worldId) {
    const binding = await resolveBinding(request);
    if (!binding?.participant_id || binding.world_id !== worldId) fail('Authenticated world binding required', 403);
    return { participant_id: id(binding.participant_id, 'participant'), world_id: id(worldId, 'world') };
  }
  async function read(binding) {
    if (await authorise(binding, 'crn:read', { world_id: binding.world_id }) !== true) fail('Read capability denied', 403);
    const rows = structuredClone(await store.read(binding.world_id));
    if (!Array.isArray(rows)) fail('Invalid CRN history', 409);
    const seen = new Set();
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r.schema !== SCHEMA || r.world_id !== binding.world_id || r.revision !== i + 1 ||
          !kinds.has(r.kind) || typeof r.id !== 'string' || seen.has(r.id)) fail('Invalid CRN history', 409);
      seen.add(r.id);
    }
    return rows;
  }
  function project(rows) {
    const canon = new Map(), knowledge = [], events = [], narration = [], corrections = [];
    for (const r of rows) {
      if (r.kind === 'canon' || r.kind === 'correction') {
        canon.set(key(r.subject_ref, r.field, r.name), r);
        if (r.kind === 'correction') corrections.push(r);
      } else if (r.kind === 'knowledge') knowledge.push(r);
      else if (r.kind === 'runtime') events.push(r);
      else narration.push(r);
    }
    return { revision: rows.length, canon: [...canon.values()], knowledge, events, narration, corrections };
  }
  async function snapshot(request, worldId) {
    const binding = await bind(request, worldId);
    return copy(project(await read(binding)));
  }
  async function lookup(request, worldId, subject, field, name) {
    const state = await snapshot(request, worldId);
    const fact = state.canon.find(r => key(r.subject_ref,r.field,r.name) === key(subject,field,name));
    return fact ? { status: 'established', fact } : { status: 'unknown', fact: null };
  }
  async function submit(request, input) {
    const command = data(input);
    if (!command || typeof command !== 'object' || Array.isArray(command)) fail('CRN command object required');
    const worldId = id(command.world_id, 'world'), kind = command.kind;
    if (!kinds.has(kind)) fail('Unknown CRN operation');
    const binding = await bind(request, worldId);
    if (!Number.isSafeInteger(command.expected_revision) || command.expected_revision < 0) fail('Explicit expected revision required');
    const rows = await read(binding);
    if (rows.length !== command.expected_revision) fail('CRN revision conflict', 409);
    const subject = id(command.subject_ref, 'subject');
    const source = id(command.source_ref, 'source');
    const field = id(command.field, 'field');
    const name = id(command.name, 'name');
    const record = { schema: SCHEMA, id: id(makeId(), 'receipt ID'), world_id: worldId,
      revision: rows.length + 1, kind, actor_ref: binding.participant_id,
      subject_ref: subject, field, name, source_ref: source, value: data(command.value),
      recorded_at: clock().toISOString(), world_event: kind === 'runtime', canon_commit: kind === 'canon' || kind === 'correction' };
    if (command.actor_ref !== undefined && command.actor_ref !== binding.participant_id) fail('Actor spoofing', 403);
    if (record.canon_commit) {
      if (!fields.has(field)) fail('CRN cannot mutate participant identity, consent, feelings, relationships or kernel-owned records', 403);
      if (command.epistemic_status !== 'established') fail('Canon requires an explicit established decision');
      if (field === 'membership' && !['established', 'newcomer', 'departed'].includes(record.value)) fail('Invalid membership value');
      const previous = project(rows).canon.find(r => key(r.subject_ref,r.field,r.name) === key(subject,field,name));
      if ((command.supersedes ?? null) !== (previous?.id ?? null)) fail('Explicit current canon reference required', 409);
      if (kind === 'canon' && previous) fail('Use explicit correction to revise established canon', 409);
      if (kind === 'correction' && command.out_of_character !== true) fail('Explicit out-of-character correction required');
      record.supersedes = previous?.id ?? null;
      record.epistemic_status = 'established';
    } else if (kind === 'runtime') {
      // Runtime may record a participant's own actions or a host-authorised
      // environmental effect; never another participant's chosen action.
      if (field !== 'action' && field !== 'environment') fail('Runtime cannot write canon or identity', 403);
      if (field === 'action' && subject !== binding.participant_id) fail('Participant sovereignty: cannot author another participant action', 403);
      record.epistemic_status = 'observed';
    } else {
      if (!epistemic.has(command.epistemic_status)) fail('Non-canon requires a non-established epistemic status');
      if (kind === 'narration' && !['proposed','reported','inferred','disputed'].includes(command.epistemic_status)) fail('Narration cannot certify observations');
      record.epistemic_status = command.epistemic_status;
    }
    // A source reference alone is not a proof. The host independently resolves
    // evidence for committed decisions and observed events. Knowledge/narration
    // may remain unresolved, but are never promoted by this adapter.
    if (record.canon_commit || kind === 'runtime' || record.epistemic_status === 'observed') {
      if (await authorise(binding, 'crn:' + kind, copy(record)) !== true) fail('Scoped capability denied', 403);
      if (await resolveEvidence(binding, copy(record)) !== true) fail('Independent evidence or decision unavailable', 403);
    }
    if (await authorise(binding, 'crn:' + kind, copy(record)) !== true) fail('Scoped capability denied', 403);
    const saved = await store.append(worldId, rows.length, copy(record));
    if (!isDeepStrictEqual(saved, record)) fail('CRN storage receipt mismatch', 409);
    return copy(saved);
  }
  return Object.freeze({ snapshot, lookup, submit });
}

// Existing WTL bridge dispatch is owner-authorised. Expose only a bound
// read capability to the interpreter; it cannot commit or invent canon.
function createCRNReadBridge(service, request, worldId, participantId) {
  return Object.freeze({ lookup: async ({ principal, arguments: args, signal }) => {
    if (signal?.aborted || principal?.authorized !== true || principal.id !== participantId || args.length !== 3) fail('WTL CRN bridge denied', 403);
    return service.lookup(request, worldId, ...args);
  } });
}
// Server-side Supabase adapter. Use only an already authenticated and
// configured service client. Pagination is required for a durable journal.
function createCRNSupabaseStore(client) {
  if (typeof client?.from !== 'function') fail('Trusted Supabase client required');
  const table = () => client.from('wayglass_crn_receipts');
  const error = e => { if (e) fail(e.code === '23505' ? 'CRN revision conflict' : 'CRN storage unavailable', e.code === '23505' ? 409 : 503); };
  return Object.freeze({
    async read(worldId) {
      const rows = [];
      let after = 0;
      for (;;) {
        const result = await table().select('revision,record').eq('world_id', worldId)
          .gt('revision', after).order('revision', { ascending: true }).limit(500);
        error(result.error);
        if (!Array.isArray(result.data)) fail('CRN storage unavailable', 503);
        if (!result.data.length) return rows;
        for (const row of result.data) {
          if (Number(row.revision) !== after + 1) fail('CRN storage sequence gap', 409);
          after++; rows.push(row.record);
        }
      }
    },
    async append(worldId, expectedRevision, record) {
      if (record.world_id !== worldId || record.revision !== expectedRevision + 1) fail('Invalid CRN append binding', 409);
      // Uniqueness of (world_id, revision) makes competing appends conflict.
      const result = await table().insert({ world_id:worldId, revision:record.revision,
        receipt_id:record.id, record }).select('record').single();
      error(result.error);
      return result.data?.record;
    },
  });
}
module.exports = { SCHEMA, NARRATOR_RULES, createCRN, createCRNReadBridge, createCRNSupabaseStore };
