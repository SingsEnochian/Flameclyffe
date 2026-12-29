import withnessSource from '../../../lib/wyrdrune/with-001.wtl?raw';
import {animateWyrdruneCypher} from './wyrdrune-cypher.js';

// WITH-001 is an existing canonical WTL expression. This component renders
// its deterministic reading only; it never executes the source or plays audio.
export function animateSpatialWithness(container,{scope=globalThis}={}){
  return animateWyrdruneCypher(container,{
    source:withnessSource,
    scope,
    steps:12,
    frameMs:40,
    overlap:.9,
    staggerCapMs:1500,
  });
}
