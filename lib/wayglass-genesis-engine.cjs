'use strict';
const {createHash}=require('node:crypto');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const hash=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
const copy=v=>JSON.parse(JSON.stringify(v));
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v)}return v};
const requireThat=(ok,msg)=>{if(!ok)throw Error(msg)};
const FACULTIES=Object.freeze(['genesis','logos','morphogenesis','nomogenesis','autopoiesis','epistemogenesis','anamnesis','palingenesis','withness']);
const validLaw=l=>l&&Number.isSafeInteger(l.delta)&&Math.abs(l.delta)<=100&&Number.isSafeInteger(l.capacity)&&l.capacity>=1&&l.capacity<=1000000;
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id);
function createWorld({id,seed=0,law={delta:1,capacity:100},identity=[],wonder=[],parent=null}={}){
 requireThat(validId(id),'invalid world id');requireThat(validLaw(law),'invalid law');
 requireThat(Number.isSafeInteger(seed)&&seed>=0&&seed<=law.capacity,'invalid seed');
 requireThat(Array.isArray(identity)&&identity.every(validId)&&new Set(identity).size===identity.length,'invalid identity');
 requireThat(Array.isArray(wonder)&&wonder.every(x=>typeof x==='string'),'invalid wonder');
 return seal({schema:'wayglass.genesis/v0.1',id,parent,epoch:0,tick:0,value:seed,law:copy(law),lawVersion:0,identity:copy(identity),wonder:copy(wonder),receipts:[]},'genesis',null,{seed});
}
function seal(state,op,prior,detail){
 const {receipts,...body}=state;
 const receipt={seq:receipts.length,op,prior,detail:copy(detail),stateHash:hash(body),previous:receipts.at(-1)?.digest??null};
 receipt.digest=hash(receipt);
 return freeze({...body,receipts:[...receipts,receipt]});
}
function verify(world){
 try{
 const {receipts,...body}=world;
 if(body.schema!=='wayglass.genesis/v0.1'||!receipts.length)return false;
 let prev=null;
 for(let i=0;i<receipts.length;i++){const {digest,...r}=receipts[i];if(r.seq!==i||r.previous!==prev||hash(r)!==digest||r.prior!==(i?receipts[i-1].stateHash:null))return false;prev=digest}
 return receipts.at(-1).stateHash===hash(body);
 }catch{return false}
}
function evolve(world,command,{authorizeLaw=()=>false}={}){
 requireThat(verify(world),'invalid continuity');
 requireThat(command&&typeof command.op==='string','invalid command');
 const s=copy(world),prior=world.receipts.at(-1).stateHash;
 const detail={};
 switch(command.op){
 case 'step':s.tick++;s.value=Math.max(0,Math.min(s.law.capacity,s.value+s.law.delta));break;
 case 'adoptLaw':requireThat(validLaw(command.law),'invalid law');requireThat(command.expectedVersion===s.lawVersion,'stale law proposal');requireThat(authorizeLaw(freeze(copy(command)),world)===true,'law adoption not authorized');requireThat(s.value<=command.law.capacity,'law violates current state');s.law=copy(command.law);s.lawVersion++;break;
 case 'observe':requireThat(typeof command.question==='string'&&command.question.length>0,'question required');s.wonder.push(command.question);break;
 case 'renew':s.epoch++;s.tick=0;break;
 default:throw Error('unknown operation');
 }
 detail.command=copy(command);
 return seal(s,command.op,prior,detail);
}
function fork(world,id){
 requireThat(verify(world),'invalid continuity');requireThat(id!==world.id,'child must differ');
 return createWorld({id,seed:world.value,law:world.law,identity:world.identity,wonder:world.wonder,parent:{id:world.id,receipt:world.receipts.at(-1).digest}});
}
function checkpoint(world){requireThat(verify(world),'invalid continuity');return freeze({id:world.id,head:world.receipts.at(-1).digest,world:copy(world)})}
function restore(packet,expected){requireThat(expected&&packet.id===expected.id&&packet.head===expected.head,'checkpoint anchor mismatch');requireThat(verify(packet.world)&&packet.world.id===packet.id&&packet.world.receipts.at(-1).digest===packet.head,'corrupt checkpoint');return freeze(copy(packet.world))}
module.exports={FACULTIES,createWorld,evolve,fork,verify,checkpoint,restore};
