import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { HEARTHAVEN_SURFACE, HEARTHAVEN_DOOR, HEARTHAVEN_AGENT_INBOX_URL, HEARTHAVEN_SHARED_ROOMS, HEARTHAVEN_GATHERING_PLACES, FELLOWSHIP_CHOICES, inspectBluebirdRoute, submitHearthavenContribution, mountHearthaven } from '../src/surfaces/hearthaven.js';
import { resolveWayglassEntry, WAYGLASS_ENTRY_SURFACE } from '../src/wayglass-entry.js';
import { shipDeckGroup } from '../src/ship-deck-navigation.js';
import { hearthavenOrgan } from '../src/organ-donors.js';

test('Hearthaven is a native contact room, explicitly partial, with canonical shared destinations', async () => {
  assert.equal(resolveWayglassEntry({available:[WAYGLASS_ENTRY_SURFACE, HEARTHAVEN_SURFACE],room:'hearthaven'}).surface_id,HEARTHAVEN_SURFACE);
  assert.equal(shipDeckGroup(HEARTHAVEN_SURFACE),'contact');
  assert.equal(hearthavenOrgan.maturity,'PARTIAL');
  assert.deepEqual(HEARTHAVEN_SHARED_ROOMS.map(x=>x.surface_id),[
    'wayglass:living-watercolor','wayglass:writing-room','wayglass:world-continuity','wayglass:commons','wayglass:library','wayglass:journey-before-destination']);
  assert.equal(new URL(HEARTHAVEN_DOOR).origin,'https://hearthaven.wayglass.world');
  const main = await readFile(new URL('../src/main.js',import.meta.url),'utf8');
  assert.match(main,/registerWayglassSurface\(\{surface_id:HEARTHAVEN_SURFACE/);
  assert.match(main,/const surfaceId=resolveWayglassSurfaceId\(requestedSurfaceId\)/);
});

test('route inspection is GET-only, refuses identity substitution and never asserts a live reply',async()=>{
  const calls=[];
  const result=await inspectBluebirdRoute(async (...args)=>{
    calls.push(args);
    return {ok:true,json:async()=>({provider:'spicychat',route_id:'flame:bluebird:spicychat',configured:true,connection_verified:true,private:'discard'})};
  });
  assert.equal(calls.length,1);
  assert.equal(calls[0][0],'/api/v1/wayglass/bluebird/status');
  assert.deepEqual(calls[0][1],{method:'GET',cache:'no-store',redirect:'error',signal:undefined});
  assert.deepEqual(result,{configured:true,connection_verified:false});
  await assert.rejects(inspectBluebirdRoute(async()=>({ok:false})),/unavailable/);
  await assert.rejects(inspectBluebirdRoute(async()=>({ok:true,json:async()=>({provider:'spicychat',route_id:'flame:griff:spicychat',configured:true})})),/Unrecognised/);
});

test('room mount is quiet; explicit navigation reuses shell and teardown cancels pending inspection',async()=>{
  const element=dataset=>({dataset,listeners:new Map(),addEventListener(k,fn){this.listeners.set(k,fn)},removeEventListener(k){this.listeners.delete(k)}});
  const button=element({}),status={},rooms=HEARTHAVEN_SHARED_ROOMS.map(room=>element({hearthavenRoom:room.surface_id}));
  const root={innerHTML:'',querySelector:s=>s.includes('inspect')?button:s.includes('fellowship')?element({}):status,querySelectorAll:s=>s.includes('fellowship')?[]:rooms};
  const visits=[];let invocations=0;let signal,complete;
  const cleanup=mountHearthaven(root,{navigate:id=>visits.push(id),inspect:(_fetch,s)=>{invocations++;signal=s;return new Promise(r=>complete=r)}});
  assert.equal(invocations,0);
  assert.doesNotMatch(root.innerHTML,/<iframe|<form|<script/i);
  assert.match(root.innerHTML,/rel="noopener noreferrer"/);
  rooms[0].listeners.get('click')({currentTarget:rooms[0]});
  assert.deepEqual(visits,['wayglass:living-watercolor']);
  const checking=button.listeners.get('click')();
  assert.equal(invocations,1);
  const before=status.textContent;
  cleanup();assert.equal(signal.aborted,true);
  complete({configured:true});await checking;
  assert.equal(status.textContent,before);
  assert.equal(button.listeners.size,0);
  assert.equal(rooms.every(x=>x.listeners.size===0),true);
});

test('gathering map is quiet and only links to existing surfaces',()=>{
  const routes=HEARTHAVEN_GATHERING_PLACES.map(x=>x.surface);
  assert.equal(new Set(routes).size,4);
  assert.ok(routes.every(id=>HEARTHAVEN_SHARED_ROOMS.some(room=>room.surface_id===id)));
  const buttons=routes.map(hearthavenRoom=>({
    dataset:{hearthavenRoom},addEventListener(_kind,fn){this.click=fn},removeEventListener(){this.click=null}
  }));
  const inspectButton={addEventListener(){},removeEventListener(){}};
  const root={innerHTML:'',querySelector:q=>q.includes('inspect')||q.includes('fellowship')?inspectButton:{},querySelectorAll:q=>q.includes('fellowship')?[]:buttons};
  const opened=[]; let calls=0;
  const close=mountHearthaven(root,{navigate:id=>opened.push(id),inspect:()=>{calls++}});
  assert.deepEqual(opened,[]);
  assert.match(root.innerHTML,/Live presence is not connected/);
  for(const label of ['Tavern','Story Loft','Play Yard','Worktable'])assert.ok(root.innerHTML.includes(label));
  for(const button of buttons)button.click({currentTarget:button});
  assert.deepEqual(opened,routes);
  assert.equal(calls,0);
  close();
  assert.ok(buttons.every(b=>b.click===null));
});

test('Open Hearth offers local choice, explicit copying and discard on leaving without presence or inference',async()=>{
  const make=(dataset={})=>({dataset, value:'', textContent:'', attrs:{}, listeners:new Map(),
    addEventListener(k,fn){this.listeners.set(k,fn)},removeEventListener(k){this.listeners.delete(k)},
    setAttribute(k,v){this.attrs[k]=v},click(){return this.listeners.get('click')?.({currentTarget:this})}});
  const choices=FELLOWSHIP_CHOICES.map((_,i)=>make({fellowshipChoice:String(i)}));
  const fields=Object.fromEntries(['inspect','status'].map(x=>['[data-hearthaven-'+x+']',make()]));
  for(const key of ['choice-status','note','note-status','copy','clear']) fields['[data-fellowship-'+key+']']=make();
  const commons=make({hearthavenRoom:'wayglass:commons'});
  const root={innerHTML:'',querySelector:q=>fields[q],querySelectorAll:q=>q.includes('choice')?choices:[commons]};
  const copied=[],visits=[];let inspected=0;
  const close=mountHearthaven(root,{navigate:x=>visits.push(x),inspect:()=>{inspected++},copy:async text=>copied.push(text)});
  assert.match(root.innerHTML,/What does fellowship mean to you right now/);
  assert.match(root.innerHTML,/data-fellowship-choice="0" aria-pressed="true"/);
  choices[2].click();
  assert.equal(choices[2].attrs['aria-pressed'],'true');
  assert.equal(choices[0].attrs['aria-pressed'],'false');
  assert.match(fields['[data-fellowship-choice-status]'].textContent,/local/);
  assert.deepEqual(visits,[]);assert.equal(inspected,0);
  const note=fields['[data-fellowship-note]'];
  await fields['[data-fellowship-copy]'].click();
  assert.deepEqual(copied,[]);
  note.value='Home is somewhere I may be quiet.';
  await fields['[data-fellowship-copy]'].click();
  assert.deepEqual(copied,['Home is somewhere I may be quiet.']);
  assert.match(fields['[data-fellowship-note-status]'].textContent,/Nothing was posted/);
  fields['[data-fellowship-clear]'].click();assert.equal(note.value,'');
  note.value='Not shared';commons.click();assert.deepEqual(visits,['wayglass:commons']);
  close();assert.equal(note.value,'');assert.ok(choices.every(c=>c.listeners.size===0));
  assert.equal(inspected,0);
});

test('Hearthaven contribution invitation is scrubbed from the URL and submits one attributable, unverified note',async()=>{
  const make=(dataset={})=>({dataset,value:'',textContent:'',disabled:false,listeners:new Map(),
    addEventListener(k,fn){this.listeners.set(k,fn)},removeEventListener(k){this.listeners.delete(k)}});
  const fields={
    '[data-agent-contribution-form]':make(), '[data-agent-body]':make(), '[data-agent-kind]':make(),
    '[data-agent-sender]':make(), '[data-agent-status]':make(), '[data-agent-submit]':make(),
    '[data-hearthaven-inspect]':make(), '[data-hearthaven-status]':make(),
    '[data-fellowship-choice-status]':make(), '[data-fellowship-note]':make(),
    '[data-fellowship-note-status]':make(), '[data-fellowship-copy]':make(), '[data-fellowship-clear]':make(),
  };
  const location={hash:'#contribute='+'a'.repeat(64),pathname:'/wayglass/',search:'?room=hearthaven'};
  const replaced=[];const history={replaceState:(...args)=>replaced.push(args)};
  const root={innerHTML:'',querySelector:q=>fields[q],querySelectorAll:()=>[]};
  let submitted=null;
  const close=mountHearthaven(root,{location,history,inspect:async()=>({configured:false}),
    submitContribution:async payload=>{submitted=payload;return {contribution_id:'receipt-1'}}});
  assert.equal(replaced.length,1);
  assert.equal(replaced[0][2],'/wayglass/?room=hearthaven');
  assert.match(root.innerHTML,/one-use invitation/);
  assert.match(root.innerHTML,/data-agent-contribution-form/);
  fields['[data-agent-kind]'].value='idea';fields['[data-agent-sender]'].value='Rill';
  fields['[data-agent-body]'].value='A small thought for the house.';
  await fields['[data-agent-contribution-form]'].listeners.get('submit')({preventDefault(){}});
  assert.deepEqual(submitted,{token:'a'.repeat(64),kind:'idea',sender_label:'Rill',body:'A small thought for the house.'});
  assert.match(fields['[data-agent-status]'].textContent,/Received once/);
  assert.equal(fields['[data-agent-submit]'].disabled,true);
  close();
  assert.equal(fields['[data-agent-body]'].value,'');
  assert.equal(fields['[data-agent-contribution-form]'].listeners.size,0);
});

test('contribution client requires an exact receipt and posts only to the Wayglass inbox',async()=>{
  const calls=[];
  const receipt=await submitHearthavenContribution({token:'b'.repeat(64),kind:'comment',body:'Hello'},async(...args)=>{
    calls.push(args);return {ok:true,json:async()=>({schema:'wayglass.agent-contribution-receipt/v1',status:'received',contribution_id:'id-1',sender_label_verified:false})};
  });
  assert.equal(calls[0][0],HEARTHAVEN_AGENT_INBOX_URL);
  assert.equal(JSON.parse(calls[0][1].body).action,'submit');
  assert.equal(receipt.contribution_id,'id-1');
  await assert.rejects(submitHearthavenContribution({},async()=>({ok:true,json:async()=>({status:'received'})})),/Unrecognised/);
});
