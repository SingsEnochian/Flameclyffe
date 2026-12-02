import test from 'node:test';
import assert from 'node:assert/strict';
import {createEightfoldLoom,restoreEightfoldLoom} from './eightfold-loom.mjs';
test('external encounter retains provenance and deterministic recovery',async()=>{
 const loom=createEightfoldLoom({width:9,observe:()=>{}});
 const archiveSha256='a'.repeat(64),jobId='external-test';
 const qasm='OPENQASM 3.0;\nqubit[9] q;\nbit[9] c;\nc = measure q;\n';
 const p=loom.prepareExternal({qasm,archiveSha256,jobId});
 const m={cycle:p.cycle,jobId,backend:'fixture',source:'imported',counts:{'000000000':1,'100111111':1},orderedShots:['100111111','000000000'],transport:{archiveSha256}};
 await assert.rejects(loom.run(()=>{throw Error('must not submit')}),/replay only/);
 assert.throws(()=>loom.accept({...m,transport:{archiveSha256:'b'.repeat(64)}}),/provenance/);
 const r=loom.accept(m);
 assert.equal(r.quantum.qasm,qasm);
 assert.equal(r.quantum.marginals.length,9);
 assert.deepEqual(r.quantum.orderedShots,m.orderedShots);
 assert.deepEqual(restoreEightfoldLoom(loom.snapshot()).snapshot(),loom.snapshot());
 assert.throws(()=>loom.prepareExternal({qasm,archiveSha256,jobId}),/Invalid external/);
});
