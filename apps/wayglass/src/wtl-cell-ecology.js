// Spatial ecology for WTL cells. Positions are local to this experimental tissue.
// No global clocks, network, model calls, or visual side effects.
import {createCellTissue} from './wtl-cell-tissue.js';
import {authorCellProgram,compileCellProgram,executeCellProgram,reviseCellProgram} from './wtl-cell-program.js';
import {authorPeerTest,runPeerTest} from './wtl-cell-peer-tests.js';
import {listenAndReply,composeDialogue} from './wtl-cell-harmony.js';
import {sonicPitch,replyByRatio,projectAudible} from './wtl-cell-sonic-space.js';

export function createCellEcology({maxCells=24,seed=7,radius=2.5,mutationRate=0.2,renewalAge=100}={}) {
  if(!Number.isSafeInteger(seed)||seed<0||seed>2147483647) throw Error('Invalid seed');
  if(!Number.isFinite(radius)||radius<=0||radius>100) throw Error('Invalid radius');
  if(!Number.isFinite(mutationRate)||mutationRate<0||mutationRate>1) throw Error('Invalid mutation rate');
  if(!Number.isSafeInteger(renewalAge)||renewalAge<3||renewalAge>10000) throw Error('Invalid renewal age');
  const tissue=createCellTissue({maxCells});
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
  const positions=new Map(),adaptation=new Map(),traits=new Map(),mutations=[],utterances=[],lexicons=new Map(),birthTicks=new Map(),retirements=[],wyrdruneExpressions=[],constructions=[],programs=[],projectDecisions=[],programLineages=[],programLibrary=new Map(),harmonicDialogues=[];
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
  let generation=0,randomState=seed;
  const random=()=>{randomState=(Math.imul(1664525,randomState)+1013904223)>>>0;return randomState/4294967296;};
  function plant(id,role='explorer',x=0,y=0) {
    if(!Number.isFinite(x)||!Number.isFinite(y)) throw Error('Invalid coordinates');
    tissue.spawn({id,role,twist:random()});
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
  function step() {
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
        tissue.signal(cell.id,target,dialect,{generation,twist:cell.twist,sass});
        stats.sent++;
        adaptation.get(target).heard++;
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
  function transform(id,nextRole,options={}) {
    const result=tissue.transform(id,nextRole,options);
    // Position, mutation history, phrase memory and lineage remain unchanged.
    return result;
  }
  function snapshot(){
    const core=tissue.snapshot();
    return {...core,generation,exchanges:structuredClone(exchanges),positions:Object.fromEntries(positions),
      adaptation:Object.fromEntries(adaptation),traits:Object.fromEntries(traits),mutations:mutations.map(m=>({...m})),
      retirements:retirements.map(r=>({...r,traits:{...r.traits},lastPhrases:[...r.lastPhrases]})),utterances:utterances.map(u=>({...u})),lexicons:Object.fromEntries([...lexicons].map(([id,phrases])=>[id,[...phrases]])),
      neighbourhoods:Object.fromEntries([...positions.keys()].map(id=>[id,neighbours(id)])),
      wyrdruneExpressions:wyrdruneExpressions.map(e=>({...e,semantic:{...e.semantic,traits:e.semantic.traits?{...e.semantic.traits}:undefined},provenance:{...e.provenance}})),
      projectDecisions:projectDecisions.map(d=>({...d,candidates:d.candidates.map(p=>({...p,reviews:p.reviews.map(r=>({...r}))})),selected:{...d.selected,result:{...d.selected.result,output:d.selected.result.output.map(x=>({...x}))}},peerTests:d.peerTests.map(p=>({test:{...p.test},original:{...p.original,observed:[...p.original.observed]},revised:{...p.revised,observed:[...p.revised.observed]}})),revision:{...d.revision,attempts:d.revision.attempts.map(a=>({...a})),result:{...d.revision.result,output:d.revision.result.output.map(x=>({...x}))}},provenance:{...d.provenance}})),
      harmonicDialogues:harmonicDialogues.map(d=>({...d,events:d.events.map(e=>({...e})),reply:{...d.reply,provenance:{...d.reply.provenance}},sonic:{call:{...d.sonic.call},reply:{...d.sonic.reply},callProjection:{...d.sonic.callProjection},replyProjection:{...d.sonic.replyProjection}},provenance:{...d.provenance}})),
      programLineages:programLineages.map(p=>({...p,verification:{...p.verification}})),
      programLibrary:Object.fromEntries([...programLibrary].map(([id,items])=>[id,items.map(p=>({...p}))])),
      programs:programs.map(p=>({...p,result:{...p.result,output:p.result.output.map(x=>({...x}))},provenance:{...p.provenance}})),
      constructions:constructions.map(p=>({...p,builders:[...p.builders],specification:{...p.specification,effects:[...p.specification.effects]},provenance:{...p.provenance}}))};
  }
  return Object.freeze({plant,step,exchange,neighbours,transform,snapshot,feather:tissue.feather,resume:tissue.resume});
}
