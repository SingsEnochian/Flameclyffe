import test from 'node:test';
import assert from 'node:assert/strict';
import {LIVING_MATERIAL_THEMES,readLivingMaterialTheme,applyLivingMaterialTheme,installMaterialLayout} from '../src/living-material-theme.js';
import {resolveWayglassEntry,WAYGLASS_ENTRY_SURFACE} from '../src/wayglass-entry.js';

test('a fresh, unavailable or invalid preference loads the native material default',()=>{
  assert.equal(readLivingMaterialTheme({}),'mythogenesis');
  assert.equal(readLivingMaterialTheme({get localStorage(){throw Error('blocked');}}),'mythogenesis');
  for(const value of ['__proto__','constructor','old-missing-skin'])
    assert.equal(readLivingMaterialTheme({localStorage:{getItem:()=>value}}),'mythogenesis');
});
test('a docked side keel reserves width while only overhead tools reduce the membrane height',()=>{
 const values=[];let measure,aside=true;
 const helm={offsetHeight:650,getBoundingClientRect:()=>({right:170})},dock={offsetHeight:50};
 const root={style:{setProperty:(key,value)=>values.push([key,value])}};
 const scope={document:{querySelector:()=>({getBoundingClientRect:()=>({left:aside?186:10})})},
  ResizeObserver:class{constructor(callback){measure=callback;}observe(){}disconnect(){}},addEventListener(){},removeEventListener(){}};
 const dispose=installMaterialLayout({helm,dock,root,scope});assert.equal(values.at(-1)[1],'114px');
 aside=false;measure();assert.equal(values.at(-1)[1],'764px');dispose();
});
test('every retained material choice reaches the room architecture and optical event together',()=>{
  let stored;const events=[];const root={dataset:{}};
  const scope={localStorage:{getItem:()=>stored,setItem:(key,value)=>{assert.equal(key,'wayglass.livingTheme');stored=value;}},
    CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail;}},dispatchEvent:event=>events.push(event)};
  for(const theme of Object.keys(LIVING_MATERIAL_THEMES)){
    applyLivingMaterialTheme(theme,{root,scope});
    assert.equal(root.dataset.wgMaterialArchitecture,'faeberpunk');
    assert.equal(root.dataset.wgLivingTheme,theme);
    assert.equal(readLivingMaterialTheme(scope),theme);
    assert.deepEqual(events.at(-1).detail,{theme});
    assert.equal(events.at(-1).type,'wayglass:living-theme');
  }
  const before=JSON.stringify(root);
  assert.throws(()=>applyLivingMaterialTheme('__proto__',{root,scope}),/Unknown/);
  assert.equal(JSON.stringify(root),before);
});
test('a storage write failure preserves the visible selection and dispatches the optical change',()=>{
  const root={dataset:{}};let changed;
  applyLivingMaterialTheme('stonewood',{root,scope:{localStorage:{setItem:()=>{throw Error('quota');}},
    CustomEvent:class{constructor(type,{detail}){this.detail=detail;}},dispatchEvent:e=>{changed=e.detail;}}});
  assert.equal(root.dataset.wgLivingTheme,'stonewood');assert.deepEqual(changed,{theme:'stonewood'});
});
test('registered room names, full IDs and established aliases reach the same real room',()=>{
  const available=[WAYGLASS_ENTRY_SURFACE,'wayglass:universal-codex','wayglass:living-observer','wayglass:writing-room'];
  for(const [short,name] of [['codex','universal-codex'],['observer','living-observer'],['writing','writing-room']]){
    for(const room of [short,name,'wayglass:'+name])
      assert.equal(resolveWayglassEntry({available,room}).surface_id,'wayglass:'+name);
  }
  for(const room of ['unregistered','__proto__','constructor'])
    assert.equal(resolveWayglassEntry({available,room}).surface_id,WAYGLASS_ENTRY_SURFACE);
});
