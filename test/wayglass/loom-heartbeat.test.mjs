import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import kernelModule from '../../lib/wayglass-loom-kernel.cjs';
import federation from '../../lib/wayglass-constitutional-federation.cjs';
import {createEightfoldLoom,restoreDevelopingEightfoldLoom} from '../../apps/wayglass/src/eightfold-loom.mjs';
import {createQuantumHeartbeat} from '../../lib/wayglass-loom-heartbeat.mjs';
test('unconfigured hardware adapter refuses before preparation, Python or provider work',async()=>{
 let calls=0;const runtime={summary:()=>({pending:null}),command:()=>{calls++;throw Error('must not run');}};
 const heartbeat=createQuantumHeartbeat({runtime});
 await assert.rejects(heartbeat.encounter({adapter:'ibm-runtime',shots:128}),/no provider call/);assert.equal(calls,0);
});
test('synthetic hardware gate fixture requires a separate owner signature, exact budget and one durable admission',async()=>{
 const kernel=await kernelModule.createLoomKernel(),keys=generateKeyPairSync('ed25519');
 const seat={seatId:'external-owner-test-fixture',publicKeyPem:keys.publicKey.export({type:'spki',format:'pem'})};
 const loom=createEightfoldLoom({observe:()=>{}});loom.activateDevelopment({hardwareAuthority:seat},{kernel});
 const pending=await loom.developmentCommand({kind:'prepare'});
 const decision={schema:'wayglass.loom-hardware-permit/v1',seatId:seat.seatId,operation:'quantum.encounter',intentId:pending.intentId,qasmSha256:pending.qasmSha256,
  width:pending.width,backend:'synthetic-gate-fixture-no-provider',shots:2,nonce:'test-owner-permit-0001',expiresAt:'2026-12-03T01:00:00Z'};
 const proof={decision,signature:sign(null,federation.constitutionalDecisionBytes(decision),keys.privateKey).toString('base64')};
 await assert.rejects(loom.developmentCommand({kind:'authorise-hardware',proof:{...proof,decision:{...decision,shots:3}},wallTime:'2026-12-03T00:00:00Z'}),/owner authority/);
 await loom.developmentCommand({kind:'authorise-hardware',proof,wallTime:'2026-12-03T00:00:00Z'});
 const m={cycle:pending.cycle,jobId:'synthetic-job-no-provider',backend:decision.backend,source:'ibm-runtime',counts:{'010':2},orderedShots:['010','010'],transport:{qasmSha256:pending.qasmSha256}};
 await assert.rejects(loom.developmentCommand({kind:'accept',measurement:m}),/not authorised/);
 await loom.developmentCommand({kind:'begin-hardware',wallTime:'2026-12-03T00:01:00Z'});
 await assert.rejects(loom.developmentCommand({kind:'begin-hardware',wallTime:'2026-12-03T00:02:00Z'}),/recovery/);
 await assert.rejects(loom.developmentCommand({kind:'accept',measurement:{...m,counts:{'010':3},orderedShots:['010','010','010']}}),/exact authorised/);
 await loom.developmentCommand({kind:'accept',measurement:m});assert.equal(loom.developmentSummary().quantum.hardwareEncounters,1);
 const saved=loom.snapshot();assert.deepEqual((await restoreDevelopingEightfoldLoom(saved,{kernel})).snapshot(),saved);
});
