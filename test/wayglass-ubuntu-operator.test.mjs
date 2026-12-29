import test from 'node:test';
import assert from 'node:assert/strict';
import {operate,parseDecision,executeAction} from '../scripts/wayglass-operator.mjs';
test('ship decisions cause actual adapter dispatch and return',async()=>{
 const calls=[],events=[];let i=0;
 const out=await operate({goal:'inspect and checkpoint',decide:async()=>JSON.stringify({action:['doctor','checkpoint','finish'][i++],reason:'test'}),execute:async a=>{calls.push(a);return{ok:true};},record:async x=>events.push(x)});
 assert.deepEqual(calls,['doctor','checkpoint']);assert.equal(out.finished,true);assert.equal(events.length,5);
});
test('reject arbitrary shell and unknown keys',()=>{assert.throws(()=>parseDecision('{"action":"rm -rf /","reason":"x"}'));assert.throws(()=>parseDecision('{"action":"doctor","reason":"x","shell":"x"}'));});
test('dispatch fixed command and real HTTP endpoint through adapters',async()=>{
 assert.deepEqual(await executeAction('anchor',{command:async a=>({arg:a})}),{arg:'anchor'});
 const r=await executeAction('loom',{token:'test',fetchImpl:async (url,opts)=>{assert.match(url,/\/loom\/status$/);assert.equal(opts.headers.authorization,'Bearer test');return new Response(JSON.stringify({schema:'test',secret:'not returned'}));}});
 assert.equal(r.ok,true);assert.equal(r.schema,'test');assert.equal(r.secret,undefined);
});
test('budget ends nonterminating goal',async()=>{
 const r=await operate({goal:'test',maxSteps:2,decide:async({history})=>JSON.stringify({action:history.length?'smoke':'doctor',reason:'continue'}),execute:async()=>({ok:true})});
 assert.equal(r.finished,false);assert.equal(r.history.length,2);
});

import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {configuredModels,localDecider,runVoyage} from '../scripts/wayglass-operator.mjs';
const env={WAYGLASS_OPERATOR_MODELS:'first:local,second:local'};
const reply=(v)=>new Response(JSON.stringify({message:{content:JSON.stringify(v)}}));
async function scratch(t){
 const directory=await mkdtemp(join(tmpdir(),'whole-pizza-'));
 t.after(()=>rm(directory,{recursive:true,force:true}));
 return directory;
}
test('another model resumes the same on-disk voyage without replaying an action',async t=>{
 const directory=await scratch(t), effects=[],seen=[];
 const fetchImpl=async (url,opts)=>{
   assert.equal(url,'http://127.0.0.1:11434/api/chat');
   assert.equal(opts.redirect,'error');
   const req=JSON.parse(opts.body), ctx=JSON.parse(req.messages[1].content);
   seen.push(req.model);
   assert.equal(ctx.goal,'check then anchor');
   if(req.model==='first:local')return reply({action:'doctor',reason:'inspect'});
   assert.deepEqual(ctx.history[0],{action:'doctor',outcome:{ok:true,receipt:'doctor receipt'}});
   assert.equal('doctor' in ctx.actions,false);
   return reply({action:ctx.history.length===1?'anchor':'finish',reason:'continue'});
 };
 const options={directory,env,fetchImpl,execute:async action=>{effects.push(action);return {ok:true,receipt:action+' receipt'};},print:()=>{}};
 const start=await runVoyage({...options,args:['--model','first:local','--pause-after','1','check then anchor']});
 assert.equal(start.paused,true);
 const end=await runVoyage({...options,args:['--resume','--model','second:local']});
 assert.equal(end.finished,true);
 assert.equal(end.run,start.run);
 assert.equal(end.model,'second:local');
 assert.deepEqual(seen,['first:local','second:local','second:local']);
 assert.deepEqual(effects,['doctor','anchor']);
 await assert.rejects(runVoyage({...options,args:['--resume']}),/No unfinished voyage/);
});
test('local model can request a handoff and candidates are tried only once per step',async ()=>{
 const events=[],seen=[];
 const f=localDecider({models:configuredModels(env),preferred:'first:local',
   record:async e=>events.push(e),fetchImpl:async(_url,opts)=>{
     const {model}=JSON.parse(opts.body);seen.push(model);
     return model==='first:local'?reply({switch_model:'second:local'}):reply({action:'finish',reason:'done'});
   }});
 assert.equal(parseDecision(await f({goal:'check',history:[],actions:{finish:'done'}})).action,'finish');
 assert.deepEqual(seen,['first:local','second:local']);
 assert.deepEqual(events.map(e=>e.type),['model-requested-handoff','model-used']);
});
test('failed local model stays local and does not cause an action replay',async ()=>{
 const seen=[];
 const f=localDecider({models:configuredModels(env),preferred:'first:local',record:async()=>{},
   fetchImpl:async(url,opts)=>{
     assert.equal(url,'http://127.0.0.1:11434/api/chat');
     const {model}=JSON.parse(opts.body);seen.push(model);
     return model==='first:local'?new Response(null,{status:503}):reply({action:'doctor',reason:'retry'});
   }});
 await assert.rejects(f({goal:'check',history:[{action:'doctor',outcome:{ok:true}}],actions:{doctor:'inspect',finish:'done'}}),/No approved local model/);
 assert.deepEqual(seen,['first:local','second:local']);
 assert.throws(()=>configuredModels({WAYGLASS_OPERATOR_MODELS:'test:cloud'}),/installed local model/);
});
test('interrupted action blocks resume before contacting any model',async t=>{
 const directory=await scratch(t);
 await writeFile(join(directory,'operator-return.json'),JSON.stringify({
   version:1,run:'interrupted',goal:'anchor',history:[],pending:{step:0,action:'anchor'},closed:false
 }));
 await assert.rejects(runVoyage({args:['--resume'],directory,env,fetchImpl:()=>assert.fail('contacted model'),print:()=>{}}),/nothing was replayed/);
 const ck=JSON.parse(await readFile(join(directory,'operator-return.json'),'utf8'));
 assert.equal(ck.pending.action,'anchor');
});

test('Loom mutations are opt-in for a voyage and authenticated on the host',async()=>{
 const decision=async()=>JSON.stringify({action:'loomHold',reason:'pause'});
 await assert.rejects(operate({goal:'observe',decide:decision,execute:async()=>{throw Error('unexpected dispatch');}}));
 const result=await operate({goal:'hold',allowLoomControl:true,maxSteps:1,decide:decision,
  execute:async action=>executeAction(action,{token:'owner-test',fetchImpl:async(url,opts)=>{
   assert.match(url,/\/loom\/command$/);assert.equal(opts.method,'POST');assert.equal(opts.headers.authorization,'Bearer owner-test');
   assert.deepEqual(JSON.parse(opts.body),{kind:'hold'});
   return new Response(JSON.stringify({schema:'wayglass.loom-command/v1'}));
  }})});
 assert.equal(result.history[0].outcome.accepted,true);
 assert.equal((await executeAction('loomResume',{token:'',fetchImpl:()=>{throw Error('unexpected');}})).ok,false);
});

import {submitGoal,listGoals,workOnce} from '../scripts/wayglass-goals.mjs';
test('Loom control is explicitly scoped and dispatches a fixed authenticated mutation',async()=>{
 await assert.rejects(operate({goal:'hold',decide:async()=> '{"action":"loomHold","reason":"hold"}',execute:()=>assert.fail('unexpected mutation')}),/not enabled/);
 const out=await executeAction('loomHold',{token:'test',fetchImpl:async(url,opts)=>{
  assert.match(url,/\/loom\/command$/);assert.equal(opts.method,'POST');assert.equal(opts.headers.authorization,'Bearer test');
  assert.deepEqual(JSON.parse(opts.body),{kind:'hold'});return new Response(JSON.stringify({schema:'wayglass.loom-command/v1'}));
 }});
 assert.equal(out.accepted,true);
 const pending=await executeAction('loom',{fetchImpl:async()=>new Response(JSON.stringify({status:'recovering'}),{status:202})});
 assert.equal(pending.ok,false);
});
test('queue survives worker pulses and does not repeat completed goals',async t=>{
 const directory=await scratch(t),effects=[];
 const job=await submitGoal({directory,goal:'inspect then anchor'});
 const run=opts=>runVoyage({...opts,env,fetchImpl:async(_url,req)=>{
  const ctx=JSON.parse(JSON.parse(req.body).messages[1].content);
  return reply({action:['doctor','smoke','anchor','finish'][ctx.history.length],reason:'test'});
 },execute:async action=>{effects.push(action);return {ok:true};}});
 assert.equal((await workOnce({directory,run,print:()=>{}})).status,'queued');
 assert.equal((await workOnce({directory,run,print:()=>{}})).status,'completed');
 assert.equal((await workOnce({directory,run,print:()=>{}})).status,'idle');
 assert.deepEqual(effects,['doctor','smoke','anchor']);
 assert.equal((await listGoals(directory))[0].id,job.id);
});
test('queue blocks interrupted mutation rather than replaying',async t=>{
 const directory=await scratch(t),job=await submitGoal({directory,goal:'hold',allowLoomControl:true});
 await writeFile(join(directory,job.id,'operator-return.json'),JSON.stringify({version:1,pending:{action:'loomHold'}}));
 const out=await workOnce({directory,run:()=>assert.fail('replayed')});
 assert.equal(out.status,'blocked');
});

test('operator inventory uses the actual organ registries',async()=>{
 const inventory=await executeAction('organs');
 assert.equal(inventory.registered.length,9);
 assert.equal(inventory.developmental.length,8);
 assert.ok(inventory.registered.every(o=>o.declaredCapabilities.length>0));
 assert.ok(inventory.registered.some(o=>o.operatorRelatedActions.length===0));
});

test('Ubuntu personal launcher enables passwordless conversation only behind loopback binding',async()=>{
 const launcher=await readFile(new URL('../scripts/wayglass-ubuntu.sh',import.meta.url),'utf8');
 const server=await readFile(new URL('../apps/starwell-server/server-secure.js',import.meta.url),'utf8');
 const electron=await readFile(new URL('../apps/starwell-server/electron/main.js',import.meta.url),'utf8');
 const local=await readFile(new URL('../scripts/wayglass-local.mjs',import.meta.url),'utf8');
 assert.match(launcher,/WAYGLASS_PASSWORDLESS_LOCAL=1/);
 assert.match(launcher,/grep -qE .*WAYGLASS_PASSWORDLESS_LOCAL/);
 assert.ok(server.includes('127.0.0.1'));
 assert.ok(electron.includes("WAYGLASS_PASSWORDLESS_LOCAL: process.env.WAYGLASS_PASSWORDLESS_LOCAL ?? '1'"));
 assert.ok(local.includes("WAYGLASS_PASSWORDLESS_LOCAL: process.env.WAYGLASS_PASSWORDLESS_LOCAL ?? '1'"));
 assert.ok(launcher.includes('update(){'));
 assert.ok(launcher.includes('git merge --ff-only FETCH_HEAD'));
 assert.ok(launcher.includes('selectLocalModel(names)'));
 assert.ok(launcher.includes('/api/tags'));
 assert.ok(launcher.includes("grep -q 'spatial-root'"));
 assert.ok(launcher.includes("grep -q 'legacy'"));
});
