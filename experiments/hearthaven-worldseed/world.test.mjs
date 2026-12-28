import {openWorld} from './world.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=mkdtempSync(join(tmpdir(),'worldseed-'));
try{const p=join(dir,'state.json');let t=100;const w=openWorld(p,()=>t);w.move('participant-a',[1,0,0],0);w.move('participant-b',[2,0,0],1);assert.throws(()=>w.move('participant-a',[3,0,0],1));t=200;const r=openWorld(p,()=>t).snapshot();assert.deepEqual(r.objects.chair,[2,0,0]);assert.equal(r.elapsed,100);assert.equal(r.events.length,2);console.log('Worldseed checks passed')}finally{rmSync(dir,{recursive:true,force:true})}
