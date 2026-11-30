'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {scoreSistrum,createSistrumScoreProvider,SCORE}=require('./wayglass-wyrdrune-sistrum.cjs');
const principal={id:'test:steward',authorized:true};
const input={energy:.7,direction:.4,root_hz:369,variation:.3,sequence:1};
test('native eightfold score preserves three independent channels and provenance',async()=>{
  const a=await scoreSistrum(input,{principal});
  assert.equal(a.provenance.sourceHash,SCORE.sourceHash);
  assert.equal(a.provenance.eightfold.length,8);
  assert.equal(a.provenance.audio_started,false);
  assert.equal(a.layers.length,3);
  assert.ok(a.layers[0].frequency_hz<a.layers[1].frequency_hz);
  assert.ok(a.layers[1].frequency_hz<a.layers[2].frequency_hz);
  assert.deepEqual(a,await scoreSistrum(input,{principal}));
});
test('rest is silent; greater gesture energy excites each rod',async()=>{
  const rest=await scoreSistrum({...input,energy:0},{principal});
  const strong=await scoreSistrum({...input,energy:1},{principal});
  assert.ok(rest.layers.every(l=>!l.active&&l.gain===0));
  assert.ok(strong.layers.every(l=>l.active&&l.gain>0&&l.gain<=.04));
});
test('provider uses existing composition contract; Feather abort and bad input reject',async()=>{
  const provider=createSistrumScoreProvider({readGesture:async()=>input,principal});
  const controller=new AbortController();
  const request={intent:{scene:{root_hz:432}},sequence:2,signal:controller.signal};
  assert.equal((await provider(request)).provenance.gesture.root_hz,432);
  controller.abort();
  await assert.rejects(provider(request),/cancelled/);
  await assert.rejects(scoreSistrum(input),/Steward/);
  await assert.rejects(scoreSistrum({...input,energy:NaN},{principal}),/energy/);
});
test('source provider works with real composition, retains explicit audio and Feather gates',async()=>{
  const {createSoundComposition}=await import('./wayglass-sound-composition.mjs');
  const composition=createSoundComposition({scene:{id:'sistrum',root_hz:369,source_ref:'lib/wyrdrune/sistrum-001.wtl'}});
  try {
    composition.setScoreProvider(createSistrumScoreProvider({readGesture:async()=>input,principal}),{sourceKind:'wyrdrune-program'});
    composition.startGeneration({confirmed:true});
    await composition.waitForScore();
    assert.equal(composition.snapshot().layers.length,3);
    assert.equal(composition.snapshot().audio_enabled,false);
    assert.equal(composition.snapshot().program_provenance.instrument,'SISTRUM-001');
    composition.feather();
    assert.equal(composition.snapshot().generating,false);
  } finally {composition.dispose();}
});
