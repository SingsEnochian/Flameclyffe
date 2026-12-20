'use strict';
// Independent, dependency-free finite semantics for CONCORDANCE F002.
// Receives one case only; NEVER reads oracle or source-side results.
const fail = m => { throw new Error(m); };
const check = (x,m) => { if(!x) fail(m); };
const int = x => { check(Number.isSafeInteger(x), 'unsafe integer'); return x; };
const abs = a => a < 0n ? -a : a;
const gcd = (a,b) => {a=abs(a);b=abs(b);while(b){[a,b]=[b,a%b];}return a;};
const rational = (n,d=1n) => {
 n=BigInt(n);d=BigInt(d);
 check(d!==0n,'zero denominator');
 if(d<0n){n=-n;d=-d;}
 const g=gcd(n,d);
 return {n:n/g,d:d/g};
};
const readRat = x => {
 check(x&&typeof x==='object'&&Object.keys(x).sort().join(',')==='den,num','invalid rational');
 const n=BigInt(int(x.num)),d=BigInt(int(x.den));
 check(d>0n && gcd(n,d)===1n,'non-reduced or invalid rational');
 return {n,d};
};
const add = (a,b) => rational(a.n*b.d+b.n*a.d,a.d*b.d);
const sub = (a,b) => rational(a.n*b.d-b.n*a.d,a.d*b.d);
const mul = (a,b) => rational(a.n*b.n,a.d*b.d);
const eq = (a,b) => a.n===b.n && a.d===b.d;
const outRat = x => {
 check(x.n<=BigInt(Number.MAX_SAFE_INTEGER)&&x.n>=-BigInt(Number.MAX_SAFE_INTEGER)
       &&x.d<=BigInt(Number.MAX_SAFE_INTEGER),'rational outside exchange profile');
 return {den:Number(x.d),num:Number(x.n)};
};
const zero = ()=>rational(0n);
const one = ()=>rational(1n);
const binary = x => check(x===0||x===1,'not binary');
const labels = n => {
 check(int(n)>=0 && n<=16,'unsupported finite width');
 return Array.from({length:2**n},(_,i)=>i.toString(2).padStart(n,'0'));
};
const solveConstraints = ({domain,variables,relations,pins}) => {
 check(JSON.stringify(domain)==='[0,1]' && Array.isArray(variables)
       && Array.isArray(relations)&&pins&&typeof pins==='object','invalid constraints');
 const n=variables.length;
 check(n>0 && new Set(variables).size===n,'duplicate or missing variables');
 const pinEntries=Object.entries(pins).map(([k,v])=>{
   check(/^(0|[1-9][0-9]*)$/.test(k)&&Number(k)<n,'pin out of range');
   binary(v);return [Number(k),String(v)];
 });
 for(const r of relations){
   check(Array.isArray(r.scope)&&Array.isArray(r.allowed)&&r.scope.length>=1,'invalid relation');
   check(new Set(r.scope).size===r.scope.length,'duplicate scope index');
   for(const idx of r.scope)check(int(idx)>=0&&idx<n,'invalid scope');
   for(const a of r.allowed)check(typeof a==='string'&&a.length===r.scope.length&&/^[01]+$/.test(a),'invalid relation tuple');
 }
 const solutions=labels(n).filter(s=>pinEntries.every(([i,v])=>s[i]===v)
   && relations.every(r=>r.allowed.includes(r.scope.map(i=>s[i]).join(''))));
 return {status:solutions.length?'solved':'unsatisfiable',cardinality:solutions.length,solutions};
};
const solveFiber=({states,projections,observations})=>{
 check(Array.isArray(states)&&Array.isArray(projections)&&observations&&typeof observations==='object','invalid fiber');
 check(new Set(states).size===states.length,'duplicate states');
 const width=states[0]?.length??0;
 for(const s of states)check(typeof s==='string'&&s.length===width&&/^[01]+$/.test(s),'bad state');
 for(const v of projections)check(int(v)>=0&&v<width,'bad projection');
 const obs=Object.entries(observations).map(([k,v])=>{
   check(/^(0|[1-9][0-9]*)$/.test(k)&&Number(k)<projections.length,'bad observation index');
   binary(v);return [projections[Number(k)],String(v)];
 });
 const fiber=states.filter(s=>obs.every(([k,v])=>s[k]===v)).sort();
 return {status:'solved',fiber,cardinality:fiber.length,
   observation_complete:Object.keys(observations).length===projections.length};
};
const solveProbability=({coordinates,table})=>{
 check(Array.isArray(coordinates)&&Array.isArray(table)&&table.length>0,'invalid table');
 const cols=coordinates.map(int);
 check(new Set(cols).size===cols.length,'duplicate coordinates');
 const weights=table.map(({state,weight})=>{
   check(typeof state==='string'&&/^[01]+$/.test(state),'invalid probability state');
   check(cols.every(k=>k>=0&&k<state.length),'coordinate out of range');
   const w=readRat(weight);check(w.n>0n,'nonpositive probability');
   return {state,w};
 });
 check(new Set(weights.map(x=>x.state)).size===weights.length,'duplicate probability state');
 const sum=weights.reduce((a,x)=>add(a,x.w),zero());
 check(eq(sum,one()),'probabilities do not sum to 1');
 const masses=(indices)=>{
  const bins=Array.from({length:2**indices.length},()=>zero());
  for(const {state,w} of weights){
    const bits=indices.map(k=>state[k]).join('');
    bins[parseInt(bits,2)]=add(bins[parseInt(bits,2)],w);
  }
  return bins.map(outRat);
 };
 const one_bit=cols.map(k=>masses([k]));
 const two_bit=[];
 for(let i=0;i<cols.length;i++)for(let j=i+1;j<cols.length;j++)
   two_bit.push(masses([cols[i],cols[j]]));
 const ps=new Set(weights.map(x=>[...x.state].reduce((n,c)=>n+Number(c),0)%2));
 check(ps.size===1,'mixed parity outside F002 profile');
 return {status:'solved',one_bit,two_bit,parity:[...ps][0]};
};
const solveReachability=({states,edges,source,zero_length})=>{
 check(Array.isArray(states)&&Array.isArray(edges)&&typeof source==='string'
   &&typeof zero_length==='boolean','invalid reachability');
 check(new Set(states).size===states.length&&states.includes(source),'bad state set/source');
 const valid=new Set(states), adj=new Map(states.map(s=>[s,[]]));
 for(const e of edges){
   check(Array.isArray(e)&&e.length===2&&valid.has(e[0])&&valid.has(e[1]),'bad directed edge');
   adj.get(e[0]).push(e[1]);
 }
 const seen=new Set([source]),q=[source],reachable=new Set(zero_length?[source]:[]);
 for(let i=0;i<q.length;i++)for(const v of adj.get(q[i])){
   reachable.add(v);
   if(!seen.has(v)){seen.add(v);q.push(v);}
 }
 return {status:'solved',reachable:[...reachable].sort(),admissible_count:states.length};
};
const solveFunction=({domain,table})=>{
 check(Array.isArray(domain)&&Array.isArray(table)&&domain.length===table.length,'bad function table');
 check(new Set(domain).size===domain.length,'duplicate domain');
 for(const x of table)check(domain.includes(x),'function outside domain');
 return {status:'solved',fixed_points:domain.filter((x,i)=>table[i]===x).sort((a,b)=>a-b),selection:'unspecified'};
};
const solveStochastic=({matrix,initial,iterations,orientation})=>{
 check(orientation==='column'&&Array.isArray(matrix)&&matrix.length===2&&matrix.every(r=>Array.isArray(r)&&r.length===2),'unsupported stochastic profile');
 check(Array.isArray(initial)&&initial.length===2,'invalid initial vector');
 check(int(iterations)>=0&&iterations<=1000,'invalid iteration count');
 const P=matrix.map(row=>row.map(readRat));
 const p=initial.map(readRat);
 for(const row of P)for(const x of row)check(x.n>=0n,'negative probability');
 for(const x of p)check(x.n>=0n,'negative initial');
 for(let j=0;j<2;j++)check(eq(add(P[0][j],P[1][j]),one()),'column not stochastic');
 check(eq(add(p[0],p[1]),one()),'initial not normalized');
 const in01=P[0][1],out10=P[1][0],turnover=add(in01,out10);
 check(turnover.n>0n,'nonunique stationary distribution');
 const stationary=[
   rational(in01.n*turnover.d,in01.d*turnover.n),
   rational(out10.n*turnover.d,out10.d*turnover.n)
 ];
 let v=p;
 for(let i=0;i<iterations;i++)v=[
   add(mul(P[0][0],v[0]),mul(P[0][1],v[1])),
   add(mul(P[1][0],v[0]),mul(P[1][1],v[1]))
 ];
 const delta=sub(v[0],stationary[0]);
 const lam=sub(P[0][0],P[0][1]);
 const converges=(abs(lam.n)<lam.d)||p.every((x,i)=>eq(x,stationary[i]));
 return {status:'solved',stationary:stationary.map(outRat),iterate:v.map(outRat),
   converges,residual_to_stationary_inf:outRat(rational(abs(delta.n),delta.d))};
};
const solvers={constraints:solveConstraints,fiber:solveFiber,probability:solveProbability,
  reachability:solveReachability,function:solveFunction,stochastic:solveStochastic};
const solveCase=({case_id,variant_id,model_kind,inputs})=>{
 check(typeof case_id==='string'&&typeof variant_id==='string'&&solvers[model_kind]&&inputs,'invalid case');
 return {case_id,variant_id,model_kind,answer:solvers[model_kind](inputs)};
};
module.exports={solveCase,solveConstraints,solveFiber,solveProbability,solveReachability,
 solveFunction,solveStochastic};
