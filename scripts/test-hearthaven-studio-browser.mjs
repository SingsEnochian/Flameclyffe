// Build first with npm run wayglass:build. Run with Playwright available;
// PLAYWRIGHT_MODULE and CHROMIUM_EXECUTABLE may point at local installations.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { randomBytes, createHash } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const require=createRequire(new URL('../apps/starwell-server/server.js',import.meta.url));
const express=require('express');
const { createStudioRouter }=require('./wayglass/hearthaven-studio-router.js');
const { openHearthavenServerRooms }=require('./wayglass/hearthaven-server-rooms.js');
const { chromium }=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const dir=await mkdtemp(join(tmpdir(),'hearthaven-browser-'));
const creds={}, digests={};
for(const id of ['alice','bob','carol']) {
  creds[id]=randomBytes(32).toString('base64url');
  digests[id]=createHash('sha256').update(creds[id]).digest('hex');
}
let now=1_700_000_000_000, db, host, browser;
const enrollment=openHearthavenServerRooms(join(dir,'studio.sqlite'));
for(const id of ['alice','bob','carol']) {enrollment.approve(id);enrollment.accept(id);}
enrollment.dispose();
async function start() {
  const app=express();
  app.use(express.json());
  app.use('/api/v1/wayglass/hearthaven/studio',createStudioRouter({
    env:{WAYGLASS_HEARTHAVEN_ROOMS_DB:join(dir,'studio.sqlite'),WAYGLASS_STUDIO_RESIDENT_DIGESTS:JSON.stringify(digests)},
    open:path=>(db=openHearthavenServerRooms(path,{now:()=>now}))
  }));
  app.use('/wayglass',express.static('dist/wayglass'));
  host=app.listen(0,'127.0.0.1');
  await once(host,'listening');
  return 'http://127.0.0.1:'+host.address().port;
}
async function stop() {
  if(host) await new Promise((resolve,reject)=>{host.close(err=>err?reject(err):resolve());host.closeAllConnections();});
  host=null;db?.dispose();db=null;
}
async function resident(origin,id,width=960) {
  const context=await browser.newContext({viewport:{width,height:780}, reducedMotion:'reduce'});
  const external=[];
  await context.route('**/*',route=>{
    if(new URL(route.request().url()).origin!==origin) {external.push(route.request().url());return route.abort();}
    return route.continue();
  });
  const page=await context.newPage(); page.setDefaultTimeout(8000); page.setDefaultNavigationTimeout(10000);
  const mutations=[];
  page.on('request',r=>{if(r.method()!=='GET' && r.url().includes('/studio')) mutations.push(r.url());});
  await page.goto(origin+'/wayglass/?room=hearthaven');
  const section=page.getByRole('heading',{name:'Open Studios · shared drawing'});
  await section.waitFor();
  assert.equal(mutations.length,0);
  await page.getByText('Open the drawing table',{exact:true}).click();
  await page.getByLabel('Studio resident key').fill(creds[id]);
  await page.getByRole('button',{name:'Unlock my drawings'}).click();
  try { await page.getByLabel('Drawings',{exact:true}).waitFor(); }
  catch (error) { throw new Error('Studio failed to unlock for '+id+': '+await page.locator('[data-studio-status]').textContent(),{cause:error}); }
  return {page,context,mutations,external};
}
async function openDrawing(page) {
  await page.getByLabel('Drawings',{exact:true}).selectOption({label:'After the rain'});
  await page.getByRole('button',{name:'Open drawing'}).click();
  await page.getByRole('heading',{name:'After the rain',exact:true}).waitFor();
}
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,timeout:10000,args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.CHROMIUM_SINGLE_PROCESS?['--no-zygote','--single-process']:[])]});
  let origin=await start();
  console.log('Checking Alice’s first visit.');
  const a=await resident(origin,'alice');
  await a.page.getByText('Start a shared drawing',{exact:true}).click();
  const create=a.page.locator('[data-studio-create]');
  await create.getByLabel('Title',{exact:true}).fill('After the rain');
  await create.getByLabel('Invited resident IDs',{exact:false}).fill('bob');
  await create.getByRole('button',{name:'Create shared drawing'}).click();
  await a.page.getByRole('heading',{name:'After the rain',exact:true}).waitFor();
  await a.page.getByLabel('Describe the stroke').fill('Shaded riverbank');
  await a.page.getByRole('button',{name:'Save my mark'}).click();
  await a.page.getByText('alice: Shaded riverbank',{exact:true}).waitFor();
  assert.equal(a.mutations.length,2);
  assert.deepEqual(a.external,[]);
  await a.context.close();await stop();now+=180000;origin=await start();
  console.log('Checking Bob’s visit after restart.');
  const b=await resident(origin,'bob',390);
  await openDrawing(b.page);
  await b.page.getByText('Revision 1 · 3 minutes since this table opened',{exact:true}).waitFor();
  const svg=b.page.locator('[data-studio-canvas]');
  await svg.scrollIntoViewIfNeeded();
  const box=await svg.boundingBox();
  await b.page.mouse.move(box.x+box.width*.2,box.y+box.height*.25);
  await b.page.mouse.down();
  await b.page.mouse.move(box.x+box.width*.55,box.y+box.height*.55,{steps:9});
  await b.page.mouse.up();
  await b.page.getByLabel('Describe the stroke').fill('A ripple after dark');
  await b.page.getByRole('button',{name:'Save my mark'}).click();
  await b.page.getByText('bob: A ripple after dark',{exact:true}).waitFor();
  assert.equal(b.mutations.length,1);
  assert.equal(await svg.locator('[data-resident-layer]').count(),2);
  const pointerPoints=await svg.locator('[data-resident-layer=bob] polyline').getAttribute('points');
  assert.ok(pointerPoints.split(' ').length>2,'Bob’s freehand stroke should not be the keyboard fallback');
  assert.deepEqual(b.external,[]);
  await b.context.close();await stop();origin=await start();
  console.log('Checking Return and guest isolation.');
  const returned=await resident(origin,'alice',390);
  await openDrawing(returned.page);
  await returned.page.getByText('bob: A ripple after dark',{exact:true}).waitFor();
  assert.equal(await returned.page.locator('[data-resident-layer]').count(),2);
  assert.equal(returned.mutations.length,0);
  assert.equal(await returned.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const third=await resident(origin,'carol');
  assert.equal(await third.page.getByLabel('Drawings',{exact:true}).locator('option').count(),0);
  assert.equal(third.mutations.length,0);
  await returned.page.evaluate(()=>globalThis.dispatchEvent(new CustomEvent('wayglass:feather',{detail:{stopped:true}})));
  await returned.page.getByText('Feather paused your drawing route on the host. Saved marks remain.',{exact:true}).waitFor();
  assert.equal(await returned.page.locator('[data-studio-room]').isVisible(),false);
  assert.equal(await returned.page.getByLabel('Studio resident key').inputValue(),'');
  await returned.page.getByLabel('Studio resident key').fill(creds.alice);
  await returned.page.getByRole('button',{name:'Unlock my drawings'}).click();
  await returned.page.getByText('Feather holds the drawing table. Resume Wayglass before unlocking it again.',{exact:true}).waitFor();
  assert.equal(returned.mutations.length,1);
  assert.equal(db.describe('alice').status,'paused');
  assert.equal(db.describe('bob').status,'active');
  await returned.page.evaluate(()=>globalThis.dispatchEvent(new CustomEvent('wayglass:feather',{detail:{stopped:false}})));
  await returned.page.getByLabel('Studio resident key').fill(creds.alice);
  await returned.page.getByRole('button',{name:'Resume my drawing route',exact:true}).click();
  await returned.page.getByText('Your drawing route resumed. Unlock the table again.',{exact:true}).waitFor();
  assert.equal(db.describe('alice').status,'active');
  assert.equal(db.describe('bob').epoch,1);
  await returned.page.getByLabel('Studio resident key').fill(creds.alice);
  await returned.page.getByRole('button',{name:'Unlock my drawings'}).click();
  await returned.page.getByLabel('Drawings',{exact:true}).waitFor();
  await openDrawing(returned.page);
  await returned.page.getByText('bob: A ripple after dark',{exact:true}).waitFor();
  console.log('Hearthaven browser: keyboard + pointer drawing, independent layers, two host restarts, 390px Return, Feather lock/resume and uninvited isolation passed.');
} finally {
  await browser?.close();
  await stop();
  await rm(dir,{recursive:true,force:true});
}
