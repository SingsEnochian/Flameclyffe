export const STROKE_KIND='watercolor.stroke/v1';
const SCALE_FIELDS=['density','spread'];
const unit=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1;
const keysMatch=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)
  &&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));

export function validateWordPainting(strokes){
  if(!Array.isArray(strokes)||strokes.length<1||strokes.length>8)throw new TypeError('Use one to eight brushstrokes');
  return strokes.map(stroke=>{
    if(!keysMatch(stroke,['kind','words','color','density','spread','points'])||stroke.kind!==STROKE_KIND
      ||typeof stroke.words!=='string'||!stroke.words.trim()||stroke.words.length>160
      ||typeof stroke.color!=='string'||!/^#[0-9a-f]{6}$/i.test(stroke.color)
      ||!SCALE_FIELDS.every(key=>unit(stroke[key]))
      ||!Array.isArray(stroke.points)||stroke.points.length<1||stroke.points.length>16
      ||!stroke.points.every(point=>Array.isArray(point)&&point.length===2&&point.every(unit)))
        throw new TypeError('A stroke needs words, hex pigment, density, spread and a normalised path');
    return {...stroke,color:stroke.color.toLowerCase(),points:stroke.points.map(point=>[...point])};
  });
}

