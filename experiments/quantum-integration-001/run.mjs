// Host-only adapter. Principal must be supplied by an authorised Wayglass host.
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {phaseSweep} from './chronos.mjs';
const require = createRequire(import.meta.url);
const wtl = require('../../lib/wyrdrune/wyrdrune.cjs');
const {digest} = require('../../lib/wyrdrune/canonical.cjs');

export async function runExperiment({principal, signal, source} = {}) {
  if (!principal?.authorized || typeof principal.id !== 'string' || !principal.id) throw new Error('Verified host principal required');
  if (signal?.aborted) throw new Error('Feather: execution stopped');
  source ??= await readFile(new URL('./phase-sweep.wtl',import.meta.url),'utf8');
  const ir=wtl.compile(source);
  let generated=null, calls=0;
  const execution=await wtl.execute(ir,{principal,signal,maxOperations:2000,bridges:{chronos:{phaseSweep:({arguments:args,signal})=>{
    if(signal?.aborted) throw new Error('Feather: execution stopped');
    if(args.length!==1) throw new TypeError('Exactly one experiment specification required');
    if(++calls!==1) throw new Error('Only one experiment invocation is permitted');
    generated=phaseSweep(args[0]);
    return generated;
  }}}});
  if(execution.status!=='committed'||execution.output.length!==1)throw new Error('No committed experiment observation: '+(execution.verdict?.reason??execution.status));
  const observation=execution.output[0];
  if(calls!==1 || generated===null || digest(observation)!==digest(generated)) throw new Error('Observation does not match executed experiment');
  if(observation?.kind!=='deep.quantum-observation/v1'||observation.evidence!=='exact-simulation'||observation.hardware!==false)throw new Error('Invalid observation');
  const body={kind:'wayglass.quantum-receipt/v1',sourceHash:ir.sourceHash,irDigest:digest(ir),observation,execution};
  return {...body,receiptDigest:digest(body)};
}
