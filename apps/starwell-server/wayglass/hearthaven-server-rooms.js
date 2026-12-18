const { DatabaseSync } = require('node:sqlite');
const { createHash, randomUUID } = require('node:crypto');

const sha256 = text => createHash('sha256').update(text, 'utf8').digest('hex');
const id = value => {
  if (typeof value !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9:_-]{0,95}$/.test(value))
    throw new TypeError('Invalid identifier');
  return value;
};

// Server-only. Resolve principalId through the host's authenticated identity mapping,
// never a browser/MCP payload, display name, route label or guest invite.
// approve() is a host control-plane operation, not a resident action.
// Use a private host-owned DB directory. The DB owner is not excluded by this module.
function openHearthavenServerRooms(filename) {
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 2500;
    CREATE TABLE IF NOT EXISTS hearthaven_server_rooms (
      principal TEXT PRIMARY KEY NOT NULL,
      room_id TEXT UNIQUE NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('offered','active','paused','closed'))
    ) STRICT;
    CREATE TABLE IF NOT EXISTS hearthaven_server_room_receipts (
      room_id TEXT NOT NULL REFERENCES hearthaven_server_rooms(room_id),
      request_id TEXT NOT NULL,
      input_digest TEXT NOT NULL,
      byte_count INTEGER NOT NULL,
      PRIMARY KEY(room_id,request_id)
    ) STRICT;
  `);
  const room = db.prepare('SELECT room_id, status FROM hearthaven_server_rooms WHERE principal = ?');
  const offer = db.prepare("INSERT INTO hearthaven_server_rooms VALUES (?, ?, 'offered') ON CONFLICT(principal) DO NOTHING");
  const update = db.prepare('UPDATE hearthaven_server_rooms SET status = ? WHERE principal = ? AND status = ?');
  const receipt = db.prepare('SELECT input_digest, byte_count FROM hearthaven_server_room_receipts WHERE room_id = ? AND request_id = ?');
  const insert = db.prepare('INSERT INTO hearthaven_server_room_receipts VALUES (?, ?, ?, ?)');
  const count = db.prepare('SELECT count(*) AS n FROM hearthaven_server_room_receipts WHERE room_id = ?');
  function describe(principalId) {
    const result = room.get(id(principalId));
    return result ? { roomId: result.room_id, status: result.status } : null;
  }
  function transition(principalId, from, to) {
    const principal = id(principalId);
    if (update.run(to, principal, from).changes !== 1) throw new Error('Room transition unavailable');
    return describe(principal);
  }
  function requireRoom(principalId) {
    const principal = id(principalId);
    const own = room.get(principal);
    if (!own || own.status === 'offered' || own.status === 'closed') throw new Error('Room unavailable');
    return own;
  }
  return Object.freeze({
    approve(principalId) {
      const principal = id(principalId);
      offer.run(principal, randomUUID());
      return describe(principal);
    },
    describe,
    accept: principal => transition(principal, 'offered', 'active'),
    pause: principal => transition(principal, 'active', 'paused'),
    resume: principal => transition(principal, 'paused', 'active'),
    closeRoom(principalId) {
      const principal = id(principalId);
      const closed = db.prepare("UPDATE hearthaven_server_rooms SET status = 'closed' WHERE principal = ? AND status != 'closed'");
      closed.run(principal);
      return describe(principal);
    },
    readReceipt(principalId, requestId) {
      const own = requireRoom(principalId);
      const key = id(requestId);
      const row = receipt.get(own.room_id, key);
      return row ? { roomId: own.room_id, requestId: key, sha256: row.input_digest, bytes: row.byte_count } : null;
    },
    // One deliberately bounded job: fingerprint supplied text. No shell, file mounts,
    // network calls, provider calls, arbitrary code, or access to a different room.
    fingerprint(principalId, { requestId, text }) {
      const key = id(requestId);
      if (typeof text !== 'string' || text.length > 65536 || Buffer.byteLength(text, 'utf8') > 65536)
        throw new TypeError('Text must be at most 64 KiB');
      db.exec('BEGIN IMMEDIATE');
      try {
        const own = requireRoom(principalId);
        if (own.status !== 'active') throw new Error('Room is paused');
        const previous = receipt.get(own.room_id, key);
        const digest = sha256(text);
        const bytes = Buffer.byteLength(text, 'utf8');
        if (previous && (previous.input_digest !== digest || previous.byte_count !== bytes))
          throw new Error('Request ID already used with different input');
        if (!previous) {
          if (count.get(own.room_id).n >= 256) throw new Error('Room receipt limit reached');
          insert.run(own.room_id, key, digest, bytes);
        }
        db.exec('COMMIT');
        return { roomId: own.room_id, requestId: key, sha256: digest, bytes, replayed: Boolean(previous) };
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    dispose: () => db.close(),
  });
}

module.exports = { openHearthavenServerRooms };
