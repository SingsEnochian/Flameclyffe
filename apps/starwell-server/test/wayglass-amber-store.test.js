'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {createAmberRoomStore}=require('../wayglass/amber-room-store.cjs');

test('Amber room survives a new store instance and refuses stale writes',async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'wayglass-amber-'));
  const file=path.join(dir,'room.json');
  try{
    const first=createAmberRoomStore({file});
    assert.equal((await first.read()).revision,0);
    const saved=await first.save({revision:0,messages:[{role:'user',content:'Hello'}]});
    assert.equal(saved.revision,1);
    const returned=await createAmberRoomStore({file}).read();
    assert.equal(returned.participant_id,'wayglass');
    assert.equal(returned.speaking_place_id,'amber');
    assert.deepEqual(returned.messages,[{role:'user',content:'Hello'}]);
    await assert.rejects(first.save({revision:0,messages:[]}),{status:409});
  }finally{await fs.rm(dir,{recursive:true,force:true});}
});
