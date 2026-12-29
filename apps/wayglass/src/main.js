import {mountWayglassSoundComposition} from './surfaces/sound-composition.js';
import {wayglassSomaticSound} from './somatic-sound.js';
import {wayglassStoryScoreBinding,installWayglassStoryComposition,runWayglassStoryScore} from './story-score-binding.js';
import './styles.css';
import './authorization.css';
import './faeberpunk.css';
import './faeberpunk-rooms.css';
import './faeberpunk-immersive.css';
import './watercolor-live-field.css';
import './wyrdrune-cypher-material.css';
import './runic-light.css';
import './faeberpunk-materials.css';
import './hearthaven-ship-frame.css';
import './spatial-desktop.css';
import { installSpatialDesktop } from './spatial-desktop.js';
import {LIVING_MATERIAL_THEMES,readLivingMaterialTheme,applyLivingMaterialTheme,installMaterialLayout} from './living-material-theme.js';

document.documentElement.dataset.wgMaterialArchitecture='faeberpunk';
document.documentElement.dataset.wgLivingTheme=readLivingMaterialTheme();
const spatialMode=new URLSearchParams(location.search).get('shell')!=='legacy';
if(spatialMode)document.documentElement.dataset.spatialShell='true';

// Shared optical state, not an independent ritual executor.
const opticalRoot=document.documentElement;
let opticalHeld=false;
let opticalTimer;
function opticalRest(){
  clearTimeout(opticalTimer);
  opticalRoot.style.setProperty('--wg-rune-charge','0');
}
globalThis.addEventListener('wayglass:material-wake',event=>{
  if(opticalHeld||opticalRoot.dataset.wgMotion==='off')return;
  const strength=Number(event.detail?.strength);
  if(!Number.isFinite(strength))return;
  opticalRoot.style.setProperty('--wg-rune-charge',String(Math.max(0,Math.min(1,strength))));
  clearTimeout(opticalTimer);
  opticalTimer=setTimeout(opticalRest,850);
});
globalThis.addEventListener('wayglass:feather',event=>{
  opticalHeld=event.detail?.stopped===true;
  opticalRoot.dataset.runeHeld=String(opticalHeld);
  opticalRest();
});
globalThis.addEventListener('wayglass:motion',event=>{if(event.detail?.enabled===false)opticalRest()});

import { openWayglassAuthorization } from './authorization.js';
import { resumeHouseSession } from './house-steward-session.js';
import {installLoomFeather} from './eightfold-loom-client.js';
installLoomFeather();
import { installWayglassField } from './glass-field.js';
import { installMotionChoreography } from './motion-choreography.js';
import { installKeyboardControls } from './keyboard-controls.js';
import { detectEmbodimentCapabilities, detectARSupport, publishEmbodiment } from './embodiment.js';
import { enterWayglassWorld, leaveWayglassWorld, recoverWayglassDeparture, readVoyageMessages, replyToVoyage } from './route-client.js';
import { inspectWayglassDoubleMobius, traverseWayglassDoubleMobius } from './route-client.js';
import { installVoyageInbox } from './voyage-inbox.js';
import { createWayglassSpellingController } from './spelling-assistance.js';
import { mountWayglassSurface, unmountWayglassSurface, registerWayglassSurface, registerWayglassSurfaceAlias, resolveWayglassSurfaceId, listWayglassSurfaces } from './surface-registry.js';
import { HEARTHAVEN_SURFACE, mountHearthaven } from './surfaces/hearthaven.js';
import { mountWayglassWorldContinuitySurface } from './surfaces/world-continuity.js';
import { mountWayglassWorldDeck } from './surfaces/world-deck.js';
import { mountWayglassCellGarden } from './surfaces/cell-garden.js';
import { mountWtlInterfaceAtelier } from './surfaces/wtl-interface-atelier.js';
import { mountWayglassRuntimeSandbox } from './surfaces/runtime-sandbox.js';
import './wtl-interface-atelier.css';
import './surfaces/cell-garden.css';
import { mountWayglassWritingRoom } from './surfaces/writing-room.js';
import { mountWayglassProgramWorkbench } from './surfaces/program-workbench.js';
import { mountWayglassSystemsSurface } from './surfaces/systems.js';
import { mountWayglassSpectrumSurface } from './surfaces/spectral-field.js';
import { mountWayglassNativeVoice } from './surfaces/native-voice.js';
import { mountSomaNova } from './surfaces/soma-nova.js';
import { mountAmberRoom } from './surfaces/amber-room.js';
import { mountUniversalCodex } from './surfaces/universal-codex.js';
import { createWayglassSpectralField } from './spectral-field.js';
import { mountWayglassVideoAtelier } from './surfaces/video-atelier.js';
import { mountWayglassLivingObserver } from './surfaces/living-observer.js';
import { mountWayglassLibrarySurface } from './surfaces/library.js';
import { mountWayglassToybox } from './surfaces/toybox.js';
import { mountMythienceCrossing } from './surfaces/mythience-crossing.js';
import { subscribeMythience, mythienceSnapshot } from './mythience-client.js';
import { mountWayglassCommonsSurface } from './surfaces/commons.js';
import { mountWayglassAcousticRoom } from './surfaces/acoustic-room.js';
import {SHIP_DECK_GROUPS,shipDeckGroup,shipDeckMatches,shipDeckDestinationLabel} from './ship-deck-navigation.js';
import {mountWayglassTriptychLift} from './triptych-lift.js';
import {mountWayglassAlteredTimeline} from './surfaces/altered-timeline.js';
import {faeberpunkLocusLinks,faeberpunkLocusForRoom} from './faeberpunk-loci.js';
import { mountWayglassQuadGestalt } from './surfaces/quad-eightfold.js';
import { installQuadFeatherListener, readLatestQuadGestalt, subscribeQuadGestalt } from './quad-eightfold-client.js';
import { publishWatercolorActivity } from './watercolor-bridge.js';
import {installWatercolorRouteActivity} from './watercolor-live-observer.js';
import {createWatercolorVoyageWatcher} from './watercolor-voyage-watch.js';
import { divineWayglassTensorKernel, dispatchWyrdruneTensorKernel } from './tensor-webgpu.js';
import {observeIntegratedVoyage,latestIntegratedVoyage,subscribeIntegratedVoyage} from './integrated-voyage-visual.js';
import { mountLivingWatercolorSurface } from './surfaces/living-watercolor.js';
import { mountMobiusNursery } from './surfaces/mobius-nursery.js';
import { mountJourneyBeforeDestinationSurface } from './surfaces/journey-before-destination.js';
import { WAYGLASS_ENTRY_SURFACE, resolveWayglassEntry } from './wayglass-entry.js';
import { subscribeWayglassObserver } from './living-observer-model.js';
import { recordRouteAsWonderLight } from './wonder-light.js';
import { registerWayglassOrgan, listWayglassOrgans } from './organ-registry.js';
import { createWayglassOSKernel } from './os-kernel.js';
import { FIRST_WAYGLASS_ORGANS } from './organ-donors.js';

// Shipwide FAEberpunk material and interaction frame loads after room stylesheets.
import './faeberpunk-ship.css';

const root = document.querySelector('#app');

// Bluebird provider authorization is an explicit connection action.
// The local entry and other configured provider routes remain independently usable.
// Ubuntu daily-driver profile: the full vessel remains selectable without changing source.
const runtimeProfile = spatialMode || new URLSearchParams(location.search).get('profile') === 'focus' ? 'focus' : 'full';
document.documentElement.dataset.wayglassRuntimeProfile = runtimeProfile;
  let faeMaterial = null;
  if (runtimeProfile === 'full') faeMaterial = installWayglassField({ host: document.body });
else document.body.dataset.wayglassField = 'css-fallback';
document.documentElement.dataset.faeberpunk = 'initialised';
document.documentElement.dataset.faeMaterial = faeMaterial ? 'webgl' : 'opaline-fallback';
installKeyboardControls({ root: document });

const embodiment = detectEmbodimentCapabilities(globalThis);
const ar = await detectARSupport(globalThis);
publishEmbodiment(embodiment, ar);
document.documentElement.dataset.wayglassKeyboard = embodiment.keyboard ? 'ready' : 'unavailable';
document.documentElement.dataset.wayglassAr = ar.supported ? 'ready' : ar.reason;

FIRST_WAYGLASS_ORGANS.forEach(registerWayglassOrgan);
const fullSpectrum = createWayglassSpectralField();

registerWayglassSurface({surface_id:'wayglass:sound-composition',label:'Wayglass · Spatial Soundstage',mount:root=>mountWayglassSoundComposition(root,{composition:wayglassSomaticSound.composition,soundscape:wayglassSomaticSound,storyBinding:wayglassStoryScoreBinding})});
registerWayglassSurface({surface_id:WAYGLASS_ENTRY_SURFACE,label:'Living Watercolor',mount:mountLivingWatercolorSurface});
registerWayglassSurface({surface_id:'wayglass:mobius-nursery',label:'Möbius Nursery · Three.js',mount:mountMobiusNursery});
registerWayglassSurface({surface_id:'wayglass:journey-before-destination',label:'Journey Before Destination',mount:mountJourneyBeforeDestinationSurface});
registerWayglassSurface({surface_id:'wayglass:triptych-lift',label:'The Möbius Lift · Triptych navigation',mount:root=>mountWayglassTriptychLift(root,{navigate:navigateAndFocus})});
registerWayglassSurface({surface_id:'wayglass:altered-timeline',label:'Altered Timeline · Change and Return',mount:mountWayglassAlteredTimeline});

registerWayglassSurface({surface_id:'wayglass:world-continuity',label:'Wayglass · World & Continuity',mount:mountWayglassWorldContinuitySurface});
registerWayglassSurface({surface_id:'wayglass:world-deck',label:'Wayglass · Native World Deck',mount:mountWayglassWorldDeck});
registerWayglassSurface({surface_id:'wayglass:cell-garden',label:'Wyrdrune · Living Cell Garden',mount:mountWayglassCellGarden});
registerWayglassSurface({surface_id:'wayglass:wtl-interface-atelier',label:'WTL · Living Interface Atelier',mount:mountWtlInterfaceAtelier});
registerWayglassSurface({surface_id:'wayglass:runtime-sandbox',label:'Wayglass · Runtime Sandbox',mount:mountWayglassRuntimeSandbox});

registerWayglassSurface({
  surface_id: 'wayglass:writing-room',
  label: 'Wayglass · Writing Room',
  mount: mountWayglassWritingRoom,
});

registerWayglassSurface({surface_id:HEARTHAVEN_SURFACE,label:'Hearthaven',mount:root=>mountHearthaven(root,{navigate:navigateAndFocus})});

registerWayglassSurfaceAlias('arcsweep:deck', 'wayglass:world-continuity');
registerWayglassSurfaceAlias('arcsweep:writing-room', 'wayglass:writing-room');

registerWayglassSurface({surface_id:'wayglass:soma-nova',label:'Wayglass · Soma Nova',mount:mountSomaNova});
registerWayglassSurface({surface_id:'wayglass:amber-room',label:'Wayglass · Amber Room',mount:mountAmberRoom});
registerWayglassSurface({surface_id:'wayglass:universal-codex',label:'Wayglass · Universal Codex',mount:mountUniversalCodex});
registerWayglassSurface({surface_id:'wayglass:program-workbench',label:'Wayglass · Program Workbench',mount:mountWayglassProgramWorkbench});




registerWayglassSurface({
  surface_id:'wayglass:native-voice',
  label:'Wayglass · Wyrdrune Voice',
  mount:mountWayglassNativeVoice,
});

registerWayglassSurface({
  surface_id: 'wayglass:spectral-field',
  label: 'Wayglass · Full Spectrum',
  mount: root => mountWayglassSpectrumSurface(root,{field:fullSpectrum}),
});

registerWayglassSurface({
  surface_id: 'wayglass:systems',
  label: 'Wayglass · Organs',
  mount: mountWayglassSystemsSurface,
});

registerWayglassSurface({
  surface_id: 'wayglass:video-atelier',
  label: 'Wayglass · Video Atelier',
  mount: mountWayglassVideoAtelier,
});

registerWayglassSurface({
  surface_id: 'wayglass:commons',
  label: 'Wayglass · Commons',
  mount: mountWayglassCommonsSurface,
});

registerWayglassSurface({
  surface_id: 'wayglass:acoustic-room',
  label: 'Wayglass · Acoustic Room',
  mount: mountWayglassAcousticRoom,
});
registerWayglassSurface({
  surface_id: 'wayglass:quad-gestalt',
  label: 'Wayglass · Quad Möbius',
  mount: mountWayglassQuadGestalt,
});

subscribeWayglassObserver(recordRouteAsWonderLight);
installQuadFeatherListener();
subscribeQuadGestalt(reading=>{
  const observed=reading.evidence.filter(x=>x.status==='observed').length;
  if(observed===0)return;
  publishWatercolorActivity({kind:'fold:witness',actor:'wayglass:quad-host',
    receipt:{schema:reading.schema,receipt_id:reading.checkpoint_hash},
    intensity:Math.min(0.85,0.15+observed/reading.evidence.length*0.65),
    observedAt:reading.observed_at});
});


registerWayglassSurface({
  surface_id: 'wayglass:living-observer',
  label: 'Wayglass · Living Observer',
  mount: mountWayglassLivingObserver,
});

registerWayglassSurface({
  surface_id: 'wayglass:library',
  label: 'Wayglass · Research Library',
  mount: mountWayglassLibrarySurface,
});

registerWayglassSurface({surface_id:'wayglass:mythience-crossing',label:'Wayglass · Mythience Membrane',mount:mountMythienceCrossing});

registerWayglassSurface({
  surface_id: 'wayglass:toybox',
  label: 'Wayglass · Toybox',
  mount: mountWayglassToybox,
});

// Whole Pizza native kernel composes the current organ and surface registry once.
const vesselKernel=createWayglassOSKernel({organs:listWayglassOrgans(),surfaces:listWayglassSurfaces()});
const vesselBootReceipt=vesselKernel.boot();
globalThis.addEventListener('wayglass:feather',event=>{
  if(event.detail?.stopped===true)vesselKernel.feather('sensory-feather');
  else if(event.detail?.stopped===false&&event.detail?.confirmed===true)
    vesselKernel.releaseFeather({actor:'owner-confirmed',explicit:true});
});
globalThis.addEventListener('wayglass:os:feather',()=>{
  try{globalThis.navigator?.vibrate?.(0);}catch{/* Device owns haptics. */}
});
const browserEmbodiment = Object.freeze({
  body_id: 'browser-host',
  body_class: 'host-os',
  platform_hint: embodiment.platform_hint || null,
  keyboard: embodiment.keyboard,
  touch: embodiment.touch,
  ar: ar.supported,
  haptics: embodiment.vibration,
});

// The registry owns cleanup. Serialize requests so a quick room change cannot
// leave an earlier async surface subscribed after another room has mounted.
let mountQueue=Promise.resolve();
let spatialDesktop=null;
let spatialActiveRoot=root;
const spelling=createWayglassSpellingController({document});
const surfaces=listWayglassSurfaces();
const shell=document.createElement('nav');
shell.id='wg-shell-nav';shell.className='wg-shell-nav glass-panel';
shell.setAttribute('aria-label','Wayglass ship navigation');shell.hidden=true;
const deckHeading=document.createElement('div');deckHeading.className='wg-deck-heading';
deckHeading.innerHTML='<span class="wg-hud-kicker">WAYGLASS / NAVIGATION</span><strong>Choose your destination</strong><span class="tiny">Rooms are real working surfaces. No simulated route availability.</span>';
if(!spatialMode){
  const desktopLink=document.createElement('a');
  desktopLink.className='glass-chip wg-spatial-entry';
  desktopLink.href='./spatial.html';
  desktopLink.textContent='Open spatial desktop';
  deckHeading.append(desktopLink);
}
shell.append(deckHeading);
const deckSearch=document.createElement('input');
deckSearch.type='search';deckSearch.id='wg-deck-search';deckSearch.placeholder='Find a room…';
deckSearch.setAttribute('aria-label','Search Wayglass rooms');
deckSearch.autocomplete='off';shell.append(deckSearch);
const deckGroups=new Map();
for(const group of SHIP_DECK_GROUPS){
  const section=document.createElement('section');section.className='wg-deck-group';
  section.dataset.shipGroup=group.id;section.setAttribute('aria-label',group.name);
  const heading=document.createElement('div');heading.className='wg-deck-group-head';
  const name=document.createElement('strong');name.textContent=group.name;
  const description=document.createElement('span');description.textContent=group.description;
  heading.append(name,description);section.append(heading);shell.append(section);
  deckGroups.set(group.id,section);
}
for(const surface of surfaces){
  const button=document.createElement('button');button.type='button';button.className='glass-chip wg-deck-destination';
  button.dataset.surfaceId=surface.surface_id;button.dataset.destinationLabel=surface.label;
  button.textContent=surface.label;button.setAttribute('aria-pressed','false');
  deckGroups.get(shipDeckGroup(surface.surface_id)).append(button);
}
const deckEmpty=document.createElement('p');deckEmpty.className='tiny wg-deck-empty';
deckEmpty.textContent='No matching room. Try another name.';deckEmpty.hidden=true;shell.append(deckEmpty);
function filterDeck(search=deckSearch.value){
  let visible=0;
  for(const button of shell.querySelectorAll('[data-surface-id]')){
    const match=shipDeckMatches({label:button.dataset.destinationLabel,surface_id:button.dataset.surfaceId},search);
    button.hidden=!match;if(match)visible++;
  }
  for(const group of deckGroups.values())
    group.hidden=!group.querySelector('[data-surface-id]:not([hidden])');
  deckEmpty.hidden=visible!==0;
  return visible;
}
deckSearch.addEventListener('input',()=>filterDeck());
const connection=document.createElement('button');connection.type='button';connection.className='glass-chip';
connection.textContent='Connect Bluebird';connection.addEventListener('click',()=>{void openWayglassAuthorization();});shell.append(connection);
const spellingButton=document.createElement('button');spellingButton.type='button';spellingButton.className='glass-chip';
spellingButton.textContent='Spellcheck on';spellingButton.setAttribute('aria-pressed','true');
spellingButton.setAttribute('aria-label','Toggle native spellcheck for writing and messages');
spellingButton.addEventListener('click',()=>{
 const next=spelling.setEnabled(!spelling.enabled);
 spellingButton.textContent=next?'Spellcheck on':'Spellcheck off';
 spellingButton.setAttribute('aria-pressed',String(next));
});shell.append(spellingButton);
const switcher=document.createElement('button');switcher.type='button';switcher.className='wg-ship-switch glass-chip';
switcher.setAttribute('aria-controls',shell.id);switcher.setAttribute('aria-expanded','false');
switcher.setAttribute('aria-haspopup','true');switcher.textContent='Explore Wayglass';
const helm=document.createElement('header');helm.className='wg-helm glass-panel';
const helmIdentity=document.createElement('div');helmIdentity.className='wg-helm-identity';
const helmMark=document.createElement('span');helmMark.className='wg-helm-mark';helmMark.setAttribute('aria-hidden','true');helmMark.textContent='✧';
const helmTitle=document.createElement('div');helmTitle.className='wg-helm-title';
const helmName=document.createElement('strong');helmName.textContent='WAYGLASS';
const helmSubtitle=document.createElement('span');helmSubtitle.textContent='LIVING SHIP / ONE UNIVERSE';
helmTitle.append(helmName,helmSubtitle);helmIdentity.append(helmMark,helmTitle);
const helmReadout=document.createElement('div');helmReadout.className='wg-helm-readout';
const roomLabel=document.createElement('span');roomLabel.className='wg-helm-room';roomLabel.textContent='Arriving…';
const routeLabel=document.createElement('span');routeLabel.className='wg-helm-route';routeLabel.textContent='ROUTE / NO ACTIVITY OBSERVED';
routeLabel.setAttribute('aria-live','polite');routeLabel.setAttribute('role','status');
helmReadout.append(roomLabel,routeLabel);
const locusNav=document.createElement('nav');
locusNav.className='wg-helm-loci';
locusNav.setAttribute('aria-label','Wayglass five-locus passages');
const locusGlyphs={door:'◌',identity:'◇',worktable:'✎',wonder:'✧',return:'↶'};
for(const locus of faeberpunkLocusLinks(surfaces)){
  const button=document.createElement('button');
  button.type='button';button.className='wg-locus';
  button.dataset.locus=locus.id;button.dataset.locusRoom=locus.room;
  button.title=locus.description;button.setAttribute('aria-label',locus.label+': '+locus.description);
  const glyph=document.createElement('span');glyph.className='wg-locus-glyph';
  glyph.setAttribute('aria-hidden','true');glyph.textContent=locusGlyphs[locus.id];
  const label=document.createElement('span');label.textContent=locus.label;
  button.append(glyph,label);locusNav.append(button);
}
const featherButton=document.createElement('button');
featherButton.type='button';featherButton.className='glass-chip wg-helm-feather';
featherButton.textContent='🪽 Feather';
featherButton.title='Immediately stop Wayglass sensory activity. Release only from an explicit room control.';
featherButton.setAttribute('aria-label','Feather stop all Wayglass sensory activity');
function updateFeatherButton(stopped){
  featherButton.dataset.held=String(stopped);
  featherButton.setAttribute('aria-pressed',String(stopped));
  featherButton.textContent=stopped?'🪽 Held':'🪽 Feather';
}
updateFeatherButton(wayglassSomaticSound.snapshot().feather_stopped);
featherButton.addEventListener('click',()=>wayglassSomaticSound.feather());
globalThis.addEventListener('wayglass:feather',event=>updateFeatherButton(event.detail?.stopped===true));
const helmNav=document.createElement('button');helmNav.type='button';helmNav.className='glass-chip wg-helm-nav';
helmNav.textContent='⌘  Ship map';helmNav.setAttribute('aria-controls',shell.id);helmNav.setAttribute('aria-expanded','false');
const livingThemeSelect=document.createElement('select');
livingThemeSelect.className='glass-chip wg-living-theme';
livingThemeSelect.setAttribute('aria-label','Wayglass living material theme');
const livingThemeNames=LIVING_MATERIAL_THEMES;
for(const [value,label] of Object.entries(livingThemeNames)){const option=document.createElement('option');option.value=value;option.textContent=label;livingThemeSelect.append(option);}
livingThemeSelect.value=readLivingMaterialTheme();
function applyLivingTheme(){applyLivingMaterialTheme(livingThemeSelect.value);}
livingThemeSelect.addEventListener('change',applyLivingTheme);
helm.append(helmIdentity,helmReadout,locusNav,livingThemeSelect,featherButton,helmNav);
applyLivingTheme();
const utilityDock=document.createElement('nav');utilityDock.className='wg-utility-dock';
utilityDock.setAttribute('aria-label','Ship tools and voyage messages');utilityDock.append(switcher);
root.before(helm,utilityDock);root.after(shell);
const motion=installMotionChoreography({root:document.documentElement,controlsHost:shell,contentRoot:root,sound:wayglassSomaticSound});
function setDeckOpen(open,{focus=false}={}){
  shell.hidden=!open;
  if(open){
    const helmRect=helm.getBoundingClientRect(),contentRect=root.getBoundingClientRect();
    const edge=helmRect.right<=contentRect.left+1?utilityDock.getBoundingClientRect().bottom:Math.max(helmRect.bottom,utilityDock.getBoundingClientRect().bottom);
    const top=Math.max(12,Math.min(edge+8,(globalThis.innerHeight||800)-180));
    shell.style.top=top+'px';shell.style.maxHeight='calc(100dvh - '+(top+12)+'px)';
  }
  for(const control of [switcher,helmNav])control.setAttribute('aria-expanded',String(open));
  switcher.textContent=open?'Close ship map':'Explore Wayglass';
  if(open&&focus)deckSearch.focus();
  if(!open&&focus)helmNav.focus();
}
switcher.addEventListener('click',()=>setDeckOpen(shell.hidden,{focus:true}));
helmNav.addEventListener('click',()=>setDeckOpen(shell.hidden,{focus:true}));
document.addEventListener('keydown',event=>{
  if(spatialMode)return;
  if(event.key==='Escape'&&!shell.hidden){event.preventDefault();setDeckOpen(false,{focus:true});}
  else if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){
    event.preventDefault();setDeckOpen(true,{focus:true});
  }
});
subscribeMythience(encounter=>{
  if(!encounter)return;
  const result=encounter.result;
  routeLabel.textContent='MYTHIENCE / '+(result.status==='candidate-returned'?'CANDIDATE':'REFUSED');
  helm.dataset.mythienceState=result.status;
  if(result.status==='candidate-returned')fullSpectrum.capture({kind:'world',strength:result.candidate.permeability,motion:result.candidate.expression,
    continuity:.9,intent:.9,source_ref:'wayglass:mythience-candidate-only'});
});
// Always observe route activity across the ship, even when Watercolour is not mounted.
installWatercolorRouteActivity();
// Read-only 30-second voyage-message watch. Old messages become baseline,
// only new arrivals are painted. Failed/unauthorised hosts back off and stop.
createWatercolorVoyageWatcher();
subscribeWayglassObserver(record=>{
  if(!record||!['started','completed','failed'].includes(record.status))return;
  routeLabel.textContent='ROUTE / '+record.status.toUpperCase()+(record.route_id?' · '+record.route_id:'');
  helm.dataset.routeState=record.status;
});
function mountSurface(requestedSurfaceId,target=root){
  const request=mountQueue.then(async()=>{
    const surfaceId=resolveWayglassSurfaceId(requestedSurfaceId);
    const result=await mountWayglassSurface(surfaceId,target);
    fullSpectrum.setScope({room:surfaceId});
    fullSpectrum.capture({kind:'world',strength:.55,motion:.32,continuity:.82,intent:.65,
      source_ref:'wayglass:room-crossing'});
    spelling.apply(target);
    motion?.arrive(target);
    document.documentElement.dataset.wayglassSurface=surfaceId;
    globalThis.dispatchEvent(new CustomEvent('wayglass:surface-mounted',{detail:{surfaceId,root:target}}));
    roomLabel.textContent=shipDeckDestinationLabel(surfaceId,surfaces);
    const activeLocus=faeberpunkLocusForRoom(surfaceId);
    for(const button of locusNav.querySelectorAll('[data-locus-room]')){
      if(button.dataset.locus===activeLocus)button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    }
    setDeckOpen(false);
    for(const button of shell.querySelectorAll('[data-surface-id]')){
      const active=button.dataset.surfaceId===surfaceId;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
    }
    return result;
  });
  mountQueue=request.catch(()=>{});return request;
}
function closeSurface(target=root){
  const request=mountQueue.then(()=>{unmountWayglassSurface(target);if(target===root)document.documentElement.dataset.wayglassSurface='';});
  mountQueue=request.catch(()=>{});return request;
}
function navigateAndFocus(surfaceId){
  void (spatialDesktop?spatialDesktop.navigate(surfaceId):mountSurface(surfaceId)).then(()=>{
    const heading=spatialActiveRoot.querySelector('h1');
    if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
  });
}
shell.addEventListener('click',event=>{const button=event.target.closest('[data-surface-id]');if(button)navigateAndFocus(button.dataset.surfaceId);});
locusNav.addEventListener('click',event=>{
  const button=event.target.closest('[data-locus-room]');
  if(button)navigateAndFocus(button.dataset.locusRoom);
});

const wayglass = Object.freeze({
  schema: 'wayglass.os/v0.1',
  kernel: Object.freeze({
    schema:vesselKernel.schema,boot:()=>vesselBootReceipt,
    inspect:()=>vesselKernel.inspect(),system:id=>vesselKernel.system(id),
    subscribe:listener=>vesselKernel.subscribe(listener),
    releaseFeather:({actor,confirmed=false}={})=>vesselKernel.releaseFeather({actor,explicit:confirmed===true}),
  }),
  storyScore:Object.freeze({
    inspect:()=>wayglassStoryScoreBinding.checkpoint(),
    run:runWayglassStoryScore,
    play:()=>wayglassSomaticSound.composition.startGeneration({confirmed:true}),
    pause:()=>wayglassSomaticSound.composition.pauseGeneration(),
  }),
  soundCompositionState:()=>{const s=wayglassSomaticSound.composition.snapshot();return Object.freeze({score_status:s.score_status,generating:s.generating,audio_enabled:s.audio_enabled,sequence:s.sequence,last_error:s.last_error,voice_count:s.layers.length,declared_context:wayglassStoryScoreBinding.getContext()!==null});},
  surfaces: listWayglassSurfaces,
  organs: listWayglassOrgans,
  quadGestalt: readLatestQuadGestalt,
  mount: surfaceId=>spatialDesktop?spatialDesktop.navigate(surfaceId):mountSurface(surfaceId),
  open: surfaceId=>spatialDesktop?spatialDesktop.open(surfaceId):mountSurface(surfaceId),
  connectBluebird: () => openWayglassAuthorization(),
  enter: ({ embodiment: entryEmbodiment = {}, ...entry } = {}) => enterWayglassWorld({
    ...entry,
    embodiment: { ...browserEmbodiment, ...entryEmbodiment },
  }).then(result=>{
    if(result?.entered){
      if(typeof entry.worldId==='string'){
        try{fullSpectrum.setScope({world:entry.worldId})}catch{/* entry receipt remains authoritative */}
      }
      fullSpectrum.capture({kind:'world',strength:.78,motion:.6,continuity:.9,intent:.85,
      source_ref:'wayglass:waygate-entry'});
    }
    return result;
  }),
  leave: ({ embodiment: departureEmbodiment = {}, ...departure } = {}) => leaveWayglassWorld({
    ...departure,
    embodiment: { ...browserEmbodiment, ...departureEmbodiment },
  }).then(result=>{
    if(result?.status==='stopped')fullSpectrum.capture({kind:'return',strength:.6,motion:.4,continuity:1,intent:.8,
      source_ref:'wayglass:return-engine'});
    return result;
  }),
  embodiment: Object.freeze({ ...embodiment, ar }),
  readMessages: readVoyageMessages,
  recoverDeparture: recoverWayglassDeparture,
  reply: replyToVoyage,
  doubleMobius: Object.freeze({ inspect: inspectWayglassDoubleMobius, traverse: traverseWayglassDoubleMobius }),
  mythience: Object.freeze({inspect:mythienceSnapshot,subscribe:subscribeMythience,open:()=>mountSurface('wayglass:mythience-crossing')}),
  voyage: Object.freeze({observe:observeIntegratedVoyage,inspect:latestIntegratedVoyage,subscribe:subscribeIntegratedVoyage,
    authority:'visualisation-only; separately authenticated host result required'}),
  // Wyrdrune tensor backend remains explicit, never dispatched on entry.
  tensor: Object.freeze({ divine: divineWayglassTensorKernel, dispatch: dispatchWyrdruneTensorKernel, backend: 'explicit-webgpu' }),
  fullSpectrum,
});

globalThis.__wayglassOS = wayglass;

const roomQuery=new URLSearchParams(globalThis.location?.search||'').get('room');
const entry=resolveWayglassEntry({available:listWayglassSurfaces(),room:roomQuery});
if (globalThis.location?.protocol === 'https:') await resumeHouseSession();
await wayglass.mount(entry.surface_id);
installVoyageInbox(utilityDock);
installMaterialLayout({helm,dock:utilityDock});
installWayglassStoryComposition({observe:subscribeWayglassObserver});
if(spatialMode)spatialDesktop=installSpatialDesktop({root,surfaces,mount:mountSurface,close:closeSurface,
  requestedSurface:roomQuery?entry.surface_id:null,
  materialThemeControl:livingThemeSelect,
  sound:wayglassSomaticSound,motion,onFocus:activeRoot=>{spatialActiveRoot=activeRoot||root;}});
