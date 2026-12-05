'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const express=require('express');
const {createWayglassRouter}=require('../wayglass/router');

test('Amber route keeps Wayglass identity, owner gate, and a distinct receipt',async()=>{
  const oldToken=process.env.ARCSWEEP_RUNTIME_TOKEN,oldModel=process.env.WAYGLASS_SPINE_MODEL;
  process.env.ARCSWEEP_RUNTIME_TOKEN='fixture-amber-steward';
  process.env.WAYGLASS_SPINE_MODEL='fixture-orion-model';
  const seen=[];
  const app=express();app.use(express.json());
  app.use('/api/v1/wayglass',createWayglassRouter({fetchImpl:async(_url,options)=>{
    const body=JSON.parse(options.body);seen.push(body);
    return {ok:true,status:200,json:async()=>({model:body.model,message:{content:'What shall we make of it?'},done_reason:'stop'})};
  }}));
  const server=app.listen(0,'127.0.0.1');
  try{
    await once(server,'listening');
    const url=`http://127.0.0.1:${server.address().port}/api/v1/wayglass/respond`;
    const body={route_id:'flame:amber:ollama',world_id:'wayglass:amber-room',participant_id:'wayglass',surface_id:'wayglass:amber-room',session_id:'fixture',input:'Hello',history:[],interaction:{channel:'OOC',turn_owner:'Rowan'}};
    const request=(data,auth=true)=>fetch(url,{method:'POST',headers:{'content-type':'application/json',...(auth?{authorization:'Bearer fixture-amber-steward'}:{})},body:JSON.stringify(data)});
    assert.equal((await request(body,false)).status,401);
    const response=await request(body);const result=await response.json();
    assert.equal(response.status,200,JSON.stringify(result));
    assert.equal(result.participant_id,'wayglass');
    assert.equal(result.continuity_id,'wayglass:amber-room');
    assert.equal(result.receipt.character_id,'amber');
    assert.equal(result.receipt.voice_seat_kind,'wayglass-speaking-place-over-local-route');
    assert.match(seen[0].messages[0].content,/Amber room/);
    assert.equal((await request({...body,participant_id:'another'})).status,409);
    assert.equal((await request({...body,character_id:'wayglass'})).status,409);
    assert.equal(seen.length,1);
    process.env.WAYGLASS_PASSWORDLESS_LOCAL='1';
    const local=await request(body,false);
    const localResult=await local.json();
    assert.equal(local.status,200,JSON.stringify(localResult));
    assert.equal(localResult.receipt.character_id,'amber');
    const proxied=await fetch(url,{method:'POST',headers:{'content-type':'application/json','x-forwarded-for':'127.0.0.1'},body:JSON.stringify(body)});
    assert.equal(proxied.status,401,'forwarded caller cannot inherit loopback exception');
    const external=await request({...body,route_id:'openai:gpt'},false);
    assert.equal(external.status,403,'personal loopback mode refuses non-local routes');
    process.env.WAYGLASS_PASSWORDLESS_LOCAL='1';
    const local=await request(body,false);
    const localResult=await local.json();
    assert.equal(local.status,200,JSON.stringify(localResult));
    assert.equal(localResult.receipt.character_id,'amber');
    const proxied=await fetch(url,{method:'POST',headers:{'content-type':'application/json','x-forwarded-for':'127.0.0.1'},body:JSON.stringify(body)});
    assert.equal(proxied.status,401,'forwarded caller cannot inherit loopback exception');
    const external=await request({...body,route_id:'openai:gpt'},false);
    assert.equal(external.status,403,'personal loopback mode refuses non-local routes');
  }finally{
    server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
    if(oldToken===undefined)delete process.env.ARCSWEEP_RUNTIME_TOKEN;else process.env.ARCSWEEP_RUNTIME_TOKEN=oldToken;
    if(oldModel===undefined)delete process.env.WAYGLASS_SPINE_MODEL;else process.env.WAYGLASS_SPINE_MODEL=oldModel;
    if(oldPasswordless===undefined)delete process.env.WAYGLASS_PASSWORDLESS_LOCAL;else process.env.WAYGLASS_PASSWORDLESS_LOCAL=oldPasswordless;
    if(oldPasswordless===undefined)delete process.env.WAYGLASS_PASSWORDLESS_LOCAL;else process.env.WAYGLASS_PASSWORDLESS_LOCAL=oldPasswordless;
  }
});
