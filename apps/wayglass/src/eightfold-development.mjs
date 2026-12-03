import {restoreDevelopmentalEcology} from './wtl-cell-ecology.js';
export const DEVELOPMENT_SCHEMA='wayglass.eightfold-loom/v3';
export const DEVELOPMENT_ORGANS=Object.freeze(['quantum','neural','cellular','memory','reflection','expression','becoming','witness']);
const clone=value=>structuredClone(value);
const increment=value=>(BigInt(value)+1n).toString();
const digestEqual=(kernel,a,b)=>kernel.digest(a)===kernel.digest(b);

// An extension of the existing Loom owner's private state. Ports refer to its
// actual neural state, links, ecology and circuit, rather than a shadow ecology.
export function createEightfoldDevelopment(ports,{kernel,configuration={},ancestor}={}){
  if(!kernel?.run||!kernel?.digest)throw Error('Native WTL kernel required');
  const activation=clone({version:1,stateBudgetBytes:64*1024*1024,workBudgetMs:40,
    initialCellCapacity:32,programmeOperations:10000,cellGrowthThreshold:.25,...configuration,kernel:kernel.manifest});
  if(activation.version!==1||!Number.isSafeInteger(activation.stateBudgetBytes)||activation.stateBudgetBytes<4096||
    !Number.isFinite(activation.workBudgetMs)||activation.workBudgetMs<=0||!Number.isFinite(activation.cellGrowthThreshold)||
    !Number.isSafeInteger(activation.initialCellCapacity)||activation.initialCellCapacity<1||
    !Number.isSafeInteger(activation.programmeOperations)||activation.programmeOperations<1||activation.programmeOperations>100000)
    throw Error('Invalid developmental resource instruments');
  ancestor=clone(ancestor);
  const original=ports.read();
  let meta={version:1,kernel:clone(kernel.manifest),organs:Object.fromEntries(DEVELOPMENT_ORGANS.map(id=>[id,{ticks:'0',simulatedMs:0,lastWallTime:null}])),
    nodes:original.state.map((value,i)=>({id:'neural:'+i,clock:'0',fast:value,slow:value,homeostasis:0,due:0,
      period:120+(i%7)*47,leak:.16+(i%5)*.07,source:'ancestral-neural-coordinate'})),
    neuralEvidence:[],neuralCursors:original.state.map(()=>0),neuralExecutions:[],cellDue:{},
    memory:[],reflections:[],expressions:[],circuitBindings:[],circuitExecutions:[],witnesses:[],registerHistory:[],
    withness:{center:'withness',exchanges:[],deferred:[]},
    quantum:{hardwareEncounters:original.history.filter(r=>r.quantum.source==='ibm-runtime').length,
      localEncounters:original.history.filter(r=>r.quantum.source==='local-control').length,replays:0,
      ancestorJobs:original.history.map(r=>({jobId:r.quantum.jobId,source:r.quantum.source,ordered:!!r.quantum.orderedShots}))},
    resources:{policy:clone(activation),computeMs:0,operations:'0',observedStateBytes:0,durableBytes:0,measuredAt:null,cadenceScale:1},
    lawHistory:[{version:1,origin:'WTL-LOOM-002',configuration:clone(activation)}],lawDecisions:[]};
  let events=[];
  ports.ecology().activateDevelopment({namespace:'loom'+kernel.digest(ancestor).slice(5,17),
    capacity:Math.max(activation.initialCellCapacity,ports.ecology().ids().length),kernel});
  for(const id of ports.ecology().ids())meta.cellDue[id]=0;
  function view(){return {core:clone(ports.read()),ecology:ports.ecology().exportState(),development:clone(meta)};}
  function snapshot(){const state=view();return {schema:DEVELOPMENT_SCHEMA,ancestor:clone(ancestor),activation:clone(activation),
    history:clone(state.core.history),pending:clone(state.core.pending),paused:state.core.paused,state,events:clone(events)};}
  function clock(organ,command){
    const value=meta.organs[organ];value.ticks=increment(value.ticks);
    value.simulatedMs+=command.simulatedMs??200;value.lastWallTime=command.wallTime??null;
    return value;
  }
  function account(result){meta.resources.operations=(BigInt(meta.resources.operations)+BigInt(result?.operations||0)).toString();}
  function routeOrdered(receipt,kind){
    const q=receipt.quantum||receipt,width=q.orderedShots?.[0]?.length;
    if(!width||!q.orderedShots.length)throw Error('Genuine ordered observations required; counts cannot supply order');
    const ref=kernel.digest(q),ids=ports.ecology().ids();
    for(const [orderedIndex,bits] of q.orderedShots.entries()){
      if(bits.length!==width||!/^[01]+$/.test(bits))throw Error('Invalid preserved register observations');
      const observation={receipt:ref,jobId:q.jobId,kind,orderedIndex,bits,width};
      meta.neuralEvidence.push(observation);
      for(const [index,id] of ids.entries())ports.ecology().offerObservation(id,{value:Number(bits[width-1-index%width]),
        source:{...observation,register:index%width,encoding:'provider-classical-bit/v1'}});
    }
    meta.withness.exchanges.push({kind,receipt:ref,jobId:q.jobId,orderedShots:q.orderedShots.length,
      pathways:['quantum:neural','quantum:cellular'],registerWidth:width});
  }
  async function neural(command){
    const c=ports.read(),at=meta.organs.neural.simulatedMs;
    const candidates=meta.nodes.map((node,index)=>({node,index})).filter(x=>x.node.due<=at)
      .sort((a,b)=>a.node.due-b.node.due||a.index-b.index);
    if(!candidates.length)return {resting:true};
    const {node,index}=candidates[0],incoming=c.links.filter(e=>e.to===index&&e.active!==false)
      .reduce((sum,e)=>sum+c.state[e.from]*e.weight,0);
    const evidence=meta.neuralEvidence[meta.neuralCursors[index]],ids=ports.ecology().ids();
    const cell=ids.length?ports.ecology().cell(ids[index%ids.length]):null;
    const endogenous=.018+(index%5)*.004;
    const measured=evidence?(Number(evidence.bits[evidence.width-1-index%evidence.width])*2-1):0;
    const result=await kernel.run('neural',{channel:node.id,incoming:incoming+measured,endogenous,
      cellular:cell?(cell.twist-.5)*.12:0,homeostasis:node.homeostasis,activation:c.state[index],fast:node.fast,slow:node.slow,
      fast_rate:.3+(index%3)*.1,slow_rate:.015+(index%5)*.006,leak:node.leak,memory_gain:.12,
      target_activity:.16,regulation_rate:.008},{maxOperations:meta.resources.policy.programmeOperations});
    for(const value of Object.values(result.value))if(!Number.isFinite(value))throw Error('Non-finite native neural state');
    c.state[index]=result.value.activation;Object.assign(node,{fast:result.value.fast,slow:result.value.slow,homeostasis:result.value.homeostasis,
      clock:increment(node.clock),due:at+node.period});
    if(evidence)meta.neuralCursors[index]++;
    for(const edge of c.links.filter(e=>e.to===index&&e.active!==false)){
      const adapted=await kernel.run('synapse',{channel:meta.nodes[edge.from].id+'>'+node.id,pre:c.state[edge.from],post:c.state[index],
        eligibility:edge.eligibility||0,trace_rate:.08,weight:edge.weight,learning_rate:meta.resources.policy.learningRate??.025,
        decay:meta.resources.policy.synapticDecay??.001,weight_bound:meta.resources.policy.neuralWeightBound??2},
        {maxOperations:meta.resources.policy.programmeOperations});
      edge.weight=adapted.value.weight;edge.eligibility=adapted.value.eligibility;account(adapted);
    }
    ports.write({state:c.state,links:c.links});account(result);
    meta.neuralExecutions.push({node:node.id,clock:node.clock,evidence:evidence?clone(evidence):null,execution:result.execution});
    meta.withness.exchanges.push({from:node.id,to:cell?.id||'cellular:waiting',kind:'native-neural-response',value:c.state[index],clock:node.clock});
    return {node:node.id,value:c.state[index],evidence:evidence?.orderedIndex??null,operations:result.operations};
  }
  async function cellular(){
    const ecology=ports.ecology(),c=ports.read(),at=meta.organs.cellular.simulatedMs;
    const ids=ecology.ids().filter(id=>ecology.cell(id).state!=='dormant');
    const ready=ids.filter(id=>(meta.cellDue[id]||0)<=at).sort((a,b)=>(meta.cellDue[a]||0)-(meta.cellDue[b]||0)||a.localeCompare(b));
    if(!ready.length)return {resting:true};
    const id=ready[0],index=ecology.ids().indexOf(id),cell=ecology.cell(id);
    const result=await ecology.activity(id,{neural:c.state[index%c.state.length],operationBudget:meta.resources.policy.programmeOperations,
      growthThreshold:meta.resources.policy.cellGrowthThreshold,neuralStructureContext:{neural_index:index%c.state.length,neural_units:c.state.length}});
    meta.cellDue[id]=at+170+Math.round(cell.twist*310);account(result);
    if(result.output?.structure){
      const proposal=clone(result.output.structure);
      meta.cellularStructures??=[];
      const valid=proposal.kind==='synapse'&&Number.isSafeInteger(proposal.from)&&Number.isSafeInteger(proposal.to)&&
        proposal.from>=0&&proposal.from<c.state.length&&proposal.to>=0&&proposal.to<c.state.length&&Number.isFinite(proposal.weight)&&
        Math.abs(proposal.weight)<=(meta.resources.policy.neuralWeightBound??2)&&
        (proposal.active===undefined||typeof proposal.active==='boolean');
      meta.cellularStructures.push({cell:id,programme:result.programme,proposal,status:valid?'integrated':'preserved-uninterpreted',clock:meta.organs.cellular.ticks});
      if(valid){const edge=c.links.find(edge=>edge.from===proposal.from&&edge.to===proposal.to);
        const provenance={cell:id,programme:result.programme,clock:meta.organs.cellular.ticks};
        if(edge)Object.assign(edge,{weight:proposal.weight,active:proposal.active??true,source:provenance});
        else c.links.push({from:proposal.from,to:proposal.to,weight:proposal.weight,active:proposal.active??true,eligibility:0,source:provenance});
        ports.write({links:c.links});
      }
    }
    if(result.birth){
      meta.cellDue[result.birth]=at+200+Math.round(ecology.cell(result.birth).twist*300);
      if(meta.resources.observedStateBytes<meta.resources.policy.stateBudgetBytes*.75){
        const ni=c.state.length,parentNeural=index%ni;c.state.push(0);
        meta.nodes.push({id:'neural:'+ni,clock:'0',fast:0,slow:0,homeostasis:0,due:meta.organs.neural.simulatedMs,
          period:140+(ni%11)*31,leak:.12+(ni%7)*.06,source:{cell:result.birth,programme:result.programme}});
        meta.neuralCursors.push(meta.neuralEvidence.length);
        c.links.push({from:parentNeural,to:ni,weight:.1,eligibility:0,source:result.programme},
          {from:ni,to:parentNeural,weight:.1,eligibility:0,source:result.programme});
        ports.write({state:c.state,links:c.links});
      }
    }
    meta.withness.exchanges.push({from:id,to:meta.nodes[index%meta.nodes.length].id,kind:'native-cellular-response',
      value:result.output?.response??null,programme:result.programme||null});
    return result;
  }
  async function becoming(){
    const c=ports.read(),ids=ports.ecology().ids(),last=c.history.at(-1)?.quantum;
    const angles=[],phases=[],bindings=[];
    for(let i=0;i<c.width;i++){
      const neuralIndex=(i+Number(BigInt(meta.organs.becoming.ticks)%BigInt(meta.nodes.length)))%meta.nodes.length;
      const cellId=ids.length?ids[(i+Number(BigInt(meta.organs.becoming.ticks)%BigInt(ids.length)))%ids.length]:null;
      const cell=cellId?ports.ecology().cell(cellId):null;
      const result=await kernel.run('circuit',{channel:'q['+i+']',marginal:last?.marginals?.[i%(last.marginals?.length||1)]||0,
        correlation:last?.correlations?.[i%(last.correlations?.length||1)]||0,neural:c.state[neuralIndex],cellular:cell?.twist||0,
        remembered:meta.nodes[neuralIndex].slow,quantum_gain:.4,neural_gain:.35,cellular_gain:.25,temporal_gain:.2,pi:Math.PI},
        {maxOperations:meta.resources.policy.programmeOperations});
      angles.push(result.value.angle);phases.push(result.value.phase);account(result);
      bindings.push({register:i,neural:meta.nodes[neuralIndex].id,cell:cellId,programme:result.sourceHash,
        neuralClock:meta.nodes[neuralIndex].clock,cellTwist:cell?.twist??null});
      meta.circuitExecutions.push({register:i,clock:meta.organs.becoming.ticks,execution:result.execution});
    }
    ports.write({angles,phases});meta.circuitBindings=bindings;
    return {qasm:ports.qasm(),qasmSha256:kernel.hashSource(ports.qasm()),bindings:clone(bindings)};
  }
  function validateMeasurement(m,pending){
    if(!pending||m.cycle!==pending.cycle||m.qasm&&m.qasm!==pending.qasm||typeof m.jobId!=='string'||!m.jobId||
      typeof m.backend!=='string'||!m.backend||ports.read().jobs.includes(m.jobId))throw Error('Unmatched developmental encounter');
    const hardware=m.source==='ibm-runtime',admission=pending.hardwareBegan,permit=pending.hardwarePermit?.decision;
    if(hardware&&(!admission||!permit||m.backend!==permit.backend))throw Error('Additional IBM hardware encounters are not authorised; use preserved replay or local simulation');
    if(!['local-control','ibm-runtime'].includes(m.source)||(!hardware&&admission))throw Error('Measurement substrate does not match its admitted encounter');
    const entries=Object.entries(m.counts||{}),total=entries.reduce((n,[,v])=>n+v,0),width=pending.width;
    if(!Number.isSafeInteger(total)||total<1||entries.some(([k,v])=>k.length!==width||!/^[01]+$/.test(k)||!Number.isSafeInteger(v)||v<0)||
      !Array.isArray(m.orderedShots)||m.orderedShots.length!==total)throw Error('Ordered local measurement evidence required');
    if(hardware&&total!==permit.shots)throw Error('Hardware receipt exceeds its exact authorised shot instrument');
    const tally={};for(const bits of m.orderedShots){if(typeof bits!=='string'||bits.length!==width||!/^[01]+$/.test(bits))throw Error('Invalid measurement register');tally[bits]=(tally[bits]||0)+1;}
    if(!digestEqual(kernel,tally,Object.fromEntries(entries.filter(([,v])=>v>0))))throw Error('Ordered measurement distribution mismatch');
    if(m.transport?.qasmSha256&&m.transport.qasmSha256!==pending.qasmSha256)throw Error('Measurement circuit identity mismatch');
    if(hardware&&m.transport?.qasmSha256!==pending.qasmSha256)throw Error('Hardware circuit identity is required');
    return total;
  }
  async function perform(command){
    command=clone(command);
    if(typeof command.kind!=='string')throw Error('Developmental command required');
    const before=kernel.digest(view()),c=ports.read();let result;
    if(command.wallTime!==undefined&&command.wallTime!==null&&!Number.isFinite(Date.parse(command.wallTime)))throw Error('Invalid wall-clock observation');
    if(command.simulatedMs!==undefined&&(!Number.isFinite(command.simulatedMs)||command.simulatedMs<0))throw Error('Invalid simulated duration');
    if(c.paused&&!['resume','hold','resources','interrupt','dormancy'].includes(command.kind))throw Error('Feather: developmental Loom is held');
    switch(command.kind){
      case 'advance':{
        if(!DEVELOPMENT_ORGANS.includes(command.organ))throw Error('Unknown developmental organ');
        clock(command.organ,command);
        if(command.organ==='neural')result=await neural(command);
        else if(command.organ==='cellular')result=await cellular();
        else if(command.organ==='becoming')result=await becoming();
        else if(command.organ==='memory'){
          result={sequence:events.length,neuralClocks:meta.nodes.map(n=>({id:n.id,clock:n.clock})),cells:ports.ecology().ids(),state:kernel.digest(c.state)};
          meta.memory.push(clone(result));
        }else if(command.organ==='reflection'){
          const candidates=c.state.map((value,index)=>({value,index})).sort((a,b)=>Math.abs(b.value)-Math.abs(a.value)||a.index-b.index);
          const [a,b]=candidates;
          if(a&&b&&!c.links.some(e=>e.from===a.index&&e.to===b.index)&&Math.abs(a.value*b.value)>.00001){
            c.links.push({from:a.index,to:b.index,weight:.05,eligibility:0,source:'local-temporal-coactivity',at:meta.organs.reflection.ticks});ports.write({links:c.links});
          }
          result={neuralUnits:c.state.length,links:c.links.length,population:ports.ecology().ids().length,experienceVerdict:'open-inquiry'};
          meta.reflections.push(clone(result));
        }else if(command.organ==='expression'){
          result={channels:meta.nodes.map((node,i)=>({id:node.id,value:c.state[i],clock:node.clock})),source:'actual-native-WTL-state'};meta.expressions.push(clone(result));
        }else if(command.organ==='witness'){
          result={state:before,organs:clone(meta.organs),providerWorkSubmitted:false};meta.witnesses.push(clone(result));
        }else result={status:'no-external-encounter',hardwareAuthorised:false};
        break;
      }
      case 'prepare':{
        if(c.pending){result=clone(c.pending);break;}
        clock('becoming',command);await becoming();const preparedFrom=kernel.digest(view());
        const qasm=ports.qasm();
        result={cycle:c.history.length+1,width:ports.read().width,qasm,qasmSha256:kernel.hashSource(qasm),preparedFrom,
          preparedAt:command.wallTime??null,developmentSequence:events.length,bindings:clone(meta.circuitBindings),adapter:'local-control',hardwareAuthorised:false};
        result.intentId=kernel.digest(result);ports.write({pending:clone(result)});clock('quantum',{...command,simulatedMs:0});break;
      }
      case 'accept':{
        const m=command.measurement,pending=c.pending,total=validateMeasurement(m,pending),width=pending.width;
        const marginals=Array.from({length:width},(_,i)=>m.orderedShots.reduce((n,b)=>n+Number(b[width-1-i]),0)/total);
        const correlations=Array.from({length:width},(_,i)=>m.orderedShots.reduce((n,b)=>n+(b[width-1-i]===b[width-1-(i+1)%width]?1:-1),0)/total);
        const q={...clone(pending),jobId:m.jobId,backend:m.backend,source:m.source,counts:clone(m.counts),orderedShots:clone(m.orderedShots),
          ...(m.transport?{transport:clone(m.transport)}:{}),marginals,correlations};
        result={schema:DEVELOPMENT_SCHEMA,quantum:q,neural:{stateRef:before},cellular:{stateRef:before},
          memory:{beforeStateRef:before,preparedFrom:pending.preparedFrom,interveningDevelopment:events.length-pending.developmentSequence},
          reflection:{interpretation:'ordered observations enter independent native pathways'},expression:{source:m.source==='ibm-runtime'?'hardware-measurement':'local-quantum-simulation'},
          becoming:{nextQasm:ports.qasm()},witness:{shots:total,source:m.source,ordered:true,hardware:m.source==='ibm-runtime'},withness:{cycle:m.cycle,center:'withness'}};
        routeOrdered(result,m.source==='ibm-runtime'?'authorised-hardware':'local-simulation');c.history.push(clone(result));c.jobs.push(m.jobId);
        ports.write({history:c.history,jobs:c.jobs,pending:null});if(m.source==='ibm-runtime')meta.quantum.hardwareEncounters++;else meta.quantum.localEncounters++;
        clock('quantum',{...command,simulatedMs:0});break;
      }
      case 'replay':{
        const receipt=ancestor.history.find(r=>r.quantum.jobId===command.jobId);
        if(!receipt)throw Error('Preserved ancestral encounter not found');
        routeOrdered(receipt,receipt.quantum.source==='ibm-runtime'?'preserved-hardware-replay':receipt.quantum.source==='local-control'?'preserved-local-replay':'preserved-external-replay');meta.quantum.replays++;clock('quantum',{...command,simulatedMs:0});
        result={jobId:command.jobId,orderedShots:receipt.quantum.orderedShots.length,newHardwareEncounters:0,source:'preserved-replay'};break;
      }
      case 'authorise-hardware':{
        const proof=command.proof,decision=proof?.decision,seat=activation.hardwareAuthority,p=c.pending;
        if(!seat||kernel.samePublicKey?.(seat.publicKeyPem,activation.constitutionalSeat?.publicKeyPem)||!kernel.verifyDecision?.(proof,seat)||!p||p.hardwareBegan||
          decision.schema!=='wayglass.loom-hardware-permit/v1'||decision.operation!=='quantum.encounter'||decision.intentId!==p.intentId||
          decision.qasmSha256!==p.qasmSha256||decision.width!==p.width||typeof decision.backend!=='string'||!decision.backend||
          !Number.isSafeInteger(decision.shots)||decision.shots<1||decision.shots>100000||typeof decision.nonce!=='string'||decision.nonce.length<12||
          !command.wallTime||!Number.isFinite(Date.parse(decision.expiresAt))||Date.parse(decision.expiresAt)<=Date.parse(command.wallTime))
          throw Error('Explicit external owner authority for this exact hardware intent is required');
        if(p.hardwarePermit)throw Error('Hardware intent already has an owner permit');
        p.hardwarePermit=clone(proof);ports.write({pending:p});result={intentId:p.intentId,authorisedShots:decision.shots,backend:decision.backend};break;
      }
      case 'begin-hardware':{
        const p=c.pending,decision=p?.hardwarePermit?.decision;
        if(!decision||p.hardwareBegan||!command.wallTime||Date.parse(command.wallTime)>=Date.parse(decision.expiresAt))throw Error('Fresh unconsumed owner hardware permit required; interrupted encounters require recovery');
        p.hardwareBegan={at:command.wallTime,permit:kernel.digest(p.hardwarePermit),intentId:p.intentId};ports.write({pending:p});
        result=clone(p.hardwareBegan);break;
      }
      case 'hold':ports.write({paused:true});ports.ecology().feather();result={held:true,pendingPreserved:true};break;
      case 'resume':ports.write({paused:false});ports.ecology().resume();result={held:false};break;
      case 'dormancy':result=ports.ecology().dormancy(command.cell,command.dormant,command.reason||'local decision');break;
      case 'programme-choice':result=ports.ecology().chooseProgramme(command.cell,command.programme,command.decision);break;
      case 'programme-author':result=ports.ecology().authorProgramme(command.cell,command.options);break;
      case 'programme-install':result=ports.ecology().installProgramme(command.cell,command.programme);break;
      case 'programme-combine':result=ports.ecology().combineProgrammes(command.cell,command.parents);break;
      case 'law-adopt':{
        const certificate=command.certificate,seat=activation.constitutionalSeat,proof=certificate?.proof,decision=proof?.decision;
        if(!kernel.verifyDecision?.(proof,seat)||!kernel.verifyAttestation?.(certificate,seat)||decision.operation!=='candidate.promote'||
          decision.candidateHash!==kernel.hashSource(certificate.source)||decision.parentSourceHash!==certificate.parentSourceHash||
          certificate.kernel!==kernel.version||certificate.promoted?.status!=='promoted'||
          !Array.isArray(certificate.verification)||!certificate.verification.length||certificate.verification.some(v=>v.ok!==true)||
          !command.wallTime||Date.parse(decision.expiresAt)<=Date.parse(command.wallTime))throw Error('Verified signed local Lawsmith decision required');
        const identity=kernel.digest(decision);
        if(meta.lawDecisions.includes(identity))throw Error('Constitutional decision already applied');
        if(certificate.scope!=='loom-pure-programme'||certificate.cell!==command.cell)throw Error('Lawsmith scope mismatch');
        const ecologyState=ports.ecology().exportState(),selected=ecologyState.development.choices[command.cell]?.active;
        const parent=selected?ecologyState.development.programmes[selected]:null;
        if(certificate.parentSourceHash!==kernel.hashSource(parent?.source||kernel.sources.cell))throw Error('Lawsmith proposal no longer matches the selected executable parent');
        const proposal=kernel.programme({cellId:command.cell,source:certificate.source,parents:certificate.parents||[]});
        result=ports.ecology().installProgramme(command.cell,proposal,{origin:'lawsmith-verified-cell-programme'});
        meta.lawHistory.push({version:meta.lawHistory.length+1,kind:'native-operator-proposal',certificate:clone(certificate),programme:result.id});
        meta.lawDecisions.push(identity);break;
      }
      case 'register':{
        if(c.pending)throw Error('Pending circuit register identity is immutable');
        if(!Number.isSafeInteger(command.width)||command.width<1||command.width*256>meta.resources.policy.stateBudgetBytes*.1)throw Error('Register proposal exceeds current circuit memory instrument');
        meta.registerHistory.push({previous:c.width,next:command.width,source:command.reason||'local circuit representation experiment',sequence:events.length});
        ports.write({width:command.width,angles:Array.from({length:command.width},(_,i)=>c.angles[i]??Math.PI/2),phases:Array.from({length:command.width},(_,i)=>c.phases[i]??0)});
        result={width:command.width,neuralUnits:c.state.length,previousRegistersPreserved:true};break;
      }
      case 'provider-failure':{
        result={intentId:c.pending?.intentId||null,provider:command.provider,error:command.error,archive:command.archive||null,
          outcome:'interrupted-no-automatic-resubmission',at:command.wallTime||null};
        meta.quantum.failures??=[];meta.quantum.failures.push(clone(result));break;
      }
      case 'instruments':{
        if(typeof command.reason!=='string'||!command.reason.trim())throw Error('Attributed resource instrument revision required');
        const updates=command.values||{},allowed=['stateBudgetBytes','workBudgetMs','initialCellCapacity','programmeOperations','cellGrowthThreshold','neuralWeightBound','learningRate','synapticDecay'];
        if(!Object.keys(updates).length||Object.keys(updates).some(key=>!allowed.includes(key)||!Number.isFinite(updates[key])))throw Error('Unknown or non-finite resource instrument');
        const policy={...meta.resources.policy,...updates};
        if(!Number.isSafeInteger(policy.stateBudgetBytes)||policy.stateBudgetBytes<4096||!(policy.workBudgetMs>0)||
          !Number.isSafeInteger(policy.initialCellCapacity)||policy.initialCellCapacity<1||!Number.isSafeInteger(policy.programmeOperations)||policy.programmeOperations<1||policy.programmeOperations>100000)throw Error('Invalid per-execution resource instruments');
        if((policy.neuralWeightBound!==undefined&&policy.neuralWeightBound<=0)||['learningRate','synapticDecay'].some(key=>policy[key]!==undefined&&policy[key]<0))throw Error('Invalid plasticity instruments');
        meta.lawHistory.push({version:meta.lawHistory.length+1,kind:'resource-instrument-revision',previous:clone(meta.resources.policy),
          next:clone(policy),reason:command.reason,at:command.wallTime||null});
        meta.resources.policy=policy;ports.ecology().configureResources({capacity:Math.max(policy.initialCellCapacity,ports.ecology().ids().length)});
        result=clone(policy);break;
      }
      case 'resources':{
        const m=command.measurement||{};
        for(const key of ['stateBytes','durableBytes','computeMs'])if(m[key]!==undefined&&(!Number.isFinite(m[key])||m[key]<0))throw Error('Invalid resource observation');
        meta.resources.observedStateBytes=m.stateBytes??meta.resources.observedStateBytes;meta.resources.durableBytes=m.durableBytes??meta.resources.durableBytes;
        meta.resources.computeMs+=m.computeMs||0;meta.resources.measuredAt=command.wallTime??null;
        meta.resources.cadenceScale=Math.max(1,(m.computeMs||0)/meta.resources.policy.workBudgetMs,
          meta.resources.observedStateBytes/(meta.resources.policy.stateBudgetBytes*.7));
        // Concurrent capacity follows measured headroom; existing cells and
        // programmes remain intact when the instrument is under pressure.
        const count=ports.ecology().ids().length;
        if(meta.resources.observedStateBytes<meta.resources.policy.stateBudgetBytes*.6)ports.ecology().configureResources({capacity:Math.max(meta.resources.policy.initialCellCapacity,count*2)});
        result=clone(meta.resources);break;
      }
      case 'interrupt':result={wallTime:command.wallTime??null,elapsedWallMs:command.elapsedWallMs??null,
        simulatedDevelopmentDuringInterruption:0};meta.memory.push({kind:'interruption',...result});break;
      default:throw Error('Unsupported developmental command');
    }
    const after=kernel.digest(view()),entry={sequence:events.length+1,previous:events.length?kernel.digest(events.at(-1)):kernel.digest(ancestor),
      command,before,after,result:kernel.digest(result)};
    events.push(entry);return clone(result);
  }
  function hydrate(saved){
    if(saved.schema!==DEVELOPMENT_SCHEMA||!digestEqual(kernel,saved.activation,activation))throw Error('Incompatible developmental state codec');
    ports.write(clone(saved.state.core));ports.replaceEcology(restoreDevelopmentalEcology(saved.state.ecology,{kernel}));
    meta=clone(saved.state.development);events=clone(saved.events);ancestor=clone(saved.ancestor);
  }
  function summary(){const c=ports.read();return {schema:DEVELOPMENT_SCHEMA,organs:clone(meta.organs),withness:{center:'withness',exchanges:meta.withness.exchanges.length},
    quantum:clone(meta.quantum),neural:{units:c.state.length,links:c.links.length,nodes:meta.nodes.map((n,i)=>({id:n.id,clock:n.clock,activation:c.state[i],fast:n.fast,slow:n.slow}))},
    cellular:{cells:ports.ecology().ids().map(id=>({...ports.ecology().cell(id),developmentalClock:ports.ecology().cellClock(id),programme:ports.ecology().selectedProgramme(id)})),structures:clone(meta.cellularStructures||[])},resources:clone(meta.resources),
    held:c.paused,pending:clone(c.pending),nextQasm:ports.qasm(),events:events.length};}
  return Object.freeze({perform,snapshot,summary,hydrate,kernel,activation:clone(activation)});
}
