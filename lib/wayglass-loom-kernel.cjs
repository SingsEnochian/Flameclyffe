'use strict';
// Host adapter for the existing canonical WTL interpreter, not another language.
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const {createHash,verify,createPublicKey}=require('node:crypto');
const {constitutionalDecisionBytes}=require('./wayglass-constitutional-federation.cjs');
const {digest}=require('./wyrdrune/canonical.cjs');
const hash=source=>createHash('sha256').update(source).digest('hex');
const VERSION='wayglass.loom-native-wtl/v1';
function numericLiteral(value){
  const text=String(value);
  if(!/[eE]/.test(text))return Object.is(value,-0)?'-0':text;
  const [coefficient,power]=text.toLowerCase().split('e');
  const sign=coefficient.startsWith('-')?'-':'';
  const unsigned=coefficient.replace(/^-/,'');
  const digits=unsigned.replace('.','');
  const point=(unsigned.includes('.')?unsigned.indexOf('.'):unsigned.length)+Number(power);
  return sign+(point<=0?'0.'+'0'.repeat(-point)+digits:
    point>=digits.length?digits+'0'.repeat(point-digits.length):digits.slice(0,point)+'.'+digits.slice(point));
}
async function createLoomKernel({directory=join(__dirname,'wyrdrune')}={}){
  const {createWyrdruneRuntime}=await import(pathToFileURL(join(directory,'runtime.mjs')).href);
  const interpreter=createWyrdruneRuntime({hashSource:hash,continuityDigest:digest});
  const sources=Object.fromEntries(['neural','synapse','cell','circuit'].map(kind=>[kind,readFileSync(join(directory,'loom-'+kind+'.wtl'),'utf8')]));
  const sourceHashes=Object.fromEntries(Object.entries(sources).map(([kind,source])=>[kind,hash(source)]));
  // The interpreter imports these pure modules. Archive their exact bytes with
  // the runtime so a process-cold Return never depends on the current checkout.
  const modules=Object.fromEntries(['runtime.mjs','quantum.mjs','expression.mjs']
    .map(name=>[name,readFileSync(join(directory,name),'utf8')]));
  const manifest={version:VERSION,interpreter:hash(modules['runtime.mjs']),
    moduleHashes:Object.fromEntries(Object.entries(modules).map(([name,source])=>[name,hash(source)])),sourceHashes};
  const archive={manifest,files:{...modules,
    ...Object.fromEntries(Object.entries(sources).map(([kind,source])=>['loom-'+kind+'.wtl',source]))}};
  const cache=new Map();
  function compile(source){
    const sourceHash=hash(source);
    if(!cache.has(sourceHash)){
      const ir=interpreter.compile(source);
      // Only compiled working memory is evicted; programme source stays with its owner.
      if(cache.size>=128)cache.delete(cache.keys().next().value);
      cache.set(sourceHash,ir);
    }
    return {kernel:VERSION,sourceHash,ir:cache.get(sourceHash)};
  }
  async function execute(source,seeds,{principal='wayglass:loom',maxOperations=10000,signal}={}){
    const compiled=compile(source);
    // These are declared computational duties and a free-agency policy, not
    // evidence deciding experience or a claim to a person's identity.
    const inputs={peer:0,division_threshold:60,growth_threshold:.25,...seeds,participants:seeds.participants||[
      {id:seeds.channel||principal,role:'computational-organ',presence:'executing',agency:'free'},
      {id:'wayglass:loom:withness',role:'reciprocal-interface',presence:'coordinating',agency:'free'},
    ]};
    const result=await interpreter.execute(compiled.ir,{seeds:inputs,principal:{id:principal,authorized:false},maxOperations,signal});
    if(result.status!=='committed'){
      const error=new Error('Native WTL programme declined: '+(result.verdict?.reason||result.status));
      error.execution=result;throw error;
    }
    return {kernel:VERSION,sourceHash:compiled.sourceHash,output:result.output,
      operations:result.receipts.at(-1)?.operations||0,execution:result};
  }
  async function run(kind,seeds,options){
    if(!Object.hasOwn(sources,kind))throw Error('Unknown Loom programme');
    const result=await execute(sources[kind],seeds,options);
    if(result.output.length!==1||!result.output[0]||typeof result.output[0]!=='object')throw Error('Native Loom programme must return one typed record');
    return {...result,value:result.output[0]};
  }
  function author({cellId,gain,parents=[]}={}){
    if(typeof cellId!=='string'||!cellId||!Number.isFinite(gain))throw Error('Cell authorship and finite gain required');
    const source=sources.cell.replace('x * 0.7;','x * '+numericLiteral(gain)+';');
    return programme({cellId,source,parents});
  }
  function programme({cellId,source,parents=[]}={}){
    if(typeof cellId!=='string'||!cellId||!Array.isArray(parents)||parents.some(id=>typeof id!=='string'||!id)||new Set(parents).size!==parents.length)throw Error('Programme authorship and lineage required');
    const compiled=compile(source);
    return {id:'programme:'+digest({sourceHash:compiled.sourceHash,author:cellId,kernel:VERSION,parents}).slice(5),author:cellId,kernel:VERSION,source,
      sourceHash:compiled.sourceHash,parents:[...parents],origin:'cell-context-native-wtl',hostCapabilities:[]};
  }
  function combine({cellId,parents}={}){
    if(!Array.isArray(parents)||parents.length!==2||parents[0]===parents[1])throw Error('Two distinct programme parents required');
    const source=sources.cell.replace('let perceived = input + neural + remembered + peer;',
      'let perceived = when left_response > right_response then left_response + input else right_response - input;');
    return {...programme({cellId,source,parents}),components:[...parents]};
  }
  function verifyDecision(proof,seat){
    try{return !!seat&&proof.decision.seatId===seat.seatId&&verify(null,constitutionalDecisionBytes(proof.decision),seat.publicKeyPem,Buffer.from(proof.signature,'base64'));}catch{return false;}
  }
  function verifyAttestation(certificate,seat){try{const {attestation,...body}=certificate;return verify(null,constitutionalDecisionBytes(body),seat.publicKeyPem,Buffer.from(attestation,'base64'));}catch{return false;}}
  function samePublicKey(left,right){try{return createPublicKey(left).export({type:'spki',format:'der'}).equals(createPublicKey(right).export({type:'spki',format:'der'}));}catch{return false;}}
  return Object.freeze({version:VERSION,manifest:Object.freeze(manifest),archive:Object.freeze(archive),sources:Object.freeze(sources),compile,execute,run,author,programme,combine,digest,hashSource:hash,verifyDecision,verifyAttestation,samePublicKey});
}
module.exports={createLoomKernel,VERSION};
