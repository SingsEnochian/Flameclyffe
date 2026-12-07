// A single owner-enabled tending tick. systemd owns scheduling, not the LLM.
import {mkdir,readFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {runVoyage} from './wayglass-operator.mjs';
import {studioTick} from './wayglass-studio.mjs';
const state=join(process.env.XDG_STATE_HOME||join(homedir(),'.local/state'),'wayglass');
export const TENDING_GOAL='Inspect Whole Pizza readiness and the eight Loom developmental clocks, check available routes and Rarity, and create a return anchor. Respect held state; report failed observations and finish when useful checks are complete.';
export async function tend({directory=state,env=process.env,fetchImpl=globalThis.fetch,run=runVoyage,studio=studioTick,print=console.log}={}){
  if(env.WAYGLASS_TENDING_ENABLED!=='1')return {status:'disabled'};
  const scheduled=join(directory,'tending');
  await mkdir(scheduled,{recursive:true,mode:0o700});
  let prior;
  try{prior=JSON.parse(await readFile(join(scheduled,'operator-return.json'),'utf8'));}
  catch(e){if(e.code!=='ENOENT')throw e;}
  if(prior&&(prior.version!==1||prior.goal!==TENDING_GOAL||prior.pending))return {status:'reconciliation-required'};
  try{
    for(const [url,valid] of [
      ['http://127.0.0.1:3000/api/v1/wayglass/healthz',b=>b?.schema==='wayglass.host-health/v0.1'&&b?.status==='ready'],
      ['http://127.0.0.1:11434/api/tags',b=>Array.isArray(b?.models)&&b.models.length>0]
    ]){
      const res=await fetchImpl(url,{redirect:'error',signal:AbortSignal.timeout(3000)});
      if(!res.ok||!valid(await res.json()))return {status:'offline'};
    }
  }catch{return {status:'offline'};}
  if(env.WAYGLASS_STUDIO_ENABLED==='1'){
    const result=await studio({directory,env,fetchImpl});
    if(result.status==='recorded')return {status:'studio-recorded',entry:result.id,action:result.action};
    if(result.status==='operator-busy')return result;
    // A resting or unavailable studio never replaces ordinary tending.
  }
  const args=['--pause-after','1',...(prior&&!prior.closed?['--resume']:[TENDING_GOAL])];
  try{
    const result=await run({args,env,directory:scheduled,lockPath:join(directory,'operator.lock'),fetchImpl,print});
    return {status:result.paused?'paused':result.finished?'finished':'budget-ended',run:result.run,steps:result.history.length};
  }catch(e){
    if(e.code==='EEXIST')return {status:'operator-busy'};
    throw e;
  }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))
  tend().then(result=>console.log(JSON.stringify(result))).catch(e=>{console.error(e.message);process.exitCode=1;});
