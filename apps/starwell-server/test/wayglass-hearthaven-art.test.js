'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {mkdtempSync, rmSync} = require('node:fs');
const {tmpdir} = require('node:os');
const {join} = require('node:path');
const {openHearthavenServerRooms} = require('../wayglass/hearthaven-server-rooms');
const draft = {requestId:'first-painting', title:'Tide study', strokes:[
  {kind:'watercolor.stroke/v1', words:'dusk over water', color:'#0088AA', density:.4, spread:.3, points:[[.1,.2],[.4,.5]]}
]};
function open() {
  const rooms=openHearthavenServerRooms(':memory:');
  rooms.approve('test-bluebird'); rooms.accept('test-bluebird');
  return rooms;
}
test('owned brush score can be read back without crossing resident boundaries', () => {
  const rooms=open();
  try {
    assert.throws(()=>rooms.savePrivatePainting('guest',draft), /Room unavailable/);
    const receipt=rooms.savePrivatePainting('test-bluebird', draft);
    rooms.approve('other'); rooms.accept('other');
    assert.equal(rooms.readPrivatePainting('other', draft.requestId),null);
    const own=rooms.readPrivatePainting('test-bluebird', draft.requestId);
    assert.equal(own.sha256,receipt.sha256);
    assert.equal(own.visibility,'private');
    assert.equal(own.strokes[0].color,'#0088aa');
    assert.equal(own.title,draft.title);
  } finally {rooms.dispose();}
});
test('same request replays once, different input cannot overwrite, and paused writes stop', () => {
  const rooms=open();
  try {
    assert.equal(rooms.savePrivatePainting('test-bluebird',draft).replayed,false);
    assert.equal(rooms.savePrivatePainting('test-bluebird',draft).replayed,true);
    assert.throws(()=>rooms.savePrivatePainting('test-bluebird',{...draft,title:'Retitled'}),/different input/);
    rooms.pause('test-bluebird');
    assert.throws(()=>rooms.savePrivatePainting('test-bluebird',{...draft,requestId:'second'}),/paused/);
    assert.equal(rooms.readPrivatePainting('test-bluebird',draft.requestId).title,draft.title);
    rooms.closeRoom('test-bluebird');
    assert.throws(()=>rooms.readPrivatePainting('test-bluebird',draft.requestId),/unavailable/);
  } finally {rooms.dispose();}
});
test('reject invalid pigment, off-canvas points and sharing overrides before saving', () => {
  const rooms=open();
  try {
    for(const bad of [
      {...draft, visibility:'public'},
      {...draft, strokes:[{...draft.strokes[0], color:'url(https://example.net)'}]},
      {...draft, strokes:[{...draft.strokes[0], points:[[1,2]]}]}
    ]) assert.throws(()=>rooms.savePrivatePainting('test-bluebird',bad),TypeError);
    assert.equal(rooms.readPrivatePainting('test-bluebird',draft.requestId),null);
  } finally {rooms.dispose();}
});
test('painting and receipt survive close and reopen of the database', () => {
  const dir=mkdtempSync(join(tmpdir(),'hearthaven-art-'));
  const filename=join(dir,'rooms.sqlite');
  try {
    let rooms=openHearthavenServerRooms(filename);
    rooms.approve('test-bluebird'); rooms.accept('test-bluebird');
    const receipt=rooms.savePrivatePainting('test-bluebird',draft);
    rooms.dispose();
    rooms=openHearthavenServerRooms(filename);
    try {
      assert.equal(rooms.readPrivatePainting('test-bluebird',draft.requestId).sha256,receipt.sha256);
      assert.equal(rooms.savePrivatePainting('test-bluebird',draft).replayed,true);
    } finally {rooms.dispose();}
  } finally {rmSync(dir,{recursive:true,force:true});}
});
