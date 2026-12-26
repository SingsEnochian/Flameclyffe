// Exhaustive safety checking for an explicitly enumerated finite transition model.
// No external effects. Proof is relative to the supplied model, not its host.
export function verifyFinite({states, initial, transitions, invariant, maxStates = 10000} = {}) {
  if (!Array.isArray(states) || !states.length || !states.every(s => typeof s === 'string' && s.length) ||
      new Set(states).size !== states.length || !Array.isArray(transitions) || typeof invariant !== 'function' ||
      !Number.isSafeInteger(maxStates) || maxStates < 1) throw new TypeError('Invalid finite model');
  const graph = new Map(states.map(s => [s, []]));
  if (!graph.has(initial)) throw new TypeError('Unknown initial state');
  for (const edge of transitions) {
    if (!graph.has(edge?.from) || !graph.has(edge?.to) || typeof edge.action !== 'string' || !edge.action) {
      throw new TypeError('Invalid finite transition');
    }
    graph.get(edge.from).push({from: edge.from, to: edge.to, action: edge.action});
  }
  const queue = [initial], parents = new Map([[initial, null]]);
  let examined = 0;
  for (let i = 0; i < queue.length; i++) {
    if (examined >= maxStates) return {verdict:'inconclusive', examined, discovered:parents.size, reason:'state budget'};
    const current = queue[i];
    const holds = invariant(current);
    examined++;
    if (holds !== true && holds !== false) throw new TypeError('Finite invariant must return boolean');
    if (!holds) {
      const trace = [];
      for (let at = current; parents.get(at);) {
        const edge = parents.get(at); trace.push(edge); at = edge.from;
      }
      return {verdict:'violated', examined, state:current, trace:trace.reverse()};
    }
    for (const edge of graph.get(current)) if (!parents.has(edge.to)) {
      parents.set(edge.to, edge); queue.push(edge.to);
    }
  }
  return {verdict:'proved', examined, reachable:parents.size};
}
