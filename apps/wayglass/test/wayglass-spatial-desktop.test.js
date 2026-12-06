import test from 'node:test';
import assert from 'node:assert/strict';
import {fitSpatialWindow,selectSpatialWindow,readLayout} from '../src/spatial-desktop.js';

test('an explicit room link takes focus over a restored workspace',()=>{
  const priorStorage=globalThis.localStorage,priorWidth=globalThis.innerWidth,priorHeight=globalThis.innerHeight;
  globalThis.innerWidth=1440;globalThis.innerHeight=900;
  globalThis.localStorage={getItem:key=>key==='wayglass.spatial-desktop/v2'?JSON.stringify({
    schema:key,active:1,nextId:3,spaces:[{focused:2,windows:[
      {id:2,surface:'watercolor',minimized:false,width:800,height:600,x:20,y:20}]},{focused:null,windows:[]}],
  }):null};
  try{
    const surfaces=[{surface_id:'watercolor'},{surface_id:'library'}];
    const layout=readLayout(surfaces,'library','library');
    assert.equal(layout.spaces[0].focused,3);
    assert.equal(layout.spaces[0].windows.at(-1).surface,'library');
    assert.equal(layout.nextId,4);
    const reopened=readLayout(surfaces,'library','watercolor');
    assert.equal(reopened.spaces[0].focused,2);
    assert.equal(reopened.spaces[0].windows.length,1);
  }finally{
    globalThis.localStorage=priorStorage;globalThis.innerWidth=priorWidth;globalThis.innerHeight=priorHeight;
  }
});

test('an old desktop window stays within the usable desktop, not behind the dock',()=>{
  const record={x:1120,y:780,width:960,height:700};
  assert.deepEqual(fitSpatialWindow(record,{width:920,height:560}),{width:896,height:536,x:12,y:12});
  assert.deepEqual(record,{x:1120,y:780,width:960,height:700});
  assert.deepEqual(fitSpatialWindow(record,{width:1440,height:900}),{width:960,height:700,x:468,y:188});
});

test('invalid stored coordinates and dimensions fall back to a recoverable window',()=>{
  assert.deepEqual(fitSpatialWindow({x:Infinity,y:'?',width:null,height:0},{width:860,height:460}),
    {width:320,height:240,x:12,y:12});
});

test('minimizing the active app does not leave it the workspace focus',()=>{
  const a={id:1,minimized:false},b={id:2,minimized:true},c={id:3,minimized:false};
  assert.equal(selectSpatialWindow({focused:2,windows:[a,b,c]}),c);
  assert.equal(selectSpatialWindow({focused:1,windows:[a,b,c]}),a);
  assert.equal(selectSpatialWindow({focused:2,windows:[b]}),null);
});
