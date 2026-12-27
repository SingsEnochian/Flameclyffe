import test from 'node:test';
import assert from 'node:assert/strict';
import {runExperiment} from './run.mjs';
import {phaseSweep} from './chronos.mjs';
import {createRequire} from 'node:module';
const {digest}=createRequire(import.meta.url)('../../lib/wyrdrune/canonical.cjs');
const principal={id:'local-test-fixture',authorized:true}; // test fixture only
test('native WTL -> CHRONOS -> DEEP -> WCE receipt',async()=>{
 const r=await runExperiment({principal});
 assert.equal(r.observation.points.length,5);
 assert.equal(r.observation.evidence,'exact-simulation');
 assert.equal(r.observation.hardware,false);
 assert.deepEqual(r.observation.protectedRegisters,[[0,1]]);
 assert.ok(Math.abs(r.observation.points[2].observables.YZ-Math.sin(.761522))<1e-12);
 assert.equal(r.execution.receipts.length,8);
 const {receiptDigest,...body}=r;
 assert.equal(receiptDigest,digest(body));
 assert.deepEqual(await runExperiment({principal}),r);
});
test('host authorization, Feather, cut rejection',async()=>{
 await assert.rejects(runExperiment(),/principal/);
 const c=new AbortController();c.abort();
 await assert.rejects(runExperiment({principal,signal:c.signal}),/Feather/);
 assert.throws(()=>phaseSweep({kind:'chronos.phase-sweep/v1',qubits:2,angles:[0],cut:true}));
});

test('cannot emit a fabricated simulation without executing CHRONOS',async()=>{
 const source='mobius scoped { perceive {} compress {} release {} verify { require true; } integrate {} choose {} return { emit {kind:"deep.quantum-observation/v1",evidence:"exact-simulation",hardware:false}; } transcend {} }';
 await assert.rejects(runExperiment({principal,source}),/Observation does not match/);
});
