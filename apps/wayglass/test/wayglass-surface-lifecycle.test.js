import test from 'node:test';
import assert from 'node:assert/strict';
import { registerWayglassSurface, mountWayglassSurface, unmountWayglassSurface } from '../src/surface-registry.js';

test('switching Wayglass rooms invokes instrument teardown exactly once per exit', async () => {
  const history=[], root={};
  registerWayglassSurface({
    surface_id:'test:living-observer-lifecycle',
    mount: async () => { history.push('observer:mount'); return () => history.push('observer:cleanup'); },
  });
  registerWayglassSurface({
    surface_id:'test:plain-room-lifecycle',
    mount: async () => { history.push('room:mount'); },
  });
  await mountWayglassSurface('test:living-observer-lifecycle',root);
  await mountWayglassSurface('test:plain-room-lifecycle',root);
  await mountWayglassSurface('test:plain-room-lifecycle',root);
  assert.deepEqual(history,['observer:mount','observer:cleanup','room:mount','room:mount']);
});

test('unknown rooms do not tear down an active view', async () => {
  const history=[],root={};
  registerWayglassSurface({
    surface_id:'test:observer-no-destructive-unknown',
    mount:()=>()=>history.push('cleanup'),
  });
  await mountWayglassSurface('test:observer-no-destructive-unknown',root);
  await assert.rejects(mountWayglassSurface('nonexistent:room',root),/Unknown Wayglass surface/);
  assert.deepEqual(history,[]);
});

test('closing a spatial window tears down its active surface and clears the root', async () => {
  const history=[];
  const root={replaceChildren:()=>history.push('clear')};
  registerWayglassSurface({
    surface_id:'test:spatial-close-lifecycle',
    mount:()=>()=>history.push('cleanup'),
  });
  await mountWayglassSurface('test:spatial-close-lifecycle',root);
  unmountWayglassSurface(root);
  unmountWayglassSurface(root);
  assert.deepEqual(history,['cleanup','clear','clear']);
});

test('two application roots keep independent mounts and teardown', async () => {
  const history=[];
  const writing={replaceChildren:()=>history.push('writing:clear')};
  const watercolor={replaceChildren:()=>history.push('watercolor:clear')};
  registerWayglassSurface({
    surface_id:'test:spatial-writing',
    mount:()=>{history.push('writing:mount');return ()=>history.push('writing:cleanup');},
  });
  registerWayglassSurface({
    surface_id:'test:spatial-watercolor',
    mount:()=>{history.push('watercolor:mount');return ()=>history.push('watercolor:cleanup');},
  });
  await mountWayglassSurface('test:spatial-writing',writing);
  await mountWayglassSurface('test:spatial-watercolor',watercolor);
  unmountWayglassSurface(writing);
  assert.deepEqual(history,['writing:mount','watercolor:mount','writing:cleanup','writing:clear']);
  unmountWayglassSurface(watercolor);
  assert.deepEqual(history.at(-2), 'watercolor:cleanup');
});
