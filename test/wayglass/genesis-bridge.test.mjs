import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runGenesisExperiment} from '../../lib/wayglass-genesis-bridge.mjs';
test('Genesis derives isolated experiment from native checkpoint',async()=>{
 const checkpoint={schema:'wayglass.loom-development-checkpoint/v1',stateDigest:'state-1',integrity:'receipt-1'};
 const runtime={checkpoint:async()=>checkpoint};
 const result=await runGenesisExperiment(runtime,{steps:3});
 assert.equal(result.world.value,3);
 assert.equal(result.world.epoch,1);
 assert.equal(result.world.parent.receipt,'receipt-1');
 assert.equal(result.child.parent.id,result.world.id);
 assert.equal(result.ownerStateReplaced,false);
 assert.equal(result.hardwareSubmitted,false);
 assert.deepEqual(checkpoint,{schema:'wayglass.loom-development-checkpoint/v1',stateDigest:'state-1',integrity:'receipt-1'});
 await assert.rejects(runGenesisExperiment(runtime,{steps:0}),/batch/);
});
