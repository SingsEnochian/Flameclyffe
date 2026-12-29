import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {makeSomaNovaDraft} from '../src/surfaces/soma-nova-language.js';
const require=createRequire(import.meta.url);
const {previewWyrdruneRitual}=require('../../../lib/wayglass-wyrdrune-ritual.cjs');

test('every Soma Nova wizard gesture produces executable preview WTL',async()=>{
  for(const gesture of ['listen','weave','illuminate']){
    const source=makeSomaNovaDraft({subject:'light and relation',gesture});
    const result=await previewWyrdruneRitual(source);
    assert.equal(result.status,'preview-only',gesture);
    assert.ok(result.phaseReceipts.length>0,gesture);
  }
});

test('Soma Nova safely quotes author supplied text',async()=>{
  const source=makeSomaNovaDraft({subject:'" }\n fire()',gesture:'listen'});
  const result=await previewWyrdruneRitual(source);
  assert.equal(result.status,'preview-only');
  assert.throws(()=>makeSomaNovaDraft({subject:' ',gesture:'listen'}),TypeError);
  assert.throws(()=>makeSomaNovaDraft({subject:'light',gesture:'execute'}),TypeError);
});
