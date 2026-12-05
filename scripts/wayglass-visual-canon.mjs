// Capture candidates only; never silently approve a baseline.
import {pathToFileURL} from 'node:url';
const harness=process.env.WAYGLASS_PLAYWRIGHT_MODULE;
const playwright=await import(harness?pathToFileURL(harness).href:'playwright');
const pngHarness=process.env.WAYGLASS_PNGJS_MODULE;
const {PNG}=await import(pngHarness?pathToFileURL(pngHarness).href:'pngjs');
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const origin=process.env.WAYGLASS_VISUAL_URL || 'http://127.0.0.1:4173';
let rooms=[['living-watercolor','watercolor'],['writing-room','writing'],['universal-codex','codex'],['living-observer','observer'],['systems','organs'],['world-continuity','worlds']];
const devices=[['desktop',1440,900],['ipad',1024,1366],['iphone',390,844]];
const engine=process.env.WAYGLASS_VISUAL_ENGINE||'chromium';
if(!['chromium','webkit'].includes(engine))throw Error('Unknown visual engine');
const output=process.env.WAYGLASS_VISUAL_OUTPUT||'artifacts/wayglass-visual';
const baseline='apps/wayglass/visual-canon/approved';
await mkdir(output,{recursive:true});
const browser=await playwright[engine].launch();
const receipts=[];
let failed=false;
try {
 if(process.env.WAYGLASS_VISUAL_ALL_ROOMS==='1'){
  const catalogue=await browser.newPage();
  try{
   await catalogue.goto(origin,{waitUntil:'domcontentloaded'});
   await catalogue.waitForFunction(()=>!!globalThis.__wayglassOS?.surfaces);
   rooms=await catalogue.evaluate(()=>globalThis.__wayglassOS.surfaces().map(x=>{
    const name=x.surface_id.replace(/^wayglass:/,'');return [name,x.surface_id];
   }));
  }finally{await catalogue.close();}
 }
 for(const [device,width,height] of devices){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce',locale:'en-GB',isMobile:device==='iphone',hasTouch:device!=='desktop'});
  try {
   for(const [room,route] of rooms){
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',response=>{
      const resource=new URL(response.url());
      if(response.status()>=400&&/\.(?:css|js|svg|png|jpe?g|webp|ttf|otf|woff2?)$/i.test(resource.pathname))
        errors.push('Failed visual resource: '+resource.pathname+' ('+response.status()+')');
    });
    const url=new URL(origin);url.searchParams.set('room',route);
    let captureStage='navigation';
    try {
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.locator('html[data-wayglass-surface="wayglass:'+room+'"]').waitFor({timeout:20000});
    captureStage='material-fonts';
    // Load every declared face explicitly, including those unused in this room.
    // Asset readiness must not depend on a 3D compositor scheduling a new frame.
    await page.waitForFunction(async()=>{
      const faces=[...document.fonts];
      await Promise.all(faces.map(face=>face.load()));
      return faces.length>0&&faces.every(face=>face.status==='loaded');
    },null,{polling:100,timeout:20000});
    captureStage='layout';
    const ux=await page.evaluate(()=>{
      const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none';};
      const controls=[...document.querySelectorAll('button,a[href],input,select,textarea,[role="button"]')].filter(visible);
      const name=e=>e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')||e.labels?.[0]?.textContent||e.textContent?.trim()||e.getAttribute('title')||e.getAttribute('alt')||'';
      const intersects=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
      const helmControls=[...document.querySelectorAll('.wg-helm button,.wg-helm a,.wg-helm select')].filter(visible);
      const coreLayout=[];
      for(let i=0;i<helmControls.length;i++)for(let j=i+1;j<helmControls.length;j++)
        if(intersects(helmControls[i].getBoundingClientRect(),helmControls[j].getBoundingClientRect()))coreLayout.push('Overlapping helm controls: '+name(helmControls[i])+' / '+name(helmControls[j]));
      const helm=document.querySelector('.wg-helm');
      if(helm&&visible(helm)&&getComputedStyle(helm).position==='fixed')coreLayout.push('Legacy fixed helm overrides shared layout');
      const spatial=document.querySelector('#spatial-root');
      if(spatial&&visible(spatial)){
        const topbar=spatial.querySelector('.spatial-topbar'),desktop=spatial.querySelector('.spatial-desktop'),dock=spatial.querySelector('.spatial-dock');
        if(!topbar||!desktop||!dock)coreLayout.push('Spatial desktop is missing its topbar, workspace or dock');
        else{
          const t=topbar.getBoundingClientRect(),d=desktop.getBoundingClientRect(),k=dock.getBoundingClientRect();
          if(t.bottom>d.top+1)coreLayout.push('Spatial topbar overlaps workspace');
          if(t.left<0||t.right>innerWidth+1)coreLayout.push('Spatial topbar is clipped');
          if(k.left<0||k.right>innerWidth+1||k.bottom>innerHeight+1)coreLayout.push('Spatial dock is clipped');
          if(![...spatial.querySelectorAll('.spatial-window')].some(visible))coreLayout.push('Spatial desktop has no visible application window');
        }
        if(['.wg-helm','.wg-utility-dock','.wg-shell-nav'].some(selector=>{const node=document.querySelector(selector);return node&&visible(node);}))coreLayout.push('Legacy navigation remains visible over the spatial desktop');
      }
      const intro=document.querySelector('.wc-head'),touch=document.querySelector('.wc-faepunk-touch');
      if(intro&&touch&&visible(intro)&&visible(touch)&&intersects(intro.getBoundingClientRect(),touch.getBoundingClientRect()))coreLayout.push('Watercolour introduction overlaps Touch instrument');
      for(const heading of document.querySelectorAll('#app h1'))if(heading.scrollWidth>heading.clientWidth+1)coreLayout.push('Clipped room heading: '+heading.textContent);
      return {
        coreLayout,
        horizontalOverflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),
        controlCount:controls.length,
        obscured:controls.filter(e=>{const r=e.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;if(x<0||y<0||x>=innerWidth||y>=innerHeight||e.matches(':disabled'))return false;const hit=document.elementFromPoint(x,y);return hit&&!e.contains(hit);}).map(e=>({name:name(e),tag:e.tagName})),
        unnamed:controls.filter(e=>!name(e)).map(e=>({tag:e.tagName,id:e.id})),
        smallTargets:controls.filter(e=>{const r=e.getBoundingClientRect();return r.width<24||r.height<24;}).map(e=>({name:name(e),width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height})),
        fonts:[...document.fonts].map(f=>({family:f.family,status:f.status})),
        rendering:document.body.dataset.wayglassField||'unspecified',
        materialArchitecture:document.documentElement.dataset.wgMaterialArchitecture||null,
        materialTheme:document.documentElement.dataset.wgLivingTheme||null,
        materialPanel:getComputedStyle(document.documentElement).getPropertyValue('--wg-mat-panel').trim(),
      };
    });
    if(ux.horizontalOverflow>1)errors.push('Horizontal viewport overflow: '+ux.horizontalOverflow);
    errors.push(...ux.coreLayout);
    if(ux.materialArchitecture!=='faeberpunk'||!ux.materialPanel)errors.push('Shared native material architecture is missing');
    for(const font of ux.fonts)if(font.status==='error')errors.push('Declared material font failed to load: '+font.family);
    // Capture the requested room before Tab can naturally focus another
    // restored application window in the same spatial workspace.
    const surface=await page.locator('html').getAttribute('data-wayglass-surface');
    const name=device+'-'+room+'.png';
    captureStage='screenshot';
    const png=await page.screenshot({path:output+'/'+name,animations:'disabled',caret:'hide'});
    const keyboard=[];
    captureStage='keyboard';
    for(let i=0;i<8;i++){
      await page.keyboard.press('Tab');
      keyboard.push(await page.evaluate(()=>{const e=document.activeElement,r=e.getBoundingClientRect();return {tag:e.tagName,name:e.getAttribute('aria-label')||e.textContent?.trim().slice(0,100)||'',inViewport:r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth};}));
    }
    ux.keyboard=keyboard;
    await page.evaluate(()=>document.activeElement?.blur());
    const approved=baseline+'/'+name;
    const hash=b=>createHash('sha256').update(b).digest('hex');
    let status='awaiting-approved-reference', pixelDifference=null;
    if(existsSync(approved)){
      const a=PNG.sync.read(await readFile(approved)), b=PNG.sync.read(png);
      if(a.width!==b.width||a.height!==b.height){status='changed';pixelDifference={dimensionMismatch:true};}
      else {
        const diff=new PNG({width:a.width,height:a.height});
        let changed=0;
        for(let i=0;i<a.data.length;i+=4){
          const delta=Math.max(...[0,1,2,3].map(k=>Math.abs(a.data[i+k]-b.data[i+k])));
          if(delta)changed++;
          diff.data[i]=delta?255:Math.round(b.data[i]*.25);
          diff.data[i+1]=delta?0:Math.round(b.data[i+1]*.25);
          diff.data[i+2]=delta?180:Math.round(b.data[i+2]*.25);
          diff.data[i+3]=255;
        }
        pixelDifference={changed,total:a.width*a.height,fraction:changed/(a.width*a.height)};
        status=changed?'changed':'exact-match';
        await writeFile(output+'/'+name.replace('.png','-diff.png'),PNG.sync.write(diff));
      }
    }
    if(surface!=='wayglass:'+room)errors.push('Unexpected mounted surface: '+surface);
    if(errors.length || status==='changed' || (process.env.WAYGLASS_REQUIRE_BASELINE==='1' && status!=='exact-match'))failed=true;
    receipts.push({device,room,surface,status,pixelDifference,ux,sha256:hash(png),errors});
    console.log(JSON.stringify({engine,device,room,status,errors}));
    } catch(error) {
      failed=true;
      const diagnostics=await page.evaluate(()=>({fontSet:document.fonts.status,
        fonts:[...document.fonts].map(f=>({family:f.family,status:f.status})),
        surface:document.documentElement.dataset.wayglassSurface})).catch(()=>null);
      receipts.push({device,room,status:'capture-failed',captureStage,diagnostics,errors:[...errors,String(error)]});
      console.log(JSON.stringify({engine,device,room,status:'capture-failed',captureStage,diagnostics,error:String(error)}));
      await page.screenshot({path:output+'/'+device+'-'+room+'-failure.png'}).catch(()=>{});
    } finally {await page.close();}
   }
  } finally {await context.close();}
 }
} finally {await browser.close();await writeFile(output+'/receipt.json',JSON.stringify(receipts,null,2));}
if(failed)process.exitCode=1;
