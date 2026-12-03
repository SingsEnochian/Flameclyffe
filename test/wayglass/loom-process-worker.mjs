import {openLoomRuntime} from '../../lib/wayglass-loom-runtime.mjs';
import {createEightfoldLoom} from '../../apps/wayglass/src/eightfold-loom.mjs';
const directory=process.argv[2];
const owner=await openLoomRuntime({directory,ancestor:createEightfoldLoom({observe:()=>{}}).snapshot()});
await owner.command({kind:'advance',organ:'neural'});await owner.command({kind:'prepare'});await owner.command({kind:'hold'});
const checkpoint=await owner.checkpoint();
process.send({stateDigest:checkpoint.stateDigest,sequence:checkpoint.journal.sequence});
// The parent kills this process. Do not install an exit handler that could turn
// a crash-recovery test into a graceful checkpoint test.
setInterval(()=>{},1000);
