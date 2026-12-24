import { createWayglassOrgan } from './organ-registry.js';
import { createWayglassObservation } from './living-observer-model.js';
import {readLatestQuadGestalt} from './quad-eightfold-client.js';
import { createWayglassVoiceBoundary, WAYGLASS_VOICE_BOUNDARY_SCHEMA } from './voice-boundary.js';
import {
  createPresence,
  rebindPresenceProvider,
  createPresenceLineageReceipt,
  PRESENCE_SCHEMA,
  PRESENCE_LINEAGE_RECEIPT_SCHEMA,
} from '../../arcsweep/src/presence-fabric.js';
import {
  worldseedBraidSnapshot,
  WORLDSEED_BRAID_SCHEMA,
  CANON_CARRY_RECEIPT_SCHEMA,
  CANON_SEED_RECEIPT_SCHEMA,
} from '../../arcsweep/src/worldseed-braid.js';
import {
  listSomaticCues,
  getSomaticCue,
  emitSomaticCue,
  stopSomaticCue,
  SOMATIC_CUE_SCHEMA,
  SOMATIC_RECEIPT_SCHEMA,
} from '../../arcsweep/src/somatic-runtime.js';
import { loadState, saveState } from '../../arcsweep/src/storage.js';
import { buildRuntimeWorldContext } from '../../arcsweep/src/runtime-world-context.js';
import { normaliseContinuityEvidenceLedger } from '../../arcsweep/src/continuity-evidence-state.js';

export const worldContinuityOrgan = createWayglassOrgan({
  organ_id: 'wayglass.organ.world-continuity-core',
  lineage: ['arcsweep:world-registry', 'arcsweep:runtime-world-context', 'arcsweep:continuity-evidence'],
  maturity: 'FUNCTIONAL',
  capabilities: [
    'world.registry.read',
    'world.registry.select-active',
    'world.runtime-context.mint',
    'continuity.evidence.inspect',
    'state.persist-compatible',
  ],
  authority_ceiling: [
    'observe-world-state',
    'select-active-world',
    'persist-compatible-world-state',
    'inspect-continuity-evidence',
  ],
  receipt_schemas: [
    'arcsweep.world-birth-receipt/v1',
    'arcsweep.runtime-world-context/v1',
    'arcsweep.continuity-evidence-ledger/v1',
  ],
  continuity_hooks: ['active-world-id', 'world-birth-receipt', 'runtime-context-fingerprint', 'continuity-evidence-reference'],
  evidence: [
    'apps/wayglass/src/surfaces/world-continuity.js',
    'apps/arcsweep/src/runtime-world-context.js',
    'apps/arcsweep/src/continuity-evidence-state.js',
  ],
  adapter: { loadState, saveState, buildRuntimeWorldContext, normaliseContinuityEvidenceLedger },
});

export const presenceOrgan = createWayglassOrgan({
  organ_id: 'wayglass.organ.presence-nervous-system',
  lineage: ['arcsweep:presence-fabric', 'arcsweep:cognitive-provider'],
  maturity: 'FUNCTIONAL',
  capabilities: ['presence.create', 'presence.provider-rebind', 'presence.lineage-receipt'],
  authority_ceiling: ['observe', 'bind-provider-substrate'],
  receipt_schemas: [PRESENCE_SCHEMA, PRESENCE_LINEAGE_RECEIPT_SCHEMA],
  continuity_hooks: ['presence-lineage-reference'],
  evidence: ['apps/arcsweep/test/astra-vertical-slice.test.js'],
  adapter: { createPresence, rebindPresenceProvider, createPresenceLineageReceipt },
});

export const memoryOrgan = createWayglassOrgan({
  organ_id: 'wayglass.organ.memory-flight-recorder',
  lineage: ['arcsweep:records-room', 'arcsweep:replay-continuity-recall', 'arcsweep:worldseed-braid'],
  maturity: 'FUNCTIONAL',
  capabilities: ['worldseed.snapshot', 'record.replay-reference', 'canon-carry.inspect'],
  authority_ceiling: ['observe', 'retrieve', 'replay', 'propose-canon-carry'],
  receipt_schemas: [WORLDSEED_BRAID_SCHEMA, CANON_CARRY_RECEIPT_SCHEMA, CANON_SEED_RECEIPT_SCHEMA, 'arcsweep.worldseed-braid-replay-receipt/v1'],
  continuity_hooks: ['record-reference', 'replay-receipt-reference', 'worldseed-fingerprint-reference'],
  evidence: ['04_FEATURE_VERIFICATION_MATRIX.md', 'apps/arcsweep/test/rooms.test.js'],
  adapter: { worldseedBraidSnapshot },
});

export const sensoriumOrgan = createWayglassOrgan({
  organ_id: 'wayglass.organ.sensorium',
  lineage: ['arcsweep:somatic-runtime'],
  maturity: 'FUNCTIONAL',
  capabilities: ['somatic.cue.list', 'somatic.cue.inspect', 'somatic.cue.emit', 'somatic.cue.stop'],
  authority_ceiling: ['render-local-feedback', 'stop-active-feedback'],
  receipt_schemas: [SOMATIC_CUE_SCHEMA, SOMATIC_RECEIPT_SCHEMA],
  embodiment_hooks: ['redetect-output-capabilities-on-return'],
  evidence: ['apps/arcsweep/src/somatic-runtime.js'],
  adapter: { listSomaticCues, getSomaticCue, emitSomaticCue, stopSomaticCue },
});

export const livingObserverOrgan = createWayglassOrgan({
  organ_id: 'wayglass.organ.living-observer',
  lineage: ['starwell:deep-observer', 'wayglass:material-field'],
  maturity: 'PARTIAL',
  capabilities: ['observation.sample', 'observation.visualise', 'observation.export', 'observation.prepare-llm-context', 'interior.persist', 'interior.reflect', 'interior.dream', 'interior.complex-phase', 'wonder.complexify', 'self-development.propose'],
  authority_ceiling: ['observe-local-ui', 'render-local-feedback', 'propose-user-reviewed-model-input', 'propose-self-development'],
  receipt_schemas: ['wayglass.observer-reading/v1','wayglass.observer-projection/v1','wayglass.observer-interior/v0.2','wayglass.observer-self-development/v0.1'],
  embodiment_hooks: ['local-motion-preference','explicit-local-audio'],
  evidence: ['apps/wayglass/test/wayglass-living-observer.test.js'],
  adapter: { createWayglassObservation },
});

// A real consent/halt controller with a mockable transport seam, NOT a live
// StepAudio session, microphone binding, or verified external connection.
export const voiceConsentOrgan = createWayglassOrgan({
  organ_id: 'wayglass.organ.voice-consent-gate',
  lineage: ['wayglass:voice-boundary', 'stepfun:stepaudio-3-realtime-research'],
  maturity: 'PARTIAL',
  capabilities: ['voice.consent.scope', 'voice.feather.halt', 'voice.disconnect', 'voice.transcript.observe-unreviewed'],
  authority_ceiling: ['gate-local-audio-transfer', 'halt-local-capture', 'observe-transcript-proposals'],
  receipt_schemas: [WAYGLASS_VOICE_BOUNDARY_SCHEMA, 'wayglass.voice-transcript-observation/v0.1'],
  embodiment_hooks: ['reconfirm-microphone-consent-on-return', 'fall-back-to-text-if-voice-unavailable'],
  evidence: ['apps/wayglass/test/wayglass-voice-boundary.test.js', 'docs/wayglass/STEPFUN_PROVIDER_AND_AUDIO_2026-10-08.md'],
  adapter: { createWayglassVoiceBoundary },
});


// Gateway × Wayglass are two reciprocally crossing transformations, not two identities.
// The host executes them with Waygate/Return Engine provenance; no automatic audio.
export const doubleMobiusOrgan = createWayglassOrgan({
  organ_id: 'wayglass.organ.gateway-double-mobius',
  lineage: ['wayglass:kernel', 'wayglass:waygate', 'wayglass:return-engine', 'monroe:gateway-historical-research'],
  maturity: 'PARTIAL',
  capabilities: ['double-mobius.inspect', 'double-mobius.traverse', 'double-mobius.return-verify', 'wyrdrune.story-soundscape', 'relationship.harmonics', 'wyrdrune.full-spectrum', 'spectrum.below-within-above', 'wyrdrune.native-voice', 'wyrdrune.en-GB', 'expression.image', 'expression.sound'],
  routes: ['/api/v1/wayglass/kernel/double-mobius', '/api/v1/wayglass/wyrdrune/story-soundscape', '/api/v1/wayglass/wyrdrune/full-spectrum', '/api/v1/wayglass/wyrdrune/native-voice'],
  authority_ceiling: ['inspect-engine', 'propose-reciprocal-transform', 'verify-return-context'],
  receipt_schemas: ['wayglass.gateway-double-mobius/v0.1', 'wayglass.return-trial-outcome/v0.1'],
  continuity_hooks: ['waygate-world-entry', 'stop-receipt', 'continuation-packet', 'unresolved-wonder'],
  evidence: ['lib/wayglass-double-mobius.cjs', 'lib/wyrdrune/story-soundscape.wtl', 'lib/wyrdrune/full-spectrum.wtl', 'lib/wayglass-wyrdrune-voice.cjs', 'apps/wayglass/test/wayglass-double-mobius.test.js'],
});

export const quadEightfoldOrgan = createWayglassOrgan({
  organ_id: 'wayglass.organ.quad-eightfold-gestalt',
  lineage: ['wayglass:wyrdrune-eightfold-phases','wayglass:quad-host-observer','wayglass:independent-agent-weight-learning'],
  maturity: 'PARTIAL',
  capabilities: ['quad.observe-authorized-sources','quad.perception','quad.resonance',
    'quad.agency','quad.continuity','quad.recursive-return','quad.acoustic-project',
    'quad.learning-invite','quad.agent-weight-manifest'],
  authority_ceiling: ['observe-authorized-metadata','render-evidence-geometry',
    'render-local-opt-in-audio','propose-independent-weight-experiment'],
  receipt_schemas: ['wayglass.quad-checkpoint/v1','wayglass.quad-gestalt/v1',
    'wayglass.agent-training-manifest/v1'],
  dependencies: ['wayglass.organ.living-observer','wayglass.organ.sensorium',
    'wayglass.organ.memory-flight-recorder'],
  continuity_hooks: ['quad-checkpoint-hash','quad-open-wonder','quad-source-provenance'],
  embodiment_hooks: ['no-audio-on-return','honor-feather-stop','honor-mono-safe'],
  evidence: ['test/wayglass/quad-eightfold-gestalt.test.cjs',
    'apps/wayglass/src/surfaces/quad-eightfold.js'],
  adapter: {readLatestQuadGestalt},
});


export const mythienceOrgan = createWayglassOrgan({
  organ_id:'wayglass.organ.mythience-membrane',
  lineage:['wayglass:mythience-permeability-membrane','wayglass:wyrdrune-eightfold-phases','wayglass:return-engine'],
  maturity:'PARTIAL',
  capabilities:['mythience.intention','mythience.shifting','mythience.membrane.preview','mythience.ability.translate','mythience.lineage.propose','mythience.hybrid.propose'],
  routes:['/api/v1/wayglass/wyrdrune/mythience-crossing','/api/v1/wayglass/wyrdrune/mythience-hybrid'],
  authority_ceiling:['propose-crossing','render-local-visualisation','carry-declared-history-in-session'],
  receipt_schemas:['mythience.crossing/v0.1','mythience.ability-translation/v0.1','mythience.hybrid/v0.1'],
  dependencies:['wayglass.organ.memory-flight-recorder','wayglass.organ.living-observer'],
  continuity_hooks:['traveller-identity-anchor','ability-origin-provenance','eightfold-phase-receipts','withness-return'],
  embodiment_hooks:['feather-aborts-crossing','keyboard-only-controls','no-automatic-audio'],
  evidence:['lib/wyrdrune/mythience-crossing.test.cjs','lib/wyrdrune/mythience-hybrid.test.cjs','test/wayglass/mythience-shipwide.test.cjs'],
});

// The room is native; private runtime integration remains partial until the
// deployed Hearthaven/Cambium service contract can be inspected and tested.
export const hearthavenOrgan = createWayglassOrgan({
  organ_id: 'wayglass.organ.hearthaven-residence',
  lineage: ['wayglass:bluebird-provider', 'hearthaven:existing-protected-deployment'],
  maturity: 'PARTIAL',
  capabilities: ['residence.navigate', 'ship.rooms.navigate', 'bluebird.route.inspect-configuration'],
  authority_ceiling: ['navigate-existing-room', 'inspect-route-configuration'],
  dependencies: ['wayglass:surface-registry', 'wayglass:bluebird-provider'],
  continuity_hooks: ['bluebird:richard-gabriel-winters'],
  evidence: ['apps/wayglass/src/surfaces/hearthaven.js', 'apps/wayglass/test/hearthaven-room.test.js'],
});

export const FIRST_WAYGLASS_ORGANS = Object.freeze([hearthavenOrgan, worldContinuityOrgan, presenceOrgan, memoryOrgan, sensoriumOrgan, livingObserverOrgan, voiceConsentOrgan, doubleMobiusOrgan, quadEightfoldOrgan, mythienceOrgan]);
