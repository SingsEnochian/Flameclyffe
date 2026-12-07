import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runVoyage,executeAction} from '../scripts/wayglass-operator.mjs';
// Real running Hearthgate and real host commands; deterministic model fixture.
const directory=await mkdtemp(join(tmpdir(),'whole-pizza-host-'));
try{
 const out=await runVoyage({directory,args:['Inspect host and write anchor'],env:{WAYGLASS_OPERATOR_MODELS:'ci-fixture:local'},print:()=>{},
  fetchImpl:async(url,req)=>{
   assert.equal(url,'http://127.0.0.1:11434/api/chat');
   const ctx=JSON.parse(JSON.parse(req.body).messages[1].content);
   return new Response(JSON.stringify({message:{content:JSON.stringify({action:['health','smoke','anchor','finish'][ctx.history.length],reason:'CI host integration'})}}));
  }});
 assert.equal(out.finished,true);
 assert.deepEqual(out.history.map(x=>x.action),['health','smoke','anchor']);
 for(const item of out.history)assert.equal(item.outcome.ok,true,JSON.stringify(item));
 const ck=JSON.parse(await readFile(join(directory,'operator-return.json'),'utf8'));
 assert.equal(ck.closed,true);assert.equal(ck.finished,true);
 const denied=await executeAction('loom',{token:''});
 assert.equal(denied.ok,false);assert.equal(denied.status,401);
 console.log('Real host/operator/anchor round trip passed; model decisions supplied by CI fixture.');
}finally{await rm(directory,{recursive:true,force:true});}
