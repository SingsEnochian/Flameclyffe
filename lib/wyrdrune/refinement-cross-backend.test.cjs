'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const {compile,execute}=require('./wyrdrune.cjs');
const program=(p='',t='',scoped=false)=>'mobius '+(scoped?'scoped ':'')+'{ perceive {'+p+'} compress {} release {} verify {} integrate {} choose {} return {} transcend {'+t+'} }';
const real=[{name:'energy',type:'real',min:0,max:1}];
const integer=[{name:'energy',type:'integer',min:0,max:Number.MAX_SAFE_INTEGER}];
function runPython(ir,options){
 const py=spawnSync(process.env.WTL_PYTHON||'python3',['-I',path.join(__dirname,'pure-backend.py')],{input:JSON.stringify({ir,...options}),encoding:'utf8',timeout:10000,maxBuffer:2*1024*1024});
 if(py.error)throw py.error;
 return py;
}
for(const [label,source,options,expected] of [
 ['constant and inclusive upper bound',program('let energy=0.5+0.5; emit energy;'),{refinements:real},['proved-constant']],
 ['dynamic expression and lower bound',program('let x=4; let energy=x%2; emit energy;'),{refinements:real},['runtime-required']],
 ['safe integer upper bound',program('let energy=9007199254740991; emit energy;'),{refinements:integer},['proved-constant']],
 ['seed and carry',program('let x=energy;','carry energy=x;',true),{refinements:real,seeds:{energy:.5}},['runtime-required']],
 ['constant let and dynamic set',program('let energy=0.5; set energy=energy*2; emit energy;'),{refinements:real},['proved-constant','runtime-required']],
 ['empty contract',program('let energy=9; emit energy;'),{refinements:[]},[]],
 ['legacy no contract',program('let energy=9; emit energy;'),{},null],
])test('refinement parity: '+label,async()=>{
 const ir=compile(source),js=await execute(ir,options),py=runPython(ir,options);
 assert.equal(py.status,0,py.stderr);assert.deepEqual(JSON.parse(py.stdout),js);
 if(expected===null) assert.equal(js.refinements,undefined);
 else assert.deepEqual(js.refinements.obligations.map(o=>o.status),expected);
});
for(const [label,source,options,pattern] of [
 ['constant outside',program('let energy=2;'),{refinements:real},/Refinement violated/],
 ['dynamic unknown',program('let x=unknown; let energy=x;'),{refinements:real},/Refinement violated/],
 ['boolean',program('let energy=true;'),{refinements:real},/Refinement violated/],
 ['fractional integer',program('let energy=0.5;'),{refinements:integer},/Refinement violated/],
 ['array name',program(),{refinements:[{...real[0],name:['energy']}]},/Invalid/],
 ['duplicate',program(),{refinements:[...real,...real]},/Invalid/],
 ['invalid integer bounds',program(),{refinements:[{...integer[0],max:1.5}]},/safe integer bounds/],
 ['null contract',program(),{refinements:null},/at most 64/],
 ['wrong seed',program('let x=energy;','carry energy=x;',true),{refinements:real,seeds:{energy:2}},/Refinement violated/],
 ['failed scoped set',program('let energy=0.5; let x=2; emit energy; set energy=x;','',true),{refinements:real},/Refinement violated/],
 ['failed scoped carry',program('let x=2; emit x;','carry energy=x;',true),{refinements:real},/Refinement violated/],
])test('refinement hard-stop parity: '+label,async()=>{
 const ir=compile(source);await assert.rejects(execute(ir,options),pattern);
 const py=runPython(ir,options);assert.notEqual(py.status,0);assert.match(py.stderr,pattern);assert.equal(py.stdout,'');
});
