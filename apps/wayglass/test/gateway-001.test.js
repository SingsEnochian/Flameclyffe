import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createEightfoldLoom,restoreEightfoldLoom} from '../src/eightfold-loom.mjs';
import {run,observeLoom} from '../../../experiments/gateway-001/resonance.mjs';

test('GATEWAY-001 differentiates coherence from uniform synchrony',()=>{
  const r=run();
  assert.ok(Object.values(r.checks).every(Boolean));
  assert.equal(r.ensemble.reduce((n,c)=>n+c.n,0),128);
});

test('GATEWAY-001 witnesses actual Loom local-control receipt without mutating lineage',()=>{
  const loom=createEightfoldLoom({observe:()=>{}});
  const p=loom.prepare();
  const receipt=loom.accept({...p,jobId:'gateway-local-control',backend:'local-control',source:'local-control',counts:{'000':64,'111':64},orderedShots:[...Array(64).fill('000'),...Array(64).fill('111')]});
  const before=loom.snapshot(),events=[];
  const linked=observeLoom(receipt,e=>events.push(e));
  assert.equal(linked.loom.jobId,receipt.quantum.jobId);
  assert.equal(linked.loom.source,'local-control');
  assert.equal(events.length,1);
  assert.deepEqual(loom.snapshot(),before);
  assert.deepEqual(restoreEightfoldLoom(before).snapshot(),before);
});
