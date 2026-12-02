import {resolve} from 'node:path';
import receipt from '../apps/wayglass/build-receipt.cjs';
const [baseUrl,stagedRoot,expectedHead]=process.argv.slice(2);
if(!baseUrl||!stagedRoot||!expectedHead)throw Error('Usage: node scripts/verify-wayglass-installation.mjs BASE_URL STAGED_ROOT EXPECTED_CANONICAL_SHA');
console.log(JSON.stringify(await receipt.verifyServedBuild({baseUrl,stagedRoot:resolve(stagedRoot),expectedHead})));
