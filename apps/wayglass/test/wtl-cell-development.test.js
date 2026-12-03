import test from 'node:test';
import assert from 'node:assert/strict';
import {createCellTissue,restoreDevelopmentalTissue} from '../src/wtl-cell-tissue.js';
test('developmental actors have independent clocks, dormancy and lossless Feather',()=>{
 const t=createCellTissue();t.spawn({id:'a',role:'explorer'});t.spawn({id:'b',role:'explorer'});
 t.activateDevelopment({capacity:12});t.signal('a','b','offer',{source:'peer'});
 t.activity('a',{intention:'offer',response:.2});
 assert.deepEqual(t.snapshot().development.clocks,{a:'1',b:'0'});
 t.dormancy('b');assert.equal(t.activity('b').dormant,true);
 t.tick();assert.equal(t.cell('b').state,'dormant');assert.equal(t.snapshot().development.clocks.b,'0');
 t.feather();assert.equal(t.cell('b').signals.length,1);t.resume();t.dormancy('b',false);
 const heard=t.activity('b');assert.equal(heard.message.from,'a');
 const copy=restoreDevelopmentalTissue(t.exportState());
 assert.deepEqual(copy.snapshot(),t.snapshot());
 copy.activity('a');assert.notDeepEqual(copy.snapshot(),t.snapshot());
});
test('revisable concurrent capacity and independent identifiers allow deep retained ancestry',()=>{
 const t=createCellTissue();t.spawn({id:'ancestor',role:'explorer'});t.activateDevelopment({capacity:2});
 let parent=t.divideDevelopment('ancestor').id;
 assert.throws(()=>t.divideDevelopment('ancestor'),/capacity/);
 t.configureResources({capacity:350});
 for(let i=0;i<270;i++){
  for(let j=0;j<10;j++)t.activity(parent,{intention:'rest'});
  const child=t.divideDevelopment(parent);assert.equal(child.parent_id,parent);parent=child.id;
 }
 assert.equal(t.snapshot().cells.length,272);
 assert.ok(parent.length<32);
 assert.equal(t.snapshot().events.filter(e=>e.type==='birth').length,272);
 t.configureResources({capacity:1});assert.equal(t.snapshot().cells.length,272);
 assert.deepEqual(restoreDevelopmentalTissue(t.exportState()).snapshot(),t.snapshot());
});
test('legacy mode retains its original event and stop representation',()=>{
 const t=createCellTissue();t.spawn({id:'a',role:'explorer'});t.spawn({id:'b',role:'explorer'});
 t.signal('a','b','pulse');t.feather();
 assert.equal(t.snapshot().schema,'wayglass.wtl-cell-tissue/v0.1');
 assert.equal(t.snapshot().cells[1].signals.length,0);
 assert.equal(Object.hasOwn(t.snapshot(),'development'),false);
});
