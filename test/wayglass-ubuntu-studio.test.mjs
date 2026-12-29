import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,stat,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {studioTick,studioStatus,decideProfile,renderSwatch} from '../scripts/wayglass-studio.mjs';
import {tend} from '../scripts/wayglass-tending.mjs';

const hour=3600000;
const start=Date.parse('2026-12-03T17:42:00Z');
const env={WAYGLASS_STUDIO_ENABLED:'1',WAYGLASS_OPERATOR_MODELS:'local:one,local:two'};
const noFetch=()=>assert.fail('unexpected model call');
const reply=o=>new Response(JSON.stringify({message:{content:JSON.stringify(o)}}));
async function temp(t){
 const directory=await mkdtemp(join(tmpdir(),'wayglass-studio-test-'));
 t.after(()=>rm(directory,{force:true,recursive:true}));
 return directory;
}
function fixture(actions){
 return async(url,opts)=>{
  assert.equal(url,'http://127.0.0.1:11434/api/chat');
  assert.equal(opts.redirect,'error');
  assert.equal('authorization' in opts.headers,false);
  const request=JSON.parse(opts.body);
  assert.equal(request.model,'local:one');
  assert.equal('tools' in request,false);
  return reply(actions.shift());
 };
}
test('studio is off until explicitly enabled',async t=>{
 const directory=await temp(t);
 assert.deepEqual(await studioTick({directory,env:{},fetchImpl:noFetch}),{status:'disabled'});
 assert.equal((await studioStatus(directory)).entries.length,0);
});
test('self-originated goal retains separate versions over fresh reads and rest',async t=>{
 const directory=await temp(t);
 const actions=[
  {action:'begin',title:'Light garden',goal:'Write a quiet description of a stonewood garden.',reason:'Explore light.'},
  {action:'draft',text:'First version.',reason:'Try warm light.'},
  {action:'revise',text:'Second version.',reason:'Try cool light instead.'},
  {action:'rest',reason:'Leave the light garden for later.'}
 ];
 const local=fixture(actions);
 for(let i=0;i<4;i++)assert.equal((await studioTick({directory,env,fetchImpl:local,now:()=>start+i*2*hour})).status,'recorded');
 const final=await studioStatus(directory);
 assert.equal(final.active.title,'Light garden');
 assert.equal(final.active.revision,2);
 assert.equal(final.active.text,'Second version.');
 assert.deepEqual(final.entries.filter(x=>x.text).map(x=>x.text),['First version.','Second version.']);
 assert.equal(final.entries[1].goalId,final.active.id);
 assert.equal(final.entries[2].by,'wayglass');
 assert.equal(final.entries[2].model,'local:one');
 assert.equal(final.nextAt,start+10*hour);
 assert.equal((await studioTick({directory,env,fetchImpl:noFetch,now:()=>start+7*hour})).status,'not-due');
 const path=join(directory,'studio','journal.json');
 assert.equal((await stat(path)).mode&0o777,0o600);
 assert.equal(JSON.parse(await readFile(path,'utf8')).entries.length,4);
});
test('dark appearance and real cadence only change after owner accepts exact proposal',async t=>{
 const directory=await temp(t);
 const local=fixture([{action:'propose-profile',palette:'aetherglass',work:'sanctuary',reason:'Let the studio settle.'}]);
 await studioTick({directory,env,fetchImpl:local,now:()=>start});
 const s=await studioStatus(directory);
 assert.equal(s.appearance.palette,'mythogenesis');
 assert.equal(s.appearance.work,'scribe');
 assert.match(renderSwatch(s,'proposed'),/Aetherglass/);
 assert.match(renderSwatch(s,'proposed'),/#101b1e/);
 assert.doesNotMatch(renderSwatch(s,'proposed'),/Let the studio settle|<script/);
 await assert.rejects(decideProfile({directory,id:'stale',accept:true}),/No matching pending/);
 await decideProfile({directory,id:s.pending.id,accept:true,now:()=>start+1000});
 const saved=await studioStatus(directory);
 assert.equal(saved.appearance.mode,'dark');
 assert.equal(saved.appearance.palette,'aetherglass');
 assert.equal(saved.appearance.work,'sanctuary');
 assert.equal(saved.nextAt,start+1000+4*hour);
 assert.equal(saved.entries.at(-1).by,'local-owner');
 assert.equal(saved.entries.at(-1).proposalId,s.pending.id);
 assert.equal(saved.pending,null);
});
test('declining a proposal preserves the jointly chosen profile',async t=>{
 const directory=await temp(t);
 await studioTick({directory,env,fetchImpl:fixture([{action:'propose-profile',palette:'starweather',work:'laboratory',reason:'Explore stars.'}]),now:()=>start});
 const before=await studioStatus(directory);
 await decideProfile({directory,id:before.pending.id,accept:false,now:()=>start+10});
 const after=await studioStatus(directory);
 assert.deepEqual(after.appearance,before.appearance);
 assert.equal(after.pending,null);
 assert.equal(after.entries.at(-1).action,'decline-profile');
});
test('model cannot accept, use a bright palette, or attach arbitrary executable fields',async t=>{
 const directory=await temp(t);
 for(const output of [
  {action:'accept-profile',id:'fake',reason:'assume approval'},
  {action:'propose-profile',palette:'white',work:'laboratory',reason:'bright'},
  {action:'begin',title:'x',goal:'x',reason:'x',command:'any shell'}
 ]){
  const fetchImpl=async(url,opts)=>{
   assert.equal(url,'http://127.0.0.1:11434/api/chat');
   assert.equal(opts.redirect,'error');
   return reply(output);
  };
  assert.equal((await studioTick({directory,env,fetchImpl,now:()=>start})).status,'no-local-decision');
  assert.equal((await studioStatus(directory)).entries.length,0);
 }
 await writeFile(join(directory,'operator.lock'),'another process');
 assert.equal((await studioTick({directory,env,fetchImpl:noFetch,now:()=>start})).status,'operator-busy');
});
test('opted-in studio uses an existing tending tick and yields back when not due',async t=>{
 const directory=await temp(t);
 const fetchImpl=async(url)=>new Response(JSON.stringify(url.endsWith('/api/tags')
  ?{models:[{name:'local:one'}]}:{schema:'wayglass.host-health/v0.1',status:'ready'}));
 const options={directory,env:{...env,WAYGLASS_TENDING_ENABLED:'1'},fetchImpl};
 const first=await tend({...options,studio:async()=>({status:'recorded',id:'one',action:'draft'}),run:()=>assert.fail('second action dispatched')});
 assert.equal(first.status,'studio-recorded');
 const second=await tend({...options,studio:async()=>({status:'not-due'}),run:async()=>({paused:true,run:'two',history:[]})});
 assert.equal(second.status,'paused');
});
