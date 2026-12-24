const test = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { openHearthavenServerRooms } = require('../wayglass/hearthaven-server-rooms.js');

test('a room requires a host offer and resident acceptance, not a guest label', () => {
  const rooms = openHearthavenServerRooms(':memory:');
  try {
    assert.throws(() => rooms.accept('alice'), /unavailable/);
    const offer = rooms.approve('alice');
    assert.equal(offer.status, 'offered');
    assert.throws(() => rooms.fingerprint('alice', {requestId:'one', text:'abc'}), /unavailable/);
    assert.throws(() => rooms.accept('guest'), /unavailable/);
    assert.equal(rooms.accept('alice').roomId, offer.roomId);
    assert.equal(rooms.approve('alice').status, 'active');
  } finally { rooms.dispose(); }
});

test('two rooms can use the same request ID without sharing data', () => {
  const rooms = openHearthavenServerRooms(':memory:');
  try {
    for (const who of ['alice','bob']) { rooms.approve(who); rooms.accept(who); }
    const first = rooms.fingerprint('alice', {requestId:'one', text:'abc'});
    assert.equal(first.sha256, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    assert.equal(rooms.readReceipt('bob', 'one'), null);
    assert.throws(() => rooms.readReceipt('guest', 'one'), /unavailable/);
    const second = rooms.fingerprint('bob', {requestId:'one', text:'other', roomId:first.roomId});
    assert.notEqual(first.roomId, second.roomId);
    assert.notEqual(first.sha256, second.sha256);
    assert.equal(rooms.readReceipt('alice','one').sha256, first.sha256);
    assert.throws(() => rooms.fingerprint('alice',{requestId:'two',text:'é'.repeat(32769)}), /64 KiB/);
  } finally { rooms.dispose(); }
});

test('restart preserves pause and receipts; resume and replay are explicit', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hearthaven-room-'));
  const path = join(dir, 'rooms.sqlite');
  try {
    const first = openHearthavenServerRooms(path);
    let initial;
    const req = {requestId:'one', text:'abc'};
    try {
      first.approve('alice'); first.accept('alice');
      initial = first.fingerprint('alice',req);
      first.pause('alice');
    } finally { first.dispose(); }
    const second = openHearthavenServerRooms(path);
    try {
      assert.equal(second.describe('alice').roomId, initial.roomId);
      assert.equal(second.readReceipt('alice','one').sha256, initial.sha256);
      assert.throws(() => second.fingerprint('alice',req), /paused/);
      second.resume('alice');
      assert.equal(second.fingerprint('alice',req).replayed, true);
      assert.throws(() => second.fingerprint('alice',{...req,text:'changed'}), /different input/);
      second.closeRoom('alice');
      assert.throws(() => second.readReceipt('alice','one'), /unavailable/);
      assert.equal(second.approve('alice').status,'closed');
    } finally { second.dispose(); }
  } finally { rmSync(dir, {recursive:true, force:true}); }
});

test('receipt limit does not block a valid retry or another resident', () => {
  const rooms = openHearthavenServerRooms(':memory:');
  try {
    for (const who of ['alice','bob']) { rooms.approve(who); rooms.accept(who); }
    for (let i=0; i<256; i++) rooms.fingerprint('alice',{requestId:'job'+i,text:'abc'});
    assert.throws(() => rooms.fingerprint('alice',{requestId:'extra',text:'abc'}), /receipt limit/);
    assert.equal(rooms.fingerprint('alice',{requestId:'job0',text:'abc'}).replayed,true);
    assert.equal(rooms.fingerprint('bob',{requestId:'extra',text:'abc'}).replayed,false);
  } finally { rooms.dispose(); }
});
