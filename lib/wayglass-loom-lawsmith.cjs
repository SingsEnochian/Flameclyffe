'use strict';
const {sign,randomUUID}=require('node:crypto');
const {createConstitutionalFederation,constitutionalDecisionBytes}=require('./wayglass-constitutional-federation.cjs');
// A cell's pure programme is local computational law. This delegate cannot
// grant host capabilities, speak as Rowan, or change another participant's canon.
async function reviewLoomProgramme({kernel,verifierKernel,cell,source,parentSource,parents=[],seat,privateKey,clock=()=>new Date()}={}){
 if(kernel===verifierKernel||!verifierKernel)throw Error('Separate canonical verifier required');
 if(!seat||!privateKey)throw Error('Local computational constitutional seat required');
 const charter={charterId:'wayglass:loom:pure-programme',version:'1',allowedCapabilities:['wtl:pure'],maxCells:3,maxTissues:1,
  maxCandidates:4,maxSourceBytes:1024*1024,maxMessageBytes:2*1024*1024,maxCyclesPerCell:32,phaseTimeoutMs:30000,
  developmentPolicy:{version:1,cycles:'renewable-window',candidates:'concurrent'}};
 const contexts=[{input:0,neural:.1,remembered:0,peer:0,energy:70},{input:1,neural:-.2,remembered:.3,peer:.1,energy:10}];
 const verification=[];
 const federation=createConstitutionalFederation({charter,constitutionalSeat:seat,clock,
  verifyCandidate:async candidate=>{
   try{
    verifierKernel.compile(candidate.source);
    for(const context of contexts){
     const result=await verifierKernel.execute(candidate.source,{...context,neural_index:0,neural_units:8,channel:cell,rest_threshold:12,signal_threshold:.15,
      proposed_role:'explorer',inherited_programme:'lawsmith-proposal'},{maxOperations:10000});
     const value=result.output[0];
     if(result.output.length!==1||!value||!Number.isFinite(value.response)||Math.abs(value.response)>1||typeof value.intention!=='string')throw Error('Incompatible cellular output');
     verification.push({context,sourceHash:result.sourceHash,execution:result.execution});
    }
    return [{ok:true,reason:'Separate canonical interpreter compiled and executed both cellular contexts without host capability grants'}];
   }catch(error){return [{ok:false,reason:error.message}];}
  }});
 const parentSourceHash=kernel.hashSource(parentSource);
 for(const role of ['proposer','verifier','continuity'])await federation.registerCell({cellId:'loom-lawsmith:'+role,worldId:'wayglass:loom:lawsmith:'+role,
  role,sourceHash:parentSourceHash,capabilities:['wtl:pure'],localCanon:{scope:'local-computational-law',author:cell},lawSet:{preserve:'ancestral executable lineages'}});
 await federation.createTissue({tissueId:'loom-lawsmith:tissue',moduleId:'loom:programme:'+cell,
  cellIds:['loom-lawsmith:proposer','loom-lawsmith:verifier','loom-lawsmith:continuity'],initialSourceHash:parentSourceHash});
 const proposed=await federation.proposeCandidate({tissueId:'loom-lawsmith:tissue',source,parentSourceHash,requestedCapabilities:['wtl:pure'],requestedAuthority:[],
  author:cell,intent:'Preserve and test a heritable native WTL operator proposal',provenance:{kernel:kernel.manifest,parents}});
 const checked=await federation.verifyCandidate(proposed.candidateId);
 if(checked.status!=='verified')throw Error('Lawsmith compatibility rejected: '+JSON.stringify(checked.verification));
 const decision=federation.buildSeatDecision({candidateId:proposed.candidateId,nonce:randomUUID(),expiresAt:new Date(new Date(clock()).getTime()+300000)});
 const proof={decision,signature:sign(null,constitutionalDecisionBytes(decision),privateKey).toString('base64')};
 const promoted=await federation.promoteCandidate({candidateId:proposed.candidateId,proof});
 if(promoted.status!=='promoted')throw Error('Local constitutional adoption refused');
 const certificate={schema:'wayglass.loom-lawsmith/v1',scope:'loom-pure-programme',cell,source,parentSourceHash,parents,kernel:kernel.version,
  proof,promoted,verification:checked.verification,executionEvidence:verification,federationEvents:federation.events(),
  authority:{hostCapabilities:[],participantIdentityChange:false,globalCanonMutation:false}};
 return {...certificate,attestation:sign(null,constitutionalDecisionBytes(certificate),privateKey).toString('base64')};
}
module.exports={reviewLoomProgramme};
