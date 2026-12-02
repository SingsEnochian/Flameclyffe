import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import receipt from '../build-receipt.cjs';
test('delivery checks the real HTML, CSS and script bytes and refuses stale or uncommitted builds',async()=>{
 const root=await mkdtemp(join(tmpdir(),'wayglass-build-'));
 await mkdir(join(root,'assets'));await writeFile(join(root,'index.html'),'<link href="assets/main.css">');
 await writeFile(join(root,'assets/main.css'),'body{color:plum}');
 await writeFile(join(root,'hearthgate-host.js'),'window.__host=true;');
 const manifest=await receipt.createBuildReceipt({repoRoot:root,destination:root});
 // Source-free fixture models an archive; it is not quietly certified canonical.
 const server=createServer(async(req,res)=>{try{res.end(await readFile(join(root,req.url.replace(/^\//,''))));}catch{res.writeHead(404);res.end();}});
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const options={stagedRoot:root,baseUrl:'http://127.0.0.1:'+server.address().port+'/'};
 try{
   await assert.rejects(receipt.verifyServedBuild(options),/clean, identified/);
   assert.equal((await receipt.verifyServedBuild({...options,requireClean:false})).verifiedFiles,3);
   await assert.rejects(receipt.verifyServedBuild({...options,expectedHead:'other'}),/expected canonical/);
   await writeFile(join(root,'assets/main.css'),'body{color:blue}');
   await assert.rejects(receipt.verifyServedBuild({...options,requireClean:false}),/differs from its receipt/);
   await writeFile(join(root,'assets/main.css'),'body{color:plum}');
   const nativeFetch=globalThis.fetch;
   await assert.rejects(receipt.verifyServedBuild({...options,requireClean:false,fetchImpl:async(url,opts)=>{
     if(String(url).endsWith('main.css'))return new Response('stale cached CSS');
     return nativeFetch(url,opts);
   }}),/Served asset differs/);
   manifest.files[0].path='../private';await writeFile(join(root,'wayglass-build.json'),JSON.stringify(manifest));
   await assert.rejects(receipt.verifyServedBuild({...options,requireClean:false}),/Unsafe/);
 }finally{await new Promise(ok=>server.close(ok));await rm(root,{recursive:true,force:true});}
});
