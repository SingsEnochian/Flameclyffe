'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {solveCase}=require('./solver.cjs');
const wrap=(model_kind,inputs)=>solveCase({case_id:'TEST',variant_id:'synthetic',model_kind,inputs}).answer;
test('exact constrained assignments',()=>assert.deepEqual(wrap('constraints',{
 domain:[0,1],variables:[0,1],pins:{},relations:[{scope:[0,1],allowed:['00','11']}] }),
 {status:'solved',cardinality:2,solutions:['00','11']}));
test('contradiction is unsatisfiable',()=>assert.equal(wrap('constraints',{
 domain:[0,1],variables:[0,1],pins:{0:0,1:1},relations:[{scope:[0,1],allowed:['00','11']}]}).status,'unsatisfiable'));
test('partial observations preserve two-state fiber',()=>assert.equal(wrap('fiber',{
 states:['00','01','10','11'],projections:[0,1],observations:{0:0}}).cardinality,2));
test('empty fiber remains solved not unsatisfiable',()=>assert.deepEqual(wrap('fiber',{
 states:['00','11'],projections:[0,1],observations:{0:0,1:1}}),
 {status:'solved',fiber:[],cardinality:0,observation_complete:true}));
test('directed transition does not imply reverse edge',()=>assert.deepEqual(wrap('reachability',{
 states:['00','11'],edges:[['00','11']],source:'11',zero_length:true}).reachable,['11']));
test('false zero-length path returns empty when no cycle',()=>assert.deepEqual(wrap('reachability',{
 states:['00','11'],edges:[],source:'11',zero_length:false}).reachable,[]));
test('a deterministic swap has no fixed point',()=>assert.deepEqual(wrap('function',{
 domain:[0,1],table:[1,0]}).fixed_points,[]));
test('periodic stochastic chain does not converge',()=>assert.equal(wrap('stochastic',{
 orientation:'column',matrix:[[{den:1,num:0},{den:1,num:1}],
 [{den:1,num:1},{den:1,num:0}]],initial:[{den:1,num:1},{den:1,num:0}],iterations:20}).converges,false));
test('contracting stochastic chain uses exact fractions',()=>{
 const v=wrap('stochastic',{orientation:'column',
 matrix:[[{den:4,num:3},{den:2,num:1}],[{den:4,num:1},{den:2,num:1}]],
 initial:[{den:1,num:1},{den:1,num:0}],iterations:20});
 assert.deepEqual(v.stationary,[{den:3,num:2},{den:3,num:1}]);
 assert.equal(v.converges,true);
});
test('invalid duplicate scoped index is rejected',()=>assert.throws(()=>wrap('constraints',{
 domain:[0,1],variables:[0,1],pins:{},relations:[{scope:[0,0],allowed:['00']}]}),/duplicate scope/));
test('fraction must be reduced',()=>assert.throws(()=>wrap('stochastic',{
 orientation:'column',matrix:[[{den:2,num:2},{den:1,num:0}],
 [{den:1,num:0},{den:1,num:1}]],initial:[{den:1,num:1},{den:1,num:0}],iterations:1}),/non-reduced/));
