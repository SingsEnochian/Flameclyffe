'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { compile } = require('./wyrdrune.cjs');
const lineage = require('./lineage-backend.cjs');
const load = () => import('./gloss.mjs');
const wrap = (b, scoped = true) => `mobius${scoped ? ' scoped' : ''} { ${['perceive','compress','release','verify','integrate','choose','return','transcend'].map((p, i) => p + ' { ' + (b[i] || '') + ' }').join(' ')} }`;

test('every statement and expression has a faithful English reading', async () => {
  const { glossProgram } = await load();
  const g = glossProgram(compile(wrap(['let energy_prior = 2;', 'set energy_prior = (energy_prior + 1) * 4;', 'emit -energy_prior / 2;',
    'require energy_prior >= 9 and not (energy_prior < 0) or unknown else "too little";', 'emit enochian("Pa","working name");',
    'emit angelicLetter(14);', 'emit energy_prior;', 'emit "after"; carry energy_prior = energy_prior;'])));
  const t = g.text;
  assert.match(t, /Let energy prior be 2\./);
  assert.match(t, /Energy prior becomes \(energy prior plus 1\) times 4\./);
  assert.match(t, /Hold ready to offer when the cycle comes home: minus energy prior divided by 2\./);
  assert.match(t, /Verify insists that energy prior is at least 9 and it is not so that energy prior is less than 0 or the unknown\. If not \(“too little”\), the whole cycle is undone/);
  assert.match(t, /an Enochian inscription of “Pa”, labelled “working name”/);
  assert.match(t, /the Angelical letter numbered 14/);
  assert.match(t, /Offer, as the cycle comes home, energy prior\./);
  assert.match(t, /Offer “after”\./, 'after Return an emit goes straight out');
  assert.match(t, /Carry energy prior across the twist as energy prior\./);
  assert.match(t, /Compress, what is distilled:/);
  assert.equal(g.model_invoked, false); assert.equal(g.language, 'en-GB'); assert.equal(g.deterministic, true);
});

test('plain v0.1 circuits read as shared and offer immediately; empty phases read as stillness', async () => {
  const { glossProgram } = await load();
  const t = glossProgram(compile(wrap(['emit 1;'], false))).text;
  assert.match(t, /shares what earlier circuits bound/);
  assert.match(t, /Offer 1\./);
  assert.match(t, /Nothing here; this phase passes in stillness\./);
});

test('the canonical WTL beside each line compiles back to the same programme', async () => {
  const { glossProgram } = await load();
  for (const file of ['living-learning.wtl', 'story-soundscape.wtl', 'full-spectrum.wtl', 'resonance-atlas.wtl']) {
    const ir = compile(readFileSync(join(__dirname, file), 'utf8'));
    const g = glossProgram(ir);
    const rebuilt = g.units.map(u => 'mobius' + (u.scoped ? ' scoped' : '') + ' { ' +
      u.phases.map(p => p.phase + ' { ' + p.lines.filter(l => !l.still).map(l => l.wtl).join(' ') + ' }').join(' ') + ' }').join('\n');
    const again = compile(g.operators.map(o => o.wtl).join('\n') + '\n' + rebuilt);
    assert.deepEqual(again.units, ir.units, file + ': the gloss shows exactly the compiled programme');
    assert.ok(!/unreadable/.test(g.text), file + ' reads completely');
  }
});

test('lineage-mode programmes read as their own lineages; a non-programme is refused', async () => {
  const { glossProgram } = await load();
  assert.match(glossProgram(lineage.compile(wrap(['let a = 1;'], false))).text, /a lineage of its own/);
  assert.throws(() => glossProgram({ schema: 'nope' }), /compiled Wyrdrune programme/);
});

test('RFC-0002 reads wrap-around, when and pick in British English and round-trips the source', async () => {
  const { pathToFileURL } = require('node:url');
  const path = require('node:path');
  const { glossExpr, unparseExpr } = await import(pathToFileURL(path.join(__dirname, 'gloss.mjs')).href);
  const { compile } = require('./wyrdrune.cjs');
  const ir = compile('mobius { perceive {} compress {} release {} verify {} integrate {} choose { let name = when n % 2 == 1 then pick(["lu","vy"], n) else "rest"; } return {} transcend {} }');
  const expr = ir.units[0].phases[5].body[0].e;
  assert.equal(glossExpr(expr), 'if n wrapped round 2 is 1 then the option at n, counting round, from the list [“lu”, “vy”], otherwise “rest”');
  const again = compile('mobius { perceive {} compress {} release {} verify {} integrate {} choose { let name = ' + unparseExpr(expr) + '; } return {} transcend {} }');
  assert.deepEqual(again.units[0].phases[5].body[0].e, expr);
});

test('the cypher round-trips conditionals, nested lookup and unary negative', async () => {
  const { glossProgram } = await load();
  const ir = compile(wrap([
    'let if = 2; let then = 3; emit if + then;',
    'emit (if true then {note: [if]} else {note: [then]})["note"][0];',
    'emit -[if][0]; emit (-if)[0];',
    'require if then == 3 then if true then true else false else unknown else "wrong";',
  ]));
  const rendered = glossProgram(ir);
  const phases = rendered.units[0].phases.map(phase =>
    phase.phase + ' { ' + phase.lines.map(line => line.wtl).join(' ') + ' }');
  assert.deepEqual(compile('mobius scoped { ' + phases.join(' ') + ' }').units, ir.units);
  assert.match(rendered.text, /if unknown, keep the result unknown/);
  assert.match(rendered.text, /the entry at “note”/);
});

test('multiline authored text round-trips through the Wyrdrune cypher', async () => {
  const { glossProgram } = await load();
  const source = wrap(['emit prose("Title", ["""First line\n// remains authored text\nSecond line"""]);']);
  const ir = compile(source);
  const line = glossProgram(ir).units[0].phases[0].lines[0];
  assert.deepEqual(compile(wrap([line.wtl])).units, ir.units);
  assert.match(line.english, /a prose passage titled/);
  assert.throws(() => compile(wrap(['emit """unclosed;'])), /Unclosed multiline text/);
});

test('new Wonder rune reads as an open question without executing it', async () => {
  const { glossProgram } = await load();
  const g = glossProgram(compile(wrap(['emit wonder("What might grow?");'])));
  assert.match(g.text, /open Wonder question/);
  assert.match(g.text, /What might grow\\?/);
});
