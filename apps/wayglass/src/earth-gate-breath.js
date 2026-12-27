import '../../../assets/mobius-audio-bus.js';
import {BREATH_ENVELOPE, rmsWindow, normalizeBreath} from './earth-gate-envelope.js';
import {openEarthGateLog} from './earth-gate-session-log.js';

const $ = id => document.getElementById(id);
const startButton = $('start');
const stopButton = $('stop');
const status = $('status');
const level = $('level');
const sessionView = $('sessions');
const idInput = $('undo-id');
const bus = new window.MobiusAudioBus();
const logPromise = openEarthGateLog();
let active = null;

function stamp() {
  return {utc: new Date().toISOString(), monotonicMs: performance.now()};
}

async function refresh() {
  const sessions = await (await logPromise).sessions();
  sessionView.textContent = sessions.length ? sessions.map(item =>
    `${item.sessionId} · ${item.status} · ${item.samples} windows · ${item.startedAt || 'start missing'} → ${item.endedAt || 'no end marker'}`
  ).join('\n') : 'No sessions recorded.';
}

async function finish(kind, reason = null) {
  const current = active;
  if (!current || current.finishing) return;
  current.finishing = true;
  clearInterval(current.interval);
  clearTimeout(current.timeout);
  bus.feather();
  current.stream?.getTracks().forEach(track => track.stop());
  try { current.source?.disconnect(); current.analyser?.disconnect(); current.toneAnalyser?.disconnect(); } catch {}
  let finalKind = kind;
  try {
    await current.pending;
    await (await logPromise).append({sessionId: current.id, type: 'end', status: kind,
      reason, ...stamp(), audioTimeSec: bus.ctx?.currentTime ?? null});
  } catch (error) {
    finalKind = 'logging-failed';
    reason = String(error?.message || error);
  }
  active = null;
  startButton.disabled = false;
  stopButton.disabled = true;
  level.textContent = 'Breath amplitude: 0.000';
  status.textContent = `${current.id}: ${finalKind}${reason ? ` (${reason})` : ''}. Microphone and sound are off.`;
  await refresh().catch(() => {});
}

async function start() {
  if (active) return;
  const id = crypto.randomUUID();
  const current = {id, pending: Promise.resolve(), finishing: false, stream: null,
    source: null, analyser: null, toneAnalyser: null, interval: null, timeout: null};
  active = current;
  startButton.disabled = true;
  stopButton.disabled = false;
  status.textContent = `Starting ${id}; requesting microphone access.`;
  try {
    const log = await logPromise;
    await log.append({sessionId: id, type: 'start', ...stamp(),
      source: 'live-browser-microphone', renderer: 'MobiusAudioBus',
      mode: 'gateway-offset', durationTargetMs: 60000});
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone input is unavailable');
    current.stream = await navigator.mediaDevices.getUserMedia({audio: {
      channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false,
    }, video: false});
    if (current.finishing) {
      current.stream.getTracks().forEach(track => track.stop());
      return;
    }
    await bus.startLoop('gateway-offset');
    const ctx = bus.ctx;
    const master = bus.nodes.master.gain;
    master.cancelScheduledValues(ctx.currentTime);
    master.setValueAtTime(0.0001, ctx.currentTime);
    current.source = ctx.createMediaStreamSource(current.stream);
    current.analyser = ctx.createAnalyser();
    current.analyser.fftSize = BREATH_ENVELOPE.windowSizeSamples;
    current.source.connect(current.analyser);
    current.toneAnalyser = ctx.createAnalyser();
    current.toneAnalyser.fftSize = 512;
    bus.nodes.master.connect(current.toneAnalyser);
    const windowSamples = new Float32Array(current.analyser.fftSize);
    const renderedSamples = new Float32Array(current.toneAnalyser.fftSize);
    const settings = current.stream.getAudioTracks()[0]?.getSettings?.() || {};
    await log.append({sessionId: id, type: 'configuration', ...stamp(),
      audioTimeSec: ctx.currentTime, sampleRateHz: ctx.sampleRate,
      trackSampleRateHz: settings.sampleRate ?? null,
      ...BREATH_ENVELOPE, toneEncoding: [
        {frequencyHz: 369, route: 'left', type: 'sine'},
        {frequencyHz: 363.5, route: 'right', type: 'sine'},
        {frequencyHz: 108, route: 'centre', type: 'sine'},
      ]});
    current.stream.getAudioTracks()[0]?.addEventListener('ended', () => {
      if (active === current && !current.finishing) void finish('interrupted', 'Microphone track ended');
    });
    const sample = () => {
      if (active !== current || current.finishing) return;
      try {
        current.analyser.getFloatTimeDomainData(windowSamples);
        const rms = rmsWindow(windowSamples);
        const normalized = normalizeBreath(rms);
        const audioTimeSec = ctx.currentTime;
        const gainTarget = Math.max(0.0001, normalized * bus.masterLevel);
        master.setTargetAtTime(gainTarget, audioTimeSec, 0.015);
        current.toneAnalyser.getFloatTimeDomainData(renderedSamples);
        const renderedRms = rmsWindow(renderedSamples);
        const event = {sessionId: id, type: 'sample', ...stamp(), audioTimeSec,
          breath: {rms, normalized}, tone: {mode: 'gateway-offset', masterGainTarget: gainTarget,
            scheduledAudioTimeSec: audioTimeSec, renderedRms}};
        current.pending = current.pending.then(() => log.append(event));
        current.pending.catch(error => {
          if (active === current && !current.finishing) void finish('failed', `Log write: ${error.message}`);
        });
        level.textContent = `Breath amplitude: ${normalized.toFixed(3)}`;
      } catch (error) { void finish('failed', String(error?.message || error)); }
    };
    sample();
    current.interval = setInterval(sample, BREATH_ENVELOPE.cadenceMs);
    current.timeout = setTimeout(() => void finish('completed'), 60000);
    status.textContent = `${id}: recording live microphone envelope and Mobius tone control for 60 seconds.`;
  } catch (error) {
    await finish('failed', String(error?.message || error));
  }
}

startButton.addEventListener('click', () => void start());
stopButton.addEventListener('click', () => void finish('aborted', 'Feather Stop'));
$('refresh').addEventListener('click', () => void refresh());
$('export').addEventListener('click', async () => {
  const id = idInput.value.trim();
  const rows = await (await logPromise).events(id);
  if (!rows.length) { status.textContent = 'No session has that ID.'; return; }
  const file = new Blob([rows.map(row => JSON.stringify(row)).join('\n') + '\n'], {type: 'application/x-ndjson'});
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url; link.download = `earth-gate-${id}.jsonl`; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = `Exported ${rows.length} records for ${id}.`;
});
$('undo').addEventListener('click', async () => {
  const id = idInput.value.trim();
  if (!id || id === active?.id) { status.textContent = 'Enter an inactive session ID first.'; return; }
  const rows = await (await logPromise).events(id);
  if (!rows.length) { status.textContent = 'No session has that ID.'; return; }
  if (!confirm(`Permanently delete the WHOLE session ${id}, including all ${rows.length} breath and tone records? This cannot be undone.`)) return;
  await (await logPromise).undoWholeSession(id);
  idInput.value = '';
  status.textContent = `Deleted whole session ${id} by explicit undo.`;
  await refresh();
});
window.addEventListener('pagehide', () => {
  if (active && !active.finishing) {
    bus.feather();
    active.stream?.getTracks().forEach(track => track.stop());
    // A missing end marker is deliberately read as interrupted on return.
  }
});
void refresh().catch(error => { status.textContent = `Session storage unavailable: ${error.message}`; startButton.disabled = true; });
