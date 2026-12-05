import test from 'node:test';
import assert from 'node:assert/strict';
import {fitSpatialWindow,selectSpatialWindow} from '../src/spatial-desktop.js';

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
