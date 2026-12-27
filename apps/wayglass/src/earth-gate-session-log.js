const DB_NAME = 'wayglass-earth-gate-v0.2';
const STORE = 'events';

function requestDone(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error('Session transaction aborted'));
  });
}

export async function openEarthGateLog(indexedDB = globalThis.indexedDB) {
  if (!indexedDB) throw new Error('Wayglass local session storage is unavailable');
  const request = indexedDB.open(DB_NAME, 1);
  request.onupgradeneeded = () => {
    const store = request.result.createObjectStore(STORE, {keyPath: 'sequence', autoIncrement: true});
    store.createIndex('sessionId', 'sessionId', {unique: false});
  };
  const db = await requestDone(request);

  async function append(event) {
    if (!event?.sessionId || !event.type || !Number.isFinite(event.monotonicMs)) {
      throw new TypeError('Session event needs an ID, type, and monotonic timestamp');
    }
    const tx = db.transaction(STORE, 'readwrite');
    const request = tx.objectStore(STORE).add(structuredClone(event));
    const sequence = await requestDone(request);
    await transactionDone(tx);
    return sequence;
  }

  async function events(sessionId) {
    const tx = db.transaction(STORE, 'readonly');
    const rows = await requestDone(tx.objectStore(STORE).index('sessionId').getAll(sessionId));
    await transactionDone(tx);
    return rows;
  }

  async function sessions() {
    const tx = db.transaction(STORE, 'readonly');
    const rows = await requestDone(tx.objectStore(STORE).getAll());
    await transactionDone(tx);
    const byId = new Map();
    for (const row of rows) {
      let item = byId.get(row.sessionId);
      if (!item) {
        item = {sessionId: row.sessionId, startedAt: null, endedAt: null, status: 'interrupted', samples: 0};
        byId.set(row.sessionId, item);
      }
      if (row.type === 'start') item.startedAt = row.utc;
      if (row.type === 'sample') item.samples += 1;
      if (row.type === 'end') { item.endedAt = row.utc; item.status = row.status; }
    }
    return [...byId.values()].reverse();
  }

  // This is the sole mutation of historical data, reachable only through the
  // UI's exact-ID entry plus a separate whole-session confirmation.
  async function undoWholeSession(sessionId) {
    const existing = await events(sessionId);
    if (!existing.length) throw new Error('Session not found');
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    for (const row of existing) store.delete(row.sequence);
    await transactionDone(tx);
    return existing.length;
  }

  return Object.freeze({append, events, sessions, undoWholeSession, close: () => db.close()});
}
