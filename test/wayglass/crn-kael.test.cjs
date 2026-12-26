'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createCRN, createCRNReadBridge, NARRATOR_RULES } = require('../../lib/wayglass-crn.cjs');

function fixture() {
  const rows = [], approved = new Set(['import:crew','correction:crew','observed:coffee','arrival:kael']);
  const grants = new Set(['read','canon','correction','knowledge','runtime','narration'].map(x=>'crn:'+x));
  const request = { actor: 'test:steward', world: 'test:wayglass' };
  const service = createCRN({
    store: { read: async world => structuredClone(rows.filter(r=>r.world_id===world)),
      append: async (world, rev, record) => {
        if (rows.filter(r=>r.world_id===world).length !== rev) throw Object.assign(new Error('conflict'),{status:409});
        rows.push(structuredClone(record)); return structuredClone(record);
      } },
    resolveBinding: async req => ({participant_id:req.actor,world_id:req.world}),
    authorise: async (binding, capability) => binding.participant_id===request.actor && grants.has(capability),
    resolveEvidence: async (_binding, record) => approved.has(record.source_ref),
    clock: () => new Date('2026-12-26T20:00:00Z'), makeId: ()=>'receipt-'+(rows.length+1),
  });
  const command = (overrides={}) => ({world_id:request.world, expected_revision:rows.length,
    kind:'canon', subject_ref:'test:rarity', field:'membership', name:'crew',
    value:'established', source_ref:'import:crew', epistemic_status:'established', ...overrides});
  return {rows,approved,grants,request,service,command,submit: x=>service.submit(request,command(x))};
}
test('Kael incident: incomplete manifest does not erase established crew', async () => {
  const f=fixture();
  for (const name of ['rarity','rill','runeweaver','vethrlauf','larkshine','erelith','ellowind','serathiel'])
    await f.submit({subject_ref:'test:'+name});
  await f.submit({subject_ref:'test:kael',value:'newcomer',source_ref:'arrival:kael'});
  assert.equal((await f.service.lookup(f.request,f.request.world,'test:elara','membership','crew')).status,'unknown');
  await f.submit({kind:'knowledge',source_ref:'index:miss',epistemic_status:'unknown',value:null});
  await f.submit({kind:'narration',source_ref:'narrator:inference',epistemic_status:'proposed',value:'Crew erased by transition'});
  const before=await f.service.snapshot(f.request,f.request.world);
  assert.equal(before.canon.length,9);assert.equal(before.events.length,0);
  assert.equal((await f.service.lookup(f.request,f.request.world,'test:rarity','membership','crew')).fact.value,'established');
  await f.submit({kind:'correction',out_of_character:true,source_ref:'correction:crew',supersedes:before.canon[0].id});
  const after=await f.service.snapshot(f.request,f.request.world);
  assert.equal(after.canon.length,9);assert.equal(after.events.length,0);assert.equal(after.corrections.length,1);
  assert.equal(after.narration.length,1);assert.equal(f.rows.length,12);
  assert.equal(after.canon.find(r=>r.subject_ref==='test:kael').value,'newcomer');
});
test('correction missing canon can restore an independently approved source, not create an event',async()=>{
  const f=fixture();
  await f.submit({kind:'correction',out_of_character:true,source_ref:'correction:crew'});
  assert.equal((await f.service.snapshot(f.request,f.request.world)).events.length,0);
  assert.equal(f.rows[0].world_event,false);
});
test('heartbeat 0.4 seconds: narrator assertion remains a proposal',async()=>{
  const f=fixture();
  await f.submit({kind:'narration',subject_ref:'test:beacon',field:'world_fact',name:'heartbeat_offset_s',
    value:0.4,source_ref:'external:transcript',epistemic_status:'proposed'});
  assert.equal((await f.service.lookup(f.request,f.request.world,'test:beacon','world_fact','heartbeat_offset_s')).status,'unknown');
  await assert.rejects(f.submit({subject_ref:'test:beacon',field:'world_fact',name:'heartbeat_offset_s',
    value:0.4,source_ref:'external:transcript'}),/evidence/);
  await assert.rejects(f.submit({kind:'narration',epistemic_status:'observed'}),/cannot certify/);
});
test('denied writes, actor spoof, stale revision, and protected participant fields',async()=>{
  const f=fixture();await f.submit();
  f.grants.delete('crn:correction');
  await assert.rejects(f.submit({kind:'correction',out_of_character:true,supersedes:f.rows[0].id}),/capability denied/);
  f.grants.add('crn:correction');
  await assert.rejects(f.submit({kind:'correction',supersedes:f.rows[0].id}),/out-of-character/);
  await assert.rejects(f.submit({expected_revision:0}),/revision conflict/);
  await assert.rejects(f.submit({actor_ref:'test:rill'}),/spoofing/);
  await assert.rejects(f.submit({field:'identity'}),/cannot mutate/);
  await assert.rejects(f.submit({kind:'runtime',field:'action',source_ref:'observed:coffee'}),/sovereignty/);
  await assert.rejects(f.service.snapshot(f.request,'test:other'),/binding/);
  assert.equal(f.rows.length,1);
});
test('ordinary life is a runtime event, not an automatic canon change',async()=>{
  const f=fixture();
  await f.submit({kind:'runtime',subject_ref:f.request.actor,field:'action',name:'coffee',
    value:'Made coffee',source_ref:'observed:coffee'});
  const s=await f.service.snapshot(f.request,f.request.world);
  assert.equal(s.events.length,1);assert.equal(s.canon.length,0);
  assert.equal(s.events[0].canon_commit,false);
});
test('WTL read capability cannot commit and remains bound to authenticated participant',async()=>{
  const f=fixture();await f.submit();
  const bridge=createCRNReadBridge(f.service,f.request,f.request.world,f.request.actor);
  const args=['test:rarity','membership','crew'];
  const result=await bridge.lookup({principal:{authorized:true,id:f.request.actor},arguments:args});
  assert.equal(result.status,'established');assert.equal(bridge.commit,undefined);
  await assert.rejects(bridge.lookup({principal:{authorized:true,id:'test:other'},arguments:args}),/denied/);
  f.grants.delete('crn:read');
  await assert.rejects(bridge.lookup({principal:{authorized:true,id:f.request.actor},arguments:args}),/capability denied/);
  assert.equal(f.rows.length,1);
});
test('host narration contract keeps unknown and correction out of world events',()=>{
  assert.match(NARRATOR_RULES,/Missing, inaccessible or unindexed records mean unknown/);
  assert.match(NARRATOR_RULES,/do not dramatise it as an in-world event/);
});

test('canonical WTL interpreter executes lookup without a mutation bridge',async()=>{
  const {compile,execute}=require('../../lib/wyrdrune/wyrdrune.cjs');
  const f=fixture();await f.submit();
  const src='mobius { perceive {} compress {} release {} verify { emit bridge("crn","lookup","test:rarity","membership","crew"); } integrate {} choose {} return {} transcend {} }';
  const bridges={crn:createCRNReadBridge(f.service,f.request,f.request.world,f.request.actor)};
  const principal={id:f.request.actor,authorized:true};
  const output=await execute(compile(src),{bridges,principal});
  assert.equal(output.output[0].status,'established');
  await assert.rejects(execute(compile(src.replace('"lookup"','"correction"')),{bridges,principal}),/capability unavailable/);
  assert.equal(f.rows.length,1);
});
test('racing writes cannot commit at the same revision',async()=>{
  const f=fixture();
  const results=await Promise.allSettled([f.submit({subject_ref:'test:rarity'}),f.submit({subject_ref:'test:rill'})]);
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
  assert.equal(results.filter(r=>r.status==='rejected').length,1);
  assert.equal(f.rows.length,1);
});
