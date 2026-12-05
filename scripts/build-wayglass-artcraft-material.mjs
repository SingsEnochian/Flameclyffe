import {execFileSync} from 'node:child_process';
import {copyFileSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';

const cli=process.env.MATERIALCRAFT_CLI;
if(!cli)throw new Error('Set MATERIALCRAFT_CLI to the MaterialCraft 0.4.1 headless binary.');
const version=execFileSync(cli,['--version'],{encoding:'utf8'}).trim();
if(!version.startsWith('materialcraft-cli 0.4.1 '))throw new Error(`Unreviewed MaterialCraft version: ${version}`);
const target=resolve('apps/wayglass/src/materials/artcraft');
const work=mkdtempSync(join(tmpdir(),'wayglass-artcraft-'));
const run=(...args)=>execFileSync(cli,args,{encoding:'utf8'});
const base=join(work,'base.sbs'),packagePath=join(work,'wayglass-obsidian.sbs');
run('new','pbr',base,'--size','512','--name','Wayglass-Obsidian');
const sample=JSON.parse(run('info','sample'));
const pattern=structuredClone(sample.graph.nodes.find(node=>node.def==='fx_map').params.pattern);
pattern.v.nodes.find(node=>node.kind==='addnode').parameters.numberadded.v=24;
const stamp=pattern.v.nodes.find(node=>node.kind==='paramset');
stamp.parameters.patternsize.v=[0.22,0.018];
stamp.parameters.opacity.v=[0.7,0.7,0.7,1];
const steps=[
  {id:'graph.node.param',params:{id:1,param:'color',value:'#071c29'}},
  {id:'graph.node.param',params:{id:5,param:'color',value:'#3b3b3b'}},
  {id:'graph.node.param',params:{id:7,param:'color',value:'#8a8a8a'}},
  {id:'graph.node.add',params:{def:'fx_map',at:[-400,500],params:{pattern}}},
  {id:'graph.node.add',params:{def:'gradient_map',at:[-170,500],params:{gradient:[[0,'#06131c'],[0.45,'#122d39'],[0.8,'#28766e'],[1,'#b7f5de']]}}},
  {id:'graph.connect',params:{from:13,to:14}},
  {id:'graph.connect',params:{from:14,to:2,toPort:'input'}},
];
const batch=join(work,'material-batch.json');
writeFileSync(batch,JSON.stringify({open:base,steps,save:packagePath}));
const result=JSON.parse(run('batch',batch));
if(result.failed!==null||result.completed!==steps.length)throw new Error('MaterialCraft batch did not complete.');
const maps=join(work,'maps');
run('export',packagePath,maps,'--format','png','--depth','8','--size','512');
run('render',packagePath,join(work,'preview.png'),'--size','640x640','--scene','material_ball','--full','--hq');
const outputs=[['wayglass-obsidian.sbs',packagePath],['obsidian-basecolor.png',join(maps,'Wayglass-Obsidian_basecolor.png')],
  ['obsidian-roughness.png',join(maps,'Wayglass-Obsidian_roughness.png')],
  ['obsidian-metallic.png',join(maps,'Wayglass-Obsidian_metallic.png')],['obsidian-preview.png',join(work,'preview.png')]];
const hashes={};
for(const [name,source] of outputs){copyFileSync(source,join(target,name));
  hashes[name]='sha256:'+createHash('sha256').update(readFileSync(source)).digest('hex');}
writeFileSync(join(target,'provenance.json'),JSON.stringify({
  schema:'wayglass.artcraft-material/v0.1',material:'Wayglass Obsidian',
  source_tool:'MaterialCraft',source_repository:'https://github.com/storytold/materialcraft',
  tool_version:version,release_archive_sha256:'43115f8d3e2fee8f9f29bc07b03c984c2e8f6d04e0e1959439d73ec5cdf6830e',
  source_license:['MIT','Apache-2.0'],source_pattern:'MaterialCraft built-in atomic sample, reshaped and recoloured for Wayglass',
  outputs:hashes,generated_maps:['basecolor','roughness','metallic'],
  not_imported:['normal','height','ambientocclusion']},null,2)+'\n');
console.log(JSON.stringify({tool:version,outputs:hashes}));
