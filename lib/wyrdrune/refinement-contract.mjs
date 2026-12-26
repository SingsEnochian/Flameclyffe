// Host-declared numeric binding refinements for WTL v0.1. No new syntax or IR
// fields; a compile-time proof is local to a constant expression, never the ship.
const IDENT=/^[\p{L}_][\p{L}\p{N}_]*$/u;
const UNKNOWN=Symbol('runtime-required');
export function bindRefinements(declarations){
  if(!Array.isArray(declarations)||declarations.length>64)throw new TypeError('Refinements require at most 64 declarations');
  const byName=new Map();
  for(const item of declarations){
    if(!item||typeof item!=='object'||Array.isArray(item)||typeof item.name!=='string'||!IDENT.test(item.name)||
       !['real','integer'].includes(item.type)||!Number.isFinite(item.min)||!Number.isFinite(item.max)||
       item.min>item.max||byName.has(item.name))throw new TypeError('Invalid or duplicate refinement');
    if(item.type==='integer'&&(!Number.isSafeInteger(item.min)||!Number.isSafeInteger(item.max)))throw new TypeError('Integer refinement requires safe integer bounds');
    byName.set(item.name,Object.freeze({name:item.name,type:item.type,min:item.min,max:item.max}));
  }
  function accepts(name,value){
    if(!byName.has(name))return true;
    const d=byName.get(name);
    return Number.isFinite(value)&&value>=d.min&&value<=d.max&&(d.type!=='integer'||Number.isSafeInteger(value));
  }
  return Object.freeze({declarations:Object.freeze([...byName.values()]),has:name=>byName.has(name),accepts});
}
function constant(e){
  if(!e||typeof e!=='object')return UNKNOWN;
  if(e.k==='literal')return e.v;
  if(e.k==='neg'){const v=constant(e.v);return typeof v==='number'?-v:UNKNOWN;}
  if(e.k==='binary'&&['+','-','*','/'].includes(e.op)){
    const a=constant(e.a),b=constant(e.b);
    if(typeof a!=='number'||typeof b!=='number'||(e.op==='/'&&b===0))return UNKNOWN;
    const v=e.op==='+'?a+b:e.op==='-'?a-b:e.op==='*'?a*b:a/b;
    return Number.isFinite(v)?v:UNKNOWN;
  }
  return UNKNOWN;
}
export function inspectRefinements(ir,declarations){
  if(ir?.schema!=='wyrdrune.ir/v0.1'||!Array.isArray(ir.units))throw new TypeError('Invalid WTL IR');
  const contract=bindRefinements(declarations), obligations=[];
  for(const [unit,u] of ir.units.entries())for(const {phase,body} of u.phases)
    for(const [statement,s] of body.entries()){
      if(!['let','set','carry'].includes(s.k)||!contract.has(s.name))continue;
      const value=constant(s.e);
      obligations.push(Object.freeze({unit,phase,statement,binding:s.name,operation:s.k,
        status:value===UNKNOWN?'runtime-required':contract.accepts(s.name,value)?'proved-constant':'violated-constant'}));
    }
  return Object.freeze({schema:'wyrdrune.refinements/v0.1',sourceHash:ir.sourceHash,
    declarations:contract.declarations,obligations:Object.freeze(obligations)});
}
export function assertRefinements(ir,declarations){
  const report=inspectRefinements(ir,declarations);
  const failed=report.obligations.find(o=>o.status==='violated-constant');
  if(failed)throw new RangeError('Refinement violated at '+failed.phase+': '+failed.binding);
  return report;
}
