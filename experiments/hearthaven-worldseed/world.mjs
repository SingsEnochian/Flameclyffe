import {readFileSync,writeFileSync,renameSync} from 'node:fs';
export function openWorld(path, now=Date.now) {
 let s; try {s=JSON.parse(readFileSync(path,'utf8'))} catch(e){if(e.code!=='ENOENT')throw e;s={revision:0,epoch:now(),objects:{chair:[0,0,0]},events:[]}}
 const snapshot=()=>({...structuredClone(s),elapsed:Math.max(0,now()-s.epoch)});
 function move(actor,position,revision){
 if(typeof actor!=='string'||!actor||!Array.isArray(position)||position.length!==3||!position.every(x=>Number.isFinite(x)&&Math.abs(x)<=100)||revision!==s.revision)throw Error('Invalid or stale action');
 const next=structuredClone(s);next.revision++;next.objects.chair=position.slice();next.events.push({actor,position:position.slice(),revision:next.revision,time:now()});
 writeFileSync(path+'.tmp',JSON.stringify(next));renameSync(path+'.tmp',path);s=next;return snapshot();
 }
 return {snapshot,move};
}
