import { shipDeckMatches } from './ship-deck-navigation.js';

const KEY='wayglass.spatial-desktop/v2';
const OLD='wayglass.spatial-desktop/v1';
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const fresh=(id,surface,index=0)=>({id,surface,minimized:false,maximized:false,x:62+index*48,y:72+index*38,
  width:Math.min(1050,innerWidth-90),height:Math.min(700,Math.max(240,innerHeight-250))});

function readLayout(surfaces,initial){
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
      x:clamp(Number(w.x)||0,0,Math.max(0,innerWidth-120)),y:clamp(Number(w.y)||0,0,Math.max(0,innerHeight-130)),
      width:clamp(Number(w.width)||640,280,Math.max(280,innerWidth-15)),
      height:clamp(Number(w.height)||480,240,Math.max(240,innerHeight-130))})):[];
    return {focused:windows.some(w=>w.id===space.focused)?space.focused:windows.at(-1)?.id||null,windows};
  });
  const active=saved?.active===2?2:1;
  if(saved?.schema!==KEY&&!spaces[active-1].windows.length){
    const surface=ids.has(initial)?initial:surfaces[0]?.surface_id;
    if(surface){spaces[active-1].windows.push(fresh(1,surface));spaces[active-1].focused=1;}
  }
  const highest=Math.max(0,...spaces.flatMap(s=>s.windows.map(w=>w.id)));
  return {schema:KEY,active,nextId:Math.max(highest+1,Number(saved?.nextId)||1),spaces};
}

export function installSpatialDesktop({root,surfaces,mount,close,sound,onFocus=()=>{}}){
  const byId=new Map(surfaces.map(s=>[s.surface_id,s]));
  const initial=document.documentElement.dataset.wayglassSurface;
  const layout=readLayout(surfaces,initial);
  const host=document.createElement('div');host.id='spatial-root';
  host.innerHTML=`<div class="spatial-world" aria-hidden="true"></div>
    <header class="spatial-topbar"><div class="spatial-brand"><span aria-hidden="true">✧</span><div><strong>WAYGLASS</strong><small>One living vessel</small></div></div>
      <button type="button" data-spatial="launcher" aria-keyshortcuts="Control+K Meta+K">Open applications <small>⌘ K</small></button>
      <div class="spatial-actions"><button type="button" data-spatial="feather" aria-label="Feather stop sensory activity">Feather</button><button type="button" data-spatial="anchor" aria-label="Save desktop layout">Anchor layout</button><button type="button" data-spatial="return" aria-label="Return to Living Watercolor">Return</button></div></header>
    <main class="spatial-desktop" aria-label="Wayglass spatial desktop"><div class="spatial-intro"><small data-spatial-number>WORKSPACE 01</small><h1>Space for what matters now.</h1><p>Open an instrument. The rest of the vessel can breathe.</p></div><div class="spatial-windows"></div></main>
    <aside class="spatial-launcher" role="dialog" aria-modal="true" aria-label="Open applications" hidden><div class="spatial-launcher-head"><label for="spatial-search">Open an application</label><button type="button" data-spatial="dismiss" aria-label="Close launcher">×</button></div><input id="spatial-search" type="search" placeholder="Search the vessel" autocomplete="off"><div class="spatial-app-list"></div></aside>
    <footer class="spatial-dock" aria-label="Workspaces"><button type="button" data-spatial="launcher" aria-label="Open application launcher">✧</button><div class="spatial-tasks" aria-label="Open applications"></div><div class="spatial-workspaces"><button type="button" data-workspace="1">1</button><button type="button" data-workspace="2">2</button></div></footer>
    <p class="spatial-status" role="status" aria-live="polite"></p>`;
  document.body.append(host);
  let artcraftScene=null,materialPaused=false;
  import('./spatial-artcraft-material.js').then(({installSpatialArtcraftMaterial})=>{
    artcraftScene=installSpatialArtcraftMaterial(host.querySelector('.spatial-world'));
    if(materialPaused)artcraftScene.pause();
  }).catch(()=>{host.dataset.materialStatus='unavailable';});
  const windowHost=host.querySelector('.spatial-windows');
  const launcher=host.querySelector('.spatial-launcher');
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
  function paint(){
    host.querySelector('[data-spatial-number]').textContent=`WORKSPACE ${String(layout.active).padStart(2,'0')}`;
    let visibilityChanged=false;
    for(const [id,view] of views){
      const visible=view.workspace===layout.active;
      const shown=visible&&!view.record.minimized;
      if(view.shown!==shown){view.shown=shown;visibilityChanged=true;}
      view.element.hidden=!shown;
      view.element.classList.toggle('maximized',view.record.maximized);
      if(!view.record.maximized)Object.assign(view.element.style,{left:`${view.record.x}px`,top:`${view.record.y}px`,width:`${view.record.width}px`,height:`${view.record.height}px`});
      view.element.dataset.focused=String(id===space().focused&&visible);
    }
    tasks.replaceChildren();
    for(const record of space().windows){
      const button=document.createElement('button');button.type='button';button.dataset.task=String(record.id);
      button.textContent=byId.get(record.surface)?.label||record.surface;
      button.setAttribute('aria-label',`${record.minimized?'Restore':'Focus'} ${button.textContent}`);
      button.setAttribute('aria-pressed',String(record.id===space().focused&&!record.minimized));tasks.append(button);
    }
    for(const button of host.querySelectorAll('[data-workspace]'))button.setAttribute('aria-pressed',String(Number(button.dataset.workspace)===layout.active));
    if(visibilityChanged)globalThis.dispatchEvent(new Event('wayglass:spatial-visibility'));
    persist();
  }
  function focus(record){
    space().focused=record.id;
    const view=views.get(record.id);
    if(view){view.element.style.zIndex=String(++top);onFocus(view.root);}
    document.documentElement.dataset.wayglassSurface=record.surface;
    updateURL(record.surface);paint();
  }
  function createView(record,workspace){
    if(views.has(record.id))return views.get(record.id);
    const element=document.createElement('section');element.className='spatial-window';element.tabIndex=-1;
    element.dataset.windowId=String(record.id);element.setAttribute('aria-label',`${byId.get(record.surface)?.label||'Wayglass'} application window`);
    element.innerHTML=`<div class="spatial-titlebar"><span aria-hidden="true">✧</span><strong class="spatial-window-title"></strong><div class="spatial-window-actions"><button type="button" data-window-action="minimize" aria-label="Minimize application">−</button><button type="button" data-window-action="maximize" aria-label="Maximize application">□</button><button type="button" data-window-action="close" aria-label="Close application">×</button></div></div><div class="spatial-content"></div>`;
    const appRoot=spareRoot||document.createElement('div');spareRoot=null;
    appRoot.classList.add('wg-spatial-app-root');element.querySelector('.spatial-content').append(appRoot);
    windowHost.append(element);
    Object.assign(element.style,{left:`${record.x}px`,top:`${record.y}px`,width:`${record.width}px`,height:`${record.height}px`});
    element.classList.toggle('maximized',record.maximized);
    element.hidden=workspace!==layout.active||record.minimized;
    const view={record,workspace,element,root:appRoot};views.set(record.id,view);
    element.querySelector('.spatial-window-title').textContent=byId.get(record.surface)?.label||'Wayglass';
    element.addEventListener('pointerdown',()=>focus(record));
    element.addEventListener('focusin',()=>{if(space().focused!==record.id)focus(record);});
    const titlebar=element.querySelector('.spatial-titlebar');
    titlebar.addEventListener('pointerdown',event=>{
      if(event.target.closest('button')||record.maximized||event.button!==0)return;
      const start={x:event.clientX,y:event.clientY,left:record.x,top:record.y};titlebar.setPointerCapture(event.pointerId);
      const move=e=>{record.x=clamp(start.left+e.clientX-start.x,0,innerWidth-120);record.y=clamp(start.top+e.clientY-start.y,0,innerHeight-100);element.style.left=`${record.x}px`;element.style.top=`${record.y}px`;};
      const end=()=>{titlebar.removeEventListener('pointermove',move);titlebar.removeEventListener('pointerup',end);persist();};
      titlebar.addEventListener('pointermove',move);titlebar.addEventListener('pointerup',end);
    });
    new ResizeObserver(()=>{
      if(!view.ready||element.hidden||record.maximized||element.offsetWidth<280)return;
      record.width=element.offsetWidth;record.height=element.offsetHeight;persist();
    }).observe(element);
    return view;
  }
  async function ensureMounted(record,workspace){
    const view=createView(record,workspace);
    if(view.root!==root||record.surface!==initial)await mount(record.surface,view.root);
    view.ready=true;
    return view;
  }
  async function showWorkspace(number){
    layout.active=number;
    for(const record of space().windows)if(!views.has(record.id))await ensureMounted(record,number);
    const selected=space().windows.find(w=>w.id===space().focused)||space().windows.at(-1);
    if(selected)focus(selected);else onFocus(null);
    paint();say(`Workspace ${number}.`);
  }
  async function openWindow(surfaceId){
    if(!byId.has(surfaceId))return;
    showLauncher(false);
    let record=space().windows.find(w=>w.surface===surfaceId);
    if(record){record.minimized=false;focus(record);views.get(record.id)?.element.focus();return;}
    const index=space().windows.length;record=fresh(layout.nextId++,surfaceId,index);
    if(index===1&&innerWidth>1100){
      const first=space().windows[0];
      if(!first.maximized){first.width=Math.floor((innerWidth-90)/2);first.x=24;}
      record.width=Math.floor((innerWidth-90)/2);record.x=Math.floor(innerWidth/2)+10;
    }
    space().windows.push(record);
    paint();
    await ensureMounted(record,layout.active);focus(record);views.get(record.id)?.element.focus();
    say(`${byId.get(surfaceId).label} opened.`);
  }
  async function navigate(surfaceId){
    if(!byId.has(surfaceId))return;
    const existing=space().windows.find(w=>w.surface===surfaceId);
    if(existing){existing.minimized=false;focus(existing);views.get(existing.id)?.element.focus();return;}
    const current=space().windows.find(w=>w.id===space().focused);
    if(!current){await openWindow(surfaceId);return;}
    const view=views.get(current.id);if(!view)return;
    current.surface=surfaceId;current.minimized=false;
    view.element.querySelector('.spatial-window-title').textContent=byId.get(surfaceId).label;
    view.element.setAttribute('aria-label',`${byId.get(surfaceId).label} application window`);
    await mount(surfaceId,view.root);focus(current);say(`${byId.get(surfaceId).label} opened.`);
  }
  async function closeWindow(record){
    const view=views.get(record.id);if(view){await close(view.root);view.element.remove();views.delete(record.id);}
    const current=space();current.windows=current.windows.filter(w=>w.id!==record.id);
    current.focused=current.windows.at(-1)?.id||null;
    const next=current.windows.find(w=>w.id===current.focused);if(next)focus(next);else onFocus(null);
    paint();say('Application closed.');
  }
  function paintApps(){
    appList.replaceChildren();
    for(const surface of surfaces.filter(s=>shipDeckMatches(s,search.value))){
      const button=document.createElement('button');button.type='button';button.dataset.surfaceId=surface.surface_id;
      button.textContent=surface.label;appList.append(button);
    }
    if(!appList.children.length)appList.textContent='No matching application.';
  }
  function showLauncher(open){launcher.hidden=!open;if(open){search.value='';paintApps();search.focus();}else host.querySelector('[data-spatial="launcher"]').focus();}
  host.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.surfaceId){void openWindow(button.dataset.surfaceId);return;}
    if(button.dataset.workspace){void showWorkspace(Number(button.dataset.workspace));return;}
    if(button.dataset.task){const record=space().windows.find(w=>w.id===Number(button.dataset.task));if(record){record.minimized=false;focus(record);views.get(record.id)?.element.focus();}return;}
    const action=button.dataset.windowAction;
    if(action){const record=space().windows.find(w=>w.id===Number(button.closest('[data-window-id]')?.dataset.windowId));if(!record)return;
      if(action==='close')void closeWindow(record);
      if(action==='minimize'){record.minimized=true;paint();}
      if(action==='maximize'){record.maximized=!record.maximized;focus(record);}
      return;}
    switch(button.dataset.spatial){
      case 'launcher':showLauncher(true);break;
      case 'dismiss':showLauncher(false);break;
      case 'feather':sound.feather();materialPaused=true;artcraftScene?.pause();say('Feather held. Release from an application control.');break;
      case 'anchor':persist();say('Desktop layout saved locally. Application checkpoints remain in their own rooms.');break;
      case 'return':void openWindow('wayglass:living-watercolor');break;
    }
  });
  search.addEventListener('input',paintApps);
  globalThis.addEventListener('wayglass:surface-mounted',event=>{
    const {surfaceId,root:mountedRoot}=event.detail||{};
    const view=[...views.values()].find(v=>v.root===mountedRoot);if(!view||!byId.has(surfaceId))return;
    view.record.surface=surfaceId;view.element.querySelector('.spatial-window-title').textContent=byId.get(surfaceId).label;
    if(view.record.id===space().focused)updateURL(surfaceId);paint();
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!launcher.hidden){event.preventDefault();showLauncher(false);}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();showLauncher(!launcher.hidden);}
  });
  void showWorkspace(layout.active);
  return {navigate,open:openWindow,snapshot:()=>structuredClone(layout)};
}
