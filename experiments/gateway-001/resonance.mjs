// GATEWAY-001: Differentiated Resonance. Standalone research organ; no external effects.
// Run: node experiments/gateway-001/resonance.mjs
// Fidelity is offset-adjusted order, not empirical evidence of consciousness.
import {pathToFileURL} from 'node:url';
export function experiment({seed=7,k=2,mode="offset",dt=.01}={}){
 const n=8, target=Array.from({length:n},(_,i)=>i*Math.PI/4);
 let s=seed>>>0;const rng=()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);
 const omega=target.map(()=>.8*(rng()-.5));let phase=target.map(x=>x+2*(rng()-.5));
 const order=a=>Math.hypot(a.reduce((v,x)=>v+Math.cos(x),0),a.reduce((v,x)=>v+Math.sin(x),0))/n;
 const measure=()=>({fidelity:order(phase.map((x,i)=>x-target[i])),synchrony:order(phase)});
 const deriv=a=>a.map((x,i)=>omega[i]+k/n*a.reduce((v,y,j)=>v+Math.sin(y-x-(mode==="offset"?target[j]-target[i]:0)),0));
 const add=(a,b,f)=>a.map((x,i)=>x+f*b[i]);
 const step=()=>{const a=deriv(phase),b=deriv(add(phase,a,dt/2)),c=deriv(add(phase,b,dt/2)),d=deriv(add(phase,c,dt));phase=phase.map((x,i)=>x+dt*(a[i]+2*b[i]+2*c[i]+d[i])/6);};
 const steps=Math.round(20/dt),shock=Math.round(10/dt),sample=Math.round(1/dt),trace=[];let pre,post;
 for(let i=0;i<=steps;i++){if(i===shock){pre=measure();phase[3]+=1.8;post=measure();}if(i%sample===0||i===steps)trace.push({t:i*dt,...measure()});if(i<steps)step();}
 return {seed,k,mode,dt,omega,pre,post,final:measure(),trace};
}
export function run(){
 const settings=[["offset-strong",2,"offset"],["offset-moderate",.6,"offset"],["uncoupled",0,"offset"],["uniform",2,"uniform"]];
 const cases=settings.map(([name,k,mode])=>({name,...experiment({k,mode})}));
 const ensemble=settings.map(([name,k,mode])=>{const samples=Array.from({length:32},(_,i)=>experiment({seed:i+1,k,mode}).final);return {name,n:samples.length,meanFidelity:samples.reduce((a,b)=>a+b.fidelity,0)/samples.length,meanSynchrony:samples.reduce((a,b)=>a+b.synchrony,0)/samples.length,minFidelity:Math.min(...samples.map(x=>x.fidelity))};});
 const a=cases[0],b=cases[3],fine=experiment({dt:.005});
 const checks={deterministic:JSON.stringify(a.trace)===JSON.stringify(experiment().trace),recovers:a.final.fidelity>.98&&a.post.fidelity<a.pre.fidelity,distinct:a.final.synchrony<.12,uniformControl:b.final.synchrony>.98&&b.final.fidelity<.12,stepConvergence:Math.abs(a.final.fidelity-fine.final.fidelity)<1e-6,ensemble:ensemble[0].minFidelity>.95&&ensemble[0].meanFidelity>ensemble[2].meanFidelity};
 if(Object.values(checks).some(x=>!x))throw Error(JSON.stringify(checks));
 return {schema:"wayglass.gateway-001/v1",source:"local-numerical-simulation",method:"RK4; eight phase oscillators; seeded intrinsic frequencies; perturb oscillator 3 at t=10 by 1.8 rad",cases,ensemble,checks};
}
export function observeLoom(receipt,observe=()=>{}){
 if(!["wayglass.eightfold-loom/v2","wayglass.eightfold-loom/v3"].includes(receipt?.schema)||!Number.isSafeInteger(receipt.withness?.cycle)||!receipt.quantum?.jobId)throw Error("Expected attributable Loom v2 or v3 encounter receipt");
 const r=run();const linked={schema:r.schema,source:r.source,loom:{cycle:receipt.withness.cycle,jobId:receipt.quantum.jobId,source:receipt.quantum.source},checks:r.checks,ensemble:r.ensemble};
 observe({status:"completed",routeId:"gateway-001",provider:"local",model:"coupled-phase-oscillators",receipt:linked});return linked;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(run(),null,2));
