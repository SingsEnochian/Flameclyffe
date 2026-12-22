#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { verifyReturnTaskSelectionReceipt } = require('../lib/wayglass-return-task-selection.cjs');

const inputPath = process.argv[2];
const receiptPath = process.argv[3];
const verificationFlag = process.argv.indexOf('--verification');
const verificationPath = verificationFlag >= 0 ? process.argv[verificationFlag + 1] : null;

if (!inputPath || !receiptPath || inputPath.startsWith('--') || receiptPath.startsWith('--')) {
  console.error(
    'Usage: node scripts/wayglass-verify-return-trial-004.mjs INPUT.json RECEIPT.json '
      + '[--verification VERIFICATION.json]',
  );
  process.exit(64);
}

const input = JSON.parse(await fs.readFile(inputPath, 'utf8'));
const transport = JSON.parse(await fs.readFile(receiptPath, 'utf8'));
const verification = verifyReturnTaskSelectionReceipt({
  stop_receipt: input.stop_receipt,
  continuation_packet: input.continuation_packet,
  preflight: transport.selection_preflight,
  receipt: transport.contract_receipt,
});

const output = Object.freeze({
  schema: 'wayglass.return-trial-004-cold-verification/v0.1',
  verified: verification.verified,
  evidence_scope: verification.evidence_scope,
  selected_task_id: verification.verified ? verification.selected_task_id : null,
  live_model_verified: verification.verified && verification.evidence_scope === 'live',
  transport_fixture_verified: verification.verified && verification.evidence_scope === 'fixture',
  receipt_hash: verification.receipt_hash,
  request_hash: verification.request_hash,
  blocking: verification.blocking,
  verification_hash: verification.verification_hash,
  canon_commit: false,
  identity_commit: false,
  authority_grant: false,
});

const serialised = JSON.stringify(output, null, 2) + '\n';
if (verificationPath) {
  await fs.mkdir(path.dirname(path.resolve(verificationPath)), { recursive: true });
  const temporary = path.resolve(verificationPath) + '.tmp-' + process.pid;
  await fs.writeFile(temporary, serialised, { mode: 0o600 });
  await fs.rename(temporary, path.resolve(verificationPath));
}
process.stdout.write(serialised);
process.exitCode = output.verified ? 0 : 2;
