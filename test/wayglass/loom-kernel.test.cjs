'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createLoomKernel}=require('../../lib/wayglass-loom-kernel.cjs');
test('native Loom operators execute canonical Eightfold WTL with separate temporal memory',async()=>{
 const kernel=await createLoomKernel();
 const result=await kernel.run('neural',{channel:'neuron:a',incoming:.6,endogenous:.1,cellular:.2,homeostasis:0,
   fast:0,slow:0,fast_rate:.5,slow_rate:.05,activation:0,leak:.3,memory_gain:.2,target_activity:.15,regulation_rate:.01});
 assert.equal(result.execution.receipts.length,8);
 assert.equal(result.execution.withness.center,'withness');
 assert.ok(result.value.fast>result.value.slow);
 assert.ok(result.value.activation>0);assert.equal(result.execution.status,'committed');
 assert.ok(result.execution.checkpoints.length);
});
test('cell-originated native programmes retain source lineage and can produce alternatives',async()=>{
 const kernel=await createLoomKernel();
 const a=kernel.author({cellId:'cell:a',gain:.2});
 const b=kernel.author({cellId:'cell:b',gain:1.4,parents:[a.id]});
 assert.notEqual(a.id,kernel.author({cellId:'cell:another',gain:.2}).id);
 const seeds={channel:'cell:b',input:.5,neural:.1,remembered:0,energy:80,rest_threshold:10,
   signal_threshold:.2,proposed_role:'an-open-specialisation',inherited_programme:a.id};
 const first=await kernel.execute(a.source,seeds),second=await kernel.execute(b.source,seeds);
 assert.notEqual(first.output[0].response,second.output[0].response);
 assert.deepEqual(b.parents,[a.id]);assert.notEqual(a.sourceHash,b.sourceHash);
 assert.equal(second.output[0].role,'an-open-specialisation');
 const subtle=kernel.author({cellId:'cell:subtle',gain:1e-7,parents:[b.id]});
 const subtleRun=await kernel.execute(subtle.source,seeds);
 assert.ok(subtleRun.output[0].response>0&&subtleRun.output[0].response<1e-6);
 await assert.rejects(kernel.execute(a.source,{...seeds,energy:-1}),/invalid energy/);
});
test('canonical programme execution cannot acquire host capabilities',async()=>{
 const kernel=await createLoomKernel();
 await assert.rejects(kernel.execute('mobius scoped { perceive { let x = bridge("filesystem", "write"); } compress {} release {} verify {} integrate {} choose {} return {} transcend {} }',{}),/authorization|Bridge/);
 assert.throws(()=>kernel.author({cellId:'cell:a',gain:Infinity}),/finite/);
});
