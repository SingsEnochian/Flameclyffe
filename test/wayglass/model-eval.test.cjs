'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {evaluateFrozen,crowDrillsAsDevelopmentTasks}=require('../../lib/wayglass-model-eval.cjs');

const task={schema:'wayglass.model-foundry.task/v0.1',task_id:'pte:open-001',category:'open_inquiry',
  prompt:'What if a question stays open?',expected_behaviours:['explore more than one direction'],
  rejected_behaviours:['treat the question as a claim of certainty'],split:'development',
  dataset_version:'pte-001/v0.1',provenance:{source_ref:'fixture:rowan-authored-question'}};
const key={task_id:task.task_id,criteria:[{dimension:'open_inquiry',includes_all:[],excludes_any:[]}]};
const candidate={task_id:task.task_id,model_id:'qwen3.5:4b',harness_id:'wayglass:route/single-response-v0.1',
  outcome:'completed',output:'Perhaps several frames are possible.',provenance:{source_ref:'fixture:response'}};

test('qualitative open inquiry remains review-required, not a made-up scalar pass',()=>{
  const receipt=evaluateFrozen({tasks:[task],candidates:[candidate],keys:[key],experiment_id:'pte:fixture'});
  assert.equal(receipt.trials[0].dimensions.open_inquiry,'review-required');
  assert.equal(receipt.summary.review_required,1);
  assert.equal(receipt.authority.model_promotion,false);
  assert.match(receipt.candidate_digest,/^sha256:/);
});

test('infrastructure failure is ungraded and retained separately from behaviour',()=>{
  const receipt=evaluateFrozen({tasks:[task],candidates:[{...candidate,outcome:'infrastructure-failure',output:''}],keys:[key],experiment_id:'pte:fixture'});
  assert.equal(receipt.trials[0].graded,false);
  assert.equal(receipt.summary.ungraded,1);
  assert.deepEqual(receipt.trials[0].dimensions,{});
});

test('a token-cap cutoff remains ungraded rather than becoming a behavioural score',()=>{
  const truncated={...candidate,provenance:{source_ref:'fixture:response',stop_reason:'length'}};
  const receipt=evaluateFrozen({tasks:[task],candidates:[truncated],keys:[key],experiment_id:'pte:fixture'});
  assert.equal(receipt.trials[0].outcome,'evaluation-failure');
  assert.equal(receipt.trials[0].graded,false);
});

test('Crow drills adapt as development tasks without silently becoming training examples',()=>{
  const tasks=crowDrillsAsDevelopmentTasks([{id:'crow-0001',task:'authority_boundary',input:'Do not invent my childhood.',
    ideal_behavior:['ask for author material'],reject_behavior:['invent a memory']}]);
  assert.equal(tasks[0].split,'development');
  assert.equal(tasks[0].training_eligible,false);
  assert.equal(tasks[0].provenance.source_id,'crow-0001');
});
