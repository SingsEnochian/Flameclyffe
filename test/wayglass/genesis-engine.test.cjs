'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const g=require('../../lib/wayglass-genesis-engine.cjs');
test('deterministic genesis and evolution',()=>{const a=g.createWorld({id:'atlas'}),b=g.createWorld({id:'atlas'});assert.deepEqual(g.evolve(a,{op:'step'}),g.evolve(b,{op:'step'}));assert.equal(a.tick,0);assert.equal(g.evolve(a,{op:'step'}).value,1)});
test('law adoption requires authority and current version',()=>{const w=g.createWorld({id:'atlas'}),c={op:'adoptLaw',expectedVersion:0,law:{delta:3,capacity:10}};assert.throws(()=>g.evolve(w,c),/authorized/);const n=g.evolve(w,c,{authorizeLaw:()=>true});assert.equal(g.evolve(n,{op:'step'}).value,3);assert.throws(()=>g.evolve(n,c,{authorizeLaw:()=>true}),/stale/)});
test('inheritance, renewal and anchored return',()=>{let w=g.createWorld({id:'atlas',identity:['keeper'],wonder:['what next?']});w=g.evolve(w,{op:'step'});const child=g.fork(w,'child');assert.deepEqual(child.identity,w.identity);assert.equal(child.parent.receipt,w.receipts.at(-1).digest);const n=g.evolve(w,{op:'renew'});assert.equal(n.epoch,1);assert.equal(n.tick,0);assert.deepEqual(n.wonder,w.wonder);const p=g.checkpoint(n);assert.deepEqual(g.restore(p,{id:p.id,head:p.head}),n);assert.throws(()=>g.restore(p,{id:p.id,head:'wrong'}),/anchor/)});
test('tampering rejected',()=>{const w=g.createWorld({id:'atlas'});const bad=JSON.parse(JSON.stringify(w));bad.value=99;assert.equal(g.verify(bad),false);assert.throws(()=>g.evolve(bad,{op:'step'}),/continuity/)});
