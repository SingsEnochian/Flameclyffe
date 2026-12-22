import fs from 'node:fs';
import assert from 'node:assert/strict';
const ui={},links=[];
globalThis.document={querySelector:s=>ui[s]??={replaceChildren(){links.length=0},append(l){links.push(l)}},querySelectorAll:()=>[1373,1698,2026].map(valueAsNumber=>({valueAsNumber})),createElement:()=>({})};
const src=fs.readFileSync('Quantum-Petition-Altar.html','utf8').split('<script type=module>')[1].split('</script>')[0];
await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
for(const value of 'XYZ'){
 ui['#w']={value:'Wonder first'};ui['#basis']={value};
 await ui['#run'].onclick();
 console.log(ui['#status'].textContent);
 assert.equal(links.length,3);
 fs.writeFileSync(value+'.json',decodeURIComponent(links[2].href.split(',')[1]));
}
