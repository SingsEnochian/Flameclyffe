import {createCellEcology} from './wtl-cell-ecology.js';
import {recordWayglassRouteObservation} from './living-observer-model.js';

export function createEightfoldLoom({seed=7,width=3,observe=recordWayglassRouteObservation}={}){
 if(!Number.isInteger(width)||width<2||width>10)throw Error('This runtime supports 2–10 qubits; extend the dense representation for larger registers');
 const n=2**width, ecology=createCellEcology({seed});
 for(let i=0;i<4;i++)ecology.plant('loom-'+i,'explorer',i*.5,0);
 let state=Array(n).fill(0), links=Array.from({length:n},(_,i)=>({from:i,to:(i+1)%n,weight:.4}));
 let angles=Array(width).fill(Math.PI/2), phases=Array(width).fill(0), history=[], pending=null;
 const jobs=new Set();
 function qasm(){
  return ['OPENQASM 3.0;','include "stdgates.inc";','qubit['+width+'] q;','bit['+width+'] c;',
  ...angles.flatMap((a,i)=>['ry('+a.toFixed(12)+') q['+i+'];','rz('+phases[i].toFixed(12)+') q['+i+'];']),
  ...angles.slice(1).map((_,i)=>'cx q['+i+'], q['+(i+1)+'];'),
  ...angles.map((_,i)=>'h q['+i+'];'),'c = measure q;'].join('\n')+'\n';
 }
 function prepare(){if(!pending)pending={cycle:history.length+1,qasm:qasm()};return structuredClone(pending);}
 function accept({cycle,jobId,backend,counts,source,orderedShots}){
  if(!pending||cycle!==pending.cycle||typeof jobId!=='string'||!jobId||jobs.has(jobId)||!backend||!source)throw Error('Unmatched measurement receipt');
  const entries=Object.entries(counts||{}), total=entries.reduce((s,[,v])=>s+v,0);
  if(!Number.isSafeInteger(total)||total<=0||entries.some(([k,v])=>k.length!==width||!/^[01]+$/.test(k)||!Number.isSafeInteger(v)||v<0))throw Error('Invalid counts');
  if(orderedShots!==undefined){if(!Array.isArray(orderedShots)||orderedShots.length!==total)throw Error('Invalid ordered shots');const tally={};for(const k of orderedShots)tally[k]=(tally[k]||0)+1;if(Object.keys(tally).some(k=>tally[k]!==counts[k]))throw Error('Shot mismatch');}
  const input=Array(n).fill(0);for(const [k,v] of entries)input[parseInt(k,2)]=v/total;
  const prior=state.slice(), incoming=Array(n).fill(0);
  for(const e of links)incoming[e.to]+=prior[e.from]*e.weight;
  state=prior.map((x,i)=>Math.tanh(.45*x+incoming[i]+input[i]));
  links=links.map(e=>({...e,weight:Math.max(-1,Math.min(1,e.weight+.04*prior[e.from]*state[e.to]-.002*e.weight))}));
  const strongest=state.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v||a.i-b.i);
  const a=strongest[0].i,b=strongest[1].i;
  if(!links.some(e=>e.from===a&&e.to===b)&&state[a]*state[b]>.01)links.push({from:a,to:b,weight:.1});
  const activity=ecology.step(), cellular=ecology.snapshot();
  const marginals=angles.map((_,i)=>input.reduce((s,v,k)=>s+((k>>i)&1)*v,0));
  const correlations=angles.map((_,i)=>input.reduce((s,v,k)=>s+(((k>>i)^(k>>((i+1)%width)))&1?-v:v),0));
  angles=angles.map((_,i)=>Math.PI*(.6*marginals[i]+.4*Math.abs(state[(1<<i)%n])));
  phases=phases.map((_,i)=>Math.PI*correlations[i]);
  const receipt={schema:'wayglass.eightfold-loom/v1',quantum:{...pending,jobId,backend,source,counts,orderedShots,marginals,correlations},neural:{state:[...state],links:structuredClone(links)},cellular:{activity,snapshot:cellular},memory:{previousCycle:history.length},reflection:{delta:state.map((v,i)=>v-prior[i])},expression:{channels:state.map((v,i)=>({channel:i,value:v}))},becoming:{angles:[...angles],phases:[...phases],nextQasm:qasm()},witness:{shots:total,source},withness:{cycle,exchange:['quantum:neural','neural:quantum','ecology:observed']}};
  history.push(structuredClone(receipt));jobs.add(jobId);pending=null;
  observe({status:'completed',routeId:'eightfold-loom',provider:backend,model:source,receipt:{epistemic_register:'measurement-receipt-and-local-computation'}});
  return structuredClone(receipt);
 }
 async function run(transport){const request=prepare();const result=await transport(request);return accept({...result,cycle:request.cycle});}
 return Object.freeze({prepare,accept,run,snapshot:()=>structuredClone({seed,width,history,pending})});
}
// Deterministic reconstruction from original measurement receipts.
export function restoreEightfoldLoom(snapshot,{observe=()=>{}}={}){
 const loom=createEightfoldLoom({seed:snapshot.seed,width:snapshot.width,observe});
 for(const r of snapshot.history){const p=loom.prepare();if(p.qasm!==r.quantum.qasm)throw Error('Circuit replay mismatch');loom.accept(r.quantum);}
 if(snapshot.pending){const p=loom.prepare();if(p.qasm!==snapshot.pending.qasm)throw Error('Pending circuit mismatch');}
 return loom;
}
