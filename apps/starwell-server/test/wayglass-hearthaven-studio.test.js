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
  const enrollment=openHearthavenServerRooms(filename);
  for(const who of ['alice','bob','carol']) {enrollment.approve(who);enrollment.accept(who);}
  enrollment.dispose();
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
      if(method!=='GET' && !path.startsWith('/lifecycle')) body={epoch:1,...body};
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
  assert.deepEqual(await host.request('bob'),[200,{drawings:[],lifecycle:{status:'active',epoch:1}}]);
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
  assert.deepEqual(await host.request('carol'),[200,{drawings:[],lifecycle:{status:'active',epoch:1}}]);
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
  for(const who of ['alice','bob']) assert.equal(a.describe(who).status,'active');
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


test('authoritative pause and close block all Studio mutations, survive Return, and fence stale attempts', t=>{
  const dir=mkdtempSync(join(tmpdir(),'studio-lifecycle-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=join(dir,'rooms.sqlite');
  let rooms=openHearthavenServerRooms(path);
  for(const who of ['alice','bob']) {rooms.approve(who);rooms.accept(who);}
  const originalEpoch=rooms.studioLifecycle('alice').epoch;
  const input={title:'Synthetic lifecycle study',requestId:'create',invite:['bob'],epoch:originalEpoch};
  const drawing=rooms.studio.create('alice',input,who=>who==='bob');
  const stale={requestId:'before-pause',strokes:[mark('Before pause')],epoch:originalEpoch};
  rooms.pause('alice');
  assert.throws(()=>rooms.studio.create('alice',{...input,requestId:'paused'},()=>true),/paused or unavailable/);
  assert.throws(()=>rooms.studio.add('alice',drawing.id,stale),/paused or unavailable/);
  assert.throws(()=>rooms.studio.revoke('alice',drawing.id,'bob',{epoch:originalEpoch}),/paused or unavailable/);
  rooms.studio.add('bob',drawing.id,{...stale,requestId:'bob-only'});
  assert.equal(rooms.studio.read('bob',drawing.id).revision,1);
  const paused=rooms.studioLifecycle('alice');
  rooms.dispose();rooms=openHearthavenServerRooms(path);
  try {
    assert.deepEqual(rooms.studioLifecycle('alice'),paused);
    assert.throws(()=>rooms.studio.add('alice',drawing.id,stale),/paused or unavailable/);
    assert.throws(()=>rooms.resumeStudio('alice',originalEpoch),/stale/);
    const resumed=rooms.resumeStudio('alice',paused.epoch);
    assert.equal(resumed.status,'active');
    assert.equal(rooms.studioLifecycle('bob').epoch,originalEpoch);
    assert.throws(()=>rooms.studio.add('alice',drawing.id,stale),/stale/);
    assert.throws(()=>rooms.studio.create('alice',{...input,requestId:'stale-create'},()=>true),/stale/);
    assert.throws(()=>rooms.studio.revoke('alice',drawing.id,'bob',{epoch:originalEpoch}),/stale/);
    rooms.studio.add('alice',drawing.id,{...stale,epoch:resumed.epoch});
    assert.deepEqual(rooms.studio.read('alice',drawing.id).strokes.map(row=>row.author),['bob','alice']);
    rooms.closeRoom('alice');
    assert.throws(()=>rooms.studio.create('alice',{...input,epoch:resumed.epoch,requestId:'closed'},()=>true),/paused or unavailable/);
    assert.throws(()=>rooms.studio.add('alice',drawing.id,{...stale,epoch:resumed.epoch}),/unavailable/);
    assert.throws(()=>rooms.studio.revoke('alice',drawing.id,'bob',{epoch:resumed.epoch}),/unavailable/);
    assert.throws(()=>rooms.resumeStudio('alice',rooms.studioLifecycle('alice').epoch),/unavailable/);
    assert.equal(rooms.studio.read('bob',drawing.id).revision,2);
    assert.deepEqual(rooms.studio.list('alice').drawings,[]);
  } finally {rooms.dispose();}
});

test('configured keys cannot enrol rooms or control another resident; self pause and explicit resume fence HTTP writes',async t=>{
  const run=setup(t),host=await run.start();
  const [,drawing]=await host.request('alice','',{title:'Scoped HTTP study',requestId:'scope-create',invite:['bob']});
  assert.equal((await host.request('alice','/lifecycle/pause',{resident:'bob'}))[0],400);
  const [pausedCode,paused]=await host.request('alice','/lifecycle/pause',{});
  assert.equal(pausedCode,200);assert.equal(paused.status,'paused');
  assert.deepEqual(await host.request('bob','/lifecycle'),[200,{status:'active',epoch:1}]);
  assert.equal((await host.request('alice','',{title:'Blocked',requestId:'scope-blocked',invite:[]}))[0],409);
  const markInput={requestId:'scope-mark',strokes:[mark('A scoped mark')]};
  assert.equal((await host.request('alice','/'+drawing.id+'/strokes',markInput))[0],409);
  assert.equal((await host.request('alice','/'+drawing.id+'/members/bob',undefined,'DELETE'))[0],409);
  assert.equal((await host.request('bob','/'+drawing.id+'/strokes',markInput))[0],200);
  assert.equal((await host.request('alice','/lifecycle/resume',{epoch:1}))[0],409);
  const [resumedCode,resumed]=await host.request('alice','/lifecycle/resume',{epoch:paused.epoch});
  assert.equal(resumedCode,200);assert.equal(resumed.status,'active');
  assert.equal((await host.request('alice','/'+drawing.id+'/strokes',markInput))[0],409);
  assert.equal((await host.request('alice','/'+drawing.id+'/strokes',{...markInput,epoch:resumed.epoch}))[0],200);
  assert.equal((await host.request('bob','/lifecycle'))[1].epoch,1);
  assert.equal((await host.request('alice','/lifecycle/resume',{epoch:resumed.epoch,principal:'bob'}))[0],400);
});

test('pre-epoch SQLite rooms and drawings migrate without losing identity, membership or marks', t=>{
  const {DatabaseSync}=require('node:sqlite');
  const dir=mkdtempSync(join(tmpdir(),'studio-legacy-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=join(dir,'rooms.sqlite');
  const legacy=new DatabaseSync(path);
  legacy.exec(`
    CREATE TABLE hearthaven_server_rooms (principal TEXT PRIMARY KEY NOT NULL,room_id TEXT UNIQUE NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('offered','active','paused','closed'))) STRICT;
    CREATE TABLE hearthaven_studio_drawings (id TEXT PRIMARY KEY,owner TEXT NOT NULL,title TEXT NOT NULL,
      request_id TEXT NOT NULL,opened INTEGER NOT NULL,spec TEXT NOT NULL,UNIQUE(owner,request_id)) STRICT;
    CREATE TABLE hearthaven_studio_members (drawing_id TEXT NOT NULL REFERENCES hearthaven_studio_drawings(id),
      resident TEXT NOT NULL,PRIMARY KEY(drawing_id,resident)) STRICT;
    CREATE TABLE hearthaven_studio_marks (seq INTEGER PRIMARY KEY,drawing_id TEXT NOT NULL REFERENCES hearthaven_studio_drawings(id),
      author TEXT NOT NULL,request_id TEXT NOT NULL,payload TEXT NOT NULL,UNIQUE(drawing_id,author,request_id)) STRICT;
    INSERT INTO hearthaven_server_rooms VALUES ('alice','legacy-room-alice','active');
    INSERT INTO hearthaven_server_rooms VALUES ('bob','legacy-room-bob','active');
    INSERT INTO hearthaven_studio_drawings VALUES ('legacy-drawing','alice','Before the upgrade','legacy-create',1700000000000,'legacy-spec');
    INSERT INTO hearthaven_studio_members VALUES ('legacy-drawing','alice');
    INSERT INTO hearthaven_studio_members VALUES ('legacy-drawing','bob');
  `);
  const original=JSON.stringify([mark('A legacy bank')]);
  legacy.prepare('INSERT INTO hearthaven_studio_marks VALUES (?,?,?,?,?)').run(1,'legacy-drawing','alice','legacy-mark',original);
  legacy.close();
  let rooms=openHearthavenServerRooms(path);
  try {
    assert.deepEqual(rooms.describe('alice'),{roomId:'legacy-room-alice',status:'active',epoch:0});
    const restored=rooms.studio.read('bob','legacy-drawing');
    assert.equal(restored.title,'Before the upgrade');
    assert.deepEqual(restored.strokes,[{seq:1,author:'alice',strokes:JSON.parse(original)}]);
    rooms.studio.add('bob','legacy-drawing',{requestId:'after-migration',strokes:[mark('A new ripple')],epoch:0});
    rooms.pauseStudio('alice');
    assert.throws(()=>rooms.studio.add('alice','legacy-drawing',{requestId:'stale',strokes:[mark('A delayed mark')],epoch:0}),/paused/);
  } finally {rooms.dispose();}
  rooms=openHearthavenServerRooms(path);
  try {
    assert.deepEqual(rooms.describe('alice'),{roomId:'legacy-room-alice',status:'paused',epoch:1});
    assert.equal(rooms.studio.read('bob','legacy-drawing').revision,2);
    assert.equal(rooms.resumeStudio('alice',1).epoch,2);
    assert.equal(rooms.describe('bob').roomId,'legacy-room-bob');
    assert.equal(rooms.describe('bob').epoch,0);
  } finally {rooms.dispose();}
});
