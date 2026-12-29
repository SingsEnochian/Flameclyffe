import { shipDeckMatches } from './ship-deck-navigation.js';

const KEY='wayglass.spatial-desktop/v2';
const OLD='wayglass.spatial-desktop/v1';
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const COMPACT='(max-width: 760px), (max-width: 1100px) and (pointer: coarse), (max-height: 510px)';
const finite=(n,fallback)=>Number.isFinite(Number(n))?Number(n):fallback;

export function fitSpatialWindow(record,area){
  const aw=Math.max(1,area.width-24),ah=Math.max(1,area.height-24);
  const width=clamp(finite(record.width,640),Math.min(320,aw),aw);
  const height=clamp(finite(record.height,480),Math.min(240,ah),ah);
  return {width,height,x:clamp(finite(record.x,12),12,aw-width+12),
    y:clamp(finite(record.y,12),12,ah-height+12)};
}

export function selectSpatialWindow(space){
  const available=space.windows.filter(w=>!w.minimized);
  return available.find(w=>w.id===space.focused)||available.at(-1)||null;
}

const fresh=(id,surface,index=0)=>({id,surface,minimized:false,maximized:false,x:62+index*48,y:40+index*38,
  width:Math.min(1050,Math.max(680,innerWidth-90)),height:Math.min(700,Math.max(480,innerHeight-200))});

export function readLayout(surfaces,initial,requestedSurface){
  const ids=new Set(surfaces.map(s=>s.surface_id));
  let saved;
  try{saved=JSON.parse(localStorage.getItem(KEY));}catch{/* Ignore corrupt shell metadata. */}
  if(saved?.schema!==KEY){
    try{
      const old=JSON.parse(localStorage.getItem(OLD));
      if(old?.schema===OLD&&Array.isArray(old.spaces))saved={schema:KEY,active:old.active,nextId:3,
        spaces:old.spaces.map((space,index)=>({focused:space.open?index+1:null,
          windows:space.open&&ids.has(space.surface)?[{...fresh(index+1,space.surface),...space,id:index+1}]:[]}))};
    }catch{/* Use current room. */}
  }
  const spaces=[0,1].map(index=>{
    const space=saved?.spaces?.[index]||{};
    const windows=Array.isArray(space.windows)?space.windows.filter(w=>ids.has(w.surface)&&Number.isInteger(w.id)).map(w=>({
      id:w.id,surface:w.surface,minimized:Boolean(w.minimized),maximized:Boolean(w.maximized),
      x:finite(w.x,12),y:finite(w.y,12),width:finite(w.width,640),height:finite(w.height,480)})):[];
    return {focused:windows.some(w=>w.id===space.focused)?space.focused:windows.at(-1)?.id||null,windows};
  });
  const active=saved?.active===2?2:1;
  if(saved?.schema!==KEY&&!spaces[active-1].windows.length){
    const surface=ids.has(initial)?initial:surfaces[0]?.surface_id;
    if(surface){spaces[active-1].windows.push(fresh(1,surface));spaces[active-1].focused=1;}
  }
  const highest=Math.max(0,...spaces.flatMap(s=>s.windows.map(w=>w.id)));
  let nextId=Math.max(highest+1,Number(saved?.nextId)||1);
  if(ids.has(requestedSurface)){
    const workspace=spaces[active-1];
    let window=workspace.windows.find(w=>w.surface===requestedSurface);
    if(!window){window=fresh(nextId++,requestedSurface,workspace.windows.length);workspace.windows.push(window);}
    window.minimized=false;
    workspace.focused=window.id;
  }
  return {schema:KEY,active,nextId,spaces};
}

export function installSpatialDesktop({root,surfaces,mount,close,sound,motion,materialThemeControl,requestedSurface,onFocus=()=>{}}){
  const byId=new Map(surfaces.map(s=>[s.surface_id,s]));
  const initial=document.documentElement.dataset.wayglassSurface;
  const layout=readLayout(surfaces,initial,requestedSurface);
  const host=document.createElement('div');host.id='spatial-root';
  host.innerHTML=`<div class="spatial-world" aria-hidden="true"></div>
    <header class="spatial-topbar"><div class="spatial-brand"><span aria-hidden="true">✧</span><div><strong>WAYGLASS</strong><small>One living vessel</small></div></div>
      <button type="button" data-spatial="launcher" aria-controls="spatial-launcher" aria-expanded="false" aria-keyshortcuts="Control+K Meta+K">Apps <small data-spatial-shortcut></small></button>
      <div class="spatial-actions"><button type="button" data-spatial="feather" aria-label="Feather stop sensory activity">Feather</button><button type="button" data-spatial="anchor" aria-label="Save desktop layout">Anchor layout</button><button type="button" data-spatial="return" aria-label="Return to Living Watercolor">Return</button></div></header>
    <main class="spatial-desktop" aria-label="Wayglass spatial desktop"><div class="spatial-intro"><small data-spatial-number>WORKSPACE 01</small><h1>Space for what matters now.</h1><p>Open an instrument. The rest of the vessel can breathe.</p></div><div class="spatial-windows"></div></main>
    <div class="spatial-launcher-scrim" data-spatial="scrim" hidden aria-hidden="true"></div>
    <aside id="spatial-launcher" class="spatial-launcher" role="dialog" aria-modal="true" aria-label="Open applications" hidden><div class="spatial-launcher-head"><label for="spatial-search">Open an application</label><button type="button" data-spatial="dismiss" aria-label="Close launcher">×</button></div><input id="spatial-search" type="search" placeholder="Search the vessel" autocomplete="off"><div class="spatial-app-list"></div><div class="spatial-launcher-tools"><button type="button" data-spatial="cypher">ᚹ Wyrdrune reading</button><button type="button" data-spatial="anchor">Save desktop layout</button></div></aside>
    <aside class="spatial-cypher-panel" data-spatial-cypher role="region" aria-label="Wyrdrune reading" hidden><div class="spatial-cypher-head"><div><strong>WITH-001 · Wyrdrune</strong><small>Source-faithful reading · no execution or sound</small></div><button type="button" data-spatial-cypher-close aria-label="Close Wyrdrune reading">×</button></div><div class="spatial-cypher-reading" data-spatial-cypher-reading></div></aside>
    <footer class="spatial-dock" aria-label="Applications and workspaces"><button type="button" data-spatial="launcher" aria-label="Open application launcher" aria-controls="spatial-launcher" aria-expanded="false">✧ <span>Apps</span></button><div class="spatial-tasks" aria-label="Open applications"></div><div class="spatial-workspaces"><button type="button" data-workspace="1" aria-label="Workspace 1">1</button><button type="button" data-workspace="2" aria-label="Workspace 2">2</button></div></footer>
    <p class="spatial-status" role="status" aria-live="polite"></p>`;
  document.body.append(host);
  motion?.attachControls(host.querySelector('.spatial-launcher-tools'));
  const transition=(target,kind)=>motion?.desktopTransition(target,kind);
  // One environmental renderer at a time: living light, authored PBR material, or quiet.
  const world=host.querySelector('.spatial-world');
  const tools=host.querySelector('.spatial-launcher-tools');
  if(materialThemeControl){const label=document.createElement('label');label.textContent='Living material theme ';label.append(materialThemeControl);tools.append(label);}
  const featherControl=host.querySelector('[data-spatial="feather"]');
  const syncFeather=()=>featherControl.setAttribute('aria-pressed',String(sound.snapshot().feather_stopped===true));
  syncFeather();globalThis.addEventListener('wayglass:feather',syncFeather);
  const environmentLabel=document.createElement('label');
  environmentLabel.textContent='Living environment ';
  const environmentSelect=document.createElement('select');
  environmentSelect.setAttribute('aria-label','Living environment');
  for(const [value,title] of [['morphogenesis','Living light'],['material','MaterialCraft obsidian'],['quiet','Quiet background']]){
    const option=document.createElement('option');option.value=value;option.textContent=title;environmentSelect.append(option);
  }
  environmentLabel.append(environmentSelect);tools.append(environmentLabel);
  const rendererStatus=document.createElement('span');rendererStatus.setAttribute('role','status');tools.append(rendererStatus);
  const cypherPanel=host.querySelector('[data-spatial-cypher]');
  const cypherReadingHost=host.querySelector('[data-spatial-cypher-reading]');
  let cypherReading=null,cypherEpoch=0;
  async function showCypher(){
    const epoch=++cypherEpoch;cypherReading?.stop();cypherReading=null;
    cypherPanel.hidden=false;host.querySelector('[data-spatial-cypher-close]')?.focus({preventScroll:true});cypherReadingHost.textContent='Preparing the canonical WITH-001 reading…';
    try{
      const {animateSpatialWithness}=await import('./spatial-cypher.js');
      if(epoch!==cypherEpoch||cypherPanel.hidden)return;
      cypherReading=animateSpatialWithness(cypherReadingHost);
    }catch(error){if(epoch===cypherEpoch)cypherReadingHost.textContent='Wyrdrune reading unavailable: '+String(error?.message||error);}
  }
  function closeCypher(restoreFocus=true){cypherEpoch++;cypherReading?.stop();cypherReading=null;cypherPanel.hidden=true;if(restoreFocus)host.querySelector('[data-spatial="launcher"]')?.focus({preventScroll:true});}
  let artcraftScene=null,lightScene=null,materialPaused=motion?.snapshot().enabled===false,renderEpoch=0;
  let chosen='morphogenesis';
  try{const saved=localStorage.getItem('wayglass.spatial-environment/v1');if(['morphogenesis','material','quiet'].includes(saved))chosen=saved;}catch{}
  environmentSelect.value=chosen;
  async function setEnvironment(mode){
    const epoch=++renderEpoch;
    artcraftScene?.destroy();artcraftScene=null;lightScene?.destroy();lightScene=null;
    world.dataset.environment=mode;rendererStatus.textContent='Loading environment…';
    try{
      if(mode==='morphogenesis'){
        const {installWayglassField}=await import('./glass-field.js');
        if(epoch!==renderEpoch)return;
        lightScene=installWayglassField({host:world,lowPower:true});
        if(!lightScene)throw Error('WebGL unavailable');
        if(!materialPaused)globalThis.dispatchEvent(new CustomEvent('wayglass:morphogenesis',{detail:{form:'bloom',durationMs:1800,source:'desktop-environment'}}));
      }else if(mode==='material'){
        const {installSpatialArtcraftMaterial}=await import('./spatial-artcraft-material.js');
        if(epoch!==renderEpoch)return;
        artcraftScene=installSpatialArtcraftMaterial(world);
        if(materialPaused)artcraftScene.pause();
        if(world.dataset.materialStatus==='webgl-unavailable')throw Error('WebGL unavailable');
      }
      rendererStatus.textContent=mode==='quiet'?'Quiet background active':'Environment selected';
    }catch{
      if(epoch!==renderEpoch)return;
      artcraftScene?.destroy();artcraftScene=null;lightScene?.destroy();lightScene=null;
      world.dataset.environment='quiet';environmentSelect.value='quiet';rendererStatus.textContent='GPU environment unavailable; quiet background active';
    }
  }
  environmentSelect.addEventListener('change',()=>{try{localStorage.setItem('wayglass.spatial-environment/v1',environmentSelect.value);}catch{}void setEnvironment(environmentSelect.value);});
  globalThis.addEventListener('wayglass:motion',event=>{
    materialPaused=event.detail?.enabled!==true;
    if(materialPaused)artcraftScene?.pause();else artcraftScene?.resume?.();
  });
  globalThis.addEventListener('wayglass:feather',event=>{
    if(event.detail?.stopped===true){materialPaused=true;artcraftScene?.pause();}
  });
  globalThis.addEventListener('pagehide',()=>{++renderEpoch;artcraftScene?.destroy();lightScene?.destroy();closeCypher(false);},{once:true});
  void setEnvironment(chosen);
  host.querySelector('[data-spatial-shortcut]').textContent=/Mac|iPhone|iPad/i.test(navigator.platform)?'⌘ K':'Ctrl K';
  const desktop=host.querySelector('.spatial-desktop');
  const windowHost=host.querySelector('.spatial-windows');
  const compact=matchMedia(COMPACT);
  const area=()=>({width:desktop.clientWidth,height:desktop.clientHeight});
  const launcher=host.querySelector('.spatial-launcher');
  const launcherButtons=[...host.querySelectorAll('[data-spatial="launcher"]')];
  const shellRegions=[...host.querySelectorAll('.spatial-topbar,.spatial-desktop,.spatial-dock')];
  const scrim=host.querySelector('.spatial-launcher-scrim');
  let launcherTrigger=null;
  const search=host.querySelector('#spatial-search');
  const appList=host.querySelector('.spatial-app-list');
  const tasks=host.querySelector('.spatial-tasks');
  const status=host.querySelector('.spatial-status');
  const views=new Map();
  let spareRoot=root,top=10;
  const space=()=>layout.spaces[layout.active-1];
  const say=message=>{status.textContent=message;};
  const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(layout));}catch{say('Desktop layout could not be saved in this browser.');}};
  function updateURL(surface){if(!surface)return;const url=new URL(location.href);url.searchParams.set('room',surface);history.replaceState(null,'',url);}
  function place(view){
    const {x,y,width,height}=fitSpatialWindow(view.record,area());
    Object.assign(view.element.style,{left:`${x}px`,top:`${y}px`,width:`${width}px`,height:`${height}px`});
  }
  function paint(){
    host.dataset.compact=String(compact.matches);
    host.querySelector('[data-spatial-number]').textContent=`WORKSPACE ${String(layout.active).padStart(2,'0')}`;
    let visibilityChanged=false;
    for(const [id,view] of views){
      const visible=view.workspace===layout.active;
      const shown=visible&&!view.record.minimized&&(!compact.matches||id===space().focused);
      if(view.shown!==shown){view.shown=shown;visibilityChanged=true;}
      view.element.hidden=!shown;
      view.element.classList.toggle('maximized',view.record.maximized);
      if(!view.record.maximized&&!compact.matches)place(view);
      const max=view.element.querySelector('[data-window-action="maximize"]');
      max.setAttribute('aria-label',view.record.maximized?'Restore window size':'Maximize application');
      max.textContent=view.record.maximized?'❐':'□';
      view.element.dataset.focused=String(id===space().focused&&visible);
    }
    const taskIds=new Set(space().windows.map(r=>String(r.id)));
    for(const button of [...tasks.children])if(!taskIds.has(button.dataset.task))button.remove();
    for(const record of space().windows){
      let button=tasks.querySelector(`[data-task="${record.id}"]`);
      if(!button){
        button=document.createElement('button');button.type='button';button.dataset.task=String(record.id);
        tasks.append(button);
      }
      const label=byId.get(record.surface)?.label||record.surface;
      if(button.textContent!==label)button.textContent=label;
      button.title=label;
      button.dataset.minimized=String(record.minimized);
      button.setAttribute('aria-label',`${record.minimized?'Restore':'Focus'} ${label}`);
      button.setAttribute('aria-pressed',String(record.id===space().focused&&!record.minimized));
    }
    for(const button of host.querySelectorAll('[data-workspace]'))button.setAttribute('aria-pressed',String(Number(button.dataset.workspace)===layout.active));
    if(visibilityChanged)globalThis.dispatchEvent(new Event('wayglass:spatial-visibility'));
    persist();
  }
  function focus(record){
    if(!space().windows.includes(record)||record.minimized)return;
    space().focused=record.id;
    const view=views.get(record.id);
    if(view){view.element.style.zIndex=String(++top);onFocus(view.root);}
    document.documentElement.dataset.wayglassSurface=record.surface;
    updateURL(record.surface);paint();
  }
  function focusAvailable(){
    const selected=selectSpatialWindow(space());
    if(selected)focus(selected);
    else{space().focused=null;onFocus(null);paint();}
  }
  function focusTask(id){
    const button=tasks.querySelector(`[data-task="${id}"]`);
    (button||launcherButtons.find(button=>button.getClientRects().length))?.focus();
  }
  function createView(record,workspace){
    if(views.has(record.id))return views.get(record.id);
    const element=document.createElement('section');element.className='spatial-window';element.tabIndex=-1;
    element.dataset.windowId=String(record.id);element.setAttribute('aria-label',`${byId.get(record.surface)?.label||'Wayglass'} application window`);
    element.innerHTML=`<div class="spatial-titlebar"><span aria-hidden="true">✧</span><strong class="spatial-window-title"></strong><div class="spatial-window-actions"><button type="button" data-window-action="minimize" aria-label="Minimize application">−</button><button type="button" data-window-action="maximize" aria-label="Maximize application">□</button><button type="button" data-window-action="close" aria-label="Close application">×</button></div></div><div class="spatial-content"></div><button type="button" class="spatial-resize" aria-label="Resize window with arrow keys"></button>`;
    const appRoot=spareRoot||document.createElement('div');spareRoot=null;
    appRoot.classList.add('wg-spatial-app-root');element.querySelector('.spatial-content').append(appRoot);
    windowHost.append(element);
    element.classList.toggle('maximized',record.maximized);
    element.hidden=workspace!==layout.active||record.minimized;
    const view={record,workspace,element,root:appRoot};views.set(record.id,view);
    element.querySelector('.spatial-window-title').textContent=byId.get(record.surface)?.label||'Wayglass';
    element.addEventListener('pointerdown',()=>{if(space().focused!==record.id||view.element.style.zIndex==='0')focus(record);});
    element.addEventListener('focusin',()=>{if(space().focused!==record.id)focus(record);});
    place(view);
    const titlebar=element.querySelector('.spatial-titlebar');
    const resize=element.querySelector('.spatial-resize');
    // CSS owns the compact geometry. Only deliberate desktop gestures change the saved layout.
    function drag(handle,event,mode){
      if(compact.matches||record.maximized||event.button!==0||(mode==='move'&&event.target.closest('button')))return;
      const start=fitSpatialWindow(record,area());
      const {clientX:x,clientY:y,pointerId}=event;
      handle.setPointerCapture(pointerId);
      const move=e=>{
        if(e.pointerId!==pointerId)return;
        const dx=e.clientX-x,dy=e.clientY-y;
        const change=mode==='move'?{x:start.x+dx,y:start.y+dy}:
          {width:Math.min(start.width+dx,area().width-start.x-12),height:Math.min(start.height+dy,area().height-start.y-12)};
        Object.assign(record,fitSpatialWindow({...start,...change},area()));place(view);
      };
      const end=e=>{
        if(e.pointerId!==pointerId)return;
        handle.removeEventListener('pointermove',move);
        handle.removeEventListener('lostpointercapture',end);
        persist();
      };
      handle.addEventListener('pointermove',move);
      handle.addEventListener('lostpointercapture',end);
    }
    titlebar.addEventListener('pointerdown',event=>drag(titlebar,event,'move'));
    resize.addEventListener('pointerdown',event=>drag(resize,event,'resize'));
    resize.addEventListener('keydown',event=>{
      const step=event.shiftKey?64:16;
      const delta={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[event.key];
      if(!delta)return;
      event.preventDefault();
      const current=fitSpatialWindow(record,area());
      Object.assign(record,fitSpatialWindow({...current,
        width:Math.min(current.width+delta[0],area().width-current.x-12),
        height:Math.min(current.height+delta[1],area().height-current.y-12)},area()));place(view);persist();
    });
    return view;
  }
  async function ensureMounted(record,workspace){
    const view=createView(record,workspace);
    if(!view.mounting)view.mounting=view.root!==root||record.surface!==initial?mount(record.surface,view.root):Promise.resolve();
    await view.mounting;
    return view;
  }
  async function showWorkspace(number){
    const changed=layout.active!==number;
    layout.active=number;
    const pending=space().windows.map(record=>ensureMounted(record,number));
    await Promise.all(pending);
    if(layout.active===number){
      // The selected room is ready only after restored windows finish mounting.
      // A later mount would otherwise overwrite its active-surface marker.
      focusAvailable();
      if(changed)transition(windowHost,'workspace');
      say(`Workspace ${number}.`);
    }
  }
  async function openWindow(surfaceId){
    if(!byId.has(surfaceId))return;
    if(!launcher.hidden)showLauncher(false,null,false);
    let record=space().windows.find(w=>w.surface===surfaceId);
    if(record){const wasMinimized=record.minimized;record.minimized=false;focus(record);const view=views.get(record.id);view?.element.focus();if(wasMinimized)transition(view?.element,'restore');return;}
    const index=space().windows.length;record=fresh(layout.nextId++,surfaceId,index);
    if(index===1&&!compact.matches&&area().width>1100){
      const first=space().windows[0];
      if(!first.maximized){first.width=Math.floor((innerWidth-90)/2);first.x=24;}
      record.width=Math.floor((innerWidth-90)/2);record.x=Math.floor(innerWidth/2)+10;
    }
    space().windows.push(record);
    const workspace=layout.active;
    const pending=ensureMounted(record,workspace);
    focus(record);views.get(record.id)?.element.focus();
    await pending;
    if(layout.active===workspace&&space().focused===record.id){transition(views.get(record.id)?.element,'open');say(`${byId.get(surfaceId).label} opened.`);}
  }
  async function navigate(surfaceId){
    if(!byId.has(surfaceId))return;
    const existing=space().windows.find(w=>w.surface===surfaceId);
    if(existing){const wasMinimized=existing.minimized;existing.minimized=false;focus(existing);const view=views.get(existing.id);view?.element.focus();if(wasMinimized)transition(view?.element,'restore');return;}
    const current=space().windows.find(w=>w.id===space().focused);
    if(!current){await openWindow(surfaceId);return;}
    const view=views.get(current.id);if(!view)return;
    current.surface=surfaceId;current.minimized=false;
    view.element.querySelector('.spatial-window-title').textContent=byId.get(surfaceId).label;
    view.element.setAttribute('aria-label',`${byId.get(surfaceId).label} application window`);
    await mount(surfaceId,view.root);focus(current);transition(view.element,'open');say(`${byId.get(surfaceId).label} opened.`);
  }
  async function closeWindow(record){
    const view=views.get(record.id),workspace=layout.active,current=space();
    current.windows=current.windows.filter(w=>w.id!==record.id);
    if(view){view.element.inert=true;views.delete(record.id);}
    focusAvailable();focusTask(current.focused);
    if(view){
      try{await transition(view.element,'close');}
      finally{view.element.remove();await close(view.root);}
    }
    if(layout.active===workspace)say('Application closed.');
  }
  function paintApps(){
    appList.replaceChildren();
    for(const surface of surfaces.filter(s=>shipDeckMatches(s,search.value))){
      const button=document.createElement('button');button.type='button';button.dataset.surfaceId=surface.surface_id;
      button.textContent=surface.label;appList.append(button);
    }
    if(!appList.children.length)appList.textContent='No matching application.';
  }
  function showLauncher(open,trigger,restoreFocus=true){
    if(open===!launcher.hidden)return;
    if(open&&!cypherPanel.hidden)closeCypher(false);
    if(open)launcherTrigger=trigger||document.activeElement;
    launcher.hidden=!open;scrim.hidden=!open;
    for(const region of shellRegions)region.inert=open;
    for(const button of launcherButtons)button.setAttribute('aria-expanded',String(open));
    if(open){
      search.value='';paintApps();transition(launcher,'launcher');
      // A tap reveals apps without an unsolicited mobile keyboard covering the list.
      (compact.matches?launcher.querySelector('[data-spatial="dismiss"]'):search).focus();
    }else if(restoreFocus){
      const target=launcherTrigger?.getClientRects().length?launcherTrigger:launcherButtons.find(button=>button.getClientRects().length);
      target?.focus();
    }
  }
  host.addEventListener('click',event=>{
    if(event.target===scrim){showLauncher(false);return;}
    const button=event.target.closest('button');if(!button)return;
    if(button.hasAttribute('data-spatial-cypher-close')){closeCypher();return;}
    if(button.dataset.surfaceId){void openWindow(button.dataset.surfaceId);return;}
    if(button.dataset.workspace){void showWorkspace(Number(button.dataset.workspace));return;}
    if(button.dataset.task){const record=space().windows.find(w=>w.id===Number(button.dataset.task));if(record){record.minimized=false;focus(record);views.get(record.id)?.element.focus();}return;}
    const action=button.dataset.windowAction;
    if(action){const record=space().windows.find(w=>w.id===Number(button.closest('[data-window-id]')?.dataset.windowId));if(!record)return;
      if(action==='close')void closeWindow(record);
      if(action==='minimize'){
        record.minimized=true;focusAvailable();focusTask(record.id);transition(tasks,'minimize');
        say(`${byId.get(record.surface).label} minimized. Restore it from the dock.`);
      }
      if(action==='maximize'){record.maximized=!record.maximized;focus(record);transition(views.get(record.id)?.element,'maximize');}
      return;}
    switch(button.dataset.spatial){
      case 'launcher':showLauncher(true,button);break;
      case 'dismiss':showLauncher(false);break;
      case 'cypher':showLauncher(false);void showCypher();break;
      case 'feather':sound.feather();materialPaused=true;artcraftScene?.pause();say('Feather held. Release from an application control.');break;
      case 'anchor':showLauncher(false);persist();say('Desktop layout saved locally. Application checkpoints remain in their own rooms.');break;
      case 'return':void openWindow('wayglass:living-watercolor');break;
    }
  });
  search.addEventListener('input',paintApps);
  search.addEventListener('keydown',event=>{
    const first=appList.querySelector('button');
    if(!first)return;
    if(event.key==='ArrowDown'){event.preventDefault();first.focus();}
    if(event.key==='Enter'&&!event.isComposing){event.preventDefault();first.click();}
  });
  compact.addEventListener('change',paint);
  function fitLauncherToKeyboard(){
    const viewport=globalThis.visualViewport;
    if(!viewport)return;
    const keyboardRaised=compact.matches&&host.clientHeight-viewport.height>95&&viewport.scale<1.1;
    launcher.classList.toggle('spatial-keyboard-visible',keyboardRaised);
    if(keyboardRaised){
      launcher.style.setProperty('--spatial-keyboard-top',`${viewport.offsetTop+8}px`);
      launcher.style.setProperty('--spatial-keyboard-height',`${Math.max(120,viewport.height-16)}px`);
    }
  }
  globalThis.visualViewport?.addEventListener('resize',fitLauncherToKeyboard);
  globalThis.visualViewport?.addEventListener('scroll',fitLauncherToKeyboard);
  new ResizeObserver(()=>{if(!compact.matches)for(const view of views.values())if(view.shown&&!view.record.maximized)place(view);}).observe(desktop);
  globalThis.addEventListener('wayglass:surface-mounted',event=>{
    const {surfaceId,root:mountedRoot}=event.detail||{};
    const view=[...views.values()].find(v=>v.root===mountedRoot);if(!view||!byId.has(surfaceId))return;
    view.record.surface=surfaceId;view.element.querySelector('.spatial-window-title').textContent=byId.get(surfaceId).label;
    if(view.record.id===space().focused)updateURL(surfaceId);paint();
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!cypherPanel.hidden){event.preventDefault();closeCypher();return;}
    if(event.key==='Escape'&&!launcher.hidden){event.preventDefault();showLauncher(false);}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();showLauncher(!launcher.hidden);}
    if(event.key==='Tab'&&!launcher.hidden){
      const options=[...launcher.querySelectorAll('button,input,select')].filter(el=>el.getClientRects().length);
      const first=options[0],last=options.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
      if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
    }
  });
  void showWorkspace(layout.active);
  return {navigate,open:openWindow,snapshot:()=>structuredClone(layout)};
}
