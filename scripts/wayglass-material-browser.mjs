import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const modulePath=process.env.WAYGLASS_PLAYWRIGHT_MODULE;
if(!modulePath)throw Error('Pinned project browser harness required');
const play=await import(pathToFileURL(resolve(modulePath)).href);
const engine=process.env.WAYGLASS_VISUAL_ENGINE||'chromium';
if(!['chromium','webkit'].includes(engine))throw Error('Unknown browser engine');
const origin=process.env.WAYGLASS_VISUAL_URL||'http://127.0.0.1:4173/';
const output=resolve(process.env.WAYGLASS_VISUAL_OUTPUT||'artifacts/wayglass/material-browser');
await mkdir(output,{recursive:true});
const browser=await play[engine].launch();
const receipt={schema:'wayglass.material-browser/v1',engine,checks:[],status:'running',physicalDevice:false};
async function view(page){return page.evaluate(()=>({
 architecture:document.documentElement.dataset.wgMaterialArchitecture,
 theme:document.documentElement.dataset.wgLivingTheme,
 background:getComputedStyle(document.querySelector('.wg-surface .glass-panel')).backgroundImage,
 renderer:document.body.dataset.wayglassField,
}));}
try{
 for(const fallback of [false,true]){
  const context=await browser.newContext({viewport:{width:1024,height:1366},reducedMotion:'reduce',hasTouch:true});
  if(fallback)await context.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(kind,...args){return /^webgl/.test(kind)?null:get.call(this,kind,...args);};
  });
  const page=await context.newPage();const writes=[],errors=[];
  page.on('request',request=>{if(request.method()==='POST')writes.push(request.url());});
  page.on('pageerror',error=>errors.push(error.message));
  const url=new URL(origin);url.searchParams.set('room','universal-codex');
  await page.goto(url.href,{waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.documentElement.dataset.wayglassSurface==='wayglass:universal-codex');
  const initial=await view(page);
  assert.equal(initial.architecture,'faeberpunk');assert.equal(initial.theme,'mythogenesis');
  if(fallback)assert.equal(initial.renderer,'css-fallback');
  await page.locator('.wg-helm-nav').click();
  await page.locator('.wg-ship-preferences > summary').click();
  const select=page.getByRole('combobox',{name:'Wayglass living material theme',exact:true});
  const backgrounds=new Set();
  for(const theme of ['mythogenesis','obsidian-weave','stonewood','aetherglass','living-pigment','starweather']){
   await select.selectOption(theme);
   const next=await view(page);assert.equal(next.theme,theme);backgrounds.add(next.background);
  }
  assert.equal(backgrounds.size,6,'Every retained choice must change actual painted room material');
  await page.reload({waitUntil:'networkidle'});
  assert.equal((await view(page)).theme,'starweather','Explicit selection survives reload');
  await page.locator('.wg-helm-nav').click();
  await page.locator('[data-surface-id="wayglass:library"]').click();
  await page.waitForFunction(()=>document.documentElement.dataset.wayglassSurface==='wayglass:library');
  assert.equal((await view(page)).theme,'starweather','A real room crossing preserves the material choice');
  await page.locator('.wg-helm-feather').click();
  assert.equal(await page.locator('.wg-helm-feather').getAttribute('aria-pressed'),'true');
  await page.locator('.wg-helm-nav').click();
  await page.locator('.wg-ship-preferences > summary').click();
  await select.selectOption('mythogenesis');
  assert.equal((await view(page)).theme,'mythogenesis','Material choice remains visible under Feather/reduced motion');
  await page.locator('.wg-helm-nav').click();
  assert.deepEqual(writes,[],'Material or room choices must not submit provider/model work');
  assert.deepEqual(errors,[]);
  await page.screenshot({path:resolve(output,engine+(fallback?'-fallback':'-native')+'.png'),animations:'disabled'});
  receipt.checks.push({fallback,distinctPaintedMaterials:backgrounds.size,persistence:true,
   roomCrossing:true,feather:true,providerSubmissions:writes.length});
  await context.close();
 }
 receipt.status='passed';
}catch(error){receipt.status='failed';receipt.error=String(error.stack||error);process.exitCode=1;}
finally{await browser.close();await writeFile(resolve(output,'material-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt));}
