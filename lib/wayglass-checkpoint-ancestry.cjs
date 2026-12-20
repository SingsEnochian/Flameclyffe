'use strict';
// Extend the existing authenticated checkpoint store without rewriting its format.
function history(store, branchId, {limit=1000}={}) {
  if (!Number.isSafeInteger(limit) || limit<1 || limit>10000) throw new RangeError('Invalid history limit');
  let current=store.latest(branchId);
  const result=[], seen=new Set();
  while(current) {
    const {checkpoint:c,storage_id:id,verified}=current;
    if (!verified || c.branch_id!==branchId || seen.has(id) || !Number.isSafeInteger(c.revision) || c.revision<1)
      throw new Error('Checkpoint ancestry integrity failure');
    if(result.length>=limit) throw new Error('History limit exceeded');
    seen.add(id); result.push(current);
    if(c.revision===1) {
      if(c.previous_storage_id!==null) throw new Error('Invalid ancestry root');
      break;
    }
    if(!c.previous_storage_id) throw new Error('Missing ancestor');
    const parent=store.read(c.previous_storage_id);
    if(parent.storage_id!==c.previous_storage_id || parent.checkpoint.revision!==c.revision-1 ||
       parent.checkpoint.parent_world_id!==c.parent_world_id) throw new Error('Ancestor binding mismatch');
    current=parent;
  }
  return result;
}
function recover(store, {branch_id,target_storage_id,expected_storage_id}={}) {
  if(!expected_storage_id || !target_storage_id) throw new TypeError('Explicit head and target required');
  const chain=history(store,branch_id);
  if(chain[0].storage_id!==expected_storage_id) throw new Error('Head changed');
  const target=chain.find(r=>r.storage_id===target_storage_id);
  if(!target) throw new Error('Target is not an ancestor');
  const c=target.checkpoint;
  const receipt=store.save({branch_id,parent_world_id:c.parent_world_id,snapshot:c.snapshot,expected_storage_id});
  return {receipt,recovered_from:target_storage_id,previous_head:expected_storage_id};
}
module.exports={history,recover};
