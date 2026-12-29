// Usage: node verify_beach_wtl.mjs Brians-Tides.csv beach_fit_results.json
import fs from 'node:fs';
import crypto from 'node:crypto';
import {createWyrdruneRuntime} from '../../../lib/wyrdrune/runtime.mjs';
const rows=fs.readFileSync(process.argv[2],'utf8').trim().split(/\r?\n/).slice(1).map(l=>l.split(',')).map(r=>[+r[0],+r[5],+r[10]]);
const report=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
const runtime=createWyrdruneRuntime({hashSource:s=>crypto.createHash('sha256').update(s).digest('hex')});
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const A=(m,d)=>.75*m*(6371/d)**3*6371e5,L=A(.0123,384400),S=A(332946,149597870),P=27.32166,Q=P/Math.sqrt(8);
const envelope=d=>{const t=d-.5;const [p,q]=[P,Q].map(k=>4*Math.PI*t*(1/365.256-1/k));return 2*Math.hypot(S+L*(Math.cos(p)+Math.cos(q)),L*(Math.sin(p)+Math.sin(q)))};
let err=[],maxdiff=0,day153,phaseReceipts=0;
for(const [d,x,y] of rows) {
  const z=envelope(d),w=report.parameters.phase_calibrated.weight,b=report.parameters.phase_calibrated.intercept;
  const source=`mobius { perceive { let phase_range = ${z.toFixed(15)}; let weight = ${w.toFixed(16)}; let bias = ${b.toFixed(15)}; } compress { let prediction = phase_range * weight + bias; } release {} verify {} integrate {} choose {} return { emit prediction; } transcend {} }`;
  const result=await runtime.execute(runtime.compile(source));
  if(result.receipts.length!==8||result.output.length!==1||typeof result.output[0]!=='number')throw Error('Unexpected WTL result');
  phaseReceipts+=result.receipts.length;
  const pred=result.output[0];maxdiff=Math.max(maxdiff,Math.abs(pred-(z*w+b)));
  if(d>=181)err.push(Math.abs(pred-y));
  if(d===153)day153=pred;
}
const result={wtl_cases:rows.length,phase_receipts:phaseReceipts,max_abs_difference_cm:maxdiff,final_mae_cm:mean(err),day153_cm:day153};
if(Math.abs(result.final_mae_cm-report.final.phase_calibrated.mae_cm)>1e-9)throw Error('Python and WTL disagree');
console.log(JSON.stringify(result,null,2));
