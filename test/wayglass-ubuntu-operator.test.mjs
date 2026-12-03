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
test('budget ends nonterminating goal',async()=>{const r=await operate({goal:'test',maxSteps:2,decide:async()=> '{"action":"doctor","reason":"test"}',execute:async()=>({ok:true})});assert.equal(r.finished,false);assert.equal(r.history.length,2);});
