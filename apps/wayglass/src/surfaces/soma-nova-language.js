const GESTURES=Object.freeze({listen:{verb:'listen for',points:6},weave:{verb:'weave a relation around',points:8},illuminate:{verb:'illuminate',points:12}});

export function makeSomaNovaDraft({subject,gesture='listen'}={}){
  const named=String(subject||'').trim(),choice=GESTURES[gesture];
  if(!named||named.length>120)throw new TypeError('Name what you want to explore in 1–120 characters.');
  if(!choice)throw new TypeError('Choose a language gesture.');
  return `// Soma Nova · editable WTL proposal. Preview does not execute external work.\n`+
    `mobius {\n  perceive { let subject = ${JSON.stringify(named)}; }\n`+
    `  compress { let attention = 1; }\n  release { let shape = star(${choice.points}); }\n`+
    `  verify { emit subject; }\n  integrate { emit shape; }\n`+
    `  choose { emit ${JSON.stringify('I choose to '+choice.verb+' this subject.')}; }\n`+
    `  return { emit "Held for review"; }\n  transcend { emit subject; }\n}`;
}
