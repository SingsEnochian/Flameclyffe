'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {compile,execute,inspectEffects}=require('./wyrdrune.cjs');
const {verifyFinite}=require('./finite-verify.mjs');
const program=(perceive='',transcend='')=>`mobius { perceive {${perceive}} compress {} release {} verify {} integrate {} choose {} return {} transcend {${transcend}} }`;
const scope=[['clock','read']];
const principal={id:'test-participant',authorized:true};

test('compile-time contract declares stable routes on both branches, even nested in record and list',()=>{
 const ir=compile(program('emit {x: [when true then bridge("clock","read") else bridge("fs","read")]};'));
 const result=inspectEffects(ir);
 assert.deepEqual(result.routes,[['clock','read'],['fs','read']]);
 assert.equal(result.sites[0].phase,'perceive');
 assert.throws(()=>compile(program('emit bridge("fs","read");'),{effectScope:scope}),/outside scope/);
 assert.throws(()=>compile(program('emit when true then 1 else bridge("fs","read");'),{effectScope:[]}),/outside scope/);
});
test('scoped runtime rejects all undeclared effects before a permitted service is called',async()=>{
 let calls=0;
 const ir=compile(program('emit bridge("clock","read"); emit bridge("fs","read");'));
 await assert.rejects(execute(ir,{effectScope:scope,principal,bridges:{clock:{read:()=>++calls},fs:{read:()=>++calls}}}),/outside scope/);
 assert.equal(calls,0);
});
test('explicit typed route is not authorization; different injected services yield deterministic replays',async()=>{
 const ir=compile(program('emit bridge("clock","read");'),{effectScope:scope});
 const services=value=>({clock:{read:()=>value}});
 await assert.rejects(execute(ir,{effectScope:scope,bridges:services(7)}),/owner authorization/);
 const run=value=>execute(ir,{effectScope:scope,principal,bridges:services(value)});
 assert.deepEqual(await run(7),await run(7));
 assert.deepEqual((await run(9)).output,[9]);
});
test('dynamic routes and host effects declared in pure operators fail closed',()=>{
 assert.throws(()=>compile(program('let v = "clock"; emit bridge(v,"read");'),{effectScope:scope}),/static/);
 assert.throws(()=>compile('operator bad(x) = bridge("clock","read"); '+program('emit bad(1);'),{effectScope:scope}),/forbidden/);
});
test('realise is declared as media.realise and restricted to transcend',()=>{
 const ir=compile(program('', 'emit realise(media("image",{}));'),{effectScope:[['media','realise']]});
 assert.deepEqual(inspectEffects(ir).routes,[['media','realise']]);
 assert.throws(()=>compile(program('emit realise(media("image",{}));'),{effectScope:[['media','realise']]}),/forbidden/);
 assert.deepEqual(inspectEffects(compile(program('emit media("image",{});'),{effectScope:[]})).routes,[]);
});
test('scope rejects inherited handlers, prototype names and malformed routes',async()=>{
 const ir=compile(program('emit bridge("clock","read");'));
 await assert.rejects(execute(ir,{effectScope:scope,principal,bridges:{clock:Object.create({read:()=>7})}}),/unavailable/);
 assert.throws(()=>compile(program(),{effectScope:[['x','constructor']]}),/Unsafe/);
 assert.throws(()=>compile(program(),{effectScope:['clock.read']}),/Invalid/);
});
test('scoped execution snapshots IR and grants before async service can mutate them',async()=>{
 const ir=compile(program('emit bridge("clock","read"); emit bridge("clock","read");'));
 const grants=[['clock','read']]; let count=0;
 const result=await execute(ir,{effectScope:grants,principal,bridges:{clock:{read:async()=>{
   grants.length=0; ir.units[0].phases[0].body[1].e.args[0].v='fs'; return ++count;
 }}}});
 assert.deepEqual(result.output,[1,2]);
});
test('finite verifier finds shortest counterexample, not first depth-first path',()=>{
 const transitions=[
   {from:'held',to:'prepared',action:'prepare'},
   {from:'prepared',to:'ready',action:'ready'},
   {from:'ready',to:'unscoped',action:'bad-long'},
   {from:'held',to:'unscoped',action:'bad-short'},
 ];
 const model={states:['held','prepared','ready','unscoped'],initial:'held',invariant:s=>s!=='unscoped'};
 const bad=verifyFinite({...model,transitions});
 assert.equal(bad.verdict,'violated');
 assert.deepEqual(bad.trace.map(x=>x.action),['bad-short']);
 const safe=verifyFinite({...model,transitions:transitions.slice(0,2)});
 assert.deepEqual(safe,{verdict:'proved',examined:3,reachable:3});
});
test('finite verifier never declares proof on truncation or unknown invariant',()=>{
 const model={states:['a','b'],initial:'a',transitions:[{from:'a',to:'b',action:'go'},{from:'b',to:'a',action:'back'}]};
 assert.equal(verifyFinite({...model,invariant:()=>true,maxStates:1}).verdict,'inconclusive');
 assert.equal(verifyFinite({...model,invariant:()=>false}).trace.length,0);
 assert.throws(()=>verifyFinite({...model,invariant:()=>undefined}),/boolean/);
 assert.throws(()=>verifyFinite({...model,transitions:[{from:'a',to:'c',action:'go'}],invariant:()=>true}),/Invalid/);
});
test('explicit finite model checks Feather and authority across Return',()=>{
 const states=['held','authorised','returned','withdrawn','effect'];
 const edge=(from,to,action)=>({from,to,action});
 const transitions=[edge('held','authorised','grant'),edge('authorised','returned','return'),
   edge('authorised','withdrawn','feather'),edge('returned','withdrawn','feather'),
   edge('returned','effect','dispatch')];
 // For this small model, withdraw is an absorbing state and dispatch is reachable
 // only from returned. Check the reachable forbidden post-withdraw state explicitly.
 const model={states:[...states,'effect-after-withdrawal'],initial:'held',invariant:s=>s!=='effect-after-withdrawal'};
 assert.equal(verifyFinite({...model,transitions}).verdict,'proved');
 const bad=verifyFinite({...model,transitions:[...transitions,edge('withdrawn','effect-after-withdrawal','dispatch')]});
 assert.deepEqual(bad.trace.map(x=>x.action),['grant','feather','dispatch']);
});
