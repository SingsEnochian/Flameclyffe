import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,stat,writeFile} from 'node:fs/promises';
import {resolve,relative,extname,dirname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

// Source-faithful real-browser verification of the ship's cypher surfaces.
// No model call, authentication bypass, private source export or production claim.
const dist=resolve('dist/wayglass'), output=resolve('artifacts/wayglass/cypher-browser');
const modulePath=process.env.WAYGLASS_PLAYWRIGHT_MODULE;
if(!modulePath)throw new Error('Pinned Playwright module required');
const play=resolve(modulePath);
const pkg=JSON.parse(await readFile(resolve(dirname(play),'package.json'),'utf8'));
assert.equal(pkg.version,'1.62.1');
const {chromium}=await import(pathToFileURL(play).href);
await stat(resolve(dist,'index.html'));
await mkdir(output,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1');
  const pathname=decodeURIComponent(url.pathname);
  const file=resolve(dist,'.'+(pathname==='/'?'/index.html':pathname));
  const rel=relative(dist,file);
  if(rel==='..'||rel.startsWith('..'+sep)||rel.startsWith(sep)){res.writeHead(403);res.end();return;}
  const body=await readFile(file);
  res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream'});res.end(body);
 }catch(error){res.writeHead(error.code==='ENOENT'?404:500);res.end('Build asset missing');}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const origin='http://127.0.0.1:'+server.address().port;
const receipt={schema:'wayglass.cypher-browser/v1',source_sha:process.env.GITHUB_SHA||null,
  live_model_inference:false,production_deployment:false,status:'running',scenarios:[],page_errors:[]};
let browser,activePage;
async function shipRoom(page,id){
 const ship=page.locator('.wg-ship-switch');
 await ship.click();
 const target=page.locator('[data-surface-id="'+id+'"]');
 await target.scrollIntoViewIfNeeded();
 await target.click();
 await page.waitForFunction(id=>document.querySelector('#wg-shell-nav')?.hidden===true
   && document.documentElement.dataset.wayglassSurface===id,id,{timeout:12000});
}
async function checkWatercolour(page,profile){
 const stage=page.locator('.wc-stage');
 await stage.waitFor({state:'visible'});
 const countBefore=await page.locator('#wc-events').innerText();
 const samples=receipt.watercolour??=[];
 const start=Date.now();
 async function sample(phase){
  const state=await stage.evaluate(el=>({
   clock:performance.now(),cycles:Number(el.dataset.ambientCycles||0),
   paused:el.dataset.paused,hidden:document.hidden,
   reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
   runtime:document.documentElement.dataset.wayglassRuntimeProfile,
   feather:document.querySelector('#wc-live-title')?.textContent.startsWith('Feather held')
  }));
  const row={profile,phase,wallMs:Date.now()-start,...state};
  samples.push(row);
  console.log(JSON.stringify(row));
  return state;
 }
 const before=await sample('mounted');
 try{
  await page.clock.fastForward(2500);
  await sample('advanced');
  await page.waitForFunction(n=>Number(document.querySelector('.wc-stage')?.dataset.ambientCycles||0)>n,
   before.cycles,{timeout:7500,polling:100});
  await sample('progressed');
 }catch(error){
  await sample('failed').catch(()=>{});
  throw error;
 }
 const countAfter=await page.locator('#wc-events').innerText();
 assert.equal(countAfter,countBefore,'Local ambient breathing must not fabricate agent events');
 assert.equal(await page.locator('#wc-live-title').isVisible(),true);
 assert.match(await page.locator('#wc-live-title').innerText(),/Ambient current|Listening/);
 assert.equal(await page.locator('.wc-live-field').isVisible(),true);
 const stageState=await stage.getAttribute('data-activity-state');
 assert.ok(['ambient','quiet','observed'].includes(stageState));
 await page.screenshot({path:resolve(output,profile+'-watercolour-autonomous.png'),fullPage:true});
 receipt.scenarios.push({profile,room:'Living Watercolour',status:'passed',
  unattended_ambient_cycles:Number(await stage.getAttribute('data-ambient-cycles')),
  no_fake_agent_event:true});
}
const chatSource='mobius { perceive {} compress {} release {} verify {} integrate {} choose {} return { emit {kind:"watercolor.stroke/v1",words:"Hope is here",color:"#edbc53",density:0.85,spread:0.2,points:[[0.35,0.62],[0.65,0.62]]}; } transcend {} }';
const chatReply='At the eighth station.\n\n'+['```wyrdrune',chatSource,'```'].join('\n');
async function openWatercolourChat(page){
 const toggle=page.locator('#wc-instruments-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false'&&!(await page.locator('#wc-voice').isVisible())){
  await toggle.click();
 }
 await page.locator('#wc-voice').waitFor({state:'visible'});
}
async function pigmentPixel(page){
 return page.locator('#wc-fluid').evaluate(canvas=>Array.from(canvas.getContext('2d').getImageData(
  Math.round(canvas.width*.5),Math.round(canvas.height*.62),1,1).data));
}
const interruptedDream='mobius {\n  perceive {\n    participant: Rowan\n  }\n  choose {\n    emit "The spin catches';
async function pauseAnimationClock(page){
 const now=await page.evaluate(()=>Date.now());
 // pauseAt must target the future when its command reaches the browser. A busy
 // runner can consume a one-second lead between these two protocol commands.
 // This jump precedes the tested gesture; its animation still advances only
 // through the exact runFor intervals asserted below.
 await page.clock.pauseAt(new Date(now+60_000));
}
async function checkWatercolourChat(page,profile){
 await openWatercolourChat(page);
 const originalPixel=await pigmentPixel(page);
 await page.locator('#wc-prompt').fill('Greet the eighth station.');
 await pauseAnimationClock(page);
 await page.locator('#wc-invite').click();
 const turn=page.locator('.wc-dialogue-response').last();
 const display=turn.locator('.wg-cypher-veil');
 await display.waitFor({state:'visible'});
 // Advance the real slow-pace animator to its full-rune interval before
 // canvas inspection; a loaded CI runner must not consume that brief interval.
 await page.clock.runFor(1400);
 assert.equal(await display.getAttribute('data-cypher-state'),'reading');
 const paintedPixel=await pigmentPixel(page);
 assert.ok(paintedPixel[0]>originalPixel[0]+40,'Ship Voice pigment changed the actual canvas pixel');
 assert.match(await page.locator('#wc-word-paint-status').textContent(),/Hope is here/);
 assert.ok(await turn.getByRole('button',{name:'Find on canvas'}).count());
 assert.ok(await display.locator('[data-cypher-visual-phase="full-runes"]').count(),'Watercolour full-rune phase must exist at the controlled frame');
 assert.match(await turn.innerText(),/At the eighth station/);
 await page.clock.resume();
 await turn.getByRole('button',{name:'Reveal English'}).click();
 assert.equal(await display.getAttribute('data-cypher-state'),'english');
 assert.match(await display.innerText(),/Hope is here/);
 await turn.getByText('Original Wyrdrune',{exact:true}).click();
 assert.equal(await turn.locator('details p').textContent(),chatSource);
 await page.reload({waitUntil:'networkidle'});
 await openWatercolourChat(page);
 assert.ok((await pigmentPixel(page))[0]>originalPixel[0]+40,'Settled Ship Voice pigment survives reload');
 assert.equal(await display.getAttribute('data-cypher-state'),'english');
 await turn.getByRole('button',{name:/^(Replay Wyrdrune|Return to Wyrdrune)$/}).click();
 assert.equal(await display.getAttribute('data-cypher-state'),'reading');
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.waitForFunction(()=>document.querySelector('.wc-dialogue-response .wg-cypher-veil')?.dataset.cypherState==='wyrdrune');
 await turn.getByRole('button',{name:'Read in British English'}).click();
 assert.equal(await display.getAttribute('data-cypher-state'),'english');
 await page.emulateMedia({reducedMotion:'no-preference'});
 const instruments=page.locator('#wc-instruments-toggle');
 if(!(await page.locator('#wc-clear-paint').isVisible())&&await instruments.isVisible()){
  if(await instruments.getAttribute('aria-expanded')==='false')await instruments.click();
 }
 await page.locator('#wc-clear-paint').click();
 await page.reload({waitUntil:'networkidle'});
 await openWatercolourChat(page);
 assert.equal(await turn.getByRole('button',{name:'Find on canvas'}).count(),0);
 assert.equal(await page.locator('#wc-word-paint-status').textContent(),'');
 await page.locator('#wc-prompt').fill('Continue the interrupted Dream.');
 await page.locator('#wc-invite').click();
 await turn.getByText('Dream draft · reply ends mid-block',{exact:true}).waitFor();
 await display.locator('[data-cypher-line="runes"]').waitFor({state:'attached'});
 await turn.getByRole('button',{name:'Reveal original words'}).click();
 assert.equal(await display.locator('.wg-cypher-line').textContent(),interruptedDream);
 assert.equal(await turn.getByRole('button',{name:'Find on canvas'}).count(),0);
 receipt.scenarios.push({profile,room:'Living Watercolour chat',status:'passed',runes:true,
   skip:true,original_source_preserved:true,replay_after_reload:true,reduced_motion:true});
}
async function checkCodex(page,profile){
 await shipRoom(page,'wayglass:universal-codex');
 const scene=page.locator('[data-surface="wayglass-universal-codex"]');
 await scene.waitFor({state:'visible'});
 await page.waitForFunction(()=>document.querySelector('[data-surface="wayglass-universal-codex"]')?.getAttribute('data-codex-ready')==='true',{},{timeout:8000});
 const source=page.locator('#codex-source');
 const original=await source.inputValue();
 assert.match(original,/mobius/);
 const reading=page.locator('[data-codex-english]');
 assert.equal(await page.locator('[data-codex-pace]').inputValue(),'slow','Deliberate slow tempo is the default');
 assert.equal(await page.locator('.wg-codex-rift').isVisible(),true,'Möbius spatial conduit must be in the actual Codex');
 assert.equal(await reading.getAttribute('aria-live'),'off');
 await page.evaluate(()=>{
   const button=document.querySelector('[data-codex-translate]');
   window.__cypherButton=button;window.__cypherClicks=0;
   button?.addEventListener('click',()=>{window.__cypherClicks++;});
 });
 const button=page.locator('[data-codex-translate]');
 await button.scrollIntoViewIfNeeded();
 const hit=await button.evaluate(el=>{
   const rect=el.getBoundingClientRect();
   const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
   const target=document.elementFromPoint(x,y);
   const css=getComputedStyle(el),parent=getComputedStyle(el.parentElement);
   return {same:target===el||el.contains(target),
     hit:target?.outerHTML.slice(0,300), x,y,navHidden:document.querySelector('#wg-shell-nav')?.hidden,
     pointerEvents:css.pointerEvents,visibility:css.visibility,display:css.display,
     opacity:css.opacity,transform:css.transform,translate:css.translate,
     parentPointerEvents:parent.pointerEvents,buttonOuter:el.outerHTML.slice(0,240)};
 });
 receipt['hit_'+profile]=hit;
 await page.screenshot({path:resolve(output,profile+'-cypher-preclick.png'),fullPage:true});
 assert.equal(hit.same,true,'Codex reading control is covered by another ship layer: '+JSON.stringify(hit));
 // Control browser time for the actual animation, not its assertions.
 await pauseAnimationClock(page);
 await button.click();
 await page.clock.runFor(120);
 const observed=await page.evaluate(()=>({
   cypher:document.querySelector('[data-codex-english]')?.getAttribute('data-cypher-state'),
   status:document.querySelector('[data-codex-status]')?.textContent,
   sample:document.querySelector('[data-codex-english]')?.textContent?.slice(0,170),
   media:matchMedia('(prefers-reduced-motion: reduce)').matches,
   wayglassMotion:document.documentElement.dataset.wgMotion,
   runeCount:document.querySelectorAll('[data-codex-english] [data-cypher-line="runes"]').length,
   clicks:window.__cypherClicks,
   sameButton:window.__cypherButton===document.querySelector('[data-codex-translate]'),
   stillReady:document.querySelector('[data-surface="wayglass-universal-codex"]')?.getAttribute('data-codex-ready'),
   buttonDisabled:document.querySelector('[data-codex-translate]')?.disabled,
   activeSurface:document.documentElement.dataset.wayglassSurface,
 }));
 receipt['codex_'+profile]=observed;
 assert.equal(observed.cypher,'reading','Codex must enter visible glyph passage: '+JSON.stringify(observed));
 assert.ok(observed.runeCount>0,'Visible glyph intermediate missing: '+JSON.stringify(observed));
 const material=await reading.evaluate(el=>({
  background:getComputedStyle(el,'::before').backgroundImage,
  state:el.getAttribute('data-cypher-state'),
  busy:el.getAttribute('aria-busy'),
 }));
 assert.match(material.background,/labradorite|data:image|url\(/);
 assert.equal(material.busy,'true');
 // At slow pace, frame 14 enters the full-rune interval.
 await page.clock.runFor(1300);
 assert.ok(await page.locator('[data-codex-english] [data-cypher-visual-phase="full-runes"]').count(),'Full-rune phase must be present at the controlled frame');
 const runeSample=await page.locator('[data-codex-english] [data-cypher-visual-phase="full-runes"]').first().innerText();
 assert.match(runeSample,/[ᚠ-ᛟ⋈◇⊕⟁⌘]/u,'Ritual passage must visibly become glyphs, not merely ordinary text with a glow');
 await page.screenshot({path:resolve(output,profile+'-cypher-runes.png'),fullPage:true});
 await page.clock.resume();
 await page.locator('[data-codex-skip]').click();
 assert.equal(await reading.getAttribute('data-cypher-state'),'english');
 const coded=reading.locator('.wg-cypher-line');
 assert.ok(await coded.count()>=8);
 assert.equal(await reading.locator('[data-cypher-line="runes"]').count(),0);
 assert.equal(await coded.first().getAttribute('lang'),'en-GB');
 assert.equal(await source.inputValue(),original,'Reading must not mutate WTL source');
 if(profile==='mobile'){
  const overlap=await page.evaluate(()=>{
    const a=document.querySelector('.wg-codex-toolbar').getBoundingClientRect();
    const items=[...document.querySelectorAll('.wg-ship-switch,.wg-voyage-inbox')];
    return items.filter(node=>{
      const b=node.getBoundingClientRect();
      return b.left<a.right&&b.right>a.left&&b.top<a.bottom&&b.bottom>a.top;
    }).map(node=>node.className);
  });
  assert.deepEqual(overlap,[],'Mobile Wayglass utilities may not obscure the Cypher toolbar');
 }
 await page.screenshot({path:resolve(output,profile+'-cypher-english.png'),fullPage:true});
 await source.fill(original+'\n');
 assert.equal(await reading.getAttribute('data-cypher-state'),'idle');
 assert.match(await reading.innerText(),/Source changed/);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.locator('[data-codex-translate]').click();
 assert.equal(await reading.getAttribute('data-cypher-state'),'english','Reduced motion must reveal complete English immediately');
 assert.equal(await page.locator('[data-codex-skip]').isDisabled(),true);
 await page.locator('[data-codex-pace]').selectOption('steady');
 receipt.scenarios.push({profile,room:'Universal Codex',status:'passed',runes:true,skip:true,
  reduced_motion:true,original_source_preserved:true});
}
async function checkWriting(page,profile){
 await shipRoom(page,'wayglass:writing-room');
 await page.locator('#wg-wtl-details').waitFor();
 await page.locator('#wg-wtl-details summary').click();
 await page.locator('#wg-wtl-example').click();
 const source=page.locator('#wg-wtl-source');
 assert.equal(await page.locator('#wg-wtl-cypher-pace').inputValue(),'steady','Shared tempo persists across ship rooms');
 const original=await source.inputValue();
 assert.match(original,/mobius/);
 await page.emulateMedia({reducedMotion:'no-preference'});
 // Codex's accessibility check disabled motion. Removing the OS lock must not
 // silently re-enable it; use the existing explicit ship control before asking
 // Writing Room to animate. This is the same contract as First Contact's gate.
 const motionToggle=page.locator('[data-motion-toggle]');
 await page.waitForFunction(()=>document.querySelector('[data-motion-toggle]')?.disabled===false);
 assert.equal(await motionToggle.getAttribute('aria-pressed'),'false','Removing the OS lock must preserve the motion-off choice');
 await page.locator('.wg-ship-switch').click();
 await motionToggle.click();
 await page.locator('.wg-ship-switch').click();
 await page.waitForFunction(()=>document.documentElement.dataset.wgMotion==='on'&&document.querySelector('#wg-shell-nav')?.hidden===true);
 await pauseAnimationClock(page);
 await page.locator('#wg-wtl-cypher').click();
 await page.clock.runFor(120);
 const reading=page.locator('#wg-wtl-gloss');
 assert.equal(await reading.isVisible(),true);
 assert.equal(await reading.getAttribute('aria-live'),'off');
 assert.equal(await reading.getAttribute('data-cypher-state'),'reading','Writing must expose its real intermediate at the controlled frame');
 await page.waitForFunction(()=>document.querySelector('#wg-wtl-gloss')?.getAttribute('data-cypher-state')==='reading');
 const controlTargets=await page.evaluate(()=>{
  const before=scrollY;
  const buttons=['wg-send','wg-score-feather','wg-wtl-cypher-skip'];
  const results=buttons.map(id=>{
   const button=document.getElementById(id);
   const initial=button.getBoundingClientRect();
   // A fixed dock is a real obstruction, so position the control above
   // the dock and floating chips, then assert all three pointer samples.
   const obstacleTop=[...document.querySelectorAll('.wg-helm-loci,.wg-ship-switch,.wg-voyage-inbox')]
    .filter(node=>{
      const style=getComputedStyle(node);
      return style.position==='fixed'&&style.display!=='none'&&style.visibility!=='hidden';
    })
    .map(node=>node.getBoundingClientRect())
    .filter(rect=>rect.width>0&&rect.height>0&&rect.top<innerHeight&&rect.bottom>0)
    .reduce((min,rect)=>Math.min(min,rect.top),innerHeight);
   const clearBottom=Math.min(innerHeight-16,obstacleTop-16);
   scrollTo(0,scrollY+initial.bottom-clearBottom);
   const rect=button.getBoundingClientRect();
   const y=(rect.top+rect.bottom)/2;
   const hitElements=[rect.left+8,(rect.left+rect.right)/2,rect.right-8]
    .map(x=>document.elementFromPoint(x,y));
   const hits=hitElements.map(target=>button.contains(target));
   return {id,hits,height:rect.height,translate:getComputedStyle(button).translate,
    interceptedBy:hitElements.map(target=>button.contains(target)?null:target?.outerHTML.slice(0,400)),
    rect:{top:rect.top,bottom:rect.bottom,left:rect.left,right:rect.right},
    centre:{x:(rect.left+rect.right)/2,y},viewport:{height:innerHeight,width:innerWidth},
    pageScroll:scrollY,maxScroll:document.documentElement.scrollHeight-innerHeight,
    hitAtCentre:document.elementFromPoint((rect.left+rect.right)/2,y)?.outerHTML.slice(0,240)||null};
  });
  scrollTo(0,before);
  return results;
 });
 if(controlTargets.some(target=>target.hits.some(hit=>!hit)))
  await page.screenshot({path:resolve(output,profile+'-writing-hit-interception.png'),fullPage:true});
 for(const target of controlTargets){
  assert.deepEqual(target.hits,[true,true,true],target.id+' must stay clickable across its width: '+JSON.stringify(target));
  assert.ok(target.height>=44,target.id+' needs a 44px tap target');
  assert.equal(target.translate,'none',target.id+' must stay in place during motion');
 }
 await page.locator('#wg-wtl-cypher-skip').click();
 assert.equal(await reading.getAttribute('data-cypher-state'),'english');
 assert.equal(await reading.locator('.wg-cypher-line').first().getAttribute('lang'),'en-GB');
 await source.fill(original+'\n');
 assert.equal(await reading.isVisible(),false,'Source changes invalidate stale translation');
 assert.equal(await source.inputValue(),original+'\n');
   await page.clock.resume();
   receipt.scenarios.push({profile,room:'Writing Room',status:'passed',skip:true,source_invalidation:true,motion_explicitly_reenabled:true,reachable_controls:controlTargets.map(target=>target.id)});
}
async function checkCellGarden(page,profile){
 // A mounted native room is evidence, not a model call or public production host.
 // This fixture intentionally denies House ownership on all /api requests.
 await page.goto(origin+'/?room=cellGarden',{waitUntil:'networkidle'});
 const garden=page.locator('[data-surface="wayglass-cell-garden"]');
 await garden.waitFor({state:'visible'});
 assert.equal(await page.locator('h1').filter({hasText:'The Living Cell Garden'}).isVisible(),true);
 assert.equal(await page.getByRole('button',{name:'Propose mitosis'}).isDisabled(),true,
  'Unsigned browser never initiates a daughter proposal');
 assert.equal(await page.getByRole('button',{name:'Commit hybrid · keep both parents'}).isDisabled(),true);
 assert.equal(await page.getByRole('button',{name:/Hear the Return marker/}).isDisabled(),true,
  'Acoustic playback requires a local consented exchange');
 assert.equal(await garden.getByRole('button',{name:'Listen to colony',exact:true}).isDisabled(),true,
  'Live listening requires House sign-in');
 assert.match(await garden.locator('.wg-cell-status').innerText(),/Browser fixture|sign-in|unavailable/i);
 await page.emulateMedia({reducedMotion:'reduce'});
 const motion=await garden.evaluate(el=>getComputedStyle(el.querySelector('.wg-cell-ecology')).animationName);
 assert.equal(motion,'none','Reduced motion stays available in the cell ecology');
 await page.screenshot({path:resolve(output,profile+'-cell-garden-unauthorised.png'),fullPage:true});
 receipt.scenarios.push({profile,room:'Cell Garden',status:'passed',authorisation:'denied',
  autonomous_replication:false,acoustic_playback_started:false,reduced_motion:true});
}

try{
 browser=await chromium.launch({headless:true});
 for(const profile of ['desktop','mobile']){
  const context=await browser.newContext(profile==='desktop'
   ?{viewport:{width:1440,height:960},reducedMotion:'no-preference'}
   :{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  // Software-rendered Linux CI needs more than the initial diagnostic 20s
  // allowance for some drawer clicks after reload. Keep actions bounded while
  // preserving every rendering, source, motion and persistence assertion.
  context.setDefaultTimeout(60000);
  await context.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin!==origin){await route.abort('blockedbyclient');return;}
   if(url.pathname==='/api/v1/wayglass/routes'){
    await route.fulfill({json:{routes:[{route_id:'wayglass:ship',label:'Wayglass · Ship Voice',configured:true}]}});
    return;
   }
   if(url.pathname==='/api/v1/wayglass/respond'){
    const request=route.request().postDataJSON();
    assert.equal(request.surface_id,'wayglass:living-watercolor');
    assert.equal(request.route_id,'wayglass:ship');
    const interrupted=request.input==='Continue the interrupted Dream.';
    assert.equal(request.input,interrupted?'Continue the interrupted Dream.':'Greet the eighth station.',
      'Both user prompts must survive the route intact');
    const output=interrupted?'```wtl\n'+interruptedDream:chatReply;
    await route.fulfill({json:{schema:'wayglass.route-turn/v0.1',route_id:'wayglass:ship',
      participant_id:'wayglass',provider:'fixture',model:'fixture',output,
      receipt:{observation_id:interrupted?'watercolour-dream-fixture':'watercolour-cypher-fixture',character_id:'wayglass',
        voice_seat_kind:'system-voice-over-external-route'}}});
    return;
   }
   if(url.pathname.startsWith('/api/')){await route.fulfill({status:503,json:{error:'Browser fixture; no provider invoked'}});return;}
   await route.continue();
  });
  const page=await context.newPage();
  activePage=page;
  // Install before application timers; the Codex check pauses it later.
  await page.clock.install();
  page.on('pageerror',error=>receipt.page_errors.push(String(error.stack||error)));
  await page.goto(origin,{waitUntil:'networkidle'});
  await page.locator('#spatial-root').waitFor({state:'visible'});
  const spatialLauncher=page.locator('[data-spatial="launcher"]:visible').first();
  await spatialLauncher.click();
  const environment=page.locator('[aria-label="Living environment"]');
  await environment.waitFor({state:'visible'});
  assert.ok(['morphogenesis','quiet'].includes(await environment.inputValue()),
    'Spatial desktop must default to living light or its graceful quiet fallback');
  assert.ok(await page.locator('.spatial-launcher-tools [data-motion-toggle]').count()===1,
    'Shared motion controls must be reachable from the spatial launcher');
  await page.locator('.spatial-launcher-tools [data-motion-toggle]').focus();
  await page.keyboard.press('Tab');
  assert.equal(await page.getByRole('combobox',{name:'Wayglass living material theme',exact:true}).evaluate(el=>document.activeElement===el),true,
    'Living material theme must follow the motion toggle in keyboard traversal');
  await page.keyboard.press('Tab');
  assert.equal(await environment.evaluate(el=>document.activeElement===el),true,
    'Living environment must follow the material theme in keyboard traversal');
  await page.locator('[data-spatial="cypher"]').click();
  const spatialCypher=page.locator('[data-spatial-cypher-reading]');
  await spatialCypher.waitFor({state:'visible'});
  await spatialCypher.waitFor({state:'attached'});
  await page.waitForFunction(()=>document.querySelector('[data-spatial-cypher-reading]')?.dataset.cypherState==='reading');
  await page.clock.fastForward(2500);
  await page.waitForFunction(()=>document.querySelector('[data-spatial-cypher-reading]')?.dataset.cypherState==='english');
  assert.ok(await spatialCypher.locator('[data-cypher-line]').count()>0,
    'Spatial glyph reading must render compiled Wyrdrune source lines');
  assert.match(await page.locator('.spatial-cypher-head strong').innerText(),/WITH-001/);
  await page.locator('[data-spatial-cypher-close]').click();
  // These scenarios exercise the standalone Watercolour instruments. Keep
  // their legacy shell explicit; the ordinary root entry is tested above.
  await page.goto(origin+'/?shell=legacy',{waitUntil:'networkidle'});
  for(const check of [checkWatercolour,checkWatercolourChat,checkCodex,checkWriting]){
   receipt.active_step={profile,check:check.name};
   console.log(JSON.stringify({status:'checking',...receipt.active_step}));
   await check(page,profile);
   console.log(JSON.stringify({status:'passed',...receipt.active_step}));
  }
    receipt.active_step={profile,check:checkCellGarden.name};
    await checkCellGarden(page,profile);
  await context.close();
  activePage=null;
 }
 assert.deepEqual(receipt.page_errors,[],'No unhandled browser errors');
 receipt.status='passed';
}catch(error){
 receipt.status='failed';receipt.failure=String(error.stack||error);process.exitCode=1;
 await activePage?.screenshot({path:resolve(output,'failure.png'),fullPage:true,timeout:5000}).catch(()=>{});
}
finally{
 await writeFile(resolve(output,'receipt.json'),JSON.stringify(receipt,null,2));
 await browser?.close();
 await new Promise(ok=>server.close(ok));
 console.log(JSON.stringify({status:receipt.status,scenarios:receipt.scenarios.length,failure:receipt.failure||null}));
}
