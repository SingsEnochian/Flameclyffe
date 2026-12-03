import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {parseEnv} from 'node:util';
const modulePath=process.env.WAYGLASS_PLAYWRIGHT_MODULE;
const playwright=await import(modulePath?pathToFileURL(modulePath).href:'playwright');
const engine=process.env.WAYGLASS_VISUAL_ENGINE||'chromium',origin=process.env.WAYGLASS_LOOM_BROWSER_URL||'http://127.0.0.1:4189';
const output=resolve(process.env.WAYGLASS_VISUAL_OUTPUT||'artifacts/wayglass-loom-browser');await mkdir(output,{recursive:true});
if(!['chromium','webkit'].includes(engine))throw Error('Unsupported browser engine');
if(!process.env.WAYGLASS_LOOM_BROWSER_AUTH_FILE)throw Error('Existing private House environment file required');
const environment=parseEnv(await readFile(process.env.WAYGLASS_LOOM_BROWSER_AUTH_FILE,'utf8'));
const credential=environment.ARCSWEEP_STEWARD_KEY||environment.ARCSWEEP_RUNTIME_TOKEN;
if(!credential)throw Error('Existing House credential unavailable');
const browser=await playwright[engine].launch(),receipt={schema:'wayglass.loom-browser/v1',engine,origin,cases:[],errors:[]};
const assert=(condition,message)=>{if(!condition)throw Error(message);};
try{
 for(const [device,width,height] of [['desktop',1440,900],['ipad',1024,1366],['iphone',390,844]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',isMobile:device==='iphone',hasTouch:device!=='desktop'});
  try{
   const signed=await context.request.post(origin+'/api/v1/house/session',{data:{credential}});assert(signed.status()===201,'Existing House sign-in failed');
   for(const room of ['observer','wayglass:mobius-nursery']){
    const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
    try{
     await page.goto(origin+'/wayglass/?room='+encodeURIComponent(room),{waitUntil:'domcontentloaded'});
     const panel=page.locator('.loom-reading');await panel.waitFor({timeout:30000});
     await page.waitForFunction(()=>document.querySelector('.loom-reading')?.dataset.sequence!==undefined,null,{timeout:90000});
     await page.waitForFunction(async()=>{await Promise.all([...document.fonts].map(face=>face.load()));return [...document.fonts].every(face=>face.status==='loaded');},null,{polling:100,timeout:20000});
     const live=await(await context.request.get(origin+'/api/v1/wayglass/loom/status')).json();
     assert(Object.keys(live.state.organs).length===8,'Eight individual organ clocks missing');assert(live.state.withness.center==='withness','Ninth centre missing');
     assert(!live.state.runtime.schedulerError,'Host scheduler reports a failure: '+live.state.runtime.schedulerError?.message);
     assert(live.state.quantum.hardwareEncounters===1,'Original physical encounter count changed');
     const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);assert(!overflow,'Horizontal overflow');
     await panel.scrollIntoViewIfNeeded();const filename=device+'-'+room.replace(/[^a-z0-9-]/g,'-')+'.png';
     await page.screenshot({path:resolve(output,filename),fullPage:true});
     if(device==='desktop'&&room==='observer'){
      await page.locator('.wg-helm-feather').click();
      await page.waitForFunction(()=>document.querySelector('.loom-reading')?.dataset.held==='true',null,{timeout:60000});
      const held=await(await context.request.get(origin+'/api/v1/wayglass/loom/status')).json();
      await page.waitForTimeout(1500);const later=await(await context.request.get(origin+'/api/v1/wayglass/loom/status')).json();
      assert(held.state.runtime.sequence===later.state.runtime.sequence,'Held host continued developing');
      assert(held.state.held,'Global Feather lacks durable host acknowledgement');
      await page.locator('[data-loom-resume]').click();
      await page.waitForFunction(()=>document.querySelector('.loom-reading')?.dataset.held==='false',null,{timeout:60000});
      await page.waitForFunction(async()=>{
        const response=await fetch('/api/v1/wayglass/loom/status'),packet=await response.json();
        const ticks=Object.values(packet.state.organs).reduce((n,organ)=>n+BigInt(organ.ticks),0n);
        return !packet.state.held&&!packet.state.runtime.schedulerError&&ticks>BigInt(window.__loomHeldTicks);
      },await page.evaluate(ticks=>{window.__loomHeldTicks=ticks;return null;},Object.values(held.state.organs).reduce((n,organ)=>n+BigInt(organ.ticks),0n).toString()),{timeout:60000,polling:500});
      receipt.feather={durablyConfirmed:true,heldSequence:held.state.runtime.sequence,explicitResume:true,developmentResumed:true};
     }
     assert(errors.length===0,'Browser exception: '+errors.join('; '));
     receipt.cases.push({device,room,width,height,screenshot:filename,sequence:live.state.runtime.sequence,cells:live.state.cellular.cells.length,
      clocks:live.state.organs,physicalEncounters:live.state.quantum.hardwareEncounters,horizontalOverflow:overflow,errors});
    }finally{await page.close();}
   }
  }finally{await context.close();}
 }
 receipt.status='passed';
}catch(error){receipt.status='failed';receipt.errors.push(error.stack||error.message);process.exitCode=1;}
finally{await browser.close();await writeFile(resolve(output,'receipt.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify({engine,status:receipt.status,cases:receipt.cases.length,errors:receipt.errors}));}
