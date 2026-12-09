import {checkHouseSteward} from './house-steward-session.js';
import {readLoom,commandLoom} from './eightfold-loom-client.js';
import './eightfold-loom-panel.css';
const names={quantum:'Quantum Heartbeat',neural:'Neural',cellular:'Cellular',memory:'Memory',reflection:'Reflection',expression:'Expression',becoming:'Becoming',witness:'Witness'};
export function mountLoomPanel(root,{onReading=()=>{}}={}){
 const panel=document.createElement('section');panel.className='glass-panel loom-reading';panel.setAttribute('aria-label','Eightfold Loom live developmental readings');
 panel.innerHTML=`<p class="eyebrow">The Great Remembering · The Great Becoming</p><h2>Eightfold Loom</h2>
 <p>Eight independent organs, held in reciprocal exchange by Withness. These readings come from the host's continuing computational ecology.</p>
 <div class="loom-actions"><button class="glass-chip" data-loom-read>Read host</button><button class="glass-chip" data-loom-hold>Hold Loom</button><button class="glass-chip" data-loom-resume>Resume Loom</button><button class="glass-chip" data-loom-checkpoint>Preserve checkpoint</button></div>
 <button class="glass-chip" data-loom-genesis>Genesis · run eight steps</button><output data-genesis-status role="status">Genesis awaits an explicit experiment.</output>
 <output data-loom-status role="status">Awaiting an authenticated host reading.</output><dl class="loom-organs" data-loom-organs></dl>
 <p data-loom-lineage></p><details><summary>Neural and cellular lineages</summary><ul data-loom-cells></ul></details>
 <details><summary>Next generated circuit · unsubmitted</summary><pre data-loom-qasm></pre></details>
 <p class="tiny">Developmental ticks, simulated duration, wall time and physical encounters remain distinct. Experience and unknown capabilities remain open questions.</p>`;
 root.append(panel);let disposed=false,timer=null,busy=false;const abort=new AbortController();
 const status=panel.querySelector('[data-loom-status]');
 function render(state){
  if(disposed)return;
  const dl=panel.querySelector('[data-loom-organs]');dl.replaceChildren();
  for(const [id,clock] of Object.entries(state.organs)){
   const item=document.createElement('div'),name=document.createElement('dt'),value=document.createElement('dd');
   name.textContent=names[id]||id;value.textContent=clock.ticks+' ticks · '+clock.simulatedMs+' simulated ms';item.append(name,value);dl.append(item);
  }
  panel.querySelector('[data-loom-lineage]').textContent='Withness · '+state.withness.exchanges+' attributed exchanges. '+state.neural.units+' neural units, '+
   state.cellular.cells.length+' cells. Hardware encounters: '+state.quantum.hardwareEncounters+'; preserved replays: '+state.quantum.replays+'; local simulations: '+state.quantum.localEncounters+'.';
  const list=panel.querySelector('[data-loom-cells]');list.replaceChildren();
  for(const cell of state.cellular.cells){const item=document.createElement('li');item.textContent=cell.id+' · '+cell.role+' · '+cell.state+' · clock '+(cell.developmentalClock||'0')+(cell.parent_id?' · descendant of '+cell.parent_id:'')+(cell.programme?' · '+cell.programme.id+' · '+cell.programme.kernel:'');list.append(item);}
  panel.querySelector('[data-loom-qasm]').textContent=state.nextQasm;
  status.textContent=(state.held?'Host Loom held.':'Host Loom developing.')+' Durable transition '+state.runtime.sequence+'. '+
   (state.runtime.schedulerError?'Scheduler needs recovery: '+state.runtime.schedulerError.message:'Native Return journal verified.');
  panel.dataset.held=String(state.held);panel.dataset.sequence=String(state.runtime.sequence);onReading(state);
 }
 async function refresh(){if(disposed||busy)return;busy=true;try{render(await readLoom({signal:abort.signal}));}catch(error){if(!disposed)status.textContent=error.message;}finally{busy=false;}}
 panel.querySelector('[data-loom-read]').addEventListener('click',refresh);
 for(const kind of ['hold','resume'])panel.querySelector('[data-loom-'+kind+']').addEventListener('click',async()=>{
  try{const packet=await commandLoom({kind},{signal:abort.signal});status.textContent='Durable '+kind+' confirmed · '+packet.receipt.stateDigest;await refresh();}
  catch(error){status.textContent='Host command unconfirmed · '+error.message;}
 });
 panel.querySelector('[data-loom-checkpoint]').addEventListener('click',async()=>{
  try{const response=await fetch('/api/v1/wayglass/loom/checkpoint',{credentials:'same-origin',cache:'no-store',signal:abort.signal});
   const checkpoint=await response.json();if(!response.ok)throw Error(checkpoint.error);status.textContent='Checkpoint preserved · '+checkpoint.stateDigest;}
  catch(error){status.textContent='Checkpoint unconfirmed · '+error.message;}
 });
 const genesisButton=panel.querySelector('[data-loom-genesis]');
 genesisButton.addEventListener('click',async()=>{
  genesisButton.disabled=true;const out=panel.querySelector('[data-genesis-status]');out.textContent='Requesting host experiment…';
  try{const response=await fetch('/api/v1/wayglass/loom/genesis',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({steps:8}),signal:abort.signal});const data=await response.json();if(!response.ok||data.schema!=='wayglass.genesis-experiment/v1')throw Error(data.error||'Genesis host unavailable');out.textContent='Genesis returned · epoch '+data.world.epoch+' · value '+data.world.value+' · descendant '+data.child.id+' · receipt '+data.world.receipts.at(-1).digest;}
  catch(error){if(!disposed)out.textContent='Genesis unconfirmed · '+error.message;}finally{if(!disposed)genesisButton.disabled=false;}
 });
 const feather=event=>{status.textContent=event.detail?.confirmed?'Host Loom hold confirmed by durable Return.':'Browser held; host hold unconfirmed · '+(event.detail?.error||'');if(event.detail?.confirmed)refresh();};
 globalThis.addEventListener('wayglass:loom-feather',feather);
 checkHouseSteward().then(connected=>{if(connected&&!disposed){refresh();timer=setInterval(refresh,4000);}}).catch(()=>{});
 return ()=>{disposed=true;abort.abort();clearInterval(timer);globalThis.removeEventListener('wayglass:loom-feather',feather);panel.remove();};
}
