import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createEightfoldLoom,restoreEightfoldLoom} from './eightfold-loom.mjs';
import {createCellEcology} from './wtl-cell-ecology.js';

const measurement=(p,id='control-1')=>({...p,jobId:id,backend:'local-control',source:'local-control',counts:{'000':64,'111':64},orderedShots:[...Array(64).fill('000'),...Array(64).fill('111')]});
test('embedded QASM has real line endings',()=>{
  const p=createEightfoldLoom().prepare();
  assert.ok(p.qasm.includes('\nqubit[3]'));
  assert.ok(!p.qasm.includes('\\n'));
});
test('full state replay rejects altered developmental evidence',()=>{
  const loom=createEightfoldLoom();loom.accept(measurement(loom.prepare()));
  const snapshot=JSON.parse(JSON.stringify(loom.snapshot()));
  assert.deepEqual(restoreEightfoldLoom(snapshot).snapshot(),snapshot);
  snapshot.history[0].neural.state[0]=123;
  assert.throws(()=>restoreEightfoldLoom(snapshot),/replay|state|integrity/i);
});
test('per-cell reciprocal exchange, Observer and next circuit',()=>{
  const observations=[],loom=createEightfoldLoom({observe:e=>observations.push(e)});
  const p=loom.prepare(),r=loom.accept(measurement(p));
  assert.equal(r.witness.shots,128);
  assert.ok(r.cellular.exchange.length>=4);
  assert.ok(r.cellular.exchange.every(x=>x.id&&Number.isFinite(x.response)&&x.mobius.closed_with_reversed_edge));
  assert.notEqual(r.becoming.nextQasm,p.qasm);
  assert.equal(observations.at(-1).status,'completed');
  assert.equal(r.withness.exchange.includes('cellular:quantum'),true);
});
test('invalid ordered shots and duplicates do not advance state',()=>{
  const loom=createEightfoldLoom(),p=loom.prepare(),before=loom.snapshot();
  assert.throws(()=>loom.accept({...measurement(p),orderedShots:Array(128).fill('000')}));
  assert.deepEqual(loom.snapshot(),before);
  const m=measurement(p);loom.accept(m);const next=loom.prepare();
  assert.throws(()=>loom.accept({...m,cycle:next.cycle}));
});
test('Observer failure cannot undo a committed measurement',()=>{
  const loom=createEightfoldLoom({observe:()=>{throw Error('observer unavailable');}});
  assert.doesNotThrow(()=>loom.accept(measurement(loom.prepare())));
  assert.equal(loom.snapshot().history.length,1);
});
test('Feather blocks development and configurable budgets survive recovery',()=>{
  const loom=createEightfoldLoom({config:{maxStates:2048,cellOptions:{maxCells:32}}});
  loom.prepare();loom.feather();assert.throws(()=>loom.accept(measurement({cycle:1})),/Feather/);
  const restored=restoreEightfoldLoom(JSON.parse(JSON.stringify(loom.snapshot())));
  assert.throws(()=>restored.prepare(),/Feather/);restored.resume();
  assert.equal(restored.snapshot().config.maxStates,2048);
});
test('different per-cell measurements alter Möbius response and inherited state',()=>{
  const a=createEightfoldLoom(),b=createEightfoldLoom();
  const left=a.accept(measurement(a.prepare()));
  const right=b.accept({...measurement(b.prepare()),counts:{'000':128},orderedShots:Array(128).fill('000')});
  assert.notDeepEqual(left.cellular.exchange.map(x=>x.response),right.cellular.exchange.map(x=>x.response));
  assert.ok(left.cellular.snapshot.events.some(x=>x.type==='measurement-coupling'));
  assert.ok(left.neural.links.length>8,'topology can grow beyond the initial ring');
});
test('ecology continues authoring after historical lifetime quotas',()=>{
  const ecology=createCellEcology({maxCells:4,renewalAge:10000});
  ecology.plant('a','explorer',0,0);ecology.plant('b','explorer',.5,0);
  for(let i=0;i<660;i++)ecology.step();
  const s=ecology.snapshot();
  assert.ok(s.programs.length>128);assert.ok(s.harmonicDialogues.length>128);assert.ok(s.projectDecisions.length>32);
});
