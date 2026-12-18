import { createWyrdruneRuntime } from '../../../lib/wyrdrune/runtime.mjs';

import { STROKE_KIND, validateWordPainting } from './watercolor-stroke-schema.mjs';
export { STROKE_KIND, validateWordPainting };
const runtime=createWyrdruneRuntime({hashSource:()=> 'watercolour-local-projection'});

// Execute only the local score. The runtime receives no device or network bridges.
export async function readWordPainting(source){
  if(!source?.includes('"'+STROKE_KIND+'"'))return null;
  if(source.length>6000)throw new RangeError('Brush score exceeds the source limit');
  const program=runtime.compile(source);
  if(program.units.length!==1||program.units[0].scope==='carried')
    throw new TypeError('Brush scores use a single plain Möbius');
  const result=await runtime.execute(program,{maxOperations:1200});
  return validateWordPainting(result.output.filter(value=>value?.kind===STROKE_KIND));
}

// Interpolate in fluid-grid units so sparse input points still make a continuous stroke.
export function pressWordPainting(fluid,strokes,{wet=false}={}){
  for(const {color,density,spread,points} of strokes){
    const radius=.012+spread*.105;
    let [previousX,previousY]=points[0];
    for(const [x,y] of points){
      const dx=x-previousX,dy=y-previousY;
      const distance=Math.hypot(dx*fluid.width,dy*fluid.height);
      const count=Math.max(1,Math.ceil(distance/(radius*Math.min(fluid.width,fluid.height))));
      for(let step=1;step<=count;step++){
        const t=step/count;
        fluid.inject({x:previousX+dx*t,y:previousY+dy*t,color,radius:radius*(wet?1:.85),
          amount:wet?.23+density*.43:.28+density*1.3,dx:wet?dx*.35:0,dy:wet?dy*.35:0});
      }
      previousX=x;previousY=y;
    }
  }
}
