// Threefold Loom: native Wayglass research adapter.
import {createCellEcology} from './wtl-cell-ecology.js';
import {recordWayglassRouteObservation} from './living-observer-model.js';

export function circuit(theta=Math.PI/2) {
 if(!Number.isFinite(theta)||theta<0||theta>Math.PI) throw Error('Invalid angle');
 return ['OPENQASM 3.0;','include "stdgates.inc";','qubit[3] q;','bit[3] c;',
 'ry('+theta.toFixed(12)+') q[0];','h q[1];','cx q[0], q[2];','cx q[1], q[2];','c = measure q;'].join('\n')+'\n';
}
export function createThreefoldLoom({seed=7,observe=recordWayglassRouteObservation}={}) {
 const ecology=createCellEcology({seed});
 for(let i=0;i<4;i++) ecology.plant('loom-'+i,'explorer',i*.5,0);
 let state=Array(8).fill(0), weights=Array(8).fill(.4), cycle=0, theta=Math.PI/2;
 const receipts=[], jobs=new Set();
 function advance({counts,jobId,backend,source='imported'}={}) {
  if(typeof jobId!=='string'||!jobId||jobs.has(jobId))throw Error('Unique job ID required');
  if(!['imported','local-control'].includes(source)||typeof backend!=='string'||!backend)throw Error('Source and backend required');
  const entries=Object.entries(counts||{});
  if(!entries.length||entries.some(([k,v])=>! /^[01]{3}$/.test(k)||!Number.isSafeInteger(v)||v<0))throw Error('Expected three-bit counts');
  const total=entries.reduce((s,[,v])=>s+v,0);
  if(!Number.isSafeInteger(total)||total<1)throw Error('Invalid shot total');
  const input=Array(8).fill(0);for(const [k,v] of entries)input[parseInt(k,2)]=v/total;
  const old=state;
  state=old.map((x,i)=>Math.tanh(.5*x+weights[i]*old[(i+7)%8]+input[i]));
  weights=weights.map((w,i)=>Math.min(.95,Math.max(.05,w+.03*old[(i+7)%8]*state[i]-.001*w)));
  const steps=1+Math.floor(7*state.reduce((a,b)=>a+b,0)/8);
  const activity=[];for(let i=0;i<steps;i++)activity.push(ecology.step());
  const signalRate=activity.reduce((s,a)=>s+(a.signals||0),0)/Math.max(1,steps*24);
  const nextTheta=Math.PI*Math.min(1,Math.max(0,.7*state.reduce((a,b)=>a+b,0)/8+.3*signalRate));
  const receipt={schema:'wayglass.threefold-loom/v1',cycle:++cycle,jobId,backend,source,counts:{...counts},shots:total,priorTheta:theta,state:[...state],weights:[...weights],activity,nextTheta,nextQasm:circuit(nextTheta)};
  theta=nextTheta;jobs.add(jobId);receipts.push(receipt);
  observe({status:'completed',routeId:'threefold-loom',provider:backend,model:source,receipt:{epistemic_register:'imported-measurement-and-local-computation'}});
  return structuredClone(receipt);
 }
 return Object.freeze({advance,nextCircuit:()=>circuit(theta),snapshot:()=>structuredClone({seed,cycle,theta,state,weights,receipts,ecology:ecology.snapshot()})});
}
