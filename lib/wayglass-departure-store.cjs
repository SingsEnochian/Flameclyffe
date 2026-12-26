'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createHash, randomUUID } = require('node:crypto');
const digest = text => createHash('sha256').update(text).digest('hex');

// Local host custody of departure evidence, never acceptance of a deed or identity.
function createDepartureStore({ directory = process.env.WAYGLASS_DATA_DIR || path.join(os.homedir(), '.wayglass', 'departures') } = {}) {
  function read(storageId, worldId, participantId) {
    if (!/^[a-f0-9]{64}$/.test(storageId || '')) throw new Error('Invalid storage receipt id.');
    const raw = fs.readFileSync(path.join(directory, storageId + '.json'), 'utf8');
    if (digest(raw) !== storageId) throw new Error('Departure storage integrity failure.');
    const departure = JSON.parse(raw);
    if (departure.world_id !== worldId || departure.participant_id !== participantId) throw new Error('Departure storage binding mismatch.');
    return departure;
  }
  function save(departure) {
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
    const raw = JSON.stringify(departure);
    const storageId = digest(raw);
    const target = path.join(directory, storageId + '.json');
    const temporary = path.join(directory, '.' + randomUUID() + '.tmp');
    const fd = fs.openSync(temporary, 'wx', 0o600);
    try { fs.writeFileSync(fd, raw); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    try {
      // Publish an immutable complete file; never overwrite existing evidence.
      try { fs.linkSync(temporary, target); } catch (error) {
        if (process.platform === 'win32' && ['EPERM','ENOTSUP'].includes(error.code)) {
          // Same-directory File.Move refuses replacement. Verify any existing winner below.
          const shell = path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe');
          require('node:child_process').execFileSync(shell, ['-NoProfile','-NonInteractive','-Command', `
            $ErrorActionPreference = 'Stop'
            try { [IO.File]::Move($env:WG_FROM, $env:WG_TO) }
            catch [IO.IOException] { if (![IO.File]::Exists($env:WG_TO)) { throw } }
            exit 0
          `], { windowsHide: true, env: { ...process.env, WG_FROM: path.resolve(temporary), WG_TO: path.resolve(target) } });
        } else if (error.code !== 'EEXIST') throw error;
      }
    } finally { fs.rmSync(temporary, {force:true}); }
    read(storageId, departure.world_id, departure.participant_id);
    return { schema: 'wayglass.storage-receipt/v0.1', storage_id: storageId, departure_receipt_id: departure.stop_receipt.receipt_id,
      persisted: true, durability: 'local-file-fsync', binding: 'caller-declared-local-host', canon_commit: false, authority_grant: false };
  }
  return { save, read };
}
module.exports = { createDepartureStore };
