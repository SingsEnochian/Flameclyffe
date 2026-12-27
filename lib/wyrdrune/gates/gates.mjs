// Interleaved float64, low bit first. No register splitting.
export function unitary(m){
 if(!Array.isArray(m)||m.length!==8||!Array.from(m).every(Number.isFinite))throw Error('Expected four finite complex entries');
 for(let a=0;a<4;a+=2)for(let b=0;b<4;b+=2){
  let r=0,i=0;
  for(const j of [0,4]){
   r+=m[a+j]*m[b+j]+m[a+j+1]*m[b+j+1];
   i+=m[a+j]*m[b+j+1]-m[a+j+1]*m[b+j];
  }
  if(!(Math.hypot(r-Number(a===b),i)<1e-12))throw Error('Matrix is not unitary');
 }
 return m;
}
export function matrix(name,t=0){
 if(!Number.isFinite(t))throw Error('Invalid angle');
 const c=Math.cos(t/2),s=Math.sin(t/2),h=Math.SQRT1_2;
 const m={h:[h,0,h,0,h,0,-h,0],x:[0,0,1,0,1,0,0,0],
 p:[1,0,0,0,0,0,Math.cos(t),Math.sin(t)],rz:[c,-s,0,0,0,0,c,s],
 rx:[c,0,0,-s,0,-s,c,0],ry:[c,0,-s,0,s,0,c,0]};
 return unitary(m[name]);
}
export class Register{
 constructor(n){
  if(!Number.isInteger(n)||n<1||n>22)throw Error('Choose 1–22 qubits');
  this.n=n;this.v=new Float64Array(2<<n);this.v[0]=1;
 }
 apply(m,q,k=null,reverse=false){
  unitary(m);
  const valid=i=>Number.isInteger(i)&&i>=0&&i<this.n;
  if(!valid(q)||k!==null&&(!valid(k)||k===q))throw Error('Invalid wires');
  const [a,b,c,d,e,f,g,h]=reverse?[m[0],-m[1],m[4],-m[5],m[2],-m[3],m[6],-m[7]]:m;
  const v=this.v,step=2<<q,mask=k===null?0:2<<k;
  for(let i=0;i<v.length;i+=2){
   if((i&step)||mask&&!(i&mask))continue;
   const j=i+step,x=v[i],y=v[i+1],z=v[j],w=v[j+1];
   v[i]=a*x-b*y+c*z-d*w;v[i+1]=a*y+b*x+c*w+d*z;
   v[j]=e*x-f*y+g*z-h*w;v[j+1]=e*y+f*x+g*w+h*z;
  }
  return this;
 }
 run(ops,reverse=false){
  for(const [name,q,t,k] of reverse?[...ops].reverse():ops)this.apply(matrix(name,t),q,k,reverse);
  return this;
 }
 probabilities(){return Array.from({length:1<<this.n},(_,i)=>this.v[2*i]**2+this.v[2*i+1]**2)}
}
export function exportQasm(n,ops){
 const lines=['OPENQASM 3.0;','include "stdgates.inc";','qubit['+n+'] q;','bit['+n+'] result;'];
 for(const [name,q,t,k] of ops){
  matrix(name,t);
  if(!Number.isInteger(n)||n<1||n>22||![q,...(k==null?[]:[k])].every(x=>Number.isInteger(x)&&x>=0&&x<n)||q===k)throw Error('Invalid wires');
  const param=['h','x'].includes(name)?'':'('+(t??0)+')';
  lines.push((k==null?'':'ctrl @ ')+name+param+' '+(k==null?'':'q['+k+'], ')+'q['+q+'];');
 }
 return [...lines,'result = measure q;'].join('\n');
}
