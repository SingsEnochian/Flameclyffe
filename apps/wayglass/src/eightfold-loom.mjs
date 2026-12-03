import {createCellEcology} from './wtl-cell-ecology.js';
import {mobiusRibbon} from './wtl-mobius-geometry.js';
import {recordWayglassRouteObservation} from './living-observer-model.js';
import {createEightfoldDevelopment,DEVELOPMENT_SCHEMA} from './eightfold-development.mjs';

const clone=v=>JSON.parse(JSON.stringify(v));
// Neither untrusted snapshots nor HTTP clients can invoke trusted hydration.
const hydrateDevelopment=Symbol('trusted-live-development-copy');
const performDevelopment=Symbol('candidate-development-transition');
export const LOOM_SCHEMA='wayglass.eightfold-loom/v2';
export function createEightfoldLoom({seed=7,width=3,config={},observe=recordWayglassRouteObservation}={}) {
  config=clone({version:1,maxStates:1024,cellOptions:{},...config});
  if(config.version!==1||!Number.isSafeInteger(config.maxStates)||config.maxStates<4||
    !Number.isSafeInteger(width)||width<2||width>30||2**width>config.maxStates)throw Error('Dense state resource budget exceeded; configure maxStates or another representation');
  const n=2**width;
  let ecology=createCellEcology({seed,...config.cellOptions}),development=null,transition=Promise.resolve();
  for(let i=0;i<4;i++)ecology.plant('loom-'+i,'explorer',i*.5,0);
  let state=Array(n).fill(0),links=Array.from({length:n},(_,i)=>({from:i,to:(i+1)%n,weight:.4}));
  let angles=Array(width).fill(Math.PI/2),phases=Array(width).fill(0),history=[],pending=null,paused=false;
  const jobs=new Set();
  function qasm() {
    return ['OPENQASM 3.0;','include "stdgates.inc";','qubit['+width+'] q;','bit['+width+'] c;',
      ...angles.flatMap((a,i)=>['ry('+a.toFixed(12)+') q['+i+'];','rz('+phases[i].toFixed(12)+') q['+i+'];']),
      ...angles.slice(1).map((_,i)=>'cx q['+i+'], q['+(i+1)+'];'),
      ...angles.map((_,i)=>'h q['+i+'];'),'c = measure q;'].join('\n')+'\n';
  }
  function prepare() {
    if(development)throw Error('Use the asynchronous developmental encounter API');
    if(paused)throw Error('Feather: loom paused');
    if(!pending)pending={cycle:history.length+1,qasm:qasm()};
    return clone(pending);
  }
  // External circuits retain their own provenance, never a generated intent.
  function prepareExternal({qasm:externalQasm,archiveSha256,jobId}={}) {
    if(development)throw Error('Use attributable developmental substrate adapters');
    if(paused)throw Error('Feather: loom paused');
    if(pending||jobs.has(jobId)||typeof jobId!=='string'||!jobId||
      typeof externalQasm!=='string'||!externalQasm.trim()||
      !/^[a-f0-9]{64}$/.test(archiveSha256||''))throw Error('Invalid external encounter');
    pending={cycle:history.length+1,qasm:externalQasm,external:{archiveSha256,jobId}};
    return clone(pending);
  }
  function accept(measurement) {
    if(development)throw Error('Use the asynchronous developmental encounter API');
    if(paused)throw Error('Feather: loom paused');
    const {cycle,jobId,backend,counts,source,orderedShots}=clone(measurement);
    if(!pending||cycle!==pending.cycle||typeof jobId!=='string'||!jobId||jobs.has(jobId)||
      typeof backend!=='string'||!backend||!['ibm-runtime','imported','local-control'].includes(source))throw Error('Unmatched measurement receipt');
    if(pending.external&&(source!=='imported'||jobId!==pending.external.jobId||!orderedShots||
      measurement.transport?.archiveSha256!==pending.external.archiveSha256))throw Error('External provenance mismatch');
    const entries=Object.entries(counts||{}),total=entries.reduce((s,[,v])=>s+v,0);
    if(!Number.isSafeInteger(total)||total<=0||entries.some(([k,v])=>k.length!==width||!/^[01]+$/.test(k)||!Number.isSafeInteger(v)||v<0))throw Error('Invalid counts');
    if(orderedShots!==undefined) {
      if(!Array.isArray(orderedShots)||orderedShots.length!==total)throw Error('Invalid ordered shots');
      const tally={};
      for(const k of orderedShots){if(typeof k!=='string'||k.length!==width||!/^[01]+$/.test(k))throw Error('Invalid ordered shots');tally[k]=(tally[k]||0)+1;}
      if(entries.some(([k,v])=>(tally[k]||0)!==v)||Object.keys(tally).some(k=>tally[k]!==counts[k]))throw Error('Shot mismatch');
    }
    if(source==='ibm-runtime'&&!orderedShots)throw Error('IBM ordered observations required');
    const before={state:[...state],links:clone(links),angles:[...angles],phases:[...phases],cellular:clone(ecology.snapshot())};
    const input=Array(n).fill(0);for(const [k,v] of entries)input[parseInt(k,2)]=v/total;
    const incoming=Array(n).fill(0);for(const e of links)incoming[e.to]+=state[e.from]*e.weight;
    const nextState=state.map((x,i)=>Math.tanh(.45*x+incoming[i]+input[i]));
    const nextLinks=links.map(e=>({...e,weight:Math.max(-1,Math.min(1,e.weight+.04*state[e.from]*nextState[e.to]-.002*e.weight))}));
    const strongest=nextState.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v||a.i-b.i);
    const a=strongest[0].i,b=strongest[1].i;
    if(!nextLinks.some(e=>e.from===a&&e.to===b)&&nextState[a]*nextState[b]>.01)nextLinks.push({from:a,to:b,weight:.1});
    const marginals=angles.map((_,i)=>input.reduce((s,v,k)=>s+((k>>i)&1)*v,0));
    const correlations=angles.map((_,i)=>input.reduce((s,v,k)=>s+(((k>>i)^(k>>((i+1)%width)))&1?-v:v),0));
    const offered=before.cellular.cells.map((c,i)=>({id:c.id,channel:i%width,value:marginals[i%width],neural:nextState[i%n],cycle,jobId,source}));
    ecology.exchange(offered);
    const activity=ecology.step(),cellular=clone(ecology.snapshot());
    const exchange=offered.map(x=>{
      const c=cellular.cells.find(c=>c.id===x.id);
      const cell=c||before.cellular.cells.find(c=>c.id===x.id);
      const geometry={phase:cell.twist*2*Math.PI,radius:1,width:.35};
      return {...x,response:.8*cell.twist+.2*cell.energy/100,retired:!c,
        mobius:{...geometry,closed_with_reversed_edge:mobiusRibbon({...geometry,segments:8,across:2}).closed_with_reversed_edge}};
    });
    state=nextState;links=nextLinks;
    angles=angles.map((_,i)=>{
      const peers=exchange.filter(x=>x.channel===i),feedback=peers.length?peers.reduce((s,x)=>s+x.response,0)/peers.length:0;
      return Math.PI*(.5*marginals[i]+.3*Math.abs(state[(2**i)%n])+.2*feedback);
    });
    phases=phases.map((_,i)=>Math.PI*correlations[i]);
    const receipt={schema:LOOM_SCHEMA,quantum:{...pending,jobId,backend,source,counts,...(orderedShots?{orderedShots}:{}),
      ...(measurement.transport?{transport:clone(measurement.transport)}:{}),marginals,correlations},
      neural:{state:[...state],links:clone(links)},cellular:{activity:clone(activity),snapshot:cellular,exchange},
      memory:{previousCycle:history.length,before},reflection:{delta:state.map((v,i)=>v-before.state[i])},
      expression:{channels:state.map((v,i)=>({channel:i,value:v}))},becoming:{angles:[...angles],phases:[...phases],nextQasm:qasm()},
      witness:{shots:total,source,ordered:!!orderedShots},withness:{cycle,exchange:['quantum:neural','neural:cellular','quantum:cellular','cellular:quantum','neural:quantum']}};
    history.push(clone(receipt));jobs.add(jobId);pending=null;
    // Observer failure cannot undo acceptance or cause a second encounter.
    try{observe({status:'completed',routeId:'eightfold-loom',provider:backend,model:source,receipt:{epistemic_register:source==='ibm-runtime'?'hardware-measurement-and-local-computation':source+'-and-local-computation'}});}catch{}
    return clone(receipt);
  }
  const snapshot=()=>development?development.snapshot():clone({schema:LOOM_SCHEMA,seed,width,config,history,pending,paused});
  function activateDevelopment(configuration={}, {kernel}={}){
    if(development)throw Error('Development is already active');
    if(pending)throw Error('Resolve the ancestral pending encounter before changing its developmental law');
    const ancestor=snapshot();
    const ports={read:()=>({state,links,angles,phases,history,pending,paused,width,jobs:[...jobs]}),
      write:patch=>{
        if(Object.hasOwn(patch,'state'))state=patch.state;
        if(Object.hasOwn(patch,'links'))links=patch.links;
        if(Object.hasOwn(patch,'angles'))angles=patch.angles;
        if(Object.hasOwn(patch,'phases'))phases=patch.phases;
        if(Object.hasOwn(patch,'history'))history=patch.history;
        if(Object.hasOwn(patch,'pending'))pending=patch.pending;
        if(Object.hasOwn(patch,'paused'))paused=patch.paused;
        if(Object.hasOwn(patch,'width'))width=patch.width;
        if(Object.hasOwn(patch,'jobs')){jobs.clear();for(const job of patch.jobs)jobs.add(job);}
      },ecology:()=>ecology,replaceEcology:value=>{ecology=value;},qasm};
    development=createEightfoldDevelopment(ports,{configuration,kernel,ancestor});
    return development.summary();
  }
  function forkDevelopment(){
    if(!development)throw Error('Activate native development first');
    const saved=development.snapshot(),fork=restoreEightfoldLoom(saved.ancestor);
    fork.activateDevelopment(saved.activation,{kernel:development.kernel});
    fork[hydrateDevelopment](saved);return fork;
  }
  function developmentCommand(command){
    // A rejected programme, measurement or partial asynchronous transition never
    // changes the live owner. Reads see the last completely committed state.
    const execute=async()=>{
      const candidate=forkDevelopment(),result=await candidate[performDevelopment](command);
      development.hydrate(candidate.snapshot());return result;
    };
    const result=transition.then(execute);transition=result.catch(()=>{});return result;
  }
  return Object.freeze({prepare,prepareExternal,accept,snapshot,activateDevelopment,developmentCommand,forkDevelopment,
    developmentSummary:()=>{if(!development)throw Error('Native development is inactive');return development.summary();},
    [hydrateDevelopment]:saved=>development.hydrate(saved),
    [performDevelopment]:command=>development.perform(command),
    run:async transport=>{if(pending?.external)throw Error('External encounter is replay only');const p=prepare();return accept({...await transport(p),cycle:p.cycle});},
    feather:()=>development?developmentCommand({kind:'hold'}):void(paused=true),
    resume:()=>development?developmentCommand({kind:'resume'}):void(paused=false)});
}

export async function restoreDevelopingEightfoldLoom(saved,{kernel,observe=()=>{}}={}){
  if(saved?.schema!==DEVELOPMENT_SCHEMA||!Array.isArray(saved.events))throw Error('Unsupported developmental snapshot');
  // Cold Return verifies the original lineage and executes every attributable
  // transition. Hydration is reserved for copies of this process's live state.
  const loom=restoreEightfoldLoom(saved.ancestor,{observe});
  loom.activateDevelopment(saved.activation,{kernel});
  for(const event of saved.events)await loom[performDevelopment](event.command);
  if(kernel.digest(loom.snapshot())!==kernel.digest(saved))throw Error('Developmental Return replay mismatch');
  return loom;
}

// Cold journal replay owns an unpublished instance. It needs no transactional
// live fork at every historical step; all native programmes still execute.
export async function replayDevelopingEightfoldJournal({ancestor,activation,records},{kernel,verifyTransition,yieldControl}={}){
  const loom=restoreEightfoldLoom(ancestor);loom.activateDevelopment(activation,{kernel});
  for(const record of records){
    const result=await loom[performDevelopment](record.command);
    await verifyTransition?.({loom,record,result});
    await yieldControl?.();
  }
  return loom;
}

export function restoreEightfoldLoom(snapshot,{observe=()=>{}}={}) {
  if(snapshot?.schema!==LOOM_SCHEMA||!Array.isArray(snapshot.history))throw Error('Unsupported loom snapshot; explicit legacy migration required');
  const loom=createEightfoldLoom({...snapshot,observe});
  for(const r of snapshot.history) {
    const p=r.quantum.external?loom.prepareExternal({qasm:r.quantum.qasm,...r.quantum.external}):loom.prepare();if(p.qasm!==r.quantum.qasm||p.cycle!==r.quantum.cycle)throw Error('Circuit replay mismatch');
    const replay=loom.accept(r.quantum);
    if(JSON.stringify(replay)!==JSON.stringify(r))throw Error('Developmental state replay mismatch');
  }
  if(snapshot.pending){const p=snapshot.pending.external?loom.prepareExternal({qasm:snapshot.pending.qasm,...snapshot.pending.external}):loom.prepare();if(JSON.stringify(p)!==JSON.stringify(snapshot.pending))throw Error('Pending circuit replay mismatch');}
  if(snapshot.paused)loom.feather();
  return loom;
}
