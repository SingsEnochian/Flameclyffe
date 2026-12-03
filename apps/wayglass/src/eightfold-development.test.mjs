import test from 'node:test';
import assert from 'node:assert/strict';
import kernelModule from '../../../lib/wayglass-loom-kernel.cjs';
import {createEightfoldLoom,restoreEightfoldLoom,restoreDevelopingEightfoldLoom} from './eightfold-loom.mjs';

async function fixture(){
 const kernel=await kernelModule.createLoomKernel(),loom=createEightfoldLoom({observe:()=>{}});
 const p=loom.prepare();loom.accept({cycle:p.cycle,jobId:'preserved-hardware',backend:'test-provider',source:'ibm-runtime',counts:{'000':2,'101':1},orderedShots:['000','101','000']});
 const ancestor=loom.snapshot();loom.activateDevelopment({}, {kernel});return {kernel,loom,ancestor};
}
test('independent endogenous WTL clocks develop the ancestral Loom and cold Return verifies the whole state',async()=>{
 const {kernel,loom,ancestor}=await fixture(),initial=loom.snapshot();
 for(let i=0;i<12;i++)await loom.developmentCommand({kind:'advance',organ:'neural',simulatedMs:90,wallTime:'2026-12-02T22:00:00Z'});
 await loom.developmentCommand({kind:'advance',organ:'cellular',simulatedMs:280});
 await loom.developmentCommand({kind:'advance',organ:'becoming',simulatedMs:330});
 const next=loom.snapshot(),summary=loom.developmentSummary();
 assert.equal(summary.organs.neural.ticks,'12');assert.equal(summary.organs.cellular.ticks,'1');
 assert.equal(summary.organs.quantum.ticks,'0');assert.equal(summary.quantum.hardwareEncounters,1);
 assert.notDeepEqual(next.state.core.state,initial.state.core.state);
 assert.notEqual(summary.nextQasm,ancestor.history[0].becoming.nextQasm);
 assert.ok(new Set(summary.neural.nodes.map(n=>n.clock)).size>1);
 assert.deepEqual(next.ancestor,ancestor);assert.deepEqual(restoreEightfoldLoom(ancestor).snapshot(),ancestor);
 assert.deepEqual((await restoreDevelopingEightfoldLoom(next,{kernel})).snapshot(),next);
 const damaged=structuredClone(next);damaged.state.core.state[0]+=.01;
 await assert.rejects(restoreDevelopingEightfoldLoom(damaged,{kernel}),/replay mismatch/);
});
test('preserved ordered replay is attributable and never a second hardware encounter',async()=>{
 const {loom}=await fixture();
 await loom.developmentCommand({kind:'replay',jobId:'preserved-hardware'});
 const saved=loom.snapshot(),summary=loom.developmentSummary();
 assert.equal(summary.quantum.hardwareEncounters,1);assert.equal(summary.quantum.replays,1);
 assert.equal(saved.history.length,1);assert.deepEqual(saved.state.development.neuralEvidence.map(e=>e.bits),['000','101','000']);
 assert.deepEqual(saved.state.development.neuralEvidence.map(e=>e.orderedIndex),[0,1,2]);
 assert.ok(saved.state.ecology.development.observations.every(o=>o.source.kind==='preserved-hardware-replay'));
 await loom.developmentCommand({kind:'advance',organ:'neural'});
 assert.equal(loom.snapshot().state.development.neuralExecutions.at(-1).evidence.orderedIndex,0);
});
test('immutable preparation survives continued development, exact ordered acceptance and a held restart',async()=>{
 const {kernel,loom}=await fixture();
 const prepared=await loom.developmentCommand({kind:'prepare',wallTime:'2026-12-02T22:01:00Z'});
 await loom.developmentCommand({kind:'advance',organ:'neural'});
 assert.deepEqual(loom.snapshot().pending,prepared);
 const m={cycle:prepared.cycle,jobId:'local-1',backend:'local-test-adapter',source:'local-control',counts:{'010':2,'111':1},orderedShots:['010','111','010'],transport:{qasmSha256:prepared.qasmSha256}};
 const before=loom.snapshot();
 await assert.rejects(loom.developmentCommand({kind:'accept',measurement:{...m,source:'ibm-runtime'}}),/not authorised/);
 assert.deepEqual(loom.snapshot(),before);
 await assert.rejects(loom.developmentCommand({kind:'accept',measurement:{...m,orderedShots:['111','111','010']}}),/distribution mismatch/);
 assert.deepEqual(loom.snapshot(),before);
 const receipt=await loom.developmentCommand({kind:'accept',measurement:m});
 assert.ok(receipt.memory.interveningDevelopment>0);assert.deepEqual(receipt.quantum.orderedShots,m.orderedShots);
 assert.equal(loom.developmentSummary().quantum.localEncounters,1);
 await loom.feather();const held=loom.snapshot();
 await assert.rejects(loom.developmentCommand({kind:'advance',organ:'neural'}),/held/);
 assert.deepEqual(loom.snapshot(),held);
 const restored=await restoreDevelopingEightfoldLoom(held,{kernel});assert.equal(restored.developmentSummary().held,true);
 await restored.developmentCommand({kind:'interrupt',elapsedWallMs:86400000,wallTime:'2026-12-03T22:01:00Z'});
 assert.deepEqual(restored.developmentSummary().organs,loom.developmentSummary().organs);
 await restored.resume();await restored.developmentCommand({kind:'prepare'});
 await assert.rejects(restored.developmentCommand({kind:'accept',measurement:{...m,cycle:3}}),/Unmatched/);
});
test('rejected native execution rolls back, concurrent commands serialize and live forks are independent',async()=>{
 const {loom}=await fixture(),before=loom.snapshot();
 await assert.rejects(loom.developmentCommand({kind:'advance',organ:'cellular',simulatedMs:-1}),/duration/);
 assert.deepEqual(loom.snapshot(),before);
 const fork=loom.forkDevelopment();
 await Promise.all([fork.developmentCommand({kind:'advance',organ:'neural'}),fork.developmentCommand({kind:'advance',organ:'neural'})]);
 assert.equal(fork.developmentSummary().organs.neural.ticks,'2');assert.deepEqual(loom.snapshot(),before);
 let called=false;await assert.rejects(loom.run(async()=>{called=true;}),/asynchronous/);assert.equal(called,false);
 await loom.developmentCommand({kind:'instruments',values:{programmeOperations:1},reason:'Deliberately insufficient execution instrument'});
 const insufficient=loom.snapshot();await assert.rejects(loom.developmentCommand({kind:'advance',organ:'cellular'}),/WTL operation budget exceeded/);
 assert.deepEqual(loom.snapshot(),insufficient);
});
test('resource instruments and register representations can change without rewriting ancestral laws or dense neural dimensions',async()=>{
 const {loom,kernel,ancestor}=await fixture();
 await loom.developmentCommand({kind:'instruments',values:{initialCellCapacity:512,cellGrowthThreshold:.4,workBudgetMs:80},reason:'Measured local headroom experiment'});
 const out=await loom.developmentCommand({kind:'register',width:16,reason:'Investigate a larger sparse circuit representation'});
 assert.equal(out.neuralUnits,8);assert.equal(loom.developmentSummary().resources.policy.initialCellCapacity,512);
 assert.ok(loom.developmentSummary().nextQasm.includes('qubit[16] q;'));
 assert.deepEqual(loom.snapshot().ancestor,ancestor);
 const saved=loom.snapshot();assert.deepEqual((await restoreDevelopingEightfoldLoom(saved,{kernel})).snapshot(),saved);
 await loom.developmentCommand({kind:'prepare'});
 await assert.rejects(loom.developmentCommand({kind:'register',width:4}),/immutable/);
});
