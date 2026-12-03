import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {setImmediate as yieldToHost} from 'node:timers/promises';
import kernelModule from '../../lib/wayglass-loom-kernel.cjs';
import {createEightfoldLoom,replayDevelopingEightfoldJournal} from '../../apps/wayglass/src/eightfold-loom.mjs';
test('host HTTP remains responsive while every historical transition still executes and verifies',async()=>{
 const kernel=await kernelModule.createLoomKernel(),loom=createEightfoldLoom({observe:()=>{}}),ancestor=loom.snapshot();
 loom.activateDevelopment({}, {kernel});
 for(let i=0;i<20;i++)await loom.developmentCommand({kind:'advance',organ:'neural'});
 const expected=loom.snapshot();let finished=false,respondedDuringReplay=false;
 const server=createServer((_req,res)=>res.end('host ready'));
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const response=fetch('http://127.0.0.1:'+server.address().port).then(async response=>{assert.equal(await response.text(),'host ready');respondedDuringReplay=!finished;});
  let verified=0;
  const replay=await replayDevelopingEightfoldJournal({ancestor,activation:expected.activation,records:expected.events},{kernel,yieldControl:yieldToHost,
   verifyTransition:({loom,record})=>{verified++;assert.equal(loom.snapshot().events.length,record.sequence);}});
  finished=true;await response;
  assert.equal(respondedDuringReplay,true);assert.equal(verified,20);assert.deepEqual(replay.snapshot(),expected);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
