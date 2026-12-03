import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import kernelModule from '../../lib/wayglass-loom-kernel.cjs';
import lawsmith from '../../lib/wayglass-loom-lawsmith.cjs';
import {createEightfoldLoom,restoreDevelopingEightfoldLoom} from '../../apps/wayglass/src/eightfold-loom.mjs';

test('cell-authored operator passes canonical federation verification and attributable constitutional adoption',async()=>{
 const kernel=await kernelModule.createLoomKernel(),verifierKernel=await kernelModule.createLoomKernel();
 const keys=generateKeyPairSync('ed25519'),seat={seatId:'wayglass:loom:local-computational-delegate',keyId:'fixture',publicKeyPem:keys.publicKey.export({type:'spki',format:'pem'})};
 const loom=createEightfoldLoom({observe:()=>{}});loom.activateDevelopment({constitutionalSeat:seat},{kernel});
 const source=kernel.sources.cell.replace('x * 0.7;','x * 1.2;').replace('role: proposed_role','role: "temporal-weaver"')
  .replace('wants_division: may_divide','wants_division: may_divide, structure: {kind: "synapse", from: 0, to: 2, weight: 0.22}, programme_gain: 0.91');
 const certificate=await lawsmith.reviewLoomProgramme({kernel,verifierKernel,cell:'loom-0',source,parentSource:kernel.sources.cell,seat,privateKey:keys.privateKey,
  clock:()=>new Date('2026-12-02T22:00:00Z')});
 const before=loom.snapshot();
 await assert.rejects(loom.developmentCommand({kind:'law-adopt',cell:'loom-0',certificate:{...certificate,parents:['forged']},wallTime:'2026-12-02T22:01:00Z'}),/signed/);
 assert.deepEqual(loom.snapshot(),before);
 const programme=await loom.developmentCommand({kind:'law-adopt',cell:'loom-0',certificate,wallTime:'2026-12-02T22:01:00Z'});
 assert.equal(programme.source,source);assert.equal(certificate.executionEvidence.length,2);
 assert.ok(certificate.federationEvents.some(e=>e.kind==='candidate.promoted'&&e.mobiusCheckpoint));
 await loom.developmentCommand({kind:'advance',organ:'cellular'});
 assert.equal(loom.developmentSummary().cellular.cells.find(c=>c.id==='loom-0').role,'temporal-weaver');
 assert.ok(loom.snapshot().state.core.links.some(edge=>edge.from===0&&edge.to===2&&edge.source.cell==='loom-0'));
 const choice=loom.snapshot().state.ecology.development.choices['loom-0'];
 assert.notEqual(choice.active,programme.id);
 assert.ok(loom.snapshot().state.ecology.development.programmes[choice.active].parents.includes(programme.id));
 await assert.rejects(loom.developmentCommand({kind:'law-adopt',cell:'loom-0',certificate,wallTime:'2026-12-02T22:02:00Z'}),/already applied/);
 const saved=loom.snapshot();assert.deepEqual((await restoreDevelopingEightfoldLoom(saved,{kernel})).snapshot(),saved);
});
