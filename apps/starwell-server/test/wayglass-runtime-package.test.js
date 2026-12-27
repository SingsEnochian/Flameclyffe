'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

// Electron packages apps/starwell-server independently of repository-root lib/.
// Keep this list aligned with router.js and its transitive CommonJS dependencies.
const repositoryLib = path.resolve(__dirname, '../../../lib');
const modules = fs.readdirSync(repositoryLib).filter(name => /^wayglass-.*\.cjs$/.test(name));
const packageRoot = path.resolve(__dirname, '..');
const runtime = path.join(packageRoot, 'wayglass-runtime');

test('packaged Hearthaven preserves shared drawings without the development checkout', t => {
  const schema = 'watercolor-stroke-schema.mjs';
  assert.equal(fs.readFileSync(path.join(runtime, schema), 'utf8'),
    fs.readFileSync(path.resolve(packageRoot, '../wayglass/src', schema), 'utf8'));
  const isolated = fs.mkdtempSync(path.join(os.tmpdir(), 'hearthaven-package-'));
  t.after(() => fs.rmSync(isolated, { recursive: true, force: true }));
  const host = path.join(isolated, 'host');
  fs.mkdirSync(path.join(host, 'wayglass'), { recursive: true });
  fs.mkdirSync(path.join(host, 'wayglass-runtime'));
  for (const name of ['hearthaven-server-rooms.js', 'hearthaven-studio.js'])
    fs.copyFileSync(path.join(packageRoot, 'wayglass', name), path.join(host, 'wayglass', name));
  fs.copyFileSync(path.join(runtime, schema), path.join(host, 'wayglass-runtime', schema));
  const smoke = `
    const assert = require('node:assert/strict');
    const path = require('node:path');
    const { openHearthavenServerRooms } = require(path.join(process.argv[1], 'wayglass/hearthaven-server-rooms.js'));
    const filename = path.join(process.argv[1], 'private.sqlite');
    let rooms = openHearthavenServerRooms(filename);
    rooms.approve('alice'); rooms.accept('alice');
    const epoch = rooms.studioLifecycle('alice').epoch;
    const drawing = rooms.studio.create('alice', {title:'Packaged Return', requestId:'create', invite:[], epoch}, () => false);
    rooms.studio.add('alice', drawing.id, {requestId:'stroke', epoch, strokes:[{
      kind:'watercolor.stroke/v1', words:'A quiet line', color:'#123456', density:0.5, spread:0.5, points:[[0.2,0.4]]
    }]});
    rooms.pauseStudio('alice'); rooms.dispose();
    rooms = openHearthavenServerRooms(filename);
    assert.equal(rooms.studio.read('alice', drawing.id).revision, 1);
    assert.equal(rooms.studioLifecycle('alice').status, 'paused');
    assert.throws(() => rooms.studio.create('alice', {title:'Stale', requestId:'stale', invite:[], epoch}, () => false), /paused/);
    rooms.dispose();
  `;
  const child = spawnSync(process.execPath, ['-e', smoke, host], {
    cwd: isolated, encoding: 'utf8', timeout: 15000,
    env: { PATH: process.env.PATH || '', SystemRoot: process.env.SystemRoot || '' },
  });
  assert.equal(child.status, 0, child.stderr || child.error?.message || 'isolated Hearthaven failed');
});

test('staged Wayglass runtime is complete and matches canonical lib sources', () => {
  assert.ok(fs.existsSync(path.join(packageRoot, 'public/wayglass/index.html')), 'Wayglass UI must be staged before host tests');
  const router = fs.readFileSync(path.join(packageRoot, 'wayglass/router.js'), 'utf8');
  const imported = [...router.matchAll(/require\(['"]\.\.\/wayglass-runtime\/([^'"]+)['"]\)/g)];
  for (const [, name] of imported) {
    if(name==='wyrdrune/wyrdrune.cjs'){
      assert.ok(fs.existsSync(path.join(runtime,name)),'router imports a missing staged native WTL compiler');
      continue;
    }
    assert.ok(modules.includes(name), 'router imports an unbundled Wayglass runtime module: ' + name);
  }
  for(const file of ['skyrunor-program.mjs','skyrunor-change.mjs','skyrunor-bridge.mjs','skyrunor.mjs','bidirectional.mjs','gloss.mjs','browser-canonical.mjs','fiction-mobius.mjs','canonical.cjs','enochian.cjs','wyrdrune.cjs','typed-ir.cjs','revision-selection.wtl','engine-verify.wtl','engine-turn.wtl','double-mobius-orientation.wtl','observer-compression.wtl','observer-feedback.wtl','shipwide-feedback.wtl','runtime.mjs','quantum.mjs','expression.mjs','bell-wonder.wtl','ritual-ledger.cjs']){
    const source=fs.readFileSync(path.join(repositoryLib,'wyrdrune',file),'utf8');
    const bundled=fs.readFileSync(path.join(runtime,'wyrdrune',file),'utf8');
    assert.equal(bundled,source,'WTL runtime drift: '+file);
  }
  for (const name of modules) {
    const source = fs.readFileSync(path.join(repositoryLib, name), 'utf8');
    const bundled = fs.readFileSync(path.join(runtime, name), 'utf8');
    assert.equal(bundled, source, name + ' differs from the reviewed canonical implementation');

    const dependencies = [...bundled.matchAll(/\brequire\(['"]([.][^'"]+)['"]\)/g)];
    for (const [, dependency] of dependencies) {
      const target = path.resolve(runtime, dependency);
      assert.ok(target.startsWith(runtime + path.sep), name + ' escapes the packaged runtime');
      assert.ok(fs.existsSync(target), name + ' imports missing ' + dependency);
    }
  }
});

test('staged Wayglass runtime loads and retains distinct identities without repository lib/', (t) => {
  const isolated = fs.mkdtempSync(path.join(os.tmpdir(), 'wayglass-runtime-package-'));
  t.after(() => fs.rmSync(isolated, { recursive: true, force: true }));
  for (const name of modules) fs.copyFileSync(path.join(runtime, name), path.join(isolated, name));
  fs.cpSync(path.join(runtime,'wyrdrune'),path.join(isolated,'wyrdrune'),{recursive:true});

  const smoke = `
    const assert = require('node:assert/strict');
    const path = require('node:path');
    const folder = process.argv[1];
    const load = name => require(path.join(folder, name));
    const registry = load('wayglass-route-registry.cjs');
    assert.equal(registry.resolveWayglassRoute('flame:bluebird:spicychat').participant_id, 'bluebird');
    assert.equal(registry.resolveWayglassRoute('flame:griff:spicychat').participant_id, 'griff-krenshaw');
    const publicRoutes = registry.publicWayglassRoutes();
    assert.ok(publicRoutes.some(route => route.route_id === 'flame:bluebird:spicychat'));
    const boot = load('wayglass-kernel.cjs').bootWayglassKernel({ preferred_route: 'local:ollama' });
    assert.equal(boot.status, 'boot-contract');
    assert.equal(boot.cognition.route_id, 'local:ollama');
    assert.equal(typeof load('wayglass-world-entry.cjs').enterWayglassWorld, 'function');
    assert.equal(typeof load('wayglass-stop-receipt.cjs').createWayglassDeparture, 'function');
    assert.equal(typeof load('wayglass-departure-store.cjs').createDepartureStore, 'function');
    assert.equal(typeof load('wayglass-model-observation.cjs').createModelObservation, 'function');
    assert.equal(typeof load('wayglass-wyrdrune-ritual.cjs').previewWyrdruneRitual,'function');
    assert.equal(typeof load('wayglass-kernel.cjs').compileTyped,'function');
    assert.equal(typeof load('wayglass-kernel.cjs').createWyrdruneRevisionLineage,'function');
  `;
  const child = spawnSync(process.execPath, ['-e', smoke, isolated], {
    cwd: isolated,
    encoding: 'utf8',
    timeout: 15000,
    env: { PATH: process.env.PATH || '', SystemRoot: process.env.SystemRoot || '' },
  });
  assert.equal(child.status, 0, child.stderr || child.error?.message || 'isolated packaged runtime failed');
});
