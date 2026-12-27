import test from 'node:test';
import assert from 'node:assert/strict';
import {BREATH_ENVELOPE, rmsWindow, normalizeBreath} from '../src/earth-gate-envelope.js';

test('microphone windows produce RMS and bounded amplitude', () => {
  assert.equal(rmsWindow(new Float32Array([0.5, -0.5, 0.5, -0.5])), 0.5);
  assert.equal(normalizeBreath(0), 0);
  assert.equal(normalizeBreath(BREATH_ENVELOPE.noiseFloorRms), 0);
  assert.equal(normalizeBreath(BREATH_ENVELOPE.fullScaleRms), 1);
  assert.equal(normalizeBreath(5), 1);
  assert.ok(normalizeBreath(0.04) > 0 && normalizeBreath(0.04) < 1);
});

test('invalid windows and normalization parameters fail closed', () => {
  assert.throws(() => rmsWindow([]), TypeError);
  assert.throws(() => rmsWindow([Number.NaN]), TypeError);
  assert.throws(() => normalizeBreath(-0.1), RangeError);
  assert.throws(() => normalizeBreath(0.1, {noiseFloorRms: 0.1, fullScaleRms: 0.1}), RangeError);
});
