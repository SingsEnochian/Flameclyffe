'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const SOURCE_PATHS=['apps/wayglass','apps/starwell-server/wayglass','lib','scripts/verify-wayglass-installation.mjs','package.json','package-lock.json'];
async function createBuildReceipt({repoRoot,destination}){
  const files=[];
  async function visit(relative){
    const filename=path.join(destination,relative),stat=await fs.stat(filename);
    if(stat.isDirectory())for(const name of (await fs.readdir(filename)).sort())await visit(relative+'/'+name);
    else {const bytes=await fs.readFile(filename);files.push({path:relative,bytes:bytes.length,sha256:digest(bytes)});}
  }
  for(const name of ['index.html','assets','hearthgate-host.js'])await visit(name);
  for(const name of ['manifest.webmanifest','wayglass-mark.svg']){
    try{await fs.access(path.join(destination,name));}catch(error){if(error.code==='ENOENT')continue;throw error;}
    await visit(name);
  }
  let sourceHead=null,sourceBranch=null,dirtyInputs=['source identity unavailable'];
  try{
    const git=(...args)=>execFileSync('git',args,{cwd:repoRoot,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
    sourceHead=git('rev-parse','HEAD');sourceBranch=git('branch','--show-current');
    dirtyInputs=[...new Set((git('diff','--name-only','HEAD','--',...SOURCE_PATHS)+'\n'+
      git('ls-files','--others','--exclude-standard','--',...SOURCE_PATHS)).split(/\r?\n/).filter(Boolean))];
  }catch{/* An archive build remains usable, but cannot attest canonical source. */}
  const receipt={schema:'wayglass.build-receipt/v1',sourceHead,sourceBranch,dirtyInputs,
    materialArchitecture:'faeberpunk',files};
  try{receipt.loomRuntime=JSON.parse(await fs.readFile(path.resolve(destination,'../../wayglass-runtime/loom/runtime-manifest.json'),'utf8'));}
  catch(error){if(error.code!=='ENOENT')throw error;}
  await fs.writeFile(path.join(destination,'wayglass-build.json'),JSON.stringify(receipt,null,2)+'\n');
  return receipt;
}
async function verifyServedBuild({baseUrl,stagedRoot,expectedHead,requireClean=true,fetchImpl=globalThis.fetch}){
  const base=new URL(baseUrl);
  if(!['http:','https:'].includes(base.protocol)||base.username||base.password||!base.pathname.endsWith('/'))throw Error('Explicit credential-free build base URL ending in / required');
  const receipt=JSON.parse(await fs.readFile(path.join(stagedRoot,'wayglass-build.json'),'utf8'));
  if(receipt.schema!=='wayglass.build-receipt/v1'||!Array.isArray(receipt.files)||!receipt.files.length)throw Error('Invalid staged build receipt');
  if(expectedHead&&receipt.sourceHead!==expectedHead)throw Error('Staged source differs from expected canonical source');
  if(requireClean&&(!receipt.sourceHead||receipt.dirtyInputs.length))throw Error('Canonical delivery requires a clean, identified source build');
  const get=async relative=>{
    const response=await fetchImpl(new URL(relative,base),{cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw Error('Missing served build resource: '+relative+' ('+response.status+')');
    return Buffer.from(await response.arrayBuffer());
  };
  const served=JSON.parse((await get('wayglass-build.json')).toString('utf8'));
  if(JSON.stringify(served)!==JSON.stringify(receipt))throw Error('The running host is serving another build receipt');
  for(const file of receipt.files){
    if(typeof file.path!=='string'||!/^(index\.html|hearthgate-host\.js|manifest\.webmanifest|wayglass-mark\.svg|assets\/[a-zA-Z0-9_.\/-]+)$/.test(file.path)||file.path.split('/').includes('..'))throw Error('Unsafe receipt resource');
    const local=await fs.readFile(path.join(stagedRoot,file.path));
    if(local.length!==file.bytes||digest(local)!==file.sha256)throw Error('Staged asset differs from its receipt: '+file.path);
    const bytes=await get(file.path);
    if(bytes.length!==file.bytes||digest(bytes)!==file.sha256)throw Error('Served asset differs from its receipt: '+file.path);
  }
  if(receipt.loomRuntime){
    if(receipt.loomRuntime.schema!=='wayglass.loom-installation/v1'||!receipt.loomRuntime.files?.length)throw Error('Invalid Loom installation receipt');
    const root=path.resolve(stagedRoot,'../../wayglass-runtime/loom');
    for(const file of receipt.loomRuntime.files){
      if(!/^(lib|apps)\/[a-zA-Z0-9_.\/-]+$/.test(file.path)||file.path.split('/').includes('..'))throw Error('Unsafe Loom runtime resource');
      const bytes=await fs.readFile(path.join(root,file.path));
      if(bytes.length!==file.bytes||digest(bytes)!==file.sha256)throw Error('Installed Loom differs from build receipt: '+file.path);
    }
  }
  return {schema:'wayglass.served-build-verification/v1',sourceHead:receipt.sourceHead,
    materialArchitecture:receipt.materialArchitecture,verifiedFiles:receipt.files.length,
    ...(receipt.loomRuntime?{verifiedLoomRuntimeFiles:receipt.loomRuntime.files.length}:{}),clean:receipt.dirtyInputs.length===0,verified:true};
}
module.exports={createBuildReceipt,verifyServedBuild};
