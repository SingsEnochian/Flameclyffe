import test from 'node:test';
import assert from 'node:assert/strict';
import {step,start,sense,witness,picture,replay,mountHearthWatch,key} from '../src/surfaces/hearth-watch.js';
import {mountWayglassSurface,registerWayglassSurface} from '../src/surface-registry.js';
test('screen changes perception and exposure',()=>{
 const s=replay(['shutter','wind','tick']);
 assert.deepEqual(s.lamps,[66,24,54,83]);
 assert.deepEqual(sense(s,3),[0,0,27,83]);
 assert.equal(s.keepers[1].goal,null);
 assert.equal(replay(['wind','tick']).keepers[1].goal,1);
 assert(Math.abs(witness(s).agreement-.5)<Number.EPSILON);
});
test('memory survives darkness, a blind start cannot find a target',()=>{
 const blind=replay([0,1,2,3,'tick','tick']);
 assert.equal(witness(blind).agreement,null);
 assert.equal(blind.keepers[0].goal,null);
 const seen=replay(['tick',0,1,2,3]);
 const restored=step(seen,'tick');
 assert.equal(restored.lamps[1],100);
 assert.equal(seen.lamps[1],0);
 assert.equal(restored.keepers[0].tended,1);
 assert.notEqual(picture(seen),picture(restored));
});
test('deterministic replay, bounds and invalid commands',()=>{
 let log=[],s=start();
 for(let i=0;i<2000;i++){
   const a=i%37===0?'shutter':i%51===0?'wind':i%73===0?i%4:'tick';
   log.push(a);s=step(s,a);
   assert(s.lamps.every(x=>x>=0&&x<=100));
   assert(s.keepers.every(k=>k.x>=0&&k.x<=3));
 }
 assert.deepEqual(s,replay(JSON.parse(JSON.stringify(log))));
 assert.throws(()=>step(s,'erase'));
});
test('registry mount, Feather, undo, return and re-entry with mock browser',async()=>{
 const elements={},buttons=[{},{},{},{}],db={},events=new EventTarget();
 const shadow={getElementById:id=>elements[id]??={},querySelectorAll:()=>buttons};
 const host={attachShadow:()=>shadow,remove(){}};
 const root={replaceChildren(){}};
 for(const id of ['wind','shutter'])shadow.getElementById(id).setAttribute=()=>{};
 buttons.forEach(b=>b.setAttribute=()=>{});
 globalThis.document=Object.assign(new EventTarget(),{createElement:()=>host});
 globalThis.addEventListener=events.addEventListener.bind(events);
 globalThis.removeEventListener=events.removeEventListener.bind(events);
 globalThis.localStorage={getItem:k=>db[k],setItem:(k,v)=>db[k]=v};
 const gate='wayglass:hearth-watch';
 registerWayglassSurface({surface_id:gate,mount:mountHearthWatch});
 registerWayglassSurface({surface_id:'wayglass:commons',mount:()=>{}});
 globalThis.__wayglassOS={mount:id=>mountWayglassSurface(id,root)};
 await mountWayglassSurface(gate,root);
 elements.go.onclick();events.dispatchEvent(new Event('wayglass:feather-request'));
 assert.match(elements.clock.textContent,/Paused/);
 elements.tick.onclick();buttons[1].onclick();elements.back.onclick();
 assert.equal(db[key],'["tick"]');
 elements.return.onclick();await Promise.resolve();
 await mountWayglassSurface(gate,root);
 assert.equal(elements.clock.textContent,'Tick 1 · Paused');
 await mountWayglassSurface('wayglass:commons',root);
 db[key]='broken';await mountWayglassSurface(gate,root);elements.tick.onclick();
 assert.equal(db[key],'broken');
 await mountWayglassSurface('wayglass:commons',root);
});
import {trial} from '../src/surfaces/hearth-watch.js';
test('zero-wind matched replay preserves original and isolates preferences',()=>{
 const log=Array(300).fill('tick');
 const base=trial(log,false),variant=trial(log,true);
 assert.deepEqual(base.state,replay(log));
 assert.deepEqual([base.moves,base.shared,base.alongside],[76,76,75]);
 assert.deepEqual([variant.moves,variant.shared,variant.alongside],[14,12,1]);
});
test('wind at tick 26 produces a shared step only under different traits',()=>{
 const actions=['wind',...Array(26).fill('tick')];
 assert.equal(trial(actions,true).together,true);
 assert.equal(trial(actions,false).together,false);
 assert.equal(trial(['shutter',...actions],true).shared,0);
});
