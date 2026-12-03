// One preference owner for both the shared material surfaces and optical field.
export const LIVING_MATERIAL_THEMES=Object.freeze({
  mythogenesis:'Mythogenesis · Plumglass','obsidian-weave':'Obsidian Weave',
  stonewood:'Stonewood',aetherglass:'Aetherglass','living-pigment':'Living Pigment',starweather:'Starweather',
});
export const DEFAULT_LIVING_MATERIAL='mythogenesis';
export function readLivingMaterialTheme(scope=globalThis){
  try{const value=scope.localStorage?.getItem('wayglass.livingTheme');
    if(Object.hasOwn(LIVING_MATERIAL_THEMES,value))return value;
  }catch{/* Storage failure must not prevent the material architecture loading. */}
  return DEFAULT_LIVING_MATERIAL;
}
export function applyLivingMaterialTheme(theme,{root=globalThis.document?.documentElement,scope=globalThis}={}){
  if(!Object.hasOwn(LIVING_MATERIAL_THEMES,theme))throw Error('Unknown living material');
  if(!root?.dataset)throw Error('Material root required');
  root.dataset.wgMaterialArchitecture='faeberpunk';
  root.dataset.wgMaterialVersion='1';
  root.dataset.wgLivingTheme=theme;
  try{scope.localStorage?.setItem('wayglass.livingTheme',theme);}catch{}
  if(typeof scope.CustomEvent==='function')scope.dispatchEvent?.(new scope.CustomEvent('wayglass:living-theme',{detail:{theme}}));
  return theme;
}
export function installMaterialLayout({helm,dock,root=globalThis.document?.documentElement,scope=globalThis}){
  let previous='';
  const measure=()=>{
    const content=scope.document?.querySelector?.('#app'),h=helm.getBoundingClientRect?.(),c=content?.getBoundingClientRect?.();
    const beside=h&&c&&h.right<=c.left+1;
    const value=Math.ceil((beside?0:helm.offsetHeight)+dock.offsetHeight+64)+'px';
    if(value!==previous){root.style.setProperty('--wg-chrome-space',value);previous=value;}
  };
  const observer=typeof scope.ResizeObserver==='function'?new scope.ResizeObserver(measure):null;
  observer?.observe(helm);observer?.observe(dock);scope.addEventListener?.('resize',measure);measure();
  return ()=>{observer?.disconnect();scope.removeEventListener?.('resize',measure);};
}
