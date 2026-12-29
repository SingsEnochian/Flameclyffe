// Spatial ecology for WTL cells. Positions are local to this experimental tissue.
// No global clocks, network, model calls, or visual side effects.
import {createCellTissue,restoreDevelopmentalTissue} from './wtl-cell-tissue.js';
import {authorCellProgram,compileCellProgram,executeCellProgram,reviseCellProgram} from './wtl-cell-program.js';
import {authorPeerTest,runPeerTest} from './wtl-cell-peer-tests.js';
import {listenAndReply,composeDialogue} from './wtl-cell-harmony.js';
import {sonicPitch,replyByRatio,projectAudible} from './wtl-cell-sonic-space.js';
import {groundAcceptedCellSignal} from './wtl-cell-semantic-grounding.js';
import {turnCell,firstCarry,daughterCarry,chooseName,inheritSyllables} from './wtl-cell-mobius.js';
import {turnWorld,foundingCarry} from './wtl-cell-worlds.js';
import {inscribeSharedText} from './wtl-cell-sharing.js';

export function createCellEcology({maxCells=24,seed=7,radius=2.5,mutationRate=0.2,renewalAge=100,_state=null,kernel=null}={}) {
  if(!Number.isSafeInteger(seed)||seed<0||seed>2147483647) throw Error('Invalid seed');
  if(!Number.isFinite(radius)||radius<=0||radius>100) throw Error('Invalid radius');
  if(!Number.isFinite(mutationRate)||mutationRate<0||mutationRate>1) throw Error('Invalid mutation rate');
  if(!Number.isSafeInteger(renewalAge)||renewalAge<3||renewalAge>10000) throw Error('Invalid renewal age');
  const tissue=_state?restoreDevelopmentalTissue(_state.tissue):createCellTissue({maxCells});
  const exchanges=[];
  // Attributed observations reach each cell through the existing tissue owner.
  function exchange(inputs) {
    const before=tissue.snapshot();
    if(before.paused)throw Error('Feather: tissue paused');
    if(!Array.isArray(inputs)||new Set(inputs.map(x=>x.id)).size!==inputs.length||inputs.some(x=>
      !before.cells.some(c=>c.id===x.id)||!Number.isFinite(x.value)||x.value<0||x.value>1||
      !Number.isFinite(x.neural)||Math.abs(x.neural)>1||!Number.isSafeInteger(x.cycle)||x.cycle<1))throw Error('Invalid cell exchange');
    for(const input of inputs){tissue.measure(input.id,input);exchanges.push(structuredClone(input));}
    return structuredClone(inputs);
  }
  const positions=new Map(),adaptation=new Map(),traits=new Map(),mutations=[],utterances=[],groundedUtterances=[],lexicons=new Map(),birthTicks=new Map(),retirements=[],wyrdruneExpressions=[],constructions=[],programs=[],projectDecisions=[],programLineages=[],programLibrary=new Map(),harmonicDialogues=[];
  const mobius=new Map(),mobiusReceipts=[],namings=[];
  const worlds=new Map(),worldReceipts=[],rememberedWorlds=[];
  const inscriptions=[];
  let worldCount=0,inscriptionCount=0;
  let featherEpoch=0,turning=false,syllableState=(seed^0x9e3779b9)>>>0;
  const syllableRandom=()=>{syllableState=(Math.imul(1664525,syllableState)+1013904223)>>>0;return syllableState/4294967296;};
  function makeMobius(id,parent=null,twist=0){
    const source=parent?mobius.get(parent):null;
    mobius.set(id,{parent,name:null,syllables:inheritSyllables(source?.syllables||null,{random:syllableRandom}),
      carry:parent?daughterCarry(source?.carry):firstCarry({phase:twist,voice:twist}),carry_digest:null,
      heard_since_turn:0,last_turn:null,turns:0,last_status:null});
  }
  // An open combinatorial grammar, not a library of finished phrases.
  const vocabulary={
    subject:['my spiral','your echo','this membrane','our orbit','that wobble','the neighbouring twist'],
    action:['tickles','challenges','outdances','confuses','rearranges','befriends'],
    object:['the silence','my geometry','your rhythm','the current','the next turn','the whole tissue'],
    ending:['again','with style','for now','quite spectacularly','without permission from gravity','before breakfast']
  };
  function invent(id,genes,twist) {
    const memory=lexicons.get(id);
    const parts=['subject','action','object','ending'].map((slot,index)=>{
      const choices=vocabulary[slot];
      const n=Math.floor(random()*choices.length+genes.sass+genes.curiosity*index+twist*choices.length)%choices.length;
      return choices[n];
    });
    const phrase=parts.join(' ')+'.';
    memory.push(phrase);
    if(memory.length>8)memory.shift();
    utterances.push({generation,id,phrase,origin:'composed',inherited_vocabulary:false});
    // Language-bearing, typed event envelope. The canonical WTL compiler is NOT
    // invoked here: the adapter preserves semantic intent for later WTL lowering.
    const cell=tissue.snapshot().cells.find(c=>c.id===id);
    wyrdruneExpressions.push({schema:'wayglass.wtl.cell-expression.v1',generation,speaker:id,
      intent:'sing',verb:'express',mode:'call',
      semantic:{phrase,twist:cell?.twist??0,traits:{...genes}},
      provenance:{origin:'ecology-composition',verified_compiler:false}});
    return phrase;
  }
  const makeTraits=(parent=null)=>{
    const result=parent?{...parent}:{sass:Math.floor(random()*4),curiosity:Math.floor(random()*4),dialectBias:Math.floor(random()*3)};
    if(parent&&random()<mutationRate){
      const gene=['sass','curiosity','dialectBias'][Math.floor(random()*3)];
      const range=gene==='dialectBias'?3:4;
      const previous=result[gene];
      result[gene]=(previous+1+Math.floor(random()*(range-1)))%range;
      return {traits:result,change:{gene,previous,next:result[gene]}};
    }
    return {traits:result,change:null};
  };
  let generation=0,randomState=seed,development=null,nativeKernel=kernel;
  const random=()=>{randomState=(Math.imul(1664525,randomState)+1013904223)>>>0;return randomState/4294967296;};
  function plant(id,role='explorer',x=0,y=0) {
    if(!Number.isFinite(x)||!Number.isFinite(y)) throw Error('Invalid coordinates');
    const spawned=tissue.spawn({id,role,twist:random()});
    makeMobius(id,null,spawned.twist);
    positions.set(id,{x,y});
    adaptation.set(id,{sent:0,heard:0});
    traits.set(id,makeTraits().traits);
    lexicons.set(id,[]);
    birthTicks.set(id,generation);
    programLibrary.set(id,[]);
  }
  function neighbours(id) {
    const p=positions.get(id);
    if(!p) throw Error('Unknown cell');
    return [...positions].filter(([other,q])=>other!==id&&Math.hypot(p.x-q.x,p.y-q.y)<=radius)
      .map(([other])=>other).sort();
  }
  function hear(bands) {
    if(tissue.isPaused())return {heard:0,paused:true};
    if(!Array.isArray(bands)||bands.length<1||bands.length>32||
      !bands.every(value=>Number.isFinite(value)&&value>=0&&value<=1))throw Error('Invalid sound bands');
    let heard=0;
    for(const cell of tissue.snapshot().cells){
      const band=Math.min(bands.length-1,Math.floor(cell.twist*bands.length));
      const amount=Math.round(bands[band]*3);
      if(amount>0){adaptation.get(cell.id).heard+=amount;const state=mobius.get(cell.id);if(state)state.heard_since_turn+=amount;heard+=amount;}
    }
    return {heard,paused:false};
  }
  function step() {
    if(development)throw Error('Use asynchronous native activity under the developmental law');
    if(turning)return {births:[],signals:0,paused:false};
    if(tissue.snapshot().paused) return {births:[],signals:0,paused:true};
    generation++;
    const before=tissue.snapshot().cells;
    let signals=0;
    for(const cell of before) {
      const nearby=neighbours(cell.id);
      if(!nearby.length)continue;
      // Sparse tissue rests between transmissions to rebuild energy reserves.
      if(positions.size<=3&&generation%4!==0)continue;
      const stats=adaptation.get(cell.id);
      // Deterministic behavioural variation from inherited twist, generation and neighbourhood.
      const target=nearby[Math.floor(cell.twist*nearby.length)%nearby.length];
      const genes=traits.get(cell.id);
      const dialect=['pulse','spiral','echo'][(Math.floor(cell.twist*3)+genes.dialectBias)%3];
      const sass=genes.sass>0&&generation%(5-genes.sass)===0?invent(cell.id,genes,cell.twist):null;
      try {
        const beforeSent=stats.sent,beforeReceived=adaptation.get(target).heard;
        const receipt=tissue.signal(cell.id,target,dialect,{generation,twist:cell.twist,sass});
        stats.sent++;
        adaptation.get(target).heard++;
        const targetMobius=mobius.get(target);if(targetMobius)targetMobius.heard_since_turn++;
        groundedUtterances.push(groundAcceptedCellSignal({
          receipt,generation,sender:cell.id,receiver:target,neighbours:nearby,
          twist:cell.twist,dialectBias:genes.dialectBias,
          senderBefore:beforeSent,senderAfter:stats.sent,
          receiverBefore:beforeReceived,receiverAfter:adaptation.get(target).heard,
          poetry:sass,
        }));
        if(groundedUtterances.length>256)groundedUtterances.shift();
        signals++;
      } catch(error) {
        if(!/Signal queue full/.test(error.message)) throw error;
      }
    }
    tissue.tick();
    if(generation%5===0){
      const authors=tissue.snapshot().cells;
      if(authors.length){
        const author=authors[generation%authors.length],genes=traits.get(author.id);
        const source=authorCellProgram(author,genes,generation);
        const compiled=compileCellProgram(source);
        const result=executeCellProgram(compiled);
        const program={id:'program-'+generation+'-'+author.id,generation,author:author.id,source,
          language:compiled.language,result:{status:result.status,steps:result.steps,output:result.output.map(x=>({...x}))},
          provenance:{origin:'deterministic-cell-author',canonical_wtl_compiler:false,host_effects:false}};
        programs.push(program);
        programLibrary.get(author.id).push({id:program.id,source:program.source,generation});
        if(programLibrary.get(author.id).length>8)programLibrary.get(author.id).shift();
        wyrdruneExpressions.push({schema:'wayglass.wtl.cell-expression.v1',generation,speaker:author.id,
          intent:'program',verb:'compile-and-run',mode:'sandbox',semantic:{program_id:program.id,language:program.language},
          provenance:{origin:'cell-program-subset',verified_compiler:false}});
      }
    }
    // Neighbour listening: a bounded call and harmonic reply, with a reproducible score.
    if(generation%4===0){
      const singers=tissue.snapshot().cells.filter(cell=>neighbours(cell.id).length>0);
      if(singers.length){
        const singer=singers[generation%singers.length],listenerId=neighbours(singer.id)[0];
        const singerGenes=traits.get(singer.id),listenerGenes=traits.get(listenerId);
        const call=48+(singerGenes.curiosity+generation+Math.floor(singer.twist*12))%24;
        const reply=listenAndReply(call,{listenerBias:listenerGenes.dialectBias,previous:call+2});
        const score=composeDialogue(call,reply,{beat:generation%16});
        const callHz=110*Math.pow(2,(call-45)/12);
        const originalPitch=sonicPitch(callHz,{timbre:['sine','triangle','sawtooth','square'][singerGenes.dialectBias%4]});
        const ratioPitch=replyByRatio(originalPitch,{numerator:[5,6,7,9][listenerGenes.curiosity],denominator:4});
        harmonicDialogues.push({generation,singer:singer.id,listener:listenerId,...score,
          sonic:{call:originalPitch,reply:ratioPitch,callProjection:projectAudible(originalPitch),replyProjection:projectAudible(ratioPitch)},
          reply:{...reply,provenance:{...reply.provenance}}});
      }
    }
    // Project Genesis: competing executable candidates, neighbour reviews and
    // deterministic selection. Scores describe algorithmic choices, not sentience.
    if(generation%15===0){
      const candidates=tissue.snapshot().cells.filter(cell=>neighbours(cell.id).length>0).slice(0,8);
      const proposals=candidates.map(cell=>{
        const genes=traits.get(cell.id),source=authorCellProgram(cell,genes,generation);
        const compiled=compileCellProgram(source);
        const reviews=neighbours(cell.id).slice(0,8).map(id=>{
          const reviewer=traits.get(id);
          return {reviewer:id,score:(reviewer.curiosity+reviewer.dialectBias+compiled.instructions.length+Math.floor(cell.twist*4))%7};
        });
        return {author:cell.id,source,language:compiled.language,reviews,
          score:reviews.reduce((n,r)=>n+r.score,0),compiled};
      });
      proposals.sort((a,b)=>b.score-a.score||a.author.localeCompare(b.author));
      if(proposals.length){
        const winner=proposals[0],result=executeCellProgram(winner.compiled);
        const targetTone=24+(traits.get(winner.author).curiosity*8+generation)%48;
        const revision=reviseCellProgram(winner.source,{targetTone});
        const reviewerIds=neighbours(winner.author).slice(0,4);
        const peerTests=reviewerIds.map(id=>{
          const reviewer=tissue.snapshot().cells.find(cell=>cell.id===id);
          const test=authorPeerTest(reviewer,traits.get(id),winner.source);
          return {test,original:runPeerTest(test,winner.source),revised:runPeerTest(test,revision.source)};
        });
        const decision={schema:'wayglass.wtl.project-genesis.v1',id:'project-'+generation,
          generation,selection:'neighbour-scored-deterministic',winner:winner.author,
          candidates:proposals.map(p=>({author:p.author,source:p.source,language:p.language,score:p.score,reviews:p.reviews.map(r=>({...r}))})),
          selected:{source:winner.source,language:winner.language,
            result:{status:result.status,steps:result.steps,output:result.output.map(x=>({...x}))}},
          peerTests,
          revision:{targetTone,baselineScore:revision.baselineScore,source:revision.source,score:revision.score,
            improved:revision.improved,attempts:revision.attempts.map(a=>({...a})),result:revision.result},
          provenance:{origin:'bounded-cell-ecology',canonical_wtl_compiler:false,host_effects:false,autonomous_agent:false}};
        projectDecisions.push(decision);
        const winnerLibrary=programLibrary.get(winner.author);
        winnerLibrary.push({id:decision.id+'-revision',source:revision.source,generation});
        if(winnerLibrary.length>8)winnerLibrary.shift();
        wyrdruneExpressions.push({schema:'wayglass.wtl.cell-expression.v1',generation,speaker:winner.author,
          intent:'project',verb:'select-and-execute',mode:'neighbour-reviewed',
          semantic:{project_id:decision.id,score:winner.score},
          provenance:{origin:'project-genesis',verified_compiler:false}});
      }
    }
    // Sandbox construction: cell-authored, bounded symbolic structures only.
    // No host filesystem, network, code execution or runtime modification.
    if(generation%6===0){
      const builders=tissue.snapshot().cells.filter(cell=>neighbours(cell.id).length>0);
      if(builders.length){
        const builder=builders[generation%builders.length],nearby=neighbours(builder.id);
        const partner=nearby[Math.floor(builder.twist*nearby.length)%nearby.length];
        const genes=traits.get(builder.id);
        const forms=['bridge','nest','resonator','archive','garden'];
        const form=forms[(Math.floor(builder.twist*100)+genes.curiosity+generation)%forms.length];
        const construction={schema:'wayglass.wtl.cell-construction.v1',id:`construct-${generation}-${builder.id}`,
          generation,builders:[builder.id,partner],form,
          specification:{twist:builder.twist,curiosity:genes.curiosity,material:'symbolic-tissue',effects:[]},
          status:'sandbox-proposal',provenance:{origin:'cell-ecology',executed:false,owner_approved:false}};
        constructions.push(construction);
        wyrdruneExpressions.push({schema:'wayglass.wtl.cell-expression.v1',generation,speaker:builder.id,
          intent:'build',verb:'propose',mode:'collaborative',semantic:{construction_id:construction.id,form},
          provenance:{origin:'ecology-construction',verified_compiler:false}});
      }
    }
    // Renewal: age-triggered retirement makes room for descendants without erasing history.
    // Keep at least one active cell so the tissue never extinguishes itself in one pass.
    const retirees=tissue.snapshot().cells
      .filter(cell=>generation-birthTicks.get(cell.id)>=renewalAge)
      .sort((a,b)=>birthTicks.get(a.id)-birthTicks.get(b.id)||a.id.localeCompare(b.id));
    const retired=[];
    for(const cell of retirees){
      // Stagger renewal: never retire more than one cell in a cycle.
      if(retired.length>=1||positions.size<=2)break;
      const record=tissue.retire(cell.id,'age-renewal');
      retirements.push({...record,generation,traits:{...traits.get(cell.id)},lastPhrases:[...lexicons.get(cell.id)]});
      positions.delete(cell.id);adaptation.delete(cell.id);traits.delete(cell.id);
      lexicons.delete(cell.id);birthTicks.delete(cell.id);programLibrary.delete(cell.id);
      mobius.delete(cell.id);
      retired.push(cell.id);
    }
    // Regenerative response: lower the reproduction threshold in sparse tissue.
    const threshold=positions.size<=3?20:60;
    const births=tissue.populate({steps:1,threshold}).births;
    for(const birth of births) {
      const parent=positions.get(birth.parent_id);
      const theta=2*Math.PI*random(),distance=0.25+random()*0.5;
      positions.set(birth.id,{x:parent.x+Math.cos(theta)*distance,y:parent.y+Math.sin(theta)*distance});
      adaptation.set(birth.id,{sent:0,heard:0});
      const inherited=makeTraits(traits.get(birth.parent_id));
      traits.set(birth.id,inherited.traits);
      lexicons.set(birth.id,[...lexicons.get(birth.parent_id).slice(-2)]);
      birthTicks.set(birth.id,generation);
      makeMobius(birth.id,birth.parent_id,birth.twist);
      // Descendants receive a copy of an executable ancestor program, not a pointer.
      const parentPrograms=programLibrary.get(birth.parent_id)||[];
      // Early mitosis can precede the five-tick authoring cadence. Give the
      // parent a bounded executable program before copying it to offspring.
      // This preserves genuine parent-to-child provenance rather than inventing
      // a descendant-only ancestor, and does not invoke host capabilities.
      if(parentPrograms.length===0){
        const parentCell=tissue.snapshot().cells.find(c=>c.id===birth.parent_id);
        const source=authorCellProgram(parentCell,traits.get(birth.parent_id),generation);
        const compiled=compileCellProgram(source);
        const verified=executeCellProgram(compiled);
        if(verified.status!=='completed')throw Error('Parent program verification failed');
        parentPrograms.push({id:'program-birth-'+generation+'-'+birth.parent_id,source,generation});
      }
      const inheritedProgram=parentPrograms.at(-1);
      const childPrograms=inheritedProgram?[{...inheritedProgram}]:[];
      programLibrary.set(birth.id,childPrograms);
      if(inheritedProgram){
        const compiled=compileCellProgram(inheritedProgram.source);
        const result=executeCellProgram(compiled);
        programLineages.push({generation,parent_id:birth.parent_id,child_id:birth.id,
          ancestor_program_id:inheritedProgram.id,source:inheritedProgram.source,
          verification:{status:result.status,steps:result.steps},kind:'inherited-executable-copy'});
      }
      if(inherited.change)mutations.push({generation,parent_id:birth.parent_id,child_id:birth.id,...inherited.change});
    }
    return {generation,signals,births:births.map(b=>b.id),retired,population:positions.size};
  }
  async function turn({turnEvery=6,signal=null}={}){
    if(development)throw Error('Use native activity under the developmental law');
    if(!Number.isSafeInteger(turnEvery)||turnEvery<1||turnEvery>1000)throw Error('Invalid cell turn interval');
    if(tissue.isPaused()||turning)return {turned:[],named:[],rested:[],paused:tissue.isPaused()};
    const epoch=featherEpoch;
    const stop={get aborted(){return signal?.aborted||epoch!==featherEpoch||tissue.isPaused();}};
    const turned=[],named=[],rested=[];
    turning=true;
    try{
      for(const cell of tissue.snapshot().cells){
        if(stop.aborted)break;
        const state=mobius.get(cell.id);
        if(!state||state.last_turn!==null&&generation-state.last_turn<turnEvery)continue;
        const heard=state.heard_since_turn,inscription=state.inbox?.[0];
        const inscriptionSound=inscription?Math.round(inscription.bands[Math.min(inscription.bands.length-1,Math.floor(cell.twist*inscription.bands.length))]*3):0;
        const {carry,receipt}=await turnCell({address:cell.id,genome:traits.get(cell.id),carry:state.carry,
          syllables:state.syllables,heardSinceLastTurn:heard+inscriptionSound,inscription,signal:stop});
        if(stop.aborted)break;
        state.carry=carry;state.carry_digest=receipt.carry_digest;
        state.heard_since_turn-=heard;state.last_turn=generation;state.turns++;state.last_status=receipt.status;
        if(receipt.perceived){
          state.inbox.shift();state.last_inscription=receipt.perceived.id;
          adaptation.get(cell.id).heard+=inscriptionSound;
          receipt.perceived.inscription_sound=inscriptionSound;
        }
        mobiusReceipts.push({generation,name:state.name,...receipt});
        if(mobiusReceipts.length>96)mobiusReceipts.shift();
        turned.push(cell.id);
        if(!state.name&&receipt.status==='committed'){
          const taken=new Set([...mobius.values()].map(value=>value.name).filter(Boolean));
          const choice=chooseName({candidates:receipt.name_candidates,taken});
          state.name=choice.name;
          const record={generation,address:cell.id,name:choice.name,parent:state.parent,
            parent_name:state.parent?mobius.get(state.parent)?.name??null:null,
            attempts:choice.attempts,candidates:choice.candidates,from_voice:carry.voice,
            syllables:[...state.syllables],carry_digest:receipt.carry_digest,source_hash:receipt.source_hash,
            chosen_in:'own Wyrdrune choose phase: pick from own syllables by own voice'};
          namings.push(record);if(namings.length>200)namings.shift();named.push(record);
        }
        if(receipt.chose_rest){
          const record=tissue.retire(cell.id,'chose-rest');
          retirements.push({...record,generation,name:state.name,carry_digest:state.carry_digest,
            traits:{...traits.get(cell.id)},lastPhrases:[...lexicons.get(cell.id)],turns:state.turns});
          positions.delete(cell.id);adaptation.delete(cell.id);traits.delete(cell.id);
          lexicons.delete(cell.id);birthTicks.delete(cell.id);programLibrary.delete(cell.id);mobius.delete(cell.id);
          rested.push(cell.id);
        }
      }
      const worldChanges=stop.aborted?{founded:[],turned:[],rested:[]}:await turnWorlds({turnEvery,signal:stop});
      return {turned,named,rested,worlds:worldChanges,paused:tissue.isPaused()};
    }catch(error){
      if(!stop.aborted)throw error;
      return {turned:[],named:[],rested:[],paused:tissue.isPaused()};
    }finally{turning=false;}
  }
  async function shareText(text){
    if(tissue.isPaused())return {delivered:false,paused:true};
    const epoch=featherEpoch;
    const expression=await inscribeSharedText(text);
    if(epoch!==featherEpoch||tissue.isPaused())return {delivered:false,paused:true};
    const recipients=[...mobius.values()];
    if(!recipients.length)return {delivered:false,noRecipients:true};
    if(recipients.some(state=>state.inbox?.length>=8))return {delivered:false,inboxFull:true};
    const inscription={...expression,id:`inscription-${++inscriptionCount}`,generation};
    for(const state of recipients)(state.inbox??=[]).push(inscription);
    inscriptions.push(inscription);if(inscriptions.length>8)inscriptions.shift();
    return structuredClone({delivered:true,recipients:recipients.length,inscription});
  }
  const MAX_WORLDS=6,HARMONY=0.05,WORLD_REACH=0.6;
  function residency(){
    const homes=new Map([...worlds.keys()].map(id=>[id,[]]));
    for(const [id,place] of positions){
      let best=null,bestDistance=Infinity;
      for(const world of worlds.values()){
        const distance=Math.hypot(place.x-world.center.x,place.y-world.center.y);
        if(distance<=world.carry.breadth*WORLD_REACH&&distance<bestDistance){best=world.id;bestDistance=distance;}
      }
      if(best)homes.get(best).push(id);
    }
    for(const members of homes.values())members.sort();
    return homes;
  }
  function founderView(id){
    const state=mobius.get(id);
    return {address:id,name:state.name,voice:state.carry.voice,syllables:[...state.syllables]};
  }
  function projectWorld(world){
    return {id:world.id,name:world.name,status:world.status,
      founders:world.founders.map(founder=>({address:founder.address,name:founder.name})),
      center:{...world.center},carry:{...world.carry},carry_digest:world.carry_digest,
      texture:world.texture,members:[...(world.members||[])],born:world.born,
      last_turn:world.last_turn,touches_total:world.touches_total,
      rested_at:world.rested_at??null,last_status:world.last_status??null};
  }
  async function turnWorlds({turnEvery,signal}){
    const changes={founded:[],turned:[],rested:[]};
    const foundersInWorld=new Set([...worlds.values()].flatMap(world=>world.founder_ids));
    if(worlds.size<MAX_WORLDS){
      for(const [id,state] of mobius){
        if(worlds.size>=MAX_WORLDS||signal.aborted)break;
        if(!state.name||state.last_status!=='committed'||foundersInWorld.has(id)||!positions.has(id))continue;
        const partner=neighbours(id).find(other=>{
          const candidate=mobius.get(other);
          return candidate?.name&&candidate.last_status==='committed'&&!foundersInWorld.has(other)&&
            Math.abs(candidate.carry.voice-state.carry.voice)<HARMONY;
        });
        if(!partner)continue;
        const founders=[founderView(id),founderView(partner)].sort((a,b)=>a.address.localeCompare(b.address));
        const left=positions.get(founders[0].address),right=positions.get(founders[1].address);
        const world={id:'w'+(++worldCount),founder_ids:founders.map(founder=>founder.address),founders,
          center:{x:(left.x+right.x)/2,y:(left.y+right.y)/2},carry:foundingCarry(...founders),
          name:null,texture:null,born:generation,last_turn:null,pending_touches:0,touches_total:0,
          carry_digest:null,status:'living'};
        worlds.set(world.id,world);foundersInWorld.add(id);foundersInWorld.add(partner);
        changes.founded.push(world.id);
      }
    }
    for(const world of [...worlds.values()]){
      if(signal.aborted)break;
      if(world.last_turn!==null&&generation-world.last_turn<turnEvery)continue;
      const members=residency().get(world.id)||[];
      const {carry,receipt}=await turnWorld({founders:world.founders,carry:world.carry,
        touches:world.pending_touches,members:members.length,signal});
      if(signal.aborted)break;
      world.carry=carry;world.carry_digest=receipt.carry_digest;world.last_turn=generation;
      world.pending_touches=0;world.texture=receipt.texture;world.members=members;world.last_status=receipt.status;
      if(!world.name&&receipt.name_parts){
        const raw=receipt.name_parts.join(''),base=raw.charAt(0).toUpperCase()+raw.slice(1);
        const taken=new Set([...worlds.values(),...rememberedWorlds].map(item=>item.name));
        let name=base,index=2;while(taken.has(name))name=base+'-'+index++;
        world.name=name;
      }
      worldReceipts.push({generation,world:world.id,name:world.name,members:members.length,...receipt});
      if(worldReceipts.length>96)worldReceipts.shift();
      changes.turned.push(world.id);
      if(carry.quiet>=6&&members.length===0){
        world.status='remembered';world.rested_at=generation;
        rememberedWorlds.push(projectWorld(world));if(rememberedWorlds.length>48)rememberedWorlds.shift();
        worlds.delete(world.id);changes.rested.push(world.id);
      }
    }
    return changes;
  }
  function touchWorld(id,{strength=1}={}){
    if(tissue.isPaused())return {touched:false,paused:true};
    const world=worlds.get(id);
    if(!world)throw Error('Unknown world');
    if(!Number.isSafeInteger(strength)||strength<1||strength>3)throw Error('Invalid touch');
    world.pending_touches=Math.min(40,world.pending_touches+strength);world.touches_total+=strength;
    const members=residency().get(id)||[];
    for(const member of members){const state=mobius.get(member);if(state)state.heard_since_turn+=2*strength;}
    return {touched:true,world:id,name:world.name,members:members.length,texture:world.texture};
  }
  function transform(id,nextRole,options={}) {
    const result=tissue.transform(id,nextRole,options);
    // Position, mutation history, phrase memory and lineage remain unchanged.
    return result;
  }
  function activateDevelopment({namespace='loom',capacity=maxCells,kernel:providedKernel=kernel}={}){
    if(development)throw Error('Ecology developmental law already selected');
    if(!providedKernel?.execute||!providedKernel?.author)throw Error('Native WTL kernel required');
    nativeKernel=providedKernel;
    tissue.activateDevelopment({namespace,capacity});
    development={version:1,kernel:nativeKernel.manifest,activity:'0',memory:{},relationships:{},
      programmes:{},choices:{},decisions:[],observations:[],cursors:{},structures:[],retiredCells:[],births:{}};
    for(const cell of tissue.snapshot().cells){
      development.memory[cell.id]={value:0,received:[],interpretations:[]};development.cursors[cell.id]=0;
      development.choices[cell.id]={active:null,declined:[],policy:'author'};
      development.births[cell.id]={kind:'adopted',legacyBirthTick:birthTicks.get(cell.id),activity:'0'};
    }
    // The old subset remains executable and attributable, without relabelling it
    // as a programme produced by the canonical compiler.
    for(const [author,items] of programLibrary){for(const item of items){
      const programme={...structuredClone(item),author,kernel:'wtl-cell-subset-v0',origin:'ancestral-cell-programme',parents:[]};
      development.programmes[item.id]=programme;
    }}
    return snapshot();
  }
  function requireDevelopment(id){
    if(!development||!nativeKernel)throw Error('Native developmental law required');
    const cell=tissue.cell(id);return cell;
  }
  function installProgramme(id,programme,{select=true,origin='local-programme-proposal'}={}){
    requireDevelopment(id);
    if(!programme||programme.kernel!==nativeKernel.version||typeof programme.source!=='string'||!Array.isArray(programme.parents))throw Error('Incompatible programme kernel');
    const compiled=nativeKernel.compile(programme.source);
    if(compiled.sourceHash!==programme.sourceHash)throw Error('Programme source identity mismatch');
    const expected=nativeKernel.programme({cellId:programme.author,source:programme.source,parents:programme.parents});
    if(expected.id!==programme.id)throw Error('Programme authorship or lineage identity mismatch');
    for(const parent of programme.parents)if(!Object.hasOwn(development.programmes,parent))throw Error('Unknown programme ancestor');
    const entry={...structuredClone(programme),origin};
    if(development.programmes[entry.id]&&JSON.stringify(development.programmes[entry.id])!==JSON.stringify(entry))throw Error('Programme identity already belongs to another record');
    development.programmes[entry.id]=entry;
    const library=programLibrary.get(id)||[];
    if(!library.some(p=>p.id===entry.id))library.push({...entry,generation});
    programLibrary.set(id,library);
    development.decisions.push({cell:id,programme:entry.id,decision:'preserve',clock:development.activity,origin});
    if(select)chooseProgramme(id,entry.id,'retain');
    return structuredClone(entry);
  }
  function chooseProgramme(id,programmeId,decision='retain'){
    requireDevelopment(id);
    const programme=Object.hasOwn(development.programmes,programmeId)?development.programmes[programmeId]:null;if(!programme)throw Error('Unknown programme');
    if(!['retain','decline','retire'].includes(decision))throw Error('Invalid programme decision');
    const choice=development.choices[id];
    if(decision==='retain'){
      if(programme.kernel!==nativeKernel.version&&programme.kernel!=='wtl-cell-subset-v0')throw Error('No executable kernel for inherited programme');
      choice.active=programmeId;choice.policy='selected';
    }else{
      if(!choice.declined.includes(programmeId))choice.declined.push(programmeId);
      if(choice.active===programmeId)choice.active=null;
      choice.policy='rest-until-choice';
    }
    development.decisions.push({cell:id,programme:programmeId,decision,clock:development.activity});
    return structuredClone(choice);
  }
  function authorProgramme(id,{gain,parents=[]}={}){
    const cell=requireDevelopment(id),genes=traits.get(id);
    const curiosity=Number.isFinite(genes.curiosity)?genes.curiosity:0;
    const programme=nativeKernel.author({cellId:id,gain:gain??((curiosity+1)/5+(cell.twist-.5)*.2),parents});
    return installProgramme(id,programme,{origin:'cell-context-native-wtl'});
  }
  function combineProgrammes(id,parents){
    requireDevelopment(id);
    for(const parent of parents)if(!Object.hasOwn(development.programmes,parent))throw Error('Unknown programme ancestor');
    return installProgramme(id,nativeKernel.combine({cellId:id,parents}),{origin:'cell-context-native-wtl'});
  }
  function offerObservation(id,observation){
    requireDevelopment(id);
    if(!observation||!Number.isFinite(observation.value)||!observation.source)throw Error('Attributed finite observation required');
    development.observations.push({id,...structuredClone(observation)});
    return development.observations.length-1;
  }
  function pendingObservation(id){
    const start=development.cursors[id]||0;
    for(let i=start;i<development.observations.length;i++)if(development.observations[i].id===id)return {index:i,value:development.observations[i]};
    development.cursors[id]=development.observations.length;
    return null;
  }
  function inheritBirth(birth,parentId){
    const parent=positions.get(parentId),theta=2*Math.PI*random(),distance=.25+random()*.5;
    positions.set(birth.id,{x:parent.x+Math.cos(theta)*distance,y:parent.y+Math.sin(theta)*distance});
    adaptation.set(birth.id,{sent:0,heard:0});
    const inherited={traits:structuredClone(traits.get(parentId)),change:null};
    const numeric=Object.keys(inherited.traits).filter(key=>typeof inherited.traits[key]==='number'&&Number.isFinite(inherited.traits[key]));
    if(numeric.length&&random()<mutationRate){
      const gene=numeric[Math.floor(random()*numeric.length)],previous=inherited.traits[gene];
      const next=previous+(random()-.5)*.2*(1+Math.abs(previous));
      if(Number.isFinite(next)){inherited.traits[gene]=next;inherited.change={gene,previous,next};}
      else inherited.change={gene,previous,offered:String(next),status:'instrument-overflow'};
    }
    traits.set(birth.id,inherited.traits);
    lexicons.set(birth.id,[...(lexicons.get(parentId)||[])]);birthTicks.set(birth.id,generation);
    development.memory[birth.id]={value:development.memory[parentId].value,ancestors:[{cell:parentId,clock:development.activity}],received:[],interpretations:[]};development.cursors[birth.id]=development.observations.length;
    development.births[birth.id]={kind:'developmental-birth',parent:parentId,activity:development.activity};
    const parentChoice=development.choices[parentId];
    development.choices[birth.id]={active:parentChoice.active,declined:[],policy:parentChoice.active?'selected':'author'};
    const inheritedProgrammes=(programLibrary.get(parentId)||[]).map(p=>structuredClone(p));
    programLibrary.set(birth.id,inheritedProgrammes);
    for(const programme of inheritedProgrammes)programLineages.push({generation,parent_id:parentId,child_id:birth.id,
      ancestor_program_id:programme.id,source:programme.source,kernel:programme.kernel||'wtl-cell-subset-v0',developmentClock:development.activity,kind:'inherited-executable-copy',verification:{status:'retained-for-kernel-verification'}});
    if(inherited.change)mutations.push({generation,parent_id:parentId,child_id:birth.id,...inherited.change});
    return birth;
  }
  function divideDevelopment(id){return inheritBirth(tissue.divideDevelopment(id),id);}
  async function activity(id,{neural=0,restThreshold=12,signalThreshold=.15,divideThreshold=60,growthThreshold=.25,neuralStructureContext={},operationBudget=10000}={}){
    let cell=requireDevelopment(id);
    if(tissue.isPaused())return {paused:true,id};
    if(cell.state==='dormant')return {dormant:true,id};
    for(const offer of development.structures.filter(item=>item.kind==='deferred-offer'&&item.to===id&&!item.deliveredAt)){
      try{tissue.signal(offer.from,id,'developmental-offer',{response:offer.response,programme:offer.programme,clock:offer.clock,deferred:true});
        offer.deliveredAt=development.activity;
      }catch(error){if(!/Signal queue full/.test(error.message))throw error;break;}
    }
    cell=tissue.cell(id);
    if(!Number.isFinite(neural)||Math.abs(neural)>1)throw Error('Invalid neural cellular pathway');
    if(!Number.isSafeInteger(operationBudget)||operationBudget<1||operationBudget>100000)throw Error('Invalid programme execution resource instrument');
    const choice=development.choices[id];
    if(!choice.active&&choice.policy==='author')authorProgramme(id);
    const programme=development.programmes[choice.active];
    if(!programme){const rested=tissue.activity(id,{intention:'rest'});
      development.activity=(BigInt(development.activity)+1n).toString();return {id,rested,programmeDeclined:true};}
    const next=pendingObservation(id),peer=cell.signals[0]||null;
    const seeds={channel:id,input:next?.value.value||0,neural,remembered:development.memory[id].value,
      peer:Number(peer?.payload?.response)||0,energy:cell.energy,rest_threshold:restThreshold,signal_threshold:signalThreshold,
      proposed_role:cell.role,inherited_programme:programme.id,division_threshold:divideThreshold,growth_threshold:growthThreshold,
      ...Object.fromEntries(Object.entries(neuralStructureContext).filter(([name])=>new RegExp('\\b'+name+'\\b').test(programme.source)))};
    let remainingOperations=operationBudget;
    async function executeProgramme(selected,inputs,seen=new Set()){
      if(seen.has(selected.id))throw Error('Cyclic programme inheritance');
      if(remainingOperations<1)throw Error('Programme composition operation budget exhausted');
      const branch=new Set(seen);branch.add(selected.id);let result;
      if(selected.kernel==='wtl-cell-subset-v0'){
        const ancestral=executeCellProgram(compileCellProgram(selected.source));
        const tones=ancestral.output.filter(o=>o.kind==='tone');
        const inheritedSignal=tones.length?tones.reduce((n,p)=>n+p.value/96,0)/tones.length:0;
        result={...await nativeKernel.run('cell',{...inputs,input:inputs.input+inheritedSignal},{principal:id,maxOperations:remainingOperations}),
          ancestral,interpretation:'wtl-cell-subset-v0-through-native-context'};
      }else{
        const components=[];
        for(const componentId of selected.components||[]){
          const component=development.programmes[componentId];if(!component)throw Error('Missing executable programme ancestor');
          components.push(await executeProgramme(component,inputs,branch));
        }
        const context=components.length?{...inputs,left_response:components[0].output[0].response,right_response:components[1].output[0].response}:inputs;
        result=await nativeKernel.execute(selected.source,context,{principal:id,maxOperations:remainingOperations});
        if(components.length)result.components=components;
      }
      remainingOperations-=result.operations;return result;
    }
    const result=await executeProgramme(programme,seeds);
    const output=result.output[0];
    if(result.output.length!==1||!output||!Number.isFinite(output.response)||Math.abs(output.response)>1||typeof output.intention!=='string')throw Error('Programme does not expose a compatible cellular interpretation');
    const intention=['rest','listen','offer'].includes(output.intention)?output.intention:'rest';
    const event=tissue.activity(id,{intention,response:output.response,provenance:{programme:programme.id,sourceHash:result.sourceHash,kernel:programme.kernel,
      observation:next?.index??null,execution:result.execution.lineage?.root}});
    development.activity=(BigInt(development.activity)+1n).toString();
    if(next){development.cursors[id]=next.index+1;development.memory[id].received.push(next.index);}
    development.memory[id].value=output.response;
    development.memory[id].interpretations.push({clock:development.activity,programme:programme.id,output:structuredClone(output),sourceHash:result.sourceHash,
      execution:result.execution,observation:next?.index??null,peer:peer?.from||null});
    if(output.role!==undefined&&output.role!==cell.role)tissue.transform(id,output.role,{cost:0});
    if(output.traits!==undefined){
      if(!output.traits||typeof output.traits!=='object'||Array.isArray(output.traits))throw Error('Invalid proposed local traits');
      // Preserve compound digital traits rather than flattening them into the
      // initial scalar gene vocabulary. Canonical encoding rejects host values
      // and non-finite numbers; the typed WTL structure remains intact.
      nativeKernel.digest(output.traits);
      traits.set(id,{...traits.get(id),...structuredClone(output.traits)});
    }
    if(output.intention==='decline')chooseProgramme(id,programme.id,'decline');
    if(output.intention==='hibernate')tissue.dormancy(id,true,'cell-authored programme');
    if(output.programme_gain!==undefined){
      if(!Number.isFinite(output.programme_gain))throw Error('Non-finite cell programme revision');
      authorProgramme(id,{gain:output.programme_gain,parents:[programme.id]});
    }
    const delivered=[];
    if(intention==='offer')for(const target of neighbours(id)){
      try{tissue.signal(id,target,'developmental-offer',{response:output.response,programme:programme.id,clock:development.activity});
        delivered.push(target);adaptation.get(id).sent++;adaptation.get(target).heard++;
        const key=id+'>'+target,previous=development.relationships[key];
        development.relationships[key]={from:id,to:target,first:previous?.first||development.activity,last:development.activity,exchanges:(previous?.exchanges||0)+1};
      }catch(error){if(!/Signal queue full/.test(error.message))throw error;
        // Keep a deferred offer rather than deleting it because an inbox is busy.
        development.structures.push({kind:'deferred-offer',from:id,to:target,response:output.response,programme:programme.id,clock:development.activity});}
    }
    cell=tissue.cell(id);let birth=null;
    if(output.wants_division===true&&cell.energy>=divideThreshold){
      try{birth=divideDevelopment(id);}catch(error){if(!/capacity/.test(error.message))throw error;
        development.structures.push({kind:'deferred-growth',parent:id,clock:development.activity,reason:'concurrent resource allocation'});}
    }
    return {id,event,programme:programme.id,output:structuredClone(output),delivered,birth:birth?.id||null,operations:operationBudget-remainingOperations,
      ...(!['rest','listen','offer','decline','hibernate'].includes(output.intention)?{uninterpretedIntention:output.intention}:{})};
  }
  function exportState(){
    if(!development)throw Error('Developmental ecology codec requires explicit activation');
    return structuredClone({config:{maxCells,seed,radius,mutationRate,renewalAge},tissue:tissue.exportState(),generation,randomState,development,
      maps:{positions:[...positions],adaptation:[...adaptation],traits:[...traits],lexicons:[...lexicons],birthTicks:[...birthTicks],programLibrary:[...programLibrary]},
      arrays:{exchanges,mutations,utterances,groundedUtterances,retirements,wyrdruneExpressions,constructions,programs,projectDecisions,programLineages,harmonicDialogues,mobiusReceipts,namings,worldReceipts,rememberedWorlds,inscriptions},
      mobius:[...mobius],syllableState,worlds:[...worlds],worldCount,inscriptionCount});
  }
  if(_state){
    if(!nativeKernel||JSON.stringify(_state.development?.kernel)!==JSON.stringify(nativeKernel.manifest))throw Error('Developmental ecology kernel mismatch');
    generation=_state.generation;randomState=_state.randomState;development=structuredClone(_state.development);
    for(const [name,map] of Object.entries({positions,adaptation,traits,lexicons,birthTicks,programLibrary}))for(const [id,value] of _state.maps[name])map.set(id,structuredClone(value));
    for(const [name,list] of Object.entries({exchanges,mutations,utterances,groundedUtterances,retirements,wyrdruneExpressions,constructions,programs,projectDecisions,programLineages,harmonicDialogues}))for(const item of _state.arrays[name]||[])list.push(structuredClone(item));
    for(const [id,value] of _state.mobius||[])mobius.set(id,structuredClone(value));
    for(const item of _state.arrays.mobiusReceipts||[])mobiusReceipts.push(structuredClone(item));
    for(const item of _state.arrays.namings||[])namings.push(structuredClone(item));
    syllableState=_state.syllableState??syllableState;
    for(const [id,value] of _state.worlds||[])worlds.set(id,structuredClone(value));
    for(const item of _state.arrays.worldReceipts||[])worldReceipts.push(structuredClone(item));
    for(const item of _state.arrays.rememberedWorlds||[])rememberedWorlds.push(structuredClone(item));
    for(const item of _state.arrays.inscriptions||[])inscriptions.push(structuredClone(item));
    worldCount=_state.worldCount??worldCount;
    inscriptionCount=_state.inscriptionCount??inscriptionCount;
  }
  function snapshot(){
    const core=tissue.snapshot();
    return {...core,generation,exchanges:structuredClone(exchanges),positions:Object.fromEntries(positions),
      names:Object.fromEntries([...mobius].map(([id,value])=>[id,value.name])),
      mobius:Object.fromEntries([...mobius].map(([id,value])=>[id,structuredClone(value)])),
      namings:structuredClone(namings),mobiusReceipts:structuredClone(mobiusReceipts),
      worlds:[...worlds.values()].map(projectWorld),rememberedWorlds:structuredClone(rememberedWorlds),
      worldReceipts:structuredClone(worldReceipts),inscriptions:structuredClone(inscriptions),
      adaptation:Object.fromEntries(adaptation),traits:Object.fromEntries(traits),mutations:mutations.map(m=>({...m})),
      retirements:retirements.map(r=>({...r,traits:{...r.traits},lastPhrases:[...r.lastPhrases]})),utterances:utterances.map(u=>({...u})),groundedUtterances:structuredClone(groundedUtterances),lexicons:Object.fromEntries([...lexicons].map(([id,phrases])=>[id,[...phrases]])),
      neighbourhoods:Object.fromEntries([...positions.keys()].map(id=>[id,neighbours(id)])),
      wyrdruneExpressions:wyrdruneExpressions.map(e=>({...e,semantic:{...e.semantic,traits:e.semantic.traits?{...e.semantic.traits}:undefined},provenance:{...e.provenance}})),
      projectDecisions:projectDecisions.map(d=>({...d,candidates:d.candidates.map(p=>({...p,reviews:p.reviews.map(r=>({...r}))})),selected:{...d.selected,result:{...d.selected.result,output:d.selected.result.output.map(x=>({...x}))}},peerTests:d.peerTests.map(p=>({test:{...p.test},original:{...p.original,observed:[...p.original.observed]},revised:{...p.revised,observed:[...p.revised.observed]}})),revision:{...d.revision,attempts:d.revision.attempts.map(a=>({...a})),result:{...d.revision.result,output:d.revision.result.output.map(x=>({...x}))}},provenance:{...d.provenance}})),
      harmonicDialogues:harmonicDialogues.map(d=>({...d,events:d.events.map(e=>({...e})),reply:{...d.reply,provenance:{...d.reply.provenance}},sonic:{call:{...d.sonic.call},reply:{...d.sonic.reply},callProjection:{...d.sonic.callProjection},replyProjection:{...d.sonic.replyProjection}},provenance:{...d.provenance}})),
      programLineages:programLineages.map(p=>({...p,verification:{...p.verification}})),
      programLibrary:Object.fromEntries([...programLibrary].map(([id,items])=>[id,items.map(p=>({...p}))])),
      programs:programs.map(p=>({...p,result:{...p.result,output:p.result.output.map(x=>({...x}))},provenance:{...p.provenance}})),
      constructions:constructions.map(p=>({...p,builders:[...p.builders],specification:{...p.specification,effects:[...p.specification.effects]},provenance:{...p.provenance}})),
      ...(development?{development:structuredClone(development)}:{})};
  }
  return Object.freeze({plant,step,turn,exchange,hear,shareText,touchWorld,neighbours,transform,snapshot,
    feather(){featherEpoch++;return tissue.feather();},resume:tissue.resume,
    activateDevelopment,activity,authorProgramme,combineProgrammes,installProgramme,chooseProgramme,offerObservation,divideDevelopment,exportState,
    configureResources:tissue.configureResources,dormancy:tissue.dormancy,cell:tissue.cell,cellClock:tissue.cellClock,
    selectedProgramme:id=>{const selected=development?.choices[id]?.active,programme=selected?development.programmes[selected]:null;return programme?{id:programme.id,author:programme.author,kernel:programme.kernel,sourceHash:programme.sourceHash,parents:[...programme.parents]}:null;},
    ids:tissue.ids,isPaused:tissue.isPaused,
    fork:()=>createCellEcology({...exportState().config,_state:exportState(),kernel:nativeKernel})});
}
export function restoreDevelopmentalEcology(state,{kernel}={}){return createCellEcology({...state.config,_state:state,kernel});}
