'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { randomBytes,createHash }=require('node:crypto');
const express=require('express');
const {createStudioRouter}=require('../wayglass/hearthaven-studio-router');
const {openHearthavenServerRooms}=require('../wayglass/hearthaven-server-rooms');

const mark=(words,color='#a3b6c4')=>({kind:'watercolor.stroke/v1',words,color,density:.6,spread:.2,points:[[.15,.25],[.55,.65]]});
function setup(t) {
  const dir=mkdtempSync(join(tmpdir(),'wayglass-studio-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const filename=join(dir,'rooms.sqlite'), keys={}, digests={};
  for(const who of ['alice','bob','carol']) {
    keys[who]=randomBytes(32).toString('base64url');
    digests[who]=createHash('sha256').update(keys[who]).digest('hex');
  }
  const env={WAYGLASS_HEARTHAVEN_ROOMS_DB:filename,WAYGLASS_STUDIO_RESIDENT_DIGESTS:JSON.stringify(digests)};
  let now=1_700_000_000_000;
  async function start() {
    let db;
    const app=express();
    app.use(express.json());
    app.use('/studio',createStudioRouter({env,open: f=>{db=openHearthavenServerRooms(f,{now:()=>now});return db;}}));
    const server=await new Promise(resolve=>{const running=app.listen(0,'127.0.0.1',()=>resolve(running));});
    let stopped=false;
    async function stop() {
      if(stopped) return;
      stopped=true;
      await new Promise((ok,no)=>server.close(e=>e?no(e):ok()));
      db?.dispose();
    }
    t.after(stop);
    async function request(who,path='',body,method=body?'POST':'GET') {
      const r=await fetch('http://127.0.0.1:'+server.address().port+'/studio'+path,{
        method,headers:{...(keys[who]?{authorization:'Bearer '+keys[who]}:{}),...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined
      });
      assert.equal(r.headers.get('cache-control'),'no-store');
      return [r.status,await r.json()];
    }
    return {request,stop};
  }
  return {filename,start,advance:ms=>{now+=ms},env};
}
test('two invited residents add independent layers, close, and see the same drawing on Return',async t=>{
  const run=setup(t);
  let host=await run.start();
  assert.equal((await host.request(null))[0],401);
  assert.deepEqual(await host.request('bob'),[200,{drawings:[]}]);
  const create={title:'One shaded corner',requestId:'create-1',invite:['bob']};
  const [status,first]=await host.request('alice','',create);
  assert.equal(status,200);assert.equal(first.revision,0);
  const path='/'+first.id;
  assert.deepEqual(await host.request('alice','',create),[200,first]);
  assert.equal((await host.request('alice','',{...create,title:'Different'}))[0],409);
  const contribution={requestId:'stroke-1',strokes:[mark('Alice’s bank')]};
  assert.equal((await host.request('alice',path+'/strokes',contribution))[0],200);
  assert.equal((await host.request('carol',path))[0],404);
  assert.equal((await host.request('carol',path+'/strokes',contribution))[0],404);
  assert.deepEqual(await host.request('carol'),[200,{drawings:[]}]);
  assert.equal((await host.request('bob',path+'/strokes',{...contribution,author:'alice'}))[0],400);
  assert.equal((await host.request('bob',path+'/strokes',{...contribution,strokes:[mark('bad','url(https://invalid)')]}))[0],400);
  await host.stop();
  run.advance(180000);
  host=await run.start();
  const [reopened,before]=await host.request('bob',path);
  assert.equal(reopened,200);assert.equal(before.elapsedMinutes,3);
  assert.equal(before.revision,1);assert.equal(before.strokes[0].strokes[0].words,'Alice’s bank');
  const second={requestId:'stroke-1',strokes:[mark('Bob’s ripple','#6ba2a3')]};
  const pair=await Promise.all([host.request('bob',path+'/strokes',second),host.request('bob',path+'/strokes',second)]);
  assert.deepEqual(pair[0],pair[1]);
  const [,shared]=pair[0];
  assert.equal(shared.revision,2);
  assert.deepEqual(shared.strokes.map(x=>[x.seq,x.author]),[[1,'alice'],[2,'bob']]);
  assert.equal((await host.request('bob',path+'/strokes',{...second,strokes:[mark('changed')]}))[0],409);
  await host.stop();host=await run.start();
  assert.deepEqual(await host.request('alice',path),[200,shared]);
  assert.deepEqual(await host.request('bob',path),[200,shared]);
  assert.equal((await host.request('bob',path+'/members/alice',undefined,'DELETE'))[0],404);
  assert.deepEqual(await host.request('alice',path+'/members/bob',undefined,'DELETE'),[200,{revoked:true}]);
  assert.equal((await host.request('bob',path))[0],404);
  assert.equal((await host.request('bob',path+'/strokes',second))[0],404);
  assert.deepEqual(await host.request('alice',path),[200,shared]);
});
test('only an explicit copy of the owner’s private sketch is shared',async t=>{
  const run=setup(t);
  const a=openHearthavenServerRooms(run.filename);
  for(const who of ['alice','bob']) {a.approve(who);a.accept(who);}
  a.savePrivatePainting('alice',{title:'Private title',requestId:'sketch-1',strokes:[mark('private work')]});
  const original=a.readPrivatePainting('alice','sketch-1');
  a.dispose();
  const host=await run.start();
  assert.equal((await host.request('bob','',{title:'Copy',requestId:'create-1',invite:[],privateRequestId:'sketch-1'}))[0],404);
  const [status,canvas]=await host.request('alice','',{title:'Shared title',requestId:'create-1',invite:['bob'],privateRequestId:'sketch-1'});
  assert.equal(status,200);assert.equal(canvas.title,'Shared title');
  assert.equal(canvas.strokes[0].strokes[0].words,'private work');
  assert(!JSON.stringify(canvas).includes('Private title'));
  assert(!JSON.stringify(canvas).includes('sketch-1'));
  assert.deepEqual(await host.request('bob','/'+canvas.id),[200,canvas]);
  await host.stop();
  const b=openHearthavenServerRooms(run.filename);
  try {
    assert.deepEqual(b.readPrivatePainting('alice','sketch-1'),original);
    assert.equal(b.readPrivatePainting('bob','sketch-1'),null);
  } finally { b.dispose(); }
});
test('unconfigured Studio is fail-closed and never opens a database',async t=>{
  const run=setup(t);
  delete run.env.WAYGLASS_STUDIO_RESIDENT_DIGESTS;
  const host=await run.start();
  assert.equal((await host.request('alice'))[0],503);
});
