import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import { animateWyrdruneCypher, readWyrdrune } from '../src/wyrdrune-cypher.js';

function fakeDom() {
  const make = tag => ({ tag, className: '', textContent: '', attrs: {}, children: [],
    setAttribute(k, v) { this.attrs[k] = v; }, append(...c) { this.children.push(...c); }, replaceChildren() { this.children = []; } });
  return { createElement: make, root: make('div') };
}
function fakeClock() {
  let now = 0, id = 0; const q = new Map(); const listeners = new Map();
  return { setTimeout(fn, ms) { q.set(++id, { fn, at: now + ms }); return id; }, clearTimeout(i) { q.delete(i); },
    addEventListener(t, f) { listeners.set(t, f); }, removeEventListener(t) { listeners.delete(t); },
    fire(t, detail) { listeners.get(t)?.({ detail }); }, pending: () => q.size,
    run(limit = 100000) { while (q.size && limit--) { const [i, e] = [...q].sort((a, b) => a[1].at - b[1].at)[0]; q.delete(i); now = e.at; e.fn(); } } };
}
const SRC = 'mobius scoped { perceive { let seen = depth; } compress {} release { set depth = depth + 1; } verify { require depth > seen else "the spiral did not deepen"; } integrate {} choose {} return { emit depth; } transcend { carry depth = depth; } }';
const lines = node => node.children.flatMap(c => (c.children.length ? c.children : [c])).filter(n => n.className.includes('wg-cypher-line'));

test('the cypher decodes every line through runes into the code’s own English', async () => {
  const { root, createElement } = fakeDom(); const clock = fakeClock();
  const run = animateWyrdruneCypher(root, { source: SRC, doc: { createElement }, scope: clock, steps: 6, frameMs: 10 });
  const rows = lines(root);
  assert.equal(rows.length, 8, 'one line per statement, stillness for empty phases');
  assert.ok(rows.every(r => r.attrs.lang === 'zxx'), 'lines begin as Wyrdrune');
  clock.run(3); // part-way: some lines are mid-cypher
  assert.ok(rows.some(r => r.attrs.lang === 'zxx'));
  clock.run();
  const gloss = await run.done;
  assert.ok(rows.every(r => r.attrs.lang === 'en-GB'), 'every line ends in English');
  assert.match(rows.map(r => r.textContent).join('\n'), /Depth becomes depth plus 1\.[\s\S]*Verify insists that depth is more than seen/);
  assert.equal(gloss.model_invoked, false);
  assert.equal(clock.pending(), 0);
});

test('reduced motion and Feather show the English at once and stop all motion', async () => {
  const a = fakeDom(), clock = fakeClock();
  const still = animateWyrdruneCypher(a.root, { source: SRC, doc: a, scope: clock, reducedMotion: true });
  await still.done; assert.ok(lines(a.root).every(r => r.attrs.lang === 'en-GB')); assert.equal(clock.pending(), 0);
  const b = fakeDom(), c2 = fakeClock();
  const moving = animateWyrdruneCypher(b.root, { source: SRC, doc: b, scope: c2, steps: 6, frameMs: 10 });
  c2.run(2); c2.fire('wayglass:feather', { stopped: true });
  await moving.done; assert.ok(lines(b.root).every(r => r.attrs.lang === 'en-GB')); assert.equal(c2.pending(), 0);
});

test('source that does not compile is refused before anything animates', () => {
  const { root, createElement } = fakeDom();
  assert.throws(() => animateWyrdruneCypher(root, { source: 'mobius { perceive {} }', doc: { createElement }, scope: fakeClock() }), SyntaxError);
  assert.equal(root.children.length, 0);
  assert.match(readWyrdrune(SRC).text, /Carry depth across the twist as depth\./);
});

test('living cypher marks its three faces and keeps the mutable text out of live announcements', async()=>{
  const dom=fakeDom(),clock=fakeClock(),phases=[];
  const job=animateWyrdruneCypher(dom.root,{
    source:SRC,doc:dom,scope:clock,steps:6,frameMs:10,
    onPhase:phase=>phases.push(phase),
  });
  assert.equal(dom.root.attrs['aria-live'],'off');
  assert.equal(dom.root.attrs['aria-busy'],'true');
  assert.equal(dom.root.attrs['data-cypher-state'],'reading');
  assert.ok(lines(dom.root).every(row=>row.attrs['data-cypher-line']==='source'));
  clock.run();
  await job.done;
  assert.equal(dom.root.attrs['aria-busy'],'false');
  assert.equal(dom.root.attrs['data-cypher-state'],'english');
  assert.ok(lines(dom.root).every(row=>row.attrs['data-cypher-line']==='english'));
  assert.deepEqual(phases,['perceive','compress','release','verify','integrate','choose','return','transcend']);
});

test('stop and ship motion-off settle the full English without a stale rune or timer', async()=>{
  const a=fakeDom(),clock=fakeClock();
  const job=animateWyrdruneCypher(a.root,{source:SRC,doc:a,scope:clock,steps:22,frameMs:40});
  clock.run(5);
  job.stop();
  await job.done;
  assert.equal(clock.pending(),0);
  assert.ok(lines(a.root).every(row=>row.attrs.lang==='en-GB'));
  const b=fakeDom(),next=fakeClock();
  const moving=animateWyrdruneCypher(b.root,{source:SRC,doc:b,scope:next});
  next.run(2);
  next.fire('wayglass:motion',{enabled:false});
  await moving.done;
  assert.equal(next.pending(),0);
  assert.equal(b.root.attrs['data-cypher-state'],'english');
});

test('system reduced-motion renders English immediately even if the caller requested animation', async()=>{
  const doc=fakeDom(), clock=fakeClock();
  clock.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});
  const run=animateWyrdruneCypher(doc.root,{source:SRC,doc,scope:clock,reducedMotion:false});
  await run.done;
  assert.equal(clock.pending(),0);
  assert.ok(lines(doc.root).every(row=>row.attrs.lang==='en-GB'));
});

test('the spatial reading uses the existing canonical WITH-001 WTL source',async()=>{
  const source=await readFile(new URL('../../../lib/wyrdrune/with-001.wtl',import.meta.url),'utf8');
  const gloss=readWyrdrune(source);
  assert.match(gloss.text,/WITH-001/);
  assert.ok(gloss.operators.length>=2);
  assert.ok(gloss.units.length>0);
});

test('reverse cypher starts in British English and restores the exact authored source', async () => {
  const source = '// keep this comment and trailing space  \n' + SRC + '\n';
  const doc = fakeDom(), scope = fakeClock();
  const run = animateWyrdruneCypher(doc.root, { source, direction: 'wyrdrune', doc, scope, steps: 12, frameMs: 20 });
  const [row] = doc.root.children;
  assert.equal(row.attrs.lang, 'en-GB');
  assert.equal(row.textContent, readWyrdrune(source).text);
  scope.run(6);
  assert.equal(row.attrs['data-cypher-line'], 'runes');
  assert.match(row.textContent, /[ᚠ-ᛟ]/u);
  scope.run();
  await run.done;
  assert.equal(row.textContent, source);
  assert.equal(row.attrs.lang, 'zxx');
  assert.equal(doc.root.attrs['data-cypher-state'], 'wyrdrune');
  assert.equal(doc.root.attrs['aria-busy'], 'false');
  assert.equal(scope.pending(), 0);
});

test('reverse reveal, Feather, and reduced motion all settle to exact Wyrdrune', async () => {
  for (const mode of ['reveal', 'feather', 'reduced']) {
    const doc = fakeDom(), scope = fakeClock();
    const run = animateWyrdruneCypher(doc.root, {
      source: SRC, direction: 'wyrdrune', doc, scope, reducedMotion: mode === 'reduced',
    });
    if (mode === 'reveal') run.stop();
    else if (mode === 'feather') scope.fire('wayglass:feather', { stopped: true });
    await run.done;
    assert.equal(doc.root.children[0].textContent, SRC);
    assert.equal(doc.root.attrs['data-cypher-state'], 'wyrdrune');
    assert.equal(scope.pending(), 0);
  }
});
