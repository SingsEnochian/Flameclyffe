'use strict';

const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '../..');
const source = path.join(repoRoot, 'dist', 'wayglass');
const destination = path.join(repoRoot, 'apps', 'starwell-server', 'public', 'wayglass');

const HOST_INJECTION =
  `<script src="./hearthgate-host.js"></script>`;

async function copyTree(from, to) {
  const stat = await fsp.stat(from);
  if (stat.isDirectory()) {
    await fsp.mkdir(to, { recursive: true });
    for (const entry of await fsp.readdir(from)) {
      await copyTree(path.join(from, entry), path.join(to, entry));
    }
    return;
  }
  await fsp.mkdir(path.dirname(to), { recursive: true });
  await fsp.copyFile(from, to);
}

(async () => {
  if (!fs.existsSync(path.join(source, 'index.html'))) {
    throw new Error(`Wayglass web build missing at: ${source}. Run npm run wayglass:build first.`);
  }

  const runtime = path.join(repoRoot, 'apps', 'starwell-server', 'wayglass-runtime');
  await fsp.mkdir(runtime, { recursive: true });
  // The checked-in local House session module keeps Hearthgate's credential policy.
  await fsp.access(path.join(runtime, 'house-session.mjs'));
  // The host and browser validate the same stroke contract. Installed hosts must
  // resolve it inside their staged runtime, without the development checkout.
  await fsp.copyFile(path.join(repoRoot, 'apps', 'wayglass', 'src', 'watercolor-stroke-schema.mjs'),
    path.join(runtime, 'watercolor-stroke-schema.mjs'));
  for (const name of await fsp.readdir(path.join(repoRoot, 'lib'))) {
    if (name.startsWith('wayglass-') && name.endsWith('.cjs')) {
      await fsp.copyFile(path.join(repoRoot, 'lib', name), path.join(runtime, name));
    }
  }

  // WTL preview has local CommonJS dependencies; package the reviewed runtime exactly.
  const wtlDir = path.join(runtime,'wyrdrune');
  await fsp.mkdir(wtlDir,{recursive:true});
  // The integrated voyage's native tensor reference has two local dependencies.
  // Keep these inside the packaged host, not in an external development checkout.
  for (const file of ['tensor-engine.cjs','tensor-ir.cjs']) {
    await fsp.copyFile(path.join(repoRoot,'lib','wyrdrune',file),path.join(wtlDir,file));
  }
  for(const file of ['skyrunor-program.mjs','skyrunor-change.mjs','skyrunor-bridge.mjs','skyrunor.mjs','bidirectional.mjs','gloss.mjs','browser-canonical.mjs','fiction-mobius.mjs','canonical.cjs','enochian.cjs','wyrdrune.cjs','typed-ir.cjs','revision-selection.wtl','engine-verify.wtl','engine-turn.wtl','double-mobius-orientation.wtl','observer-compression.wtl','observer-feedback.wtl','shipwide-feedback.wtl','ritual-ledger.cjs','runtime.mjs','quantum.mjs','expression.mjs','lantern-return.wtl','bell-wonder.wtl','story-soundscape.wtl','full-spectrum.wtl','resonance-atlas.wtl','living-learning.wtl','with-001.wtl','with-002-amber.wtl','with-003-refrain.wtl','with-004-enochian-369.wtl','tensor-ir.cjs','tensor-engine.cjs','tensor-autodiff.cjs','tensor-lowering.cjs','tensor-assurance.cjs','tensor-wtl-bridge.cjs','kernel-divination.cjs','tensor-engine.wtl','coevolution-repair.wtl','coevolution-expand.wtl','mythience-crossing.wtl','mythience-hybrid.wtl','altered-timeline.wtl','colony-form.wtl']){
    await fsp.copyFile(path.join(repoRoot,'lib','wyrdrune',file),path.join(wtlDir,file));
  }

  // The House Return comparator is pure ESM. Stage it as an independent
  // source-verified module so an installed Hearthgate never imports applets or
  // expects to find the source checkout on the owner's computer.
  await fsp.copyFile(
    path.join(repoRoot,'apps','arcsweep','src','timeline-evidence-comparison.js'),
    path.join(runtime,'timeline-evidence-comparison.mjs'),
  );

  // Preserve the native ESM dependency tree inside the installation. Relative
  // imports resolve here even after the development checkout is unavailable.
  const loomRuntime=path.join(runtime,'loom');
  const loomSources=['eightfold-loom.mjs','eightfold-development.mjs','wtl-cell-ecology.js','wtl-cell-tissue.js',
    'wtl-cell-program.js','wtl-cell-peer-tests.js','wtl-cell-harmony.js','wtl-cell-sonic-space.js',
    'wtl-cell-semantic-grounding.js','wtl-cell-mobius.js','wtl-cell-worlds.js','wtl-cell-sharing.js',
    'wtl-cell-runtime.js','wtl-cell-digest.js','wtl-mobius-geometry.js','living-observer-model.js'];
  for(const name of loomSources){
    const target=path.join(loomRuntime,'apps/wayglass/src',name);await fsp.mkdir(path.dirname(target),{recursive:true});
    await fsp.copyFile(path.join(repoRoot,'apps/wayglass/src',name),target);
  }
  // .js modules are ESM without depending on the source repository package file.
  await fsp.writeFile(path.join(loomRuntime,'apps/wayglass/package.json'),JSON.stringify({type:'module'}));
  for(const name of ['wayglass-loom-runtime.mjs','wayglass-loom-heartbeat.mjs','wayglass-loom-kernel.cjs','wayglass-loom-lawsmith.cjs','wayglass-wyrdrune-engine.cjs',
    'wayglass-mobius.cjs','wayglass-autopoietic-runtime.cjs','wayglass-constitutional-federation.cjs',
    'wayglass-stop-receipt.cjs','wayglass-return-trial.cjs','wayglass-continuation-packet.cjs']){
    const target=path.join(loomRuntime,'lib',name);await fsp.mkdir(path.dirname(target),{recursive:true});
    await fsp.copyFile(path.join(repoRoot,'lib',name),target);
  }
  for(const name of ['runtime.mjs','quantum.mjs','expression.mjs','canonical.cjs','wyrdrune.cjs','typed-ir.cjs','enochian.cjs',
    'loom-neural.wtl','loom-synapse.wtl','loom-cell.wtl','loom-circuit.wtl','engine-verify.wtl','engine-turn.wtl']){
    const target=path.join(loomRuntime,'lib/wyrdrune',name);await fsp.mkdir(path.dirname(target),{recursive:true});
    await fsp.copyFile(path.join(repoRoot,'lib/wyrdrune',name),target);
  }
  const runtimeFiles=[];
  async function hashRuntime(relative=''){
    for(const name of (await fsp.readdir(path.join(loomRuntime,relative))).sort()){
      const file=path.posix.join(relative,name),absolute=path.join(loomRuntime,file);
      if((await fsp.stat(absolute)).isDirectory())await hashRuntime(file);
      else if(file!=='runtime-manifest.json'){const bytes=await fsp.readFile(absolute);runtimeFiles.push({path:file,bytes:bytes.length,sha256:require('node:crypto').createHash('sha256').update(bytes).digest('hex')});}
    }
  }
  await hashRuntime();await fsp.writeFile(path.join(loomRuntime,'runtime-manifest.json'),JSON.stringify({schema:'wayglass.loom-installation/v1',files:runtimeFiles}));

  await fsp.rm(destination, { recursive: true, force: true });
  await copyTree(source, destination);

  await fsp.writeFile(path.join(destination, 'hearthgate-host.js'), "window.__wayglassHost=Object.freeze({host:'hearthgate',version:'0.1.0',hostedSince:Date.now()});\n", 'utf8');

  const indexPath = path.join(destination, 'index.html');
  let html = await fsp.readFile(indexPath, 'utf8');
  html = html.replace(/<script/i, `${HOST_INJECTION}\n  <script`);
  await fsp.writeFile(indexPath, html, 'utf8');
  await require('./build-receipt.cjs').createBuildReceipt({repoRoot,destination});

  console.log(`[Wayglass] staged server build ${source} -> ${destination}`);
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
