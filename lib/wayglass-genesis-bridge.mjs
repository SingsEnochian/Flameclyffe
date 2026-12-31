import genesis from './wayglass-genesis-engine.cjs';
// A bounded research projection of a verified native Loom checkpoint.
// Never replaces the owner ecology or grants it new host capabilities.
export async function runGenesisExperiment(runtime,{id='genesis-trial',steps=8}={}){
 if(!Number.isSafeInteger(steps)||steps<1||steps>1000)throw Error('Invalid experiment batch');
 const ancestor=await runtime.checkpoint();
 if(ancestor.schema!=='wayglass.loom-development-checkpoint/v1'||typeof ancestor.stateDigest!=='string')throw Error('Native checkpoint required');
 let world=genesis.createWorld({id,wonder:['How does a world sustain continuity through renewal?'],parent:{id:'wayglass:eightfold-loom',receipt:ancestor.integrity}});
 for(let i=0;i<steps;i++)world=genesis.evolve(world,{op:'step'});
 const child=genesis.fork(world,id+'-child');
 world=genesis.evolve(world,{op:'renew'});
 const packet=genesis.checkpoint(world);
 const returned=genesis.restore(packet,{id:world.id,head:packet.head});
 return {schema:'wayglass.genesis-experiment/v1',ancestor:ancestor.stateDigest,ancestorReceipt:ancestor.integrity,world:returned,child,hardwareSubmitted:false,ownerStateReplaced:false};
}
