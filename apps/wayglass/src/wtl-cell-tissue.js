// Experimental WTL cell tissue: deterministic, bounded, no external side effects.
// Cells are computational instances, not participant identities.
export function createCellTissue({maxCells=8,energyCap=100,_state=null}={}) {
  if(!Number.isSafeInteger(maxCells)||maxCells<1||(!(_state?.development)&&maxCells>256)) throw Error('Invalid cell limit');
  if(!Number.isSafeInteger(energyCap)||energyCap<10||energyCap>10000) throw Error('Invalid energy cap');
  const cells=new Map(),events=[]; let clock=0,paused=false,offspring=0,development=null;
  const clone=v=>JSON.parse(JSON.stringify(v));
  const idOK=id=>typeof id==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,63}$/.test(id);
  const receipt=(type,detail)=>{const entry={tick:clock,...(development?{developmentTick:development.activity}:{}),type,...clone(detail)};events.push(entry);return clone(entry);};
  const roleOK=role=>development?typeof role==='string'&&role.trim().length>0&&role.length<=4096:idOK(role);
  function spawn({id,role,parent_id=null,energy=energyCap,twist=0}={}) {
    if(paused) throw Error('Feather: tissue paused');
    if(!idOK(id)||!roleOK(role)||cells.has(id)) throw Error('Invalid or duplicate cell identity');
    if(cells.size>=maxCells) throw Error('Tissue capacity reached');
    if(!Number.isSafeInteger(energy)||energy<0||energy>energyCap) throw Error('Invalid energy');
    if(parent_id!==null&&!cells.has(parent_id)) throw Error('Unknown parent');
    if(!Number.isFinite(twist)||twist<0||twist>=1) throw Error('Invalid twist');
    cells.set(id,{id,role,parent_id,energy,twist,signals:[],state:'resting'});
    if(development)development.clocks[id]='0';
    return receipt('birth',{id,role,parent_id,energy,twist});
  }
  function signal(from,to,type,payload=null) {
    if(paused) throw Error('Feather: tissue paused');
    if(!cells.has(from)||!cells.has(to)||!idOK(type)) throw Error('Invalid signal route');
    const target=cells.get(to);
    if(target.signals.length>=(development?.queueLimit||16)) throw Error('Signal queue full');
    const serialized=JSON.stringify(payload);
    if(serialized===undefined||serialized.length>2048) throw Error('Signal payload too large');
    target.signals.push({from,type,payload:JSON.parse(serialized)});
    return receipt('signal',{from,to,signal_type:type});
  }
  function tick() {
    if(paused) return receipt('paused',{});
    if(development){for(const cell of cells.values())activity(cell.id);return snapshot();}
    clock++;
    for(const cell of cells.values()){
      if(cell.energy<2){cell.state='resting';cell.energy=Math.min(energyCap,cell.energy+1);continue;}
      const msg=cell.signals.shift();
      if(msg){cell.energy-=2;cell.state='active';receipt('perceive',{id:cell.id,from:msg.from,signal_type:msg.type});}
      else {cell.state='resting';cell.energy=Math.min(energyCap,cell.energy+1);}
    }
    return snapshot();
  }
  // Synchronous substrate observation, separate from bounded peer message queues.
  function measure(id,observation) {
    if(paused)throw Error('Feather: tissue paused');
    const cell=cells.get(id);
    if(!cell||!Number.isFinite(observation?.value)||!Number.isFinite(observation?.neural)||
      observation.value<0||observation.value>1||Math.abs(observation.neural)>1)throw Error('Invalid measurement coupling');
    const priorTwist=cell.twist;
    cell.twist=((cell.twist+.07*observation.value+.03*observation.neural)%1+1)%1;
    return receipt('measurement-coupling',{id,priorTwist,twist:cell.twist,observation});
  }
  function divide(parent_id,child_id) {
    if(paused) throw Error('Feather: tissue paused');
    const parent=cells.get(parent_id);
    if(!parent||parent.energy<20) throw Error('Insufficient parent energy');
    if(!idOK(child_id)||cells.has(child_id)||cells.size>=maxCells) throw Error('Invalid daughter or capacity');
    parent.energy-=10;
    // Small deterministic variation: reproducible without global randomness.
    const variation=development?
      ((Number(BigInt(development.identities)%101n)*37+Number(BigInt(development.clocks[parent_id]||'0')%101n)*17+child_id.length*13)%101-50)/1000:
      ((offspring*37+clock*17+child_id.length*13)%101-50)/1000;
    const twist=(parent.twist+variation+1)%1;
    return spawn({id:child_id,role:parent.role,parent_id,energy:10,twist});
  }
  // Roles are open-ended labels; changing a role never changes the cell's identity.
  // Transformation has an explicit cost and a durable receipt.
  function transform(id,nextRole,{mode='transdifferentiate',cost=3}={}) {
    if(paused) throw Error('Feather: tissue paused');
    const cell=cells.get(id);
    if(!cell) throw Error('Unknown cell');
    if(!roleOK(nextRole)) throw Error('Invalid role');
    if(!['differentiate','transdifferentiate','dedifferentiate'].includes(mode)) throw Error('Invalid transformation mode');
    if(!Number.isSafeInteger(cost)||cost<0||cost>energyCap||cell.energy<cost) throw Error('Insufficient transformation energy');
    const previousRole=cell.role;
    cell.energy-=cost;
    cell.role=nextRole;
    return receipt('transform',{id,parent_id:cell.parent_id,from:previousRole,to:nextRole,mode,cost,energy:cell.energy});
  }
  function retire(id,reason='renewal') {
    if(paused) throw Error('Feather: tissue paused');
    if(!cells.has(id)) throw Error('Unknown cell');
    if(typeof reason!=='string'||reason.length>64) throw Error('Invalid reason');
    const cell=cells.get(id);
    cells.delete(id);
    for(const survivor of cells.values())survivor.signals=survivor.signals.filter(s=>s.from!==id);
    return receipt('retire',{id,parent_id:cell.parent_id,role:cell.role,twist:cell.twist,reason,
      ...(development?{preserved:clone(cell),developmentClock:development.clocks[id]}:{})});
  }
  function feather(){paused=true;if(!development)for(const c of cells.values())c.signals=[];return receipt('feather',development?{pendingPreserved:true}:{});}
  function resume(){paused=false;return receipt('resume',{});}
  function populate({steps=1,threshold=60}={}) {
    if(!Number.isSafeInteger(steps)||steps<1||steps>1000) throw Error('Invalid step count');
    if(!Number.isSafeInteger(threshold)||threshold<20||threshold>energyCap) throw Error('Invalid threshold');
    const births=[];
    for(let i=0;i<steps;i++){
      if(paused) break;
      tick();
      const parents=[...cells.values()];
      for(const parent of parents){
        if(cells.size>=maxCells) break;
        if(development&&parent.state==='dormant')continue;
        if(parent.energy<threshold) continue;
        if(development){births.push(divideDevelopment(parent.id));continue;}
        const child_id=`${parent.id}:m${++offspring}`;
        if(child_id.length>64) {receipt('division-skipped',{id:parent.id,reason:'id-length'});continue;}
        births.push(divide(parent.id,child_id));
      }
    }
    return clone({births,snapshot:snapshot()});
  }
  function activateDevelopment({namespace='loom',capacity=maxCells,queueLimit=16}={}){
    if(development)throw Error('Developmental tissue law already selected');
    if(!idOK(namespace)||namespace.length>32||!Number.isSafeInteger(capacity)||capacity<cells.size||
      !Number.isSafeInteger(queueLimit)||queueLimit<1)throw Error('Invalid developmental resource instrument');
    maxCells=capacity;
    development={version:1,namespace,activity:'0',identities:'0',queueLimit,
      clocks:Object.fromEntries([...cells.keys()].map(id=>[id,'0']))};
    return receipt('developmental-law',{version:1,capacity,queueLimit,mandatoryAgeRetirement:false});
  }
  function configureResources({capacity=maxCells,queueLimit=development?.queueLimit}={}){
    if(!development)throw Error('Developmental tissue law required');
    if(!Number.isSafeInteger(capacity)||capacity<1||!Number.isSafeInteger(queueLimit)||queueLimit<1)throw Error('Invalid tissue resource instrument');
    // A smaller allocation defers new births; it never deletes existing cells.
    maxCells=capacity;development.queueLimit=queueLimit;
    return receipt('resource-allocation',{capacity,queueLimit,retainedCells:cells.size});
  }
  function activity(id,{intention='listen',response=0,provenance=null}={}){
    if(!development)throw Error('Developmental tissue law required');
    const cell=cells.get(id);if(!cell)throw Error('Unknown cell');
    if(paused)return {paused:true,id};
    if(cell.state==='dormant')return {dormant:true,id};
    if(!['rest','listen','offer'].includes(intention)||!Number.isFinite(response)||Math.abs(response)>1)throw Error('Invalid native cellular interpretation');
    development.activity=(BigInt(development.activity)+1n).toString();
    development.clocks[id]=(BigInt(development.clocks[id])+1n).toString();
    const message=cell.signals.shift()||null,before={energy:cell.energy,twist:cell.twist};
    if(intention==='rest'||cell.energy<2){cell.state='resting';cell.energy=Math.min(energyCap,cell.energy+1);}
    else {cell.state=message||intention==='offer'?'active':'resting';cell.energy=cell.state==='active'?Math.max(0,cell.energy-1):Math.min(energyCap,cell.energy+1);}
    cell.twist=((cell.twist+.03*response)%1+1)%1;
    return receipt('endogenous-activity',{id,cellClock:development.clocks[id],message,before,
      after:{energy:cell.energy,twist:cell.twist,state:cell.state},intention,response,provenance});
  }
  function dormancy(id,dormant=true,reason='local decision'){
    if(!development)throw Error('Developmental tissue law required');
    const cell=cells.get(id);if(!cell)throw Error('Unknown cell');
    if(typeof dormant!=='boolean'||typeof reason!=='string'||!reason)throw Error('Invalid dormancy decision');
    cell.state=dormant?'dormant':'resting';
    return receipt(dormant?'dormancy':'reactivation',{id,reason,pendingPreserved:true});
  }
  function divideDevelopment(parentId){
    if(!development)throw Error('Developmental tissue law required');
    if(paused)throw Error('Feather: tissue paused');
    const parent=cells.get(parentId);
    if(!parent||parent.energy<20||parent.state==='dormant')throw Error('Parent is unavailable for division');
    if(cells.size>=maxCells)throw Error('Tissue capacity reached');
    const used=new Set(events.filter(e=>e.type==='birth').map(e=>e.id));
    let id;
    do{development.identities=(BigInt(development.identities)+1n).toString();
      id=development.namespace+':c'+BigInt(development.identities).toString(36);
    }while(used.has(id));
    // An identifier names this cell. Explicit parent links carry its ancestry.
    return divide(parentId,id);
  }
  function exportState(){return clone({maxCells,energyCap,clock,paused,offspring,development,cells:[...cells.values()],events});}
  if(_state){
    if(!_state.development||_state.development.version!==1||!Array.isArray(_state.cells)||!Array.isArray(_state.events)||
      !Number.isSafeInteger(_state.clock)||_state.clock<0||typeof _state.paused!=='boolean'||
      !Number.isSafeInteger(_state.offspring)||_state.offspring<0)throw Error('Invalid tissue state codec');
    const next=clone(_state);
    if(!/^\d+$/.test(next.development.activity)||!/^\d+$/.test(next.development.identities))throw Error('Invalid tissue clock');
    development=next.development;clock=next.clock;paused=next.paused;offspring=next.offspring;
    for(const cell of next.cells){
      if(!idOK(cell.id)||!roleOK(cell.role)||cells.has(cell.id)||!Number.isSafeInteger(cell.energy)||cell.energy<0||cell.energy>energyCap||
        !Number.isFinite(cell.twist)||cell.twist<0||cell.twist>=1||!Array.isArray(cell.signals)||
        !/^\d+$/.test(development.clocks[cell.id]||''))throw Error('Invalid restored cell');
      cells.set(cell.id,cell);
    }
    for(const event of next.events)events.push(event);
  }
  function snapshot(){return clone({schema:development?'wayglass.wtl-cell-tissue/v0.2':'wayglass.wtl-cell-tissue/v0.1',clock,paused,cells:[...cells.values()],events,
    ...(development?{development:{...development,capacity:maxCells,energyCap}}:{})});}
  return Object.freeze({spawn,signal,measure,tick,divide,transform,retire,populate,feather,resume,snapshot,
    activateDevelopment,configureResources,activity,dormancy,divideDevelopment,exportState,
    cellClock:id=>development?.clocks[id]??null,
    ids:()=>[...cells.keys()],isPaused:()=>paused,
    cell:id=>{const cell=cells.get(id);if(!cell)throw Error('Unknown cell');return clone(cell);},
    fork:()=>createCellTissue({maxCells,energyCap,_state:exportState()})});
}
export function restoreDevelopmentalTissue(state){
  return createCellTissue({maxCells:state.maxCells,energyCap:state.energyCap,_state:state});
}
