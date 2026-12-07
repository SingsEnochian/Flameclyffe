// Durable owner-submitted goal queue. Each goal owns its own Return checkpoint.
import {mkdir,open,rename,unlink,readdir,readFile} from 'node:fs/promises';
import {join,resolve,dirname} from 'node:path';
import {homedir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {runVoyage} from './wayglass-operator.mjs';
const defaultDir=join(process.env.XDG_STATE_HOME||join(homedir(),'.local/state'),'wayglass','goals');
async function read(path){try{return JSON.parse(await readFile(path,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
async function save(path,value){
 const tmp=path+'.'+randomUUID()+'.tmp',fd=await open(tmp,'wx',0o600);
 try{try{await fd.writeFile(JSON.stringify(value)+'\n');await fd.sync();}finally{await fd.close();}
 await rename(tmp,path);const dir=await open(dirname(path),'r');try{await dir.sync();}finally{await dir.close();}}
 finally{await unlink(tmp).catch(e=>{if(e.code!=='ENOENT')throw e;});}
}
export async function submitGoal({directory=defaultDir,goal,allowLoomControl=false}){
 if(typeof goal!=='string'||!goal.trim()||goal.length>2000)throw Error('Goal must be 1–2000 characters');
 await mkdir(directory,{recursive:true,mode:0o700});
 const id=randomUUID(),job={version:1,id,goal,allowLoomControl:allowLoomControl===true,created:new Date().toISOString(),status:'queued',attempts:0};
 const dir=join(directory,id);await mkdir(dir,{mode:0o700});await save(join(dir,'job.json'),job);return job;
}
export async function listGoals(directory=defaultDir){
 await mkdir(directory,{recursive:true,mode:0o700});
 const out=[];
 for(const id of await readdir(directory)){
  if(!/^[a-f0-9-]{36}$/.test(id))continue;
  const job=await read(join(directory,id,'job.json'));
  if(job?.version===1&&job.id===id)out.push(job);
 }
 return out.sort((a,b)=>a.created.localeCompare(b.created)||a.id.localeCompare(b.id));
}
export async function workOnce({directory=defaultDir,run=runVoyage,print=console.log}={}){
 await mkdir(directory,{recursive:true,mode:0o700});
 const lock=join(directory,'worker.lock');let fd;
 try{fd=await open(lock,'wx',0o600);}catch(e){if(e.code==='EEXIST')return {status:'busy'};throw e;}
 try{
  await fd.writeFile(String(process.pid));
  const job=(await listGoals(directory)).find(j=>['queued','running','waiting'].includes(j.status));
  if(!job)return {status:'idle'};
  const dir=join(directory,job.id),path=join(dir,'job.json');
  const checkpoint=await read(join(dir,'operator-return.json'));
  const update=async(status,extra={})=>{Object.assign(job,{status,updated:new Date().toISOString()},extra);await save(path,job);return job;};
  if(checkpoint?.closed)return update(checkpoint.finished?(checkpoint.history?.some(x=>!x.outcome?.ok)?'completed-with-errors':'completed'):'exhausted');
  if(checkpoint?.pending)return update('blocked',{reason:'Unrecorded action outcome; inspect the voyage before any replay'});
  if(job.attempts>=4)return update('blocked',{reason:'Retry budget reached'});
  await update('running',{attempts:job.attempts+1});
  try{
   const args=checkpoint?['--resume']:['--pause-after','2',...(job.allowLoomControl?['--loom-control']:[]),'--',job.goal];
   if(checkpoint)args.push('--pause-after','2');
   const result=await run({args,directory:dir,print});
   return update(result.finished?(result.history.some(x=>!x.outcome?.ok)?'completed-with-errors':'completed'):result.paused?'queued':'exhausted',{run:result.run,steps:result.history.length});
  }catch(e){
   const latest=await read(join(dir,'operator-return.json'));
   const recoverable=!latest?.pending&&/No approved local model/.test(String(e.message));
   return update(recoverable&&job.attempts<4?'waiting':'blocked',{reason:recoverable?'Local model unavailable':'Voyage needs inspection'});
  }
 }finally{await fd.close();await unlink(lock);}
}
async function main(){
 const [command,...args]=process.argv.slice(2);
 if(command==='submit'){
  const allow=args[0]==='--loom-control';if(allow)args.shift();
  if(args[0]==='--')args.shift();
  console.log(JSON.stringify(await submitGoal({goal:args.join(' '),allowLoomControl:allow})));
 }else if(command==='status')console.log(JSON.stringify(await listGoals(),null,2));
 else if(command==='work')console.log(JSON.stringify(await workOnce()));
 else throw Error('Usage: goal submit [--loom-control] -- GOAL | goal status | goal work');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1;});
