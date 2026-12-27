// CHRONOS exact simulation adapter; no hardware or network effects.
export function phaseSweep(spec){
 if(!spec||spec.kind!=="chronos.phase-sweep/v1"||!Array.isArray(spec.angles)||spec.angles.length<1||spec.angles.length>64||spec.qubits!==2||spec.cut!==false)throw new TypeError("Invalid or fragmented experiment");
 const angles=spec.angles.map(a=>{if(typeof a!=="number"||!Number.isFinite(a)||a<0||a>Math.PI/2)throw new RangeError("Angle outside v1 range");return a;});
 const points=angles.map(angle=>{
  const state=Array.from({length:4},(_,i)=>{const z=(i&1)===((i>>1)&1)?1:-1;return [Math.cos(angle/2)/2,-z*Math.sin(angle/2)/2]});
  function expectation(p0,p1){
   let re=0,im=0;
   for(let i=0;i<4;i++){
    let j=i,pr=1,pi=0;
    for(const [q,p] of [[0,p0],[1,p1]]){
     const b=(i>>q)&1;
     if(p==="X"||p==="Y")j^=1<<q;
     if(p==="Z"&&b){pr=-pr;pi=-pi}
     if(p==="Y"){const sign=b?-1:1;[pr,pi]=[-sign*pi,sign*pr]}
    }
    const [ar,ai]=state[i],[br,bi]=state[j],cr=pr*ar-pi*ai,ci=pr*ai+pi*ar;
    re+=br*cr+bi*ci;im+=br*ci-bi*cr;
   }
   if(Math.abs(im)>1e-12)throw new Error("Non-real observable");
   return re;
  }
  return {angle,observables:{XX:expectation("X","X"),YZ:expectation("Y","Z"),ZY:expectation("Z","Y")},norm:state.reduce((s,[a,b])=>s+a*a+b*b,0)};
 });
 return {kind:"deep.quantum-observation/v1",domain:"physical-quantum-model",evidence:"exact-simulation",hardware:false,shots:null,uncertainty:null,protectedRegisters:[[0,1]],cut:false,points};
}
