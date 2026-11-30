'use strict';
// Existing WTL kernel and existing sound composition provider contract.
// This adapter validates and transports; it does not synthesise or play audio.
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {compile,execute}=require('./wyrdrune/wyrdrune.cjs');
const SOURCE='lib/wyrdrune/sistrum-001.wtl';
const PROGRAM=readFileSync(join(__dirname,'wyrdrune','sistrum-001.wtl'),'utf8');
const SCORE=compile(PROGRAM);
const bound=(v,lo,hi,name)=>{
  if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw new RangeError('Invalid '+name);
  return v;
};
function abort(signal){if(signal?.aborted)throw new Error('Sistrum evaluation cancelled');}
async function scoreSistrum(input,{principal,signal}={}){
  if(!principal?.authorized)throw new Error('Verified House Steward required');
  abort(signal);
  const energy=bound(input?.energy,0,1,'energy');
  const direction=bound(input?.direction,-1,1,'direction');
  const root=bound(input?.root_hz,220,1200,'root_hz');
  const variation=bound(input?.variation,0,1,'variation');
  const sequence=bound(input?.sequence,0,0xffffffff,'sequence');
  if(!Number.isInteger(sequence))throw new TypeError('Integer sequence required');
  let frames=0;
  const bridges={
    gesture:{energy:()=>energy,direction:()=>direction,root:()=>root,variation:()=>variation},
    sistrum:{frame:({arguments:args})=>{
      if(args.length!==6||++frames!==1)throw new Error('One bounded frame required');
      return [0,1,2].map(i=>{
        const frequency_hz=bound(args[i],20,4800,'frequency');
        const gain=bound(args[i+3],0,.04,'gain');
        return {id:'layer-'+i,label:'Sistrum rod '+(i+1),kind:i===1?'texture':'tone',
          frequency_hz,gain,amplitude:gain,duration_s:1,position:{x:(i-1)*.65,y:0},
          source_ref:SOURCE,seed:(sequence^((i+1)*369))>>>0,active:gain>0};
      });
    }}
  };
  const result=await execute(SCORE,{bridges,maxOperations:200,principal});
  abort(signal);
  if(frames!==1||result.withness.completedCycles!==1||!Array.isArray(result.output[0]))throw new Error('Incomplete SISTRUM-001 cycle');
  return {layers:result.output[0],provenance:{instrument:'SISTRUM-001',source_ref:SOURCE,
    sourceHash:result.sourceHash,sequence,gesture:{energy,direction,root_hz:root,variation},
    eightfold:result.receipts.map(r=>({phase:r.phase,operations:r.operations,sourceHash:r.sourceHash})),
    return_marker:result.output[1],audio_started:false}};
}
// Explicit observation source; no invented sensor readings or procedural fallback.
function createSistrumScoreProvider({readGesture,principal}={}){
  if(typeof readGesture!=='function')throw new TypeError('Gesture source required');
  return async ({intent,sequence,signal})=>{
    abort(signal);
    const gesture=await readGesture({sequence,signal});
    abort(signal);
    return scoreSistrum({...gesture,root_hz:intent.scene.root_hz,sequence},{principal,signal});
  };
}
module.exports={PROGRAM,SCORE,scoreSistrum,createSistrumScoreProvider};
