import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import { selectLocalModel, isWayglassHostHealthy, probePasswordlessLocalRoutes, FIRST_CONTACT_URL, HOST_HEALTH_URL } from '../../../scripts/wayglass-local.mjs';

test('local launch prioritises the compact Qwen model, then Ornith and Codebooga', () => {
  assert.equal(selectLocalModel(['codebooga:latest', 'ornith-1.5:9b','qwen3.5:4b']), 'qwen3.5:4b');
  assert.equal(selectLocalModel(['codebooga:latest', 'ornith-1.5:9b']), 'ornith-1.5:9b');
  assert.equal(selectLocalModel(['codebooga:latest']), 'codebooga:latest');
  assert.equal(selectLocalModel([]), null);
});
test('explicit local model binding is not overridden by detection', () => {
  assert.equal(selectLocalModel(['ornith-1.5:9b'], 'owned:preferred'), 'owned:preferred');
});


test('First Contact launcher opens Watercolor entry without stale Observer room query', () => {
  assert.equal(FIRST_CONTACT_URL, 'http://127.0.0.1:5186/');
  assert.doesNotMatch(FIRST_CONTACT_URL, /room=observer/);
});

test('Wayglass host readiness does not depend on private model route catalogue', () => {
  assert.equal(HOST_HEALTH_URL, 'http://127.0.0.1:3000/api/v1/wayglass/healthz');
  assert.equal(isWayglassHostHealthy({schema:'wayglass.host-health/v0.1',status:'ready'}), true);
  assert.equal(isWayglassHostHealthy({schema:'wayglass.route-catalogue/v0.1',routes:[]}), false);
  assert.equal(isWayglassHostHealthy({status:'ready'}), false);
  assert.equal(isWayglassHostHealthy({schema:'wayglass.host-health/v0.1',status:'offline'}), false);
});

test('root Wayglass entry opens the spatial desktop and retains explicit legacy recovery',async()=>{
  const main=await readFile(new URL('../src/main.js',import.meta.url),'utf8');
  const desktop=await readFile(new URL('../src/spatial-desktop.js',import.meta.url),'utf8');
  const motion=await readFile(new URL('../src/motion-choreography.js',import.meta.url),'utf8');
  const material=await readFile(new URL('../src/spatial-artcraft-material.js',import.meta.url),'utf8');
  const field=await readFile(new URL('../src/glass-field.js',import.meta.url),'utf8');
  const cypher=await readFile(new URL('../src/spatial-cypher.js',import.meta.url),'utf8');
  assert.match(main,/new URLSearchParams\(location\.search\)\.get\('shell'\)!=='legacy'/);
  assert.match(main,/installSpatialDesktop\(\{root,surfaces,mount:mountSurface,close:closeSurface,/);
  assert.match(main,/requestedSurface:roomQuery\?entry\.surface_id:null/);
  assert.match(main,/sound:wayglassSomaticSound,motion,onFocus:/);
  assert.match(desktop,/let chosen='morphogenesis'/);
  assert.match(desktop,/installWayglassField\(\{host:world,lowPower:true\}\)/);
  assert.match(desktop,/querySelectorAll\('button,input,select'\)/);
  assert.match(desktop,/installSpatialArtcraftMaterial\(world\)/);
  assert.match(motion,/desktopTransition/);
  assert.match(material,/antialias:false/);
  assert.match(material,/frameInterval=1000\/30/);
  assert.match(material,/webglcontextlost/);
  assert.match(field,/lowPower \? 1 : 1\.6/);
  assert.match(field,/webglcontextlost/);
  assert.match(desktop,/data-spatial="cypher"/);
  assert.match(desktop,/import\('\.\/spatial-cypher\.js'\)/);
  assert.match(cypher,/with-001\.wtl\?raw/);
});

test('ordinary Living Watercolor no longer presents a House Steward sign-in gate',async()=>{
  const source=await readFile(new URL('../src/surfaces/living-watercolor.js',import.meta.url),'utf8');
  assert.doesNotMatch(source,/House Steward sign-in|signInHouseSteward|wc-house-signin/);
  assert.match(source,/Start the personal Wayglass host or reconnect the local model/);
});

test('Windows launcher distinguishes a passwordless local route from a stale or overbroad host',async()=>{
 const current=await probePasswordlessLocalRoutes({fetchImpl:async()=>({
  status:200,ok:true,json:async()=>({schema:'wayglass.route-catalogue/v0.1',routes:[
   {route_id:'wayglass:ship'},{route_id:'flame:amber:ollama'},{route_id:'local:ollama'}
  ]})
 })});
 assert.equal(current,'current');
 const stale=await probePasswordlessLocalRoutes({fetchImpl:async()=>({status:401,ok:false})});
 assert.equal(stale,'disabled-or-stale');
 const overbroad=await probePasswordlessLocalRoutes({fetchImpl:async()=>({
  status:200,ok:true,json:async()=>({schema:'wayglass.route-catalogue/v0.1',routes:[
   {route_id:'local:ollama'},{route_id:'openai:gpt'}
  ]})
 })});
 assert.equal(overbroad,'unexpected-route-scope');
});
