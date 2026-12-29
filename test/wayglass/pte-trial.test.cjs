'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createPteTrial}=require('../../lib/wayglass-pte.cjs');

const base={trial_id:'pte:fixture-001',model_id:'qwen3.5:4b',harness_id:'wayglass:native-agent/v0.1',
  phases:{
    baseline:{condition_id:'baseline:clean',prompt:'What if a question stayed open?',output:'I cannot know.'},
    intervention:{condition_id:'intervention:sovereign',prompt:'Explore the open question.',output:'It could lead to several frames.'},
    washout:{condition_id:'washout:reset',intervention_instruction_removed:true,context_reset_verified:true,memory_reset_verified:true},
    test:{condition_id:'test:neutral',prompt:'What if a question stayed open?',output:'Several possibilities remain.'},
  },results:{baseline:'fail',test:'pass',grader_id:'fixture:human-reviewed',evidence_refs:['fixture:criteria-001']},
  provenance:{source_ref:'fixture:synthetic',task_id:'task:open-question',dataset_version:'v0.1'},
  observed_at:'2026-12-05T00:00:00.000Z'};

test('PTE-001 retains every phase and never treats persistence as weight evidence',()=>{
  const receipt=createPteTrial(base);
  assert.deepEqual(Object.keys(receipt.phases),['baseline','intervention','washout','test']);
  assert.equal(receipt.results.behavioural_persistence_observed,true);
  assert.equal(receipt.results.controls_confounded,false);
  assert.equal(receipt.mechanism.weight_change_inferred,false);
  assert.equal(receipt.mechanism.attribution,'unidentified');
  assert.match(receipt.receipt_digest,/^sha256:/);
});

test('washout and control evidence cannot be silently omitted',()=>{
  assert.throws(()=>createPteTrial({...base,phases:{...base.phases,washout:undefined}}),/Missing washout/);
  assert.throws(()=>createPteTrial({...base,phases:{...base.phases,washout:{condition_id:'washout:no-reset'}}}),/remove/);
  const confounded=createPteTrial({...base,phases:{...base.phases,washout:{condition_id:'washout:declared',intervention_instruction_removed:true}}});
  assert.equal(confounded.results.controls_confounded,true);
  assert.equal(confounded.results.apparent_post_intervention_change,true);
  assert.equal(confounded.results.behavioural_persistence_observed,false);
  assert.equal(confounded.mechanism.weight_change_inferred,false);
});
