import { shipDeckMatches } from './ship-deck-navigation.js';

const KEY='wayglass.spatial-desktop/v1';
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const bounds=()=>({width:innerWidth,height:innerHeight});

function readLayout(surfaces){
  const ids=new Set(surfaces.map(s=>s.surface_id));
  try{
    const value=JSON.parse(localStorage.getItem(KEY));
    if(value?.schema===KEY&&Array.isArray(value.spaces))return {
      active:value.active===2?2:1,
      spaces:[1,2].map((number)=>{
        const saved=value.spaces[number-1]||{};
        return {surface:ids.has(saved.surface)?saved.surface:null,open:Boolean(saved.open),
          minimized:Boolean(saved.minimized),maximized:Boolean(saved.maximized),
          x:Number.isFinite(saved.x)?clamp(saved.x,0,innerWidth-120):62,
          y:Number.isFinite(saved.y)?clamp(saved.y,0,innerHeight-130):72,
          width:Number.isFinite(saved.width)?clamp(saved.width,280,innerWidth-15):Math.min(1050,innerWidth-90),
          height:Number.isFinite(saved.height)?clamp(saved.height,240,Math.max(240,innerHeight-250)):Math.min(700,innerHeight-250)};
      })
    };
  }catch{/* Keep existing room and ignore only corrupt shell metadata. */}
  return {active:1,spaces:[1,2].map(()=>({surface:null,open:false,minimized:false,maximized:false,x:62,y:72,width:Math.min(1050,innerWidth-90),height:Math.min(700,innerHeight-250)}))};
}

export function installSpatialDesktop({root,surfaces,mount,close,sound}){
  const byId=new Map(surfaces.map(s=>[s.surface_id,s]));
  const layout=readLayout(surfaces);
  const initial=document.documentElement.dataset.wayglassSurface;
  const current=layout.spaces[layout.active-1];
  if(!current.surface){current.surface=byId.has(initial)?initial:surfaces[0]?.surface_id;current.open=true;}
  const host=document.createElement('div');host.id='spatial-root';
  host.innerHTML=`<div class="spatial-world" aria-hidden="true"></div>
    <header class="spatial-topbar"><div class="spatial-brand"><span aria-hidden="true">✧</span><div><strong>WAYGLASS</strong><small>One living vessel</small></div></div>
      <button type="button" data-spatial="launcher" aria-keyshortcuts="Control+K Meta+K">Open applications <small>⌘ K</small></button>
      <div class="spatial-actions"><button type="button" data-spatial="feather" aria-label="Feather stop sensory activity">Feather</button><button type="button" data-spatial="anchor" aria-label="Save desktop layout">Anchor layout</button><button type="button" data-spatial="return" aria-label="Return to Living Watercolor">Return</button></div></header>
    <main class="spatial-desktop" aria-label="Wayglass spatial desktop"><div class="spatial-intro"><small data-spatial-number>WORKSPACE 01</small><h1>Space for what matters now.</h1><p>Open an instrument. The rest of the vessel can breathe.</p></div>
      <section class="spatial-window" aria-label="Wayglass application window" tabindex="-1"><div class="spatial-titlebar"><span aria-hidden="true">✧</span><strong data-spatial-title>Wayglass</strong><div class="spatial-window-actions"><button type="button" data-spatial="minimize" aria-label="Minimize application">−</button><button type="button" data-spatial="maximize" aria-label="Maximize application">□</button><button type="button" data-spatial="close" aria-label="Close application">×</button></div></div><div class="spatial-content"></div></section></main>
    <aside class="spatial-launcher" role="dialog" aria-modal="true" aria-label="Open applications" hidden><div class="spatial-launcher-head"><label for="spatial-search">Open an application</label><button type="button" data-spatial="dismiss" aria-label="Close launcher">×</button></div><input id="spatial-search" type="search" placeholder="Search the vessel" autocomplete="off"><div class="spatial-app-list"></div></aside>
    <footer class="spatial-dock" aria-label="Workspaces"><button type="button" data-spatial="launcher" aria-label="Open application launcher">✧</button><button type="button" data-spatial="restore" aria-label="Restore application" hidden>◌</button><div class="spatial-workspaces"><button type="button" data-workspace="1">1</button><button type="button" data-workspace="2">2</button></div></footer>
    <p class="spatial-status" role="status" aria-live="polite"></p>`;
  document.body.append(host);
  const windowEl=host.querySelector('.spatial-window');
  const titlebar=windowEl.querySelector('.spatial-titlebar');
  const content=windowEl.querySelector('.spatial-content');content.append(root);
  const launcher=host.querySelector('.spatial-launcher');
  const search=host.querySelector('#spatial-search');
  const appList=host.querySelector('.spatial-app-list');
  const restore=host.querySelector('[data-spatial="restore"]');
  const status=host.querySelector('.spatial-status');
  let activeSurface=initial;
  const state=()=>layout.spaces[layout.active-1];
  const say=message=>{status.textContent=message;};
  const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify({schema:KEY,...layout}));}catch{say('Desktop layout could not be saved in this browser.');}};
  function paint(){
    const space=state(),s=byId.get(space.surface);
    host.querySelector('[data-spatial-number]').textContent=`WORKSPACE ${String(layout.active).padStart(2,'0')}`;
    host.querySelector('[data-spatial-title]').textContent=s?.label||'Wayglass';
    windowEl.hidden=!space.open||space.minimized;
    windowEl.classList.toggle('maximized',space.maximized);
    if(!space.maximized){windowEl.style.left=`${space.x}px`;windowEl.style.top=`${space.y}px`;windowEl.style.width=`${space.width}px`;windowEl.style.height=`${space.height}px`;}
    restore.hidden=!space.open||!space.minimized;
    restore.textContent=s?.label||'Restore';
    for(const button of host.querySelectorAll('[data-workspace]'))button.setAttribute('aria-pressed',String(Number(button.dataset.workspace)===layout.active));
    persist();
  }
  function paintApps(){
    const term=search.value;appList.replaceChildren();
    for(const surface of surfaces.filter(s=>shipDeckMatches(s,term))){
      const button=document.createElement('button');button.type='button';button.dataset.surfaceId=surface.surface_id;
      button.textContent=surface.label;appList.append(button);
    }
    if(!appList.children.length)appList.textContent='No matching application.';
  }
  function showLauncher(open){launcher.hidden=!open;if(open){search.value='';paintApps();search.focus();}else host.querySelector('[data-spatial="launcher"]').focus();}
  async function activate(surfaceId){
    if(!byId.has(surfaceId))return;
    const space=state();space.surface=surfaceId;space.open=true;space.minimized=false;
    showLauncher(false);paint();
    if(activeSurface!==surfaceId){await mount(surfaceId);activeSurface=surfaceId;}
    const url=new URL(location.href);url.searchParams.set('room',surfaceId);history.replaceState(null,'',url);
    windowEl.focus({preventScroll:true});say(`${byId.get(surfaceId).label} opened.`);
  }
  async function switchWorkspace(number){
    if(number===layout.active)return;
    layout.active=number;const space=state();paint();
    if(space.open&&space.surface&&activeSurface!==space.surface){await mount(space.surface);activeSurface=space.surface;}
    if(!space.open){activeSurface=null;await close();}
    say(`Workspace ${number}.`);
  }
  host.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.surfaceId){void activate(button.dataset.surfaceId);return;}
    if(button.dataset.workspace){void switchWorkspace(Number(button.dataset.workspace));return;}
    switch(button.dataset.spatial){
      case 'launcher':showLauncher(true);break;
      case 'dismiss':showLauncher(false);break;
      case 'feather':sound.feather();say('Feather held. Release from an application control.');break;
      case 'anchor':persist();say('Desktop layout saved locally. Application checkpoints remain in their own rooms.');break;
      case 'return':void activate('wayglass:living-watercolor');break;
      case 'minimize':state().minimized=true;paint();break;
      case 'restore':state().minimized=false;paint();windowEl.focus();break;
      case 'maximize':state().maximized=!state().maximized;paint();break;
      case 'close':state().open=false;state().minimized=false;activeSurface=null;paint();void close();break;
    }
  });
  search.addEventListener('input',paintApps);
  globalThis.addEventListener('wayglass:surface-mounted',event=>{
    const surfaceId=event.detail?.surfaceId;
    if(!byId.has(surfaceId))return;
    activeSurface=surfaceId;
    const space=state();space.surface=surfaceId;space.open=true;space.minimized=false;paint();
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!launcher.hidden){event.preventDefault();showLauncher(false);}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();showLauncher(!launcher.hidden);}
  });
  titlebar.addEventListener('pointerdown',event=>{
    if(event.target.closest('button')||state().maximized||event.button!==0)return;
    const start={x:event.clientX,y:event.clientY,left:state().x,top:state().y};
    titlebar.setPointerCapture(event.pointerId);
    const move=e=>{const space=state();space.x=clamp(start.left+e.clientX-start.x,0,bounds().width-120);space.y=clamp(start.top+e.clientY-start.y,0,bounds().height-100);windowEl.style.left=`${space.x}px`;windowEl.style.top=`${space.y}px`;};
    const end=()=>{titlebar.removeEventListener('pointermove',move);titlebar.removeEventListener('pointerup',end);persist();};
    titlebar.addEventListener('pointermove',move);titlebar.addEventListener('pointerup',end);
  });
  new ResizeObserver(()=>{if(windowEl.hidden||state().maximized)return;state().width=windowEl.offsetWidth;state().height=windowEl.offsetHeight;persist();}).observe(windowEl);
  paint();
  if(current.open&&current.surface!==initial)void activate(current.surface);
  if(!current.open){activeSurface=null;void close();showLauncher(true);}
  return {snapshot:()=>structuredClone(layout)};
}
