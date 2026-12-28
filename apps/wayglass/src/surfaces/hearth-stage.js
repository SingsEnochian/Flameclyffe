import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function stage(container, bytes, lost) {
  const gltf=await new GLTFLoader().parseAsync(bytes,'');
  const scene=gltf.scene, camera=gltf.cameras[0], find=n=>scene.getObjectByName(n);
  const materials=new Map(), geometry=new Set();
  scene.traverse(node=>{
    if(node.isLight) node.visible=false;
    if(node.isMesh){
      geometry.add(node.geometry);
      for(const m of [].concat(node.material)) materials.set(m.name,m);
    }
  });
  if(!camera||!find('Hall')||!find('Screen')||!find('Keeper0')||!find('Keeper1')) throw Error('Check the Hearthaven asset version');
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
  const canvas=renderer.domElement;
  canvas.style.cssText='width:100%;height:auto;display:block;aspect-ratio:16/9;border-radius:14px;touch-action:pan-y';
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Moonlit Hearthaven. Drag horizontally to lean, or use the view slider.');
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.22;
  scene.background=new T.Color(0x102446);
  scene.add(new T.HemisphereLight(0xc4deff,0xffc6a6,.58));
  const sun=new T.DirectionalLight(0xffdaab,.84);
  sun.position.set(-4,6,4);scene.add(sun);
  const rim=new T.DirectionalLight(0x7ecbff,1.55);
  rim.position.set(3,5,-3);scene.add(rim);
  const brass=materials.get('Burnished brass');
  if(brass)brass.metalness=.52;
  const sky=materials.get('Twilight');
  if(sky){
    const data=new Uint8Array([209,101,76,255,75,119,185,255,22,43,92,255,5,14,42,255]);
    const map=new T.DataTexture(data,1,4);
    map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
    sky.emissive.set(0xffffff);sky.emissiveMap=map;sky.emissiveIntensity=.85;sky.color.set(0);
    sky.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvEmissiveMapUv = vec2(0.5, (position.y - 1.0)/21.0);')};
  }
  const lights=[-2.95,-1.43,1.43,2.95].map((x,i)=>{
    const light=new T.PointLight(0xffab4d,0,5);
    light.position.set(x,i===0||i===3?2.48:3.03,.28);scene.add(light);
    return light;
  });
  for(const [name,m] of materials){
    if(name.startsWith('Headland'))m.color.multiplyScalar(.07);
  }
  const weather={value:0},clock={value:0};
  for(const name of ['Black walnut','Tidal water']){
    const m=materials.get(name);
    m.customProgramCacheKey=()=>name;
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{weather,clock});
      shader.vertexShader='varying vec3 localPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPos=position;');
      const grain=`
        float t=localPos.x*32.+localPos.y*6.+sin(localPos.z*3.+sin(localPos.x*8.))*1.6;
        float vein=.65+.10*sin(t)+.11*sin(t*3.3+sin(t))+.06*sin(8.*t);
        diffuseColor.rgb*=vein;
      `;
      const waves=`
        float w=localPos.z*(25.+weather*3.)+sin(localPos.x*12.)+clock;
        float band=sin(w)*sin(4.*w+localPos.x*3.);
        float path=(localPos.x-.056*(8.-localPos.z)+band*.58)/(1.-localPos.z*.065);
        totalEmissiveRadiance+=vec3(.25,.59,.92)*exp(-path*path*1.8)*(.34+.32*band);
        diffuseColor.rgb*=.45+.18*band;
      `;
      shader.fragmentShader='varying vec3 localPos;uniform float weather,clock;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(name==='Black walnut'?grain:waves));
    };
  }
  const glow=document.createElement('canvas');glow.width=glow.height=128;
  const ctx=glow.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'white');g.addColorStop(.26,'rgba(255,255,255,.46)');g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const haze=new T.CanvasTexture(glow);
  const halos=lights.map(l=>{
    const mat=new T.SpriteMaterial({map:haze,color:0xff9622,blending:T.AdditiveBlending,depthWrite:false});
    const sprite=new T.Sprite(mat);sprite.position.copy(l.position);sprite.scale.setScalar(1.6);scene.add(sprite);return sprite;
  });
  const feet=[0,1].map(()=>{
    const mat=new T.MeshBasicMaterial({map:haze,transparent:true,color:0x000000,depthWrite:false});
    const shadow=new T.Mesh(new T.PlaneGeometry(1.3,1.1),mat);shadow.rotation.x=-Math.PI/2;
    scene.add(shadow);return shadow;
  });
  camera.aspect=16/9;camera.updateProjectionMatrix();
  let disposed=false;
  function draw(){if(!disposed)renderer.render(scene,camera)}
  function lean(n){camera.position.x=n*.54;camera.lookAt(0,1.78,0);draw()}
  function paint(s){
    weather.value=Number(s.wind);clock.value=(s.tick%200)*.15;
    s.keepers.forEach((k,i)=>{
      const obj=find('Keeper'+i);
      obj.position.x=[-2.7,-1.43,1.43,2.7][k.x]+(i?.24:-.24);
      feet[i].position.set(obj.position.x,.005,obj.position.z);
      obj.rotation.y=k.goal===null?(i?-.22:.22):Math.sign(k.goal-k.x)*.72;
    });
    find('Screen').visible=s.shutter;
    lights.forEach((l,i)=>{
      halos[i].material.opacity=s.lamps[i]/125;
      l.intensity=s.lamps[i]*.075;
      const wick=materials.get('Wick'+i);
      wick.emissive.setRGB(1,.43,.083);wick.emissiveIntensity=s.lamps[i]*.105;
      wick.color.setRGB(.018,.009,.002);
    });
    draw();
  }
  function resize(){const w=Math.max(320,Math.min(1600,Math.round(container.clientWidth*Math.min(2,devicePixelRatio))));renderer.setSize(w,Math.round(w*9/16),false);draw()}
  const observer=new ResizeObserver(resize);
  container.replaceChildren(canvas);observer.observe(container);
  canvas.addEventListener('webglcontextlost',lost);
  return {paint,lean,canvas,destroy(){
    disposed=true;observer.disconnect();canvas.removeEventListener('webglcontextlost',lost);
    geometry.forEach(g=>g.dispose());materials.forEach(m=>{m.emissiveMap?.dispose();m.dispose()});
    haze.dispose();halos.forEach(o=>o.material.dispose());feet.forEach(o=>{o.geometry.dispose();o.material.dispose()});
    renderer.dispose();canvas.remove();
  }};
}
