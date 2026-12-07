import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {tend,TENDING_GOAL} from '../scripts/wayglass-tending.mjs';
const env={WAYGLASS_TENDING_ENABLED:'1'};
const ready=async url=>new Response(JSON.stringify(url.endsWith('healthz')?{schema:'wayglass.host-health/v0.1',status:'ready'}:{models:[{name:'local'}]}));
async function scratch(t){const d=await mkdtemp(join(tmpdir(),'wg-tend-'));t.after(()=>rm(d,{recursive:true,force:true}));return d;}
test('disabled is inert',async()=>assert.deepEqual(await tend({env:{},fetchImpl:()=>{throw Error('unexpected');}}),{status:'disabled'}));
test('offline does not dispatch model',async t=>{const directory=await scratch(t);assert.equal((await tend({directory,env,fetchImpl:async()=>new Response('',{status:503}),run:()=>{throw Error('unexpected');}})).status,'offline');});
test('single step, independent checkpoint, shared lease, resume',async t=>{
 const directory=await scratch(t),calls=[];
 const run=async o=>{calls.push(o);return {paused:true,history:[{}],run:'one'};};
 await tend({directory,env,fetchImpl:ready,run});
 assert.deepEqual(calls[0].args,['--pause-after','1',TENDING_GOAL]);assert.equal(calls[0].lockPath,join(directory,'operator.lock'));
 const p=join(directory,'tending','operator-return.json');
 await writeFile(p,JSON.stringify({version:1,goal:TENDING_GOAL,closed:false}));
 await tend({directory,env,fetchImpl:ready,run});
 assert.deepEqual(calls[1].args,['--pause-after','1','--resume']);
 await writeFile(p,JSON.stringify({version:1,goal:TENDING_GOAL,pending:{action:'anchor'}}));
 assert.equal((await tend({directory,env,fetchImpl:ready,run})).status,'reconciliation-required');assert.equal(calls.length,2);
});
test('busy shared operator lease defers tick',async t=>{const directory=await scratch(t);assert.equal((await tend({directory,env,fetchImpl:ready,run:async()=>{throw Object.assign(Error('busy'),{code:'EEXIST'});}})).status,'operator-busy');});
