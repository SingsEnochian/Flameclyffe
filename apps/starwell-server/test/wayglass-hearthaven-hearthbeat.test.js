'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { createHearthbeat, validateDecision, PARTICIPANT, CONTINUITY } = require('../wayglass/hearthaven-hearthbeat');
const identity = { participantId:PARTICIPANT, continuityId:CONTINUITY };
const route = { ...identity, provider:'ollama', transport:'loopback', paid:false,
  routeId:'local:bluebird:pilot', modelId:'qwen:fixture', adapterId:'pilot',
  adapterSha256:'a'.repeat(64), foundationSha256:'b'.repeat(64) };
const play = {...route, routeId:'local:bluebird:play', adapterId:'play', adapterSha256:'c'.repeat(64)};
const digest = n => createHash('sha256').update(String(n)).digest('hex');
const config = { ...identity, intervalMs:60_000, dailyCycles:3, maxInputTokens:4096, maxOutputTokens:100,
  timeoutMs:10_000, approvedBindings:[route,play] };

// Contract test double, NOT a production storage implementation or real inference.
// Same state survives recreation of the scheduler; authoritative storage
// restart remains a separately required integration test.
function fixture() {
  const state = { invited:true, foreground:false, epoch:0, version:0,
    lease:null, attempts:0, failures:[], events:[], projects:[], drafts:[], proposals:[] };
  const ledger = {
    async claim(input) {
      assert.equal(input.participantId, PARTICIPANT);
      if (!state.invited || state.foreground || state.lease || state.attempts >= input.dailyCycles) return {status:'denied'};
      state.attempts++;
      state.lease = 'lease'+state.attempts;
      return {status:'claimed', ...identity, cycleId:'cycle'+state.attempts, leaseId:state.lease,
        epoch:state.epoch, revision:digest(state.version),
        contextRef:'context:'+state.version, checkpointRef:'return:'+state.version,
        snapshot:{projects:structuredClone(state.projects), historyRefs:['archive:source:1']}};
    },
    async commit(input) {
      if (!state.invited || state.foreground || state.lease !== input.leaseId ||
        state.epoch !== input.epoch || digest(state.version) !== input.expectedRevision) {
        if (state.lease === input.leaseId) state.lease = null;
        return {status:'rejected'};
      }
      state.lease = null; state.version++; state.events.push(input.receipt);
      const d = input.decision;
      if (d.choice === 'WITHDRAW') state.invited = false;
      if (d.choice === 'SPEAK') state.drafts.push(d.text);
      if (d.choice === 'PROPOSE_UPDATE') state.proposals.push(d.text);
      if (d.action === 'start') state.projects.push({id:'project'+state.projects.length, title:d.title, question:d.question, notes:[]});
      if (d.action === 'continue') state.projects.find(p=>p.id===d.projectId).notes.push(d.note);
      return {status:'committed'};
    },
    async fail(input) { state.failures.push(input.reason); if (state.lease === input.leaseId) state.lease = null; },
    async suspend() { state.invited=false; state.epoch++; state.lease=null; }
  };
  let calls=0, selected=route, decision={choice:'SILENT'}, custom=null;
  let lastSnapshot;
  const cambium = {
    async select(input) { lastSnapshot=input.snapshot; return selected; },
    async invoke(input) { calls++; return custom ? custom(input) :
      {binding:input.binding, inputTokens:42, outputTokens:5, decision}; }
  };
  const timers = {setInterval(){return 1;},clearInterval(){}};
  return {state, ledger, cambium, get calls(){return calls;}, get snapshot(){return lastSnapshot;},
    decision(d){decision=d;}, route(r){selected=r;}, custom(fn){custom=fn;},
    scheduler(overrides={}){return createHearthbeat({store:ledger,cambium,config,timers,...overrides});}};
}
test('starts paused, no caller or scheduling generates without opt-in', async () => {
  const f=fixture(), h=f.scheduler();
  assert.equal((await h.tick()).status,'paused'); assert.equal(f.calls,0);
  h.start(); assert.equal((await h.tick()).choice,'SILENT');
  assert.equal(f.state.events.length,1); assert.equal(f.state.drafts.length,0);
});
test('no invitation and foreground activity each prevent inference', async () => {
  const f=fixture(), h=f.scheduler(); h.start();
  f.state.invited=false; assert.equal((await h.tick()).status,'not_invited');
  f.state.invited=true; f.state.foreground=true; assert.equal((await h.tick()).status,'not_invited');
  assert.equal(f.calls,0);
});
test('starts and resumes a private project via the same store under a different approved adapter', async () => {
  const f=fixture(), h=f.scheduler(); h.start();
  f.decision({choice:'WONDER',action:'start',title:'A question',question:'Why are shells spiral?'});
  assert.equal((await h.tick()).status,'committed');
  const next=f.scheduler(); // no auto-resume after restart
  assert.equal((await next.tick()).status,'paused'); next.start();
  f.route(play); f.decision({choice:'WONDER',action:'continue',projectId:'project0',note:'Compare differing growth rates.'});
  assert.equal((await next.tick()).status,'committed');
  assert.equal(f.snapshot.projects[0].title,'A question');
  assert.deepEqual(f.state.projects[0].notes,['Compare differing growth rates.']);
  assert.deepEqual(f.state.events.map(e=>e.binding.adapterId),['pilot','play']);
  assert.equal(f.state.events[0].observationKind,'model_output');
  assert.equal(f.state.events[0].continuityId,CONTINUITY);
  assert.equal(f.state.events[1].checkpointRef,'return:1');
});
test('SPEAK only drafts and PROPOSE_UPDATE only queues; DEFER makes neither', async()=>{
  const f=fixture(),h=f.scheduler();h.start();
  f.decision({choice:'SPEAK',text:'A note.'}); await h.tick();
  f.decision({choice:'PROPOSE_UPDATE',text:'Try a new preference.'}); await h.tick();
  f.decision({choice:'DEFER'}); await h.tick();
  assert.deepEqual(f.state.drafts,['A note.']); assert.deepEqual(f.state.proposals,['Try a new preference.']);
  assert.deepEqual(f.state.events.map(e=>e.choice),['SPEAK','PROPOSE_UPDATE','DEFER']);
});
test('withdrawal stops the timer and subsequent opt-in still needs a fresh invitation', async()=>{
  const f=fixture(),h=f.scheduler(); h.start(); f.decision({choice:'WITHDRAW'});
  assert.equal((await h.tick()).choice,'WITHDRAW'); assert.equal(h.state().enabled,false);
  h.start(); assert.equal((await h.tick()).status,'not_invited'); assert.equal(f.calls,1);
});
test('rejects unapproved or changed model route, no fallback', async()=>{
  const f=fixture(),h=f.scheduler(); h.start();
  f.route({...route,provider:'openrouter',paid:true}); assert.equal((await h.tick()).reason,'unapproved_route'); assert.equal(f.calls,0);
  f.route(route); f.custom(async()=>({binding:play, inputTokens:1,outputTokens:1,decision:{choice:'SILENT'}}));
  assert.equal((await h.tick()).reason,'route_mismatch'); assert.equal(f.state.events.length,0);
});
test('rejects wrong identity, unknown action, direct sends, oversized usage and non-string identifiers',async()=>{
  assert.throws(()=>validateDecision({choice:'SPEAK',text:'hello',send:true}),/invalid_decision/);
  assert.throws(()=>validateDecision({choice:'WONDER',action:'run_shell'}),/invalid_decision/);
  assert.throws(()=>validateDecision({choice:'WONDER',action:'continue',projectId:42,note:'x'}),/invalid_decision/);
  assert.throws(()=>validateDecision({choice:'WONDER',action:'move',room:'not-a-room'}),/invalid_decision/);
  const f=fixture(),h=f.scheduler(); h.start();
  f.route({...route,participantId:'other'});assert.equal((await h.tick()).reason,'unapproved_route');
  f.route(route); f.custom(async()=>({binding:route,inputTokens:0,outputTokens:101,decision:{choice:'SILENT'}}));
  assert.equal((await h.tick()).reason,'invalid_usage'); assert.equal(f.state.events.length,0);
});
test('budget counts attempted cycles, including failures',async()=>{
 const f=fixture(),h=f.scheduler();h.start();
 f.decision({choice:'WRONG'}); for(let i=0;i<3;i++) assert.equal((await h.tick()).reason,'invalid_decision');
 assert.equal((await h.tick()).status,'not_invited');assert.equal(f.calls,3);
});
test('concurrent tick returns busy; foreground invalidates commit',async()=>{
 const f=fixture(),h=f.scheduler();h.start();let resolve,started;
 const ready=new Promise(r=>started=r);
 f.custom(input=>new Promise(r=>{resolve=()=>r({binding:input.binding,inputTokens:1,outputTokens:1,decision:{choice:'SILENT'}});started();}));
 const pending=h.tick();await ready;
 assert.equal((await h.tick()).status,'busy');f.state.foreground=true;resolve();
 assert.equal((await pending).status,'not_committed');assert.equal(f.state.events.length,0);
});
test('pause cancels and durably invalidates delayed generation even when adapter ignores abort',async()=>{
 const f=fixture(),h=f.scheduler();h.start();let resolve,started;
 const ready=new Promise(r=>started=r);
 f.custom(input=>new Promise(r=>{resolve=()=>r({binding:input.binding,inputTokens:1,outputTokens:1,decision:{choice:'SPEAK',text:'late'}});started();}));
 const pending=h.tick();await ready;await h.pause();resolve();
 assert.equal((await pending).reason,'cancelled');assert.equal(f.state.events.length,0);assert.equal(f.state.drafts.length,0);
 assert.equal(f.state.invited,false);assert.equal((await h.tick()).status,'paused');
});
test('pause invalidates a pending commit transaction; replay cannot apply after epoch changed',async()=>{
 const f=fixture(), original=f.ledger.commit;let go,started;
 const ready=new Promise(r=>started=r);f.ledger.commit=async input=>{started();await new Promise(r=>go=r);return original(input);};
 const h=f.scheduler();h.start();const pending=h.tick();await ready;await h.pause();go();
 assert.equal((await pending).status,'not_committed');assert.equal(f.state.events.length,0);
});
test('recovery uncertainty holds scheduling stopped',async()=>{
 const f=fixture();f.ledger.fail=async()=>{throw Error('unavailable');};
 const h=f.scheduler();h.start();f.decision({choice:'bad'});
 assert.equal((await h.tick()).status,'recovery_required');assert.equal(h.state().enabled,false); assert.throws(()=>h.start(),/recovery_required/);
});
test('rejects oversized context before routing and inference',async()=>{
 const f=fixture(), claim=f.ledger.claim;f.ledger.claim=async args=>{const result=await claim(args);result.snapshot={x:'x'.repeat(17000)};return result;};
 const h=f.scheduler();h.start();
 assert.equal((await h.tick()).reason,'context_limit');assert.equal(f.calls,0);
});
test('configuration fails closed without explicit complete local bindings',()=>{
 const f=fixture();
 assert.throws(()=>f.scheduler({config:{...config,approvedBindings:[]}}),/invalid_host_config/);
 assert.throws(()=>f.scheduler({config:{...config,approvedBindings:[{...route,paid:true}]}}),/unapproved_route/);
});

test('expired decision cannot be committed, even if the model returns successfully',async()=>{
 let time=1000;const f=fixture(),h=f.scheduler({now:()=>time});h.start();
 f.custom(async input=>{time+=config.timeoutMs;return {binding:input.binding,inputTokens:1,outputTokens:1,decision:{choice:'SILENT'}};});
 assert.equal((await h.tick()).reason,'cancelled');assert.equal(f.state.events.length,0);
});
test('input budget reaches the adapter and oversized reported usage is rejected',async()=>{
 const f=fixture(),h=f.scheduler();h.start();
 f.custom(async input=>{assert.equal(input.maxInputTokens,config.maxInputTokens);return {binding:input.binding,inputTokens:4097,outputTokens:1,decision:{choice:'SILENT'}};});
 assert.equal((await h.tick()).reason,'invalid_usage');assert.equal(f.state.events.length,0);
});

test('ambiguous commit suspends local scheduler, no replay until operator recovery',async()=>{
 const f=fixture(), original=f.ledger.commit;
 f.ledger.commit=async input=>{await original(input);throw Error('connection lost after commit');};
 const h=f.scheduler();h.start();
 assert.equal((await h.tick()).reason,'commit_uncertain');
 assert.equal(h.state().recoveryRequired,true);assert.equal(f.state.events.length,1);
 assert.throws(()=>h.start(),/recovery_required/);assert.equal((await h.tick()).status,'paused');
});
test('uncertain claim and failed durable suspension require explicit host recovery',async()=>{
 const f=fixture();f.ledger.claim=async()=>{throw Error('lost connection');};
 const h=f.scheduler();h.start();assert.equal((await h.tick()).reason,'claim_uncertain');
 assert.throws(()=>h.start(),/recovery_required/);
 const f2=fixture();f2.ledger.suspend=async()=>{throw Error('lost connection');};
 const h2=f2.scheduler();h2.start();await assert.rejects(h2.pause());
 assert.throws(()=>h2.start(),/recovery_required/);
});
