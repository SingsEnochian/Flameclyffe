import {checkHouseSteward} from './house-steward-session.js';
export const LOOM_READING='wayglass:loom-reading';
export async function readLoom({fetchImpl=globalThis.fetch,signal}={}){
 const response=await fetchImpl('/api/v1/wayglass/loom/status',{credentials:'same-origin',cache:'no-store',signal});
 const packet=await response.json();if(!response.ok)throw Error(packet.error||'Loom reading unavailable');
 if(response.status===202&&packet.status==='recovering')throw Error('Native Return is restoring the developmental history. The other rooms remain available.');
 if(packet.schema!=='wayglass.loom-host/v1'||packet.state?.schema!=='wayglass.eightfold-loom/v3')throw Error('Verified host Loom reading required');
 return packet.state;
}
export async function commandLoom(command,{fetchImpl=globalThis.fetch,signal}={}){
 const response=await fetchImpl('/api/v1/wayglass/loom/command',{method:'POST',headers:{'Content-Type':'application/json'},
  credentials:'same-origin',cache:'no-store',signal,body:JSON.stringify(command)});
 const packet=await response.json();if(!response.ok)throw Error(packet.error||'Loom command refused');
 if(packet.schema!=='wayglass.loom-command/v1'||!packet.receipt?.stateDigest)throw Error('Durable Loom Return receipt required');return packet;
}
export function installLoomFeather({scope=globalThis,fetchImpl=globalThis.fetch}={}){
 const listener=async event=>{
  if(event.detail?.stopped!==true)return;
  let receipt=null,error=null;
  try{
   if(!await checkHouseSteward(fetchImpl))throw Error('House sign-in required to confirm the host Loom hold');
   receipt=(await commandLoom({kind:'hold'},{fetchImpl,signal:AbortSignal.timeout(30000)})).receipt;
  }catch(failure){error=failure.message;}
  scope.dispatchEvent?.(new scope.CustomEvent('wayglass:loom-feather',{detail:{confirmed:!!receipt,receipt,error}}));
 };
 scope.addEventListener?.('wayglass:feather',listener);return ()=>scope.removeEventListener?.('wayglass:feather',listener);
}
