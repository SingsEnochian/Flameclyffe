export const BREATH_ENVELOPE = Object.freeze({
  method: 'RMS of latest analyser time-domain window',
  windowSizeSamples: 2048,
  cadenceMs: 50,
  noiseFloorRms: 0.002,
  fullScaleRms: 0.08,
  normalization: 'clamp((rms - noiseFloorRms) / (fullScaleRms - noiseFloorRms), 0, 1)',
  timestamp: 'AudioContext.currentTime at window end; performance.now and Date.now sampled in same callback',
});

export function rmsWindow(samples) {
  if (!samples?.length) throw new TypeError('A nonempty microphone window is required');
  let sum = 0;
  for (const sample of samples) {
    if (!Number.isFinite(sample)) throw new TypeError('Microphone sample must be finite');
    sum += sample * sample;
  }
  return Math.sqrt(sum / samples.length);
}

export function normalizeBreath(rms, {noiseFloorRms = BREATH_ENVELOPE.noiseFloorRms,
  fullScaleRms = BREATH_ENVELOPE.fullScaleRms} = {}) {
  if (![rms, noiseFloorRms, fullScaleRms].every(Number.isFinite) ||
      rms < 0 || noiseFloorRms < 0 || fullScaleRms <= noiseFloorRms) {
    throw new RangeError('Invalid RMS normalization values');
  }
  return Math.max(0, Math.min(1, (rms - noiseFloorRms) / (fullScaleRms - noiseFloorRms)));
}
