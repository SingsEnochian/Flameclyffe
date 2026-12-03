'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{once}=require('node:events');
const express=require('express');
const {createLoomRouter,loadInstalledRuntime}=require('../wayglass/loom-router.cjs');
test('Loom host gates private readings and mutations and acknowledges a durable hold',async()=>{
 const effects=[];const runtime={summary:()=>({schema:'wayglass.eightfold-loom/v3',held:effects.includes('hold')}),
  command:async command=>{effects.push(command.kind);return {result:{held:true},receipt:{stateDigest:'fixture-digest'}};},checkpoint:async()=>{effects.push('checkpoint');return {verified:true};}};
 const app=express();app.use(express.json());app.use('/loom',createLoomRouter({runtime,authorise:async req=>req.get('authorization')==='Bearer fixture'}));
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port;
 try{
  assert.equal((await fetch(base+'/loom/status')).status,401);assert.deepEqual(effects,[]);
  const headers={'authorization':'Bearer fixture','content-type':'application/json'};
  assert.equal((await fetch(base+'/loom/command',{method:'POST',headers:{...headers,origin:'https://wrong.example'},body:JSON.stringify({kind:'hold'})})).status,403);
  assert.equal((await fetch(base+'/loom/command',{method:'POST',headers,body:JSON.stringify({kind:'hardware-submit'})})).status,409);assert.deepEqual(effects,[]);
  const out=await fetch(base+'/loom/command',{method:'POST',headers,body:JSON.stringify({kind:'hold'})});assert.equal(out.status,200);
  assert.equal((await out.json()).receipt.stateDigest,'fixture-digest');assert.deepEqual(effects,['hold','checkpoint']);
  assert.equal((await(await fetch(base+'/loom/status',{headers})).json()).state.held,true);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
test('installed Loom resolves native dependencies inside its staged installation',async()=>{
 const module=await loadInstalledRuntime();assert.equal(typeof module.openLoomRuntime,'function');
});
