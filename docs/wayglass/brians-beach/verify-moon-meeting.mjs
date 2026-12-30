import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const src=name=>fs.readFileSync(name,'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
function run(name,width,height){let elements=new Map(),db=new Map(),calls=[];
function e(k){if(!elements.has(k)){let el={hidden:false,value:'',textContent:'',setAttribute(n,v){this[n]=v},focus(){},showModal(){this.open=true},close(){this.open=false}};elements.set(k,el)}return elements.get(k)}
let gradient={addColorStop(){}};let ctx=new Proxy({createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{get(o,k){return k in o?o[k]:(...args)=>{if(k==='arc'||k==='roundRect')calls.push([k,...args])}}});e('#sea').getContext=()=>ctx;
const doc={querySelector:k=>k==='dialog[open]'?null:e(k),querySelectorAll:k=>[e('note1'),e('note2'),e('note3')],createElement:()=>({getContext:()=>ctx}),hidden:false};
const s=vm.createContext({document:doc,window:{},innerWidth:width,innerHeight:height,devicePixelRatio:1,matchMedia:()=>({matches:true}),localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)},requestAnimationFrame:()=>{},confirm:()=>true,Math,Map,JSON});
vm.runInContext(src(name),s);return {s,e,calls,db,eval:code=>vm.runInContext(code,s)}}
let report=[];
for(let [w,h] of [[1440,900],[390,844]]){
 let old=run('Brians-Beach.html',w,h),cur=run('Brians-Beach-Moon-Meeting.html',w,h);
 // Compare every minute of the entire model year, both moon counts.
 let sample=cur.eval('Array.from({length:365*1440},(_,i)=>tide(i/1440,2))');
 let oldsample=old.eval('Array.from({length:365*1440},(_,i)=>tide(i/1440,2))');
 assert.deepEqual(Array.from(sample),Array.from(oldsample));
 assert.deepEqual(Array.from(cur.eval('Array.from({length:365*1440},(_,i)=>tide(i/1440,1))')),Array.from(old.eval('Array.from({length:365*1440},(_,i)=>tide(i/1440,1))')));
 cur.e('#meeting').onclick();assert.equal(cur.e('main').hidden,true);assert(cur.eval('watch&&still&&t===MEETING&&skyGeometry(t).fullyCovered'));
 const geometry=cur.eval('JSON.stringify({t:MEETING,day:Math.floor(MEETING)+1,moonElevation:degrees(skyGeometry(MEETING).far.elevation),sunElevation:degrees(skyGeometry(MEETING).sunElevation),delta:skyGeometry(MEETING).delta,nearRadius:skyGeometry(MEETING).near.radius,farRadius:skyGeometry(MEETING).far.radius,tide:tide(MEETING,2)})');
 let data=JSON.parse(geometry);assert.equal(data.day,344);assert(data.sunElevation<0&&data.moonElevation>60&&data.nearRadius>data.farRadius);
 // At exact contact only near moon contributes a visible disk/reflection; before and after two.
 assert.equal(cur.eval('paintMoons(ctx).length'),1);cur.e('#earlier').onclick();assert.equal(cur.eval('paintMoons(ctx).length'),2);cur.e('#later').onclick();assert.equal(cur.eval('paintMoons(ctx).length'),2);
 cur.e('#exact').onclick();cur.calls.length=0;cur.eval('paint()');assert(cur.calls.filter(v=>v[0]==='roundRect').length===6); // Basket, carafe, four cups.
 cur.e('#show').onclick();assert.equal(cur.e('main').hidden,false);
 cur.e('#ordinary').onclick();assert.equal(cur.eval('watch'),false);
 cur.e('note1').value='home';cur.e('note1').oninput();assert.equal(JSON.parse(cur.db.get('wayglass.brian.card.v1'))[0],'home');cur.e('note1').value='';cur.eval('save(true)');assert.equal(cur.e('note1').value,'home');
 report.push({viewport:[w,h],tideComparisons:2*365*1440,geometry:data,visibleDisksAtMeeting:1,picnicObjects:6,returnCard:'pass',result:'pass'});
}
console.log(JSON.stringify(report,null,2));
