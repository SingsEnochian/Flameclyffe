// Run against the built spatial entry: WAYGLASS_PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs
// WAYGLASS_SPATIAL_ORIGIN=http://127.0.0.1:4186 node apps/wayglass/test/wayglass-spatial-desktop.browser.mjs
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const modulePath=process.env.WAYGLASS_PLAYWRIGHT_MODULE;
const {chromium,webkit,devices}=await import(modulePath?pathToFileURL(modulePath).href:'playwright');
const engine=process.env.WAYGLASS_BROWSER_ENGINE==='webkit'?webkit:chromium;
const origin=(process.env.WAYGLASS_SPATIAL_ORIGIN||'http://127.0.0.1:4186').replace(/\/$/,'');
const executablePath=process.env.WAYGLASS_BROWSER_EXECUTABLE;
const browser=await engine.launch(executablePath?{executablePath}:{});
const open=(page,alias='')=>page.goto(`${origin}/spatial.html${alias?'?room='+alias:''}`);
const tapApp=async(page,name,phrase)=>{
  await page.getByRole('button',{name:'Open application launcher'}).click();
  const search=page.locator('#spatial-search');
  await search.fill(phrase||name);
  await page.locator('.spatial-app-list').getByRole('button',{name,exact:true}).click();
};
const visibleIds=page=>page.locator('.spatial-window:visible').evaluateAll(xs=>xs.map(x=>x.dataset.windowId));
async function bounds(page){
  const rect=async s=>page.locator(s).boundingBox();
  const desktop=await rect('.spatial-desktop'),dock=await rect('.spatial-dock');
  assert.ok(desktop&&dock&&desktop.y+desktop.height<=dock.y+1,'dock must not occlude the room');
  const root=await rect('#spatial-root');
  assert.ok(dock.x>=root.x&&dock.x+dock.width<=root.x+root.width+1,'dock stays within device width');
}
try{
  for(const device of ['iPhone 13','iPad Mini']){
    const page=await browser.newPage({...devices[device],defaultBrowserType:undefined,reducedMotion:'reduce'});
    await page.route('**/api/**',route=>route.fulfill({status:503,json:{status:'offline',fixture:true}}));
    await open(page);
    await page.locator('#spatial-root[data-compact="true"]').waitFor();
    await page.locator('canvas#wc-fluid:visible').waitFor();
    await bounds(page);
    const [paintId]=await visibleIds(page);
    await page.getByRole('button',{name:'Open application launcher'}).tap();
    await page.getByRole('dialog',{name:'Open applications'}).waitFor();
    assert.notEqual(await page.locator('#spatial-search').evaluate(e=>document.activeElement===e),true,'touch launcher must not raise keyboard without a tap');
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('button',{name:'Open application launcher'}).evaluate(e=>document.activeElement===e),true);
    await tapApp(page,'Wayglass · Writing Room','writing');
    assert.equal((await visibleIds(page)).length,1);
    const [writingId]=await visibleIds(page);
    assert.notEqual(writingId,paintId);
    const draft=page.getByRole('textbox',{name:'Next writing turn'});
    const sentence='Fixture: a filament of light stayed after switching rooms.';
    await draft.fill(sentence);
    await page.getByRole('button',{name:'Minimize application'}).tap();
    assert.deepEqual(await visibleIds(page),[paintId]);
    await page.getByRole('button',{name:'Restore Wayglass · Writing Room'}).tap();
    assert.deepEqual(await visibleIds(page),[writingId]);
    assert.equal(await draft.inputValue(),sentence,'minimize and restore must keep the mounted draft');
    await page.getByRole('button',{name:'Workspace 2'}).tap();
    assert.deepEqual(await visibleIds(page),[]);
    await page.getByRole('button',{name:'Workspace 1'}).tap();
    assert.deepEqual(await visibleIds(page),[writingId]);
    assert.equal(await draft.inputValue(),sentence,'workspace change must not remake the Writing Room');
    await page.reload();
    await page.locator(`.spatial-window[data-window-id="${writingId}"]:visible`).waitFor();
    assert.deepEqual(await visibleIds(page),[writingId]);
    await bounds(page);
    if(process.env.WAYGLASS_SPATIAL_SCREENSHOT&&device==='iPad Mini'){
      await page.getByRole('button',{name:'Return to Living Watercolor'}).tap();
      await page.locator('canvas#wc-fluid:visible').waitFor();
      await page.screenshot({path:process.env.WAYGLASS_SPATIAL_SCREENSHOT});
    }
    console.log(`PASS ${device}: safe bounds, usable launcher, switch, minimize/restore, workspaces and reload`);
    await page.close();
  }
  const desktop=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  await desktop.route('**/api/**',route=>route.fulfill({status:503,json:{status:'offline',fixture:true}}));
  const classic=new URL('./',origin.endsWith('/')?origin:origin+'/');
  await desktop.goto(classic.href);
  await desktop.getByRole('button',{name:/Ship map/}).click();
  const desktopEntry=desktop.getByRole('link',{name:'Open spatial desktop'});
  assert.ok((await desktopEntry.getAttribute('href')).endsWith('spatial.html'));
  await desktopEntry.click();
  await desktop.waitForURL('**/spatial.html*');
  await open(desktop,'writing');
  await desktop.locator('#spatial-root[data-compact="false"]').waitFor();
  await tapApp(desktop,'Wayglass · Soma Nova','soma');
  assert.equal((await visibleIds(desktop)).length,2);
  const [desktopTarget]=await desktop.locator('.spatial-window[data-focused="true"]').all();
  const grip=desktopTarget.getByRole('button',{name:'Resize window with arrow keys'});
  const old=await desktopTarget.boundingBox();
  await grip.focus();
  await desktop.keyboard.press('ArrowLeft');
  assert.ok((await desktopTarget.boundingBox()).width<old.width);
  await desktop.setViewportSize({width:600,height:750});
  await desktop.locator('#spatial-root[data-compact="true"]').waitFor();
  assert.equal((await visibleIds(desktop)).length,1);
  await desktop.setViewportSize({width:1440,height:900});
  await desktop.locator('#spatial-root[data-compact="false"]').waitFor();
  assert.equal((await visibleIds(desktop)).length,2);
  assert.ok(Math.abs((await desktopTarget.boundingBox()).width-(old.width-16))<=1);
  await bounds(desktop);
  console.log('PASS desktop: coexisting rooms, keyboard resize, geometry survives compact mode');
}finally{await browser.close();}
