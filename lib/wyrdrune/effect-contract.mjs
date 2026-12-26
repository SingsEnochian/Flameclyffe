// Portable, opt-in may-effect analysis for canonical WTL IR v0.1.
// Host scope is authority supplied by the caller, never by WTL source.
const routeKey = (provider, operation) => JSON.stringify([provider, operation]);
const isName = value => typeof value === 'string' && value.length > 0;
const literalName = node => node?.k === 'literal' && isName(node.v) ? node.v : null;

export function inspectEffects(ir) {
  if (ir?.schema !== 'wyrdrune.ir/v0.1' || !Array.isArray(ir.units)) throw new TypeError('Invalid WTL IR');
  const sites = [];
  function walk(node, location) {
    if (!node || typeof node !== 'object') return;
    if (node.k === 'literal') return;
    if (node.k === 'call' && (node.name === 'bridge' || node.name === 'realise')) {
      const route = node.name === 'realise' ? ['media', 'realise'] :
        [literalName(node.args?.[0]), literalName(node.args?.[1])];
      sites.push(Object.freeze({
        ...location, route: Object.freeze(route),
        dynamic: route.some(name => name === null),
        illegal: !!location.operator || (node.name === 'realise' && location.phase !== 'transcend'),
      }));
    }
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) for (const item of child) walk(item, location);
      else if (child && typeof child === 'object') walk(child, location);
    }
  }
  for (const operator of ir.operators ?? []) walk(operator.body, {operator: operator.name});
  for (const [unit, entry] of ir.units.entries()) {
    for (const {phase, body} of entry.phases) {
      for (const [statement, node] of body.entries()) walk(node, {unit, phase, statement});
    }
  }
  const routes = new Map();
  for (const site of sites) if (!site.dynamic) routes.set(routeKey(...site.route), site.route);
  return Object.freeze({schema:'wyrdrune.effects/v0.1', sourceHash: ir.sourceHash,
    routes: Object.freeze([...routes.values()]), sites: Object.freeze(sites)});
}

export function bindEffectScope(ir, effectScope) {
  if (!Array.isArray(effectScope)) throw new TypeError('effectScope must be an array of [provider, operation] pairs');
  const allowed = new Set();
  for (const route of effectScope) {
    if (!Array.isArray(route) || route.length !== 2 || !route.every(isName)) throw new TypeError('Invalid WTL effect route');
    if (['__proto__','prototype','constructor'].some(name => route.includes(name))) throw new TypeError('Unsafe WTL effect route');
    allowed.add(routeKey(...route));
  }
  const report = inspectEffects(ir);
  const permits = (provider, operation) => allowed.has(routeKey(provider, operation));
  for (const site of report.sites) {
    if (site.illegal) throw new Error('WTL effect forbidden in operator or phase');
    if (site.dynamic) throw new Error('WTL effect route must be static in scoped execution');
    if (!permits(...site.route)) throw new Error('WTL effect outside scope: ' + site.route.join('.'));
  }
  return Object.freeze({report, permits});
}
