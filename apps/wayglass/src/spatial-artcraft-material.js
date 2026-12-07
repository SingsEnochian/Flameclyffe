import * as THREE from 'three';
import baseColorUrl from './materials/artcraft/obsidian-basecolor.png?url';
import roughnessUrl from './materials/artcraft/obsidian-roughness.png?url';
import metallicUrl from './materials/artcraft/obsidian-metallic.png?url';

// MaterialCraft owns the authored PBR maps. Wayglass owns the light and lifecycle.
export function installSpatialArtcraftMaterial(host,{scope=globalThis}={}){
  const field=scope.document.createElement('div');
  field.className='spatial-artcraft-field';
  field.setAttribute('aria-hidden','true');
  host.append(field);
  let renderer;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,powerPreference:'low-power'});}
  catch{field.remove();host.dataset.materialStatus='webgl-unavailable';return {pause(){},destroy(){}};}
  renderer.setClearColor(0,0);
  renderer.setPixelRatio(Math.min(scope.devicePixelRatio||1,1));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden','true');
  field.append(renderer.domElement);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(34,1,.1,100);
  camera.position.set(0,0,4.25);
  const loader=new THREE.TextureLoader();
  const color=loader.load(baseColorUrl,render);
  color.colorSpace=THREE.SRGBColorSpace;
  const roughness=loader.load(roughnessUrl,render);
  const metallic=loader.load(metallicUrl,render);
  const geometry=new THREE.SphereGeometry(1.1,64,48);
  const material=new THREE.MeshStandardMaterial({map:color,roughnessMap:roughness,metalnessMap:metallic,
    roughness:.38,metalness:.64});
  const sculpture=new THREE.Mesh(geometry,material);
  sculpture.rotation.set(.14,-.4,0);
  scene.add(sculpture);
  scene.add(new THREE.AmbientLight(0x92bac1,1.25));
  const key=new THREE.PointLight(0xb6f6e8,70,12);key.position.set(2.4,2.1,2.8);scene.add(key);
  const rim=new THREE.PointLight(0xf3c98e,28,10);rim.position.set(-2.3,-1.1,1.4);scene.add(rim);
  const motion=scope.matchMedia?.('(prefers-reduced-motion: reduce)');
  let paused=false,frame=0,last=0,destroyed=false,contextLost=false;
  const frameInterval=1000/30;
  function size(){
    if(destroyed||contextLost||scope.document.hidden)return;
    const width=Math.max(1,Math.round(field.clientWidth)),height=Math.max(1,Math.round(field.clientHeight));
    camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height,false);render();
  }
  function render(){if(!destroyed&&!contextLost&&!scope.document.hidden)renderer.render(scene,camera);}
  function tick(time){
    frame=0;
    if(paused||destroyed||contextLost||scope.document.hidden||motion?.matches)return;
    if(time-last<frameInterval){frame=scope.requestAnimationFrame(tick);return;}
    const delta=Math.min(50,time-last);last=time;
    sculpture.rotation.y+=delta*.000075;
    key.position.x=2.4+Math.sin(time*.00028)*.55;
    render();frame=scope.requestAnimationFrame(tick);
  }
  function start(){if(!paused&&!destroyed&&!contextLost&&!scope.document.hidden&&!motion?.matches&&!frame){
    last=scope.performance?.now?.()||0;frame=scope.requestAnimationFrame(tick);
  }else render();}
  function stop(){if(frame)scope.cancelAnimationFrame(frame);frame=0;render();}
  const onVisibility=()=>{if(scope.document.hidden)stop();else{size();start();}};
  const onMotion=()=>motion?.matches?stop():start();
  function onContextLost(event){event.preventDefault();contextLost=true;stop();host.dataset.materialStatus='context-lost';}
  function onContextRestored(){if(destroyed)return;contextLost=false;host.dataset.materialStatus='rendering';size();start();}
  const observer=typeof scope.ResizeObserver==='function'?new scope.ResizeObserver(size):null;
  observer?.observe(field);
  renderer.domElement.addEventListener('webglcontextlost',onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored',onContextRestored);
  scope.document.addEventListener('visibilitychange',onVisibility);
  motion?.addEventListener?.('change',onMotion);
  scope.addEventListener?.('pagehide',destroy,{once:true});
  size();start();host.dataset.materialStatus='rendering';
  function destroy(){
    if(destroyed)return;stop();destroyed=true;observer?.disconnect();
    renderer.domElement.removeEventListener('webglcontextlost',onContextLost);
    renderer.domElement.removeEventListener('webglcontextrestored',onContextRestored);
    scope.document.removeEventListener('visibilitychange',onVisibility);
    motion?.removeEventListener?.('change',onMotion);
    scope.removeEventListener?.('pagehide',destroy);
    geometry.dispose();material.dispose();color.dispose();roughness.dispose();metallic.dispose();renderer.dispose();field.remove();
  }
  return {pause(){paused=true;stop();},resume(){paused=false;start();},destroy};
}
