"""Blender 4.3 scene builder. No downloaded assets or network access."""
import bpy as b, math, random, sys, json, argparse
from math import sin,cos,pi,tau
from mathutils import Vector
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('--out',default='render')
p.add_argument('--state')
p.add_argument('--width',type=int,default=1600)
p.add_argument('--samples',type=int,default=24)
p.add_argument('--gpu',action='store_true')
p.add_argument('--draft',action='store_true')
a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
out=Path(a.out).resolve();out.mkdir(parents=True,exist_ok=True)
state={'lamps':[74,32,56,85],'keepers':[{'x':0},{'x':3}],'shutter':False,'wind':False,'tick':0}
if a.state:
 data=json.loads(Path(a.state).read_text(encoding='utf-8-sig'))
 if data['version']!='wayglass.hearth-watch.v1':raise ValueError('Unknown watch export')
 state=data['state']
 if not (len(state['lamps'])==4 and all(type(x)==int and 0<=x<=100 for x in state['lamps']) and len(state['keepers'])==2 and all(type(k['x'])==int and 0<=k['x']<=3 for k in state['keepers']) and type(state['tick'])==int and type(state['wind'])==type(state['shutter'])==bool):raise ValueError('Invalid watch state')
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=a.samples;sc.cycles.use_denoising=False
sc.cycles.sample_clamp_indirect=2;sc.cycles.max_bounces=4;sc.render.resolution_x=a.width;sc.render.resolution_y=round(a.width*9/16);sc.render.resolution_percentage=100
sc.render.filepath=str(out/'Hearthaven.png')
if a.gpu:
 prefs=b.context.preferences.addons['cycles'].preferences
 for backend in ('OPTIX','CUDA'):
  try:
   prefs.compute_device_type=backend;prefs.get_devices()
   if any(d.type==backend for d in prefs.devices):
    for d in prefs.devices:d.use=d.type==backend
    sc.cycles.device='GPU';break
  except Exception:continue
print('Render device',sc.cycles.device)
sc.world=b.data.worlds.new('Blue hour');sc.world.color=(.065,.115,.25)
random.seed(40);rng=random.uniform
def mat(n,c,m=0,r=.45,e=0):
 u=b.data.materials.new(n);u.use_nodes=True
 q=u.node_tree.nodes.get('Principled BSDF').inputs
 q['Base Color'].default_value=(*c,1);q['Metallic'].default_value=m;q['Roughness'].default_value=r
 if e:q['Emission Color'].default_value=(*c,1);q['Emission Strength'].default_value=e
 return u
wood=mat('Black walnut',(.14,.048,.02));gold=mat('Burnished brass',(.65,.32,.075),.78,.26)
dark=mat('Midnight iron',(.024,.044,.055),.58,.31);jade=mat('Malachite',(.023,.21,.18),.26,.3)
ivory=mat('Fired porcelain',(.88,.74,.51),.05,.19);tea=mat('Tea',(.12,.025,.004),.2,.08)
sea=mat('Tidal water',(.029,.16,.24),.55,.21)
star=mat('Star silver',(.67,.87,1),e=4);moon=mat('Pearl moon',(.78,.95,1),e=4)
sky=mat('Twilight',(.036,.08,.23),e=.65)
glint=mat('Sea glint',(.25,.68,1),e=1.35)
teal=mat('Peacock velvet',(.014,.29,.28));rust=mat('Autumn velvet',(.5,.095,.026))
flame=[mat('Wick'+str(i),(1,.43,.083),e=v*.112) for i,v in enumerate(state['lamps'])]
# Batch the handcrafted geometry by object and material for the real-time client.
groups={};part='Hall'
def mesh(m,vs,fs):
 v,f=groups.setdefault(part,{}).setdefault(m,([],[]));n=len(v);v.extend(vs);f.extend(tuple(n+i for i in face) for face in fs)
def lathe(m,x,y,z,profile,n=32,fold=0):
 v=[];f=[]
 for j,(h,r) in enumerate(profile):
  for i in range(n):
   t=tau*i/n;w=r*(1+fold*cos(10*t+j*.2));v.append((x+w*cos(t),y+w*sin(t),z+h))
   if j:
    k=j*n+i;l=j*n+(i+1)%n;f.append((k-n,l-n,l,k))
 mesh(m,v,f)
def orb(m,x,y,z,r,h=None,n=12):
 lathe(m,x,y,z,[((h or r)*sin(t),r*cos(t)) for t in [pi*(j/8-.5) for j in range(9)]],n)
def rod(m,A,B,r,n=8):
 A=Vector(A);B=Vector(B);d=(B-A).normalized();u=d.orthogonal().normalized()*r;w=d.cross(u)
 mesh(m,[tuple(P+u*cos(tau*i/n)+w*sin(tau*i/n)) for P in (A,B) for i in range(n)],[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
def line(m,pts,r):
 for A,B in zip(pts,pts[1:]):rod(m,A,B,r,6)
def box(m,x,y,z,w,d,h):
 mesh(m,[(x+i*w/2,y+j*d/2,z+k*h/2) for k in (-1,1) for j in (-1,1) for i in (-1,1)],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(2,6,7,3),(0,4,6,2)])
def light(n,pos,power,c,size,target=None):
 d=b.data.lights.new(n,'AREA' if target else 'POINT');d.energy=power;d.color=c
 ob=b.data.objects.new(n,d);sc.collection.objects.link(ob);ob.location=pos
 if target:d.shape='DISK';d.size=size;ob.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
 else:d.shadow_soft_size=size
def aim(ob,point):ob.rotation_euler=(Vector(point)-ob.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(0,-8,2.06));cam=b.context.object;cam.name='Threshold';cam.data.lens=34;cam.data.clip_end=250;aim(cam,(0,0,1.78));sc.camera=cam
# Seascape
box(sky,0,80,8,136,.3,105)
for i in range(580):
 x=rng(-43,43);z=rng(1,26);r=rng(.015,.082)
 mesh(star,[(x-r,68,z),(x,68,z-r),(x+r,68,z),(x,68,z+r)],[(0,1,2,3)])
orb(moon,3.2,49,8.1,2.25,n=64)
for j in range(3):
 y=34-j*9;m=mat('Headland'+str(j),(.032-j*.012,.08-j*.03,.18-j*.07),e=.55)
 for side in [-1,1]:
  for i in range(40):
   x=side*(i*.011+.155+j*.06)*(y+8)
   h=(.03+.008*i)*(.64+.13*sin(i*.4)+rng(-.08,.08))*(y+8)
   lathe(m,x,y,-2,[(0,2.1),(2+h*.6,1.2),(2+h,.06)],7)
box(sea,0,34,-1.1,96,68,.1)
for i in range(1400):
 y=rng(1,65);x=rng(-.53,.53)*(y+8);w=rng(.025,.48)
 if abs(x-.056*(y+8))<rng(.06,1.5) and i%2==0:m=glint
 else:m=sea
 mesh(m,[(x-w,y,-1.04),(x,y-.065,-1.04),(x+w,y,-1.04),(x,y,-1.02+rng(0,.075))],[(0,1,3),(1,2,3)])
# Stonewood arcade
for i in range(-16,17):box(wood,i*.34,-2.3,-.08,.333,7.8,.16)
for z in [.09,.69,.74]:rod(gold if z==.69 else wood,(-5,1,z),(5,1,z),.021 if z==.69 else .055)
for i in range(-12,13):
 lathe(dark,i*.42,1,0,[(0,.05),(.25,.025),(.5,.04),(.7,.026)],10)
 orb(gold,i*.42,1,.5,.048)
for side in (-1,1):
 for x,y in [(side*3.86,-.13),(side*4.48,1)]:
  lathe(wood,x,y,0,[(0,.41),(.25,.39),(.38,.29),(.48,.24),(2.7,.23),(2.96,.33),(3.1,.47),(5,.48)],48,.045)
  for z in [.19,.41,.52,2.68,2.79,2.93]:
   lathe(gold,x,y,z,[(-.032,.29 if z<2.9 else .38),(0,.31 if z<2.9 else .41),(.032,.29 if z<2.9 else .38)])
  for k in range(8):
   line(gold,[(x+.252*cos(k*pi/4+.5*sin(t)),y+.252*sin(k*pi/4+.5*sin(t)),.5+t*.18) for t in [i*.18 for i in range(69)]],.011)
 for i in range(52):
  z=rng(.1,2.8);x=side*rng(3.42,3.96)
  mesh(jade,[(x,-.43,z-.13),(x+.08,-.46,z+.02),(x+.04,-.43,z+.14),(x-.06,-.48,z)],[(0,1,2,3)])
for j in range(8):
 line(wood if j%3 else gold,[(4*cos(t),-.14+j*.035,1.97+(2.12+j*.092)*sin(t)) for t in [pi*i/80 for i in range(81)]],.07 if j%3 else .023)
for i in range(49):
 t=pi*i/48;orb(gold,3.98*cos(t),-.23,1.94+2.12*sin(t),.04)
# Lamps
for i,x in enumerate([-2.95,-1.43,1.43,2.95]):
 z=2.48 if i in (0,3) else 3.03
 rod(gold,(x,0,z+.3),(x,0,5),.013)
 for j in range(7):orb(gold,x,0,z+.39+j*.074,.034,.047)
 lathe(flame[i],x,0,z,[(-.24,.01),(-.16,.118),(0,.144),(.17,.105),(.24,.01)],12)
 for sign in [-1,1]:
  for h,r in [(.168,.152),(.19,.156),(.28,.06)]:
   lathe(gold,x,0,z+sign*h,[(-.011,r),(0,r+.009),(.011,r)],12)
  lathe(dark,x,0,z,[tuple(q) for q in sorted([(sign*.192,.157),(sign*.277,.061),(sign*.32,.008)])],12)
  orb(gold,x,0,z+sign*.333,.04,.075)
 for j in range(8):
  t=tau*j/8
  for f in [-1,1]:
   line(gold,[(x+.164*cos(t+f*.4*sin(pi*k/10)),.164*sin(t+f*.4*sin(pi*k/10)),z-.18+.036*k) for k in range(11)],.007)
 light('Lantern'+str(i),(x,-.24,z),state['lamps'][i]*.6,(1,.38,.095),.32)
# Screen and keepers
part='Screen';box(jade,0,.18,1.4,.73,.15,2.8)
for x in (-.37,.37):box(gold,x,.18,1.45,.04,.19,2.9)
for i in range(4):line(gold,[(0,.07,i*.65+.1),(.29,.07,i*.65+.42),(0,.07,i*.65+.74),(-.29,.07,i*.65+.42),(0,.07,i*.65+.1)],.016)
for i,m in enumerate([teal,rust]):
 part='Keeper'+str(i)
 for side in [-1,1]:
  orb(dark,side*.115,-.08,.075,.125,.082)
  rod(m,(side*.18,0,.85),(side*.31,-.08,.48),.105,18)
  orb(wood,side*.31,-.1,.45,.078,.098)
 lathe(m,0,0,0,[(.09,.33),(.13,.335),(.32,.285),(.6,.205),(.84,.25),(.91,.19),(.96,.08)],64,.09)
 lathe(gold,0,0,0,[(.12,.341),(.145,.34)],64,.09)
 orb(m,0,.02,1.12,.268,.32,32)
 orb(dark,0,-.098,1.095,.212,.242,32)
 for j in range(3):
  line(gold if j==1 else m,[(.206*cos(t),-.199-j*.003,1.12+.247*sin(t)) for t in [tau*k/48 for k in range(49)]],.015 if j==1 else .023)
 for side in [-1,1]:orb(star,side*.078,-.295,1.11,.016,.027)
 for j in range(4):
  line(m,[(.27*cos(t),.26*sin(t),.9+.03*j+.08*sin(t)) for t in [tau*k/32 for k in range(33)]],.033)
 orb(gold,0,-.29,.83,.065,.08);orb(jade,0,-.33,.83,.044)
part='Hall'
# Tea table
lathe(wood,0,-2.38,0,[(0,.65),(.54,.29),(.69,1.28),(.79,1.32),(.82,1.28),(.82,0)],96)
for r in [1.02,1.06,1.23,1.26]:lathe(gold,0,-2.38,.822,[(0,r),(.001,r-.009)],96)
for i in range(72):
 t=tau*i/72;orb(jade,1.15*cos(t),-2.38+1.15*sin(t),.823,.039,.006,8)
for i,x in enumerate([-.84,-.3,.3,.84]):
 y=-2.42 if abs(x)>.5 else -2.13
 lathe(ivory,x,y,.83,[(0,0),(.008,.14),(.041,.206),(.038,.17),(.021,0)],40)
 lathe(ivory,x,y,.85,[(0,.067),(.015,.078),(.07,.112),(.146,.127),(.15,.12),(.04,.08)],48)
 lathe(tea,x,y,.85,[(.132,.119),(.132,0)],48)
 for z,r in [(.999,.126),(.979,.125),(.864,.078)]:lathe(gold,x,y,z,[(0,r),(.006,r)],48)
 line(ivory,[(x+.125+.06*cos(t),y,.929+.05*sin(t)) for t in [i*.18-2 for i in range(25)]],.013)
 for j in range(14):
  t=j*tau/14;orb(jade,x+.119*cos(t),y+.119*sin(t),.946,.01,.019,8)
light('Hearth',(-2,-4,3),310,(1,.46,.19),3,(0,0,.7))
light('Moonwash',(1,2,4),520,(.25,.61,1),4,(0,-1,.4))
light('Table',(2,-3,2.6),105,(1,.69,.37),2,(0,-2,.75))
# Two distant settlements across the inlet
window=mat('Village lamps',(1,.5,.14),e=3)
for side in (-1,1):
 for k in range(24):
  x=side*rng(3.3,7.1);z=rng(-.44,-.15)+.13*(abs(x)-3.3)
  orb(window,x,9,z,rng(.009,.026),n=6)
# Compass inlaid into the tea table
for k in range(16):
 t=k*pi/8
 def compass(r,off=0):return (r*cos(t+off),-2.38+r*sin(t+off),.826)
 mesh(gold,[compass(.08),compass(.24,-.17),compass(.73 if k%2==0 else .41),compass(.24,.17)],[(0,1,2,3)])
lathe(jade,0,-2.38,.827,[(0,.14),(.01,.12),(.01,0)],32)
# Thorn and leaf tracery across the inner arch
for i in range(38):
 t=pi*(i+.5)/38
 x=3.94*cos(t);z=1.96+2.04*sin(t)
 for side in [-1,1]:
  def vine(u,v):return (x-u*sin(t)+v*cos(t),-.245,z+u*cos(t)+v*sin(t))
  mesh(jade,[vine(0,0),vine(.065*side,-.075),vine(.151*side,-.075),vine(.088*side,-.012)],[(0,1,2,3)])
  rod(gold,vine(0,0),vine(.151*side,-.075),.007,5)

objects={}
for name,items in groups.items():
 vs=[];fs=[];indices=[]
 for idx,(m,(v,f)) in enumerate(items.items()):
  n=len(vs);vs.extend(v);fs.extend(tuple(k+n for k in face) for face in f);indices.extend([idx]*len(f))
 me=b.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update()
 for m in items:me.materials.append(m)
 me.polygons.foreach_set('material_index',indices)
 ob=b.data.objects.new(name,me);sc.collection.objects.link(ob);objects[name]=ob
 if name.startswith('Keeper'):
  i=int(name[-1]);ob.location=([-2.7,-1.43,1.43,2.7][state['keepers'][i]['x']]+(.24 if i else -.24),-.18 if i else .16,0)
if not a.draft:
 b.ops.export_scene.gltf(filepath=str(out/'Hearthaven.glb'),export_format='GLB',export_cameras=True,export_lights=True,export_yup=True)
objects['Screen'].hide_render=objects['Screen'].hide_viewport=not state['shutter']
def nodes(m):
 return m.node_tree.nodes,m.node_tree.links.new,m.node_tree.nodes.get('Principled BSDF').inputs
for m,scale,strength in [(wood,(1,10,2),.4),(sea,(1,9 if state['wind'] else 16,1),.55),(gold,(4,4,4),.14),(teal,(24,24,24),.23),(rust,(24,24,24),.23)]:
 n,wire,q=nodes(m)
 coord=n.new('ShaderNodeTexCoord');mul=n.new('ShaderNodeVectorMath');mul.operation='MULTIPLY';mul.inputs[1].default_value=scale
 wire(coord.outputs['Object'],mul.inputs[0]);noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=3;noise.inputs['Detail'].default_value=5;wire(mul.outputs[0],noise.inputs[0])
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=.055 if m==sea else .006
 wire(noise.outputs[0],bump.inputs['Height']);wire(bump.outputs[0],q['Normal'])
 if m==wood:
  ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.3;ramp.color_ramp.elements[0].color=(.026,.009,.006,1);ramp.color_ramp.elements[1].position=.7;ramp.color_ramp.elements[1].color=(.25,.085,.032,1)
  wire(noise.outputs[0],ramp.inputs[0]);wire(ramp.outputs[0],q['Base Color'])
n,wire,q=nodes(sky);v=n.new('ShaderNodeTexCoord');sep=n.new('ShaderNodeSeparateXYZ');wire(v.outputs['Generated'],sep.inputs[0]);ramp=n.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].position=.444;ramp.color_ramp.elements[0].color=(.86,.26,.15,1);ramp.color_ramp.elements[1].position=.63;ramp.color_ramp.elements[1].color=(.004,.013,.062,1)
ramp.color_ramp.elements.new(.505).color=(.11,.2,.45,1);wire(sep.outputs[2],ramp.inputs[0]);wire(ramp.outputs[0],q['Emission Color'])
sc.use_nodes=True;tree=sc.node_tree;tree.nodes.clear();layers=tree.nodes.new('CompositorNodeRLayers');glow=tree.nodes.new('CompositorNodeGlare');glow.glare_type='FOG_GLOW';glow.size=7;glow.threshold=1.3
tree.links.new(layers.outputs[0],glow.inputs[0]);tree.links.new(glow.outputs[0],tree.nodes.new('CompositorNodeComposite').inputs[0])
if not a.draft:b.ops.wm.save_as_mainfile(filepath=str(out/'Hearthaven.blend'),compress=True)
b.ops.render.render(write_still=True)
