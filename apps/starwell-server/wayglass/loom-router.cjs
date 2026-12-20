'use strict';
const express=require('express');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {createRequestGate}=require('../security/wayglass-request-gate');
const {sameOriginWrite}=require('./altered-timeline-router.cjs');
async function loadInstalledRuntime(){
 const root=path.resolve(__dirname,'../wayglass-runtime/loom'),manifest=JSON.parse(await fs.promises.readFile(path.join(root,'runtime-manifest.json'),'utf8'));
 if(manifest.schema!=='wayglass.loom-installation/v1'||!manifest.files?.length)throw Error('Installed Loom manifest required');
 for(const file of manifest.files){
  if(!/^(lib|apps)\/[a-zA-Z0-9_.\/-]+$/.test(file.path)||file.path.split('/').includes('..'))throw Error('Unsafe installed Loom path');
  const bytes=await fs.promises.readFile(path.join(root,file.path));
  if(bytes.length!==file.bytes||require('node:crypto').createHash('sha256').update(bytes).digest('hex')!==file.sha256)throw Error('Installed Loom dependency mismatch: '+file.path);
 }
 return import(pathToFileURL(path.join(root,'lib/wayglass-loom-runtime.mjs')).href);
}

function createLoomRouter({authorise=async()=>false,directory=process.env.WAYGLASS_LOOM_DIRECTORY||path.join(__dirname,'../data/eightfold-loom'),
 loadRuntime=loadInstalledRuntime,runtime:providedRuntime=null}={}){
 const router=express.Router();let pending=null,bootError=null,bootState='unconfigured';
 const owner=()=>{
  if(providedRuntime)return Promise.resolve(providedRuntime);
  if(!fs.existsSync(path.join(directory,'origin.json')))return Promise.reject(Object.assign(Error('Loom awaits verified private ancestral adoption'),{code:'NOT_CONFIGURED'}));
  if(!pending){bootState='recovering';pending=loadRuntime().then(module=>module.openLoomRuntime({directory})).then(runtime=>{runtime.start();bootState='ready';return runtime;}).catch(error=>{bootError=error.message;bootState='failed';throw error;});}
  return pending;
 };
 // Recovery and endogenous development belong to the host, not a browser visit.
 if(!providedRuntime&&fs.existsSync(path.join(directory,'origin.json')))owner().catch(()=>{});
 router.use(async(req,res,next)=>{
  res.setHeader('Cache-Control','no-store');
  if(!(await authorise(req).catch(()=>false)))return res.status(401).json({error:'Authenticated House session required'});
  if(req.method!=='GET'&&!sameOriginWrite(req))return res.status(403).json({error:'Same-origin Loom mutation required'});
  next();
 });
 const fail=(res,error)=>res.status(error.code==='NOT_CONFIGURED'?503:409).json({error:error.message,bootError});
 router.get('/status',createRequestGate({maxRequests:120,maxConcurrent:4}),async(_req,res)=>{
  if(bootState==='recovering')return res.status(202).json({schema:'wayglass.loom-host/v1',status:'recovering',hardwareSubmitted:false});
  try{const runtime=await owner();res.json({schema:'wayglass.loom-host/v1',state:runtime.summary()});}catch(error){fail(res,error);}
 });
 router.get('/checkpoint',createRequestGate({maxRequests:8,maxConcurrent:1}),async(_req,res)=>{
  try{res.json(await(await owner()).checkpoint());}catch(error){fail(res,error);}
 });
 const commands=new Set(['hold','resume','dormancy','programme-choice','programme-author','programme-combine','prepare','replay','register','instruments']);
 router.post('/command',createRequestGate({maxRequests:30,maxConcurrent:1}),async(req,res)=>{
  try{
   if(JSON.stringify(req.body||{}).length>32000||!commands.has(req.body?.kind))throw Error('Unsupported or oversized local Loom command');
   const runtime=await owner(),result=await runtime.command(req.body);
   if(['hold','resume'].includes(req.body.kind))await runtime.checkpoint();
   res.json({schema:'wayglass.loom-command/v1',...result});
  }catch(error){fail(res,error);}
 });
 router.post('/lawsmith/propose',createRequestGate({maxRequests:8,maxConcurrent:1}),async(req,res)=>{
  try{
   const value=req.body||{};
   if(typeof value.source!=='string'||Buffer.byteLength(value.source)>1024*1024||Object.keys(value).some(key=>!['cell','source','parents'].includes(key)))throw Error('Bounded pure WTL programme proposal required');
   res.json({schema:'wayglass.loom-lawsmith-host/v1',...await(await owner()).reviewProgramme(value)});
  }catch(error){fail(res,error);}
 });
 router.post('/genesis',createRequestGate({maxRequests:8,maxConcurrent:1}),async(req,res)=>{
  try{
   const value=req.body||{};if(Object.keys(value).some(k=>k!=='steps'))throw Error('Unsupported Genesis option');
   const root=path.resolve(__dirname,'../wayglass-runtime/loom/lib');
   await loadInstalledRuntime();
   const {runGenesisExperiment}=await import(pathToFileURL(path.join(root,'wayglass-genesis-bridge.mjs')).href);
   const result=await runGenesisExperiment(await owner(),{steps:value.steps??8});
   const target=path.join(directory,'genesis-'+result.world.receipts.at(-1).digest+'.json');
   try{await fs.promises.writeFile(target,JSON.stringify(result),{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;const old=JSON.parse(await fs.promises.readFile(target,'utf8'));if(JSON.stringify(old)!==JSON.stringify(result))throw Error('Genesis receipt collision');}
   res.json(result);
  }catch(error){fail(res,error);}
 });
 return router;
}
module.exports={createLoomRouter,loadInstalledRuntime};
