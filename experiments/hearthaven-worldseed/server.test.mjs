import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const dir=mkdtempSync(join(tmpdir(),'worldseed-server-'));
const start=()=>spawn(process.execPath,[fileURLToPath(new URL('./server.mjs',import.meta.url)),join(dir,'state.json')],{env:{...process.env,WORLDSEED_KEYS:'{"alice":"test-key-alice"}'},stdio:['ignore','ignore','inherit']});
let server=start();
const url='http://127.0.0.1:8765';
const move=(key,revision)=>fetch(url+'/move',{method:'POST',headers:key?{'X-Worldseed-Key':key}:{},body:JSON.stringify({position:[1,0,0],revision})});
const ready=async()=>{for(let i=0;i<50;i++){try{if((await fetch(url+'/world')).ok)return}catch{}await new Promise(r=>setTimeout(r,100))}throw Error('server never answered')};
try{
 await ready();
 assert.equal((await move(null,0)).status,401);
 assert.equal((await move('wrong',0)).status,401);
 assert.deepEqual((await (await fetch(url+'/world')).json()).objects.chair,[0,0,0]);
 const ok=await move('test-key-alice',0);assert.equal(ok.status,200);assert.equal((await ok.json()).events[0].actor,'alice');
 assert.equal((await move('test-key-alice',0)).status,400);
 server.kill('SIGKILL');await new Promise(r=>server.once('exit',r));
 server=start();await ready();
 assert.deepEqual((await (await fetch(url+'/world')).json()).objects.chair,[1,0,0]);
 console.log('Server key, stale move and restart checks passed');
}finally{server.kill();rmSync(dir,{recursive:true,force:true})}
