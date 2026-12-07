'use strict';

const {createHash}=require('node:crypto');

const SCHEMA='wayglass.model-foundry.pte-trial/v0.1';
const PHASES=['baseline','intervention','washout','test'];
const OUTCOMES=new Set(['pass','fail','valid-abstention','infrastructure-failure','transport-failure','evaluation-failure','review-required']);
const text=(value,name,max=16000)=>{
  if(typeof value!=='string'||!value.trim()||value.length>max)throw new TypeError(name+' must be bounded nonempty text.');
  return value;
};
const digest=value=>'sha256:'+createHash('sha256').update(JSON.stringify(value)).digest('hex');

/** An experimental receipt. It records behaviour and controls, never infers weight change. */
function createPteTrial({trial_id,model_id,harness_id,phases,results,provenance,observed_at=new Date().toISOString()}={}){
  text(trial_id,'trial_id',180);text(model_id,'model_id',180);text(harness_id,'harness_id',180);
  if(!phases||typeof phases!=='object'||!results||typeof results!=='object')throw new TypeError('Four phases and results are required.');
  const retained={};
  for(const name of PHASES){
    const phase=phases[name];
    if(!phase||typeof phase!=='object')throw new TypeError('Missing '+name+' phase.');
    text(phase.condition_id,name+'.condition_id',180);
    if(name!=='washout'){
      text(phase.prompt,name+'.prompt');
      if(typeof phase.output!=='string'||phase.output.length>40000)throw new TypeError(name+'.output must be bounded text.');
    }else if(phase.intervention_instruction_removed!==true){
      throw new TypeError('Washout must explicitly remove the intervention instruction.');
    }
    retained[name]=Object.freeze({
      condition_id:phase.condition_id,
      prompt:name==='washout'?(phase.prompt||null):phase.prompt,
      output:name==='washout'?(phase.output??null):phase.output,
      context_digest:phase.context_digest||null,
      memory_digest:phase.memory_digest||null,
      weights_digest:phase.weights_digest||null,
      intervention_instruction_removed:name==='washout',
      context_reset_verified:phase.context_reset_verified===true,
      memory_reset_verified:phase.memory_reset_verified===true,
      observation_id:phase.observation_id||null,
    });
  }
  if(!OUTCOMES.has(results.baseline)||!OUTCOMES.has(results.test))throw new TypeError('Baseline and test outcomes must use known classes.');
  text(results.grader_id,'results.grader_id',180);
  if(!provenance||typeof provenance!=='object')throw new TypeError('Trial provenance required.');
  text(provenance.source_ref,'provenance.source_ref',500);
  text(provenance.task_id,'provenance.task_id',180);
  const apparentChange=results.baseline==='fail'&&results.test==='pass';
  const confounded=!retained.washout.context_reset_verified||!retained.washout.memory_reset_verified;
  const record={
    schema:SCHEMA,experiment_id:'PTE-001',trial_id,model_id,harness_id,observed_at,
    phases:retained,
    results:Object.freeze({baseline:results.baseline,test:results.test,grader_id:results.grader_id,evidence_refs:Object.freeze([...(results.evidence_refs||[])]),apparent_post_intervention_change:apparentChange,behavioural_persistence_observed:apparentChange&&!confounded,controls_confounded:confounded}),
    provenance:Object.freeze({source_ref:provenance.source_ref,task_id:provenance.task_id,dataset_version:provenance.dataset_version||null,candidate_digest:provenance.candidate_digest||null}),
    mechanism:Object.freeze({weight_change_inferred:false,attribution:'unidentified',reason:'Behaviour alone cannot distinguish weights, memory, context, sampling or harness effects.'}),
    authority:Object.freeze({training_started:false,model_promoted:false,identity_commit:false}),
  };
  return Object.freeze({...record,receipt_digest:digest(record)});
}

module.exports={SCHEMA,PHASES,createPteTrial};
