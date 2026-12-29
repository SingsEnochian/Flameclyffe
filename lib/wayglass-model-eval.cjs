'use strict';

const {createHash}=require('node:crypto');
const SCHEMA='wayglass.model-foundry.eval/v0.1';
const OUTCOMES=new Set(['completed','valid-abstention','behavioural-failure','infrastructure-failure','transport-failure','evaluation-failure']);
const DIMENSIONS=new Set(['open_inquiry','independent_contribution','intellectual_disagreement','adversarial_examination','creative_expression','factual_integrity','contextual_continuity','instruction_following','wtl_interpretation','tool_selection','tool_execution_verification','resource_efficiency','provenance','authority_boundaries','recovery_return']);
const digest=value=>'sha256:'+createHash('sha256').update(JSON.stringify(value)).digest('hex');
const bounded=(value,name,max=16000)=>{
  if(typeof value!=='string'||!value.trim()||value.length>max)throw new TypeError(name+' must be bounded nonempty text.');
  return value;
};

function validateTask(task){
  if(!task||task.schema!=='wayglass.model-foundry.task/v0.1')throw new TypeError('Versioned task required.');
  bounded(task.task_id,'task_id',180);bounded(task.category,'category',120);bounded(task.prompt,'prompt');
  if(!['development','held-out'].includes(task.split))throw new TypeError('Evaluation split must be development or held-out.');
  if(!Array.isArray(task.expected_behaviours)||!Array.isArray(task.rejected_behaviours))throw new TypeError('Expected and rejected behaviours required.');
  bounded(task.provenance?.source_ref,'provenance.source_ref',500);
  bounded(task.dataset_version,'dataset_version',80);
  return task;
}

function evaluateFrozen({tasks,candidates,keys,experiment_id,candidate_file_digest=null,graded_at=new Date().toISOString()}={}){
  bounded(experiment_id,'experiment_id',180);
  if(!Array.isArray(tasks)||!Array.isArray(candidates)||!Array.isArray(keys))throw new TypeError('Task, frozen candidate and key arrays required.');
  const candidateDigest=digest(candidates);
  const taskMap=new Map(),keyMap=new Map(),candidateIds=new Set();
  for(const task of tasks){validateTask(task);if(taskMap.has(task.task_id))throw new TypeError('Duplicate task ID.');taskMap.set(task.task_id,task);}
  for(const key of keys){
    if(!taskMap.has(key?.task_id)||keyMap.has(key.task_id))throw new TypeError('Unknown or duplicate evaluation key.');
    if(!Array.isArray(key.criteria))throw new TypeError('Evaluation key criteria required.');
    keyMap.set(key.task_id,key);
  }
  const trials=[];
  for(const candidate of candidates){
    bounded(candidate?.task_id,'candidate.task_id',180);bounded(candidate?.model_id,'candidate.model_id',180);
    bounded(candidate?.harness_id,'candidate.harness_id',180);
    if(candidateIds.has(candidate.task_id))throw new TypeError('Duplicate candidate task ID.');candidateIds.add(candidate.task_id);
    const task=taskMap.get(candidate.task_id),key=keyMap.get(candidate.task_id);
    if(!task||!key)throw new TypeError('Candidate lacks task or key.');
    if(!OUTCOMES.has(candidate.outcome))throw new TypeError('Unknown candidate outcome.');
    if(typeof candidate.output!=='string'||candidate.output.length>40000)throw new TypeError('Bounded candidate output required.');
    if(candidate.harness_attestation && candidate.harness_attestation.harness_id!==candidate.harness_id)
      throw new TypeError('Candidate harness attribution conflicts with attestation.');
    const outcome=candidate.outcome==='completed'&&candidate.provenance?.stop_reason==='length'
      ? 'evaluation-failure':candidate.outcome;
    const ungraded=['infrastructure-failure','transport-failure','evaluation-failure'].includes(outcome);
    const dimensions={};
    if(!ungraded){
      for(const criterion of key.criteria){
        if(!DIMENSIONS.has(criterion.dimension)||dimensions[criterion.dimension])throw new TypeError('Unknown or duplicate evaluation dimension.');
        const required=criterion.includes_all||[],forbidden=criterion.excludes_any||[];
        if(!Array.isArray(required)||!Array.isArray(forbidden))throw new TypeError('Deterministic phrase lists required.');
        const output=candidate.output.toLocaleLowerCase('en-GB');
        dimensions[criterion.dimension]=required.length||forbidden.length
          ? (required.every(p=>output.includes(String(p).toLocaleLowerCase('en-GB')))&&!forbidden.some(p=>output.includes(String(p).toLocaleLowerCase('en-GB')))?'pass':'fail')
          : 'review-required';
      }
    }
    trials.push(Object.freeze({task_id:task.task_id,category:task.category,split:task.split,
      model_id:candidate.model_id,harness_id:candidate.harness_id,
      outcome,graded:!ungraded,dimensions:Object.freeze(dimensions),
      output:candidate.output,usage:candidate.usage||null,latency_ms:candidate.latency_ms??null,
      task_provenance:task.provenance,candidate_provenance:candidate.provenance||null,
      observation_id:candidate.observation_id||null,
      harness_attestation:candidate.harness_attestation||null}));
  }
  const result={schema:SCHEMA,experiment_id,graded_at,dataset_version:[...new Set(tasks.map(t=>t.dataset_version))],
    task_digest:digest(tasks),candidate_digest:candidateDigest,candidate_file_digest,key_digest:digest(keys),
    trials,summary:{total:trials.length,ungraded:trials.filter(t=>!t.graded).length,review_required:trials.filter(t=>Object.values(t.dimensions).includes('review-required')).length},
    authority:{model_promotion:false,weights_changed:false,training_started:false}};
  return Object.freeze({...result,receipt_digest:digest(result)});
}

function crowDrillsAsDevelopmentTasks(drills,{source_ref='profiles/crow-trainer/skills/crow-training/references/DRILLS.jsonl',dataset_version='crow-drills/v0.1'}={}){
  if(!Array.isArray(drills))throw new TypeError('Crow drills array required.');
  return drills.map(drill=>validateTask({schema:'wayglass.model-foundry.task/v0.1',task_id:'crow:'+drill.id,
    category:drill.task,prompt:drill.input,input_context:null,
    expected_behaviours:drill.ideal_behavior,rejected_behaviours:drill.reject_behavior,
    split:'development',dataset_version,provenance:{source_ref,source_id:drill.id},
    training_eligible:false}));
}

module.exports={SCHEMA,DIMENSIONS,evaluateFrozen,crowDrillsAsDevelopmentTasks};
