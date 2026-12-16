import bpy as b, math as m, os
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
b.ops.import_scene.gltf(filepath=os.path.abspath('cinematic.glb'))
b.ops.object.select_all(action='DESELECT')
sc.render.engine='CYCLES'
sc.cycles.samples=64
sc.cycles.use_denoising=False
sc.cycles.max_bounces=6
sc.render.resolution_x=1920;sc.render.resolution_y=1080;sc.render.resolution_percentage=100
sc.render.fps=24;sc.frame_start=1;sc.frame_end=288
sc.world=b.data.worlds.new('云海摄影棚')
sc.world.use_nodes=True
nt=sc.world.node_tree
bg=nt.nodes.get('Background')
env=nt.nodes.new('ShaderNodeTexEnvironment')
env.location=(-440,250)
env.image=b.data.images.load(os.path.abspath('air.jpg'))
nt.links.new(env.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.88
def col(n):
 c=b.data.collections.new(n);sc.collection.children.link(c);return c
groups=[col(n) for n in ['01  放映机车','02  影院','03  观景厅','04  群岛环线','05  光源与机位']]
def add(o,c):
 for cc in list(o.users_collection):cc.objects.unlink(o)
 c.objects.link(o)
import json
trial=json.load(open('trial.json'))
samples=trial['states']
import numpy as np
keys=json.load(open('keys.json'));steps=keys['steps'];N=len(steps)
assert len(samples)==N
sc.frame_end=N
def curve(owner,prop,values,label,index=0):
 if owner.animation_data is None:owner.animation_data_create()
 if not owner.animation_data.action:owner.animation_data.action=b.data.actions.new(label)
 fc=owner.animation_data.action.fcurves.new(data_path=prop,index=index)
 fc.keyframe_points.add(len(values))
 fc.keyframe_points.foreach_set('co',np.column_stack((np.arange(1,len(values)+1),values)).astype('float32').ravel())
 for key in fc.keyframe_points:key.interpolation='LINEAR'
 fc.update()
car_names=['01 蒸汽机车','02 影院客车','03 车尾观景厅']
cars=[b.data.objects[title] for title in car_names]
for i,ob in enumerate(cars):
 ob.rotation_mode='QUATERNION'
 xy=np.array([row[1][i][0] for row in steps])
 rot=np.array([row[1][i][1] for row in steps])
 for k in range(1,N):
  if np.dot(rot[k-1],rot[k])<0:rot[k]*=-1
 for k in range(3):curve(ob,'location',xy[:,k],ob.name+' · 环线',k)
 for k in range(4):curve(ob,'rotation_quaternion',rot[:,k],ob.name+' · 环线',k)
 prop='rail_distance'+str(i)
 sc[prop]=0.0
 curve(sc,'["'+prop+'"]',[row[1][i][2] for row in steps],'环线 · 各节里程')
for tag,x in zip(['海岸灯塔','瀑布岛','山间隧道','云间站','胶片光环','天文台','云海俯冲','出云'],keys['stopsAt'].values()):
 sc.timeline_markers.new(tag,frame=1+int(np.argmin(np.abs(np.array([row[0] for row in steps])-x))))
def driver(o,path,i,expr):
 d=o.driver_add(path,i).driver;d.type='SCRIPTED'
 if 'travel' in expr:
  v=d.variables.new();v.name='travel';v.type='SINGLE_PROP'
  v.targets[0].id_type='SCENE';v.targets[0].id=sc;v.targets[0].data_path='["rail_distance'+str(carID)+'"]'
 d.expression=expr
def bind_panel(ob,idx):
 height=1.718 if idx<12 else 1.216
 pinned=height*trial['buckle']
 bound=0
 for m in ob.children:
  if m.type!='MESH' or not m.active_material:continue
  if m.active_material.name not in ['Opera velour','Braided silk']:continue
  if min(v.co.z for v in m.data.vertices)>-.91*height:continue
  if m.data.users>1:m.data=m.data.copy()
  base=m.shape_key_add(name='原形',from_mix=False)
  flex=m.shape_key_add(name='帘摆惯性',from_mix=False)
  flex.slider_min=-1;flex.slider_max=1
  for v,dst in zip(base.data,flex.data):
   u=max(0,min(1,(-v.co.z-pinned)/(height-pinned)))
   dst.co.x=v.co.x+trial['limit']*u*u
  curve(m.data.shape_keys,flex.path_from_id('value'),[s['hems'][idx]/trial['limit'] for s in samples],'束帘 %02d · 惯性'%(idx+1))
  bound+=1
 assert bound==3,(ob.name,bound,[(k.name,k.dimensions[:]) for k in ob.children])
 ob['hem_index']=idx
panels=sorted([o for o in sc.objects if o.name.startswith('束帘')],key=lambda o:o.name)
assert len(panels)==16
for idx,p in enumerate(panels):
 assert abs(p.location.z-(3.563 if idx<12 else 3.03))<.02
 bind_panel(p,idx)
print("Pinned panels:",len(panels),flush=True)
def yturn(o):
 r=o.rotation_euler.copy();o.rotation_mode='XYZ';o.rotation_euler=(0,0,0)
speed='travel'
arms=0;wheels=0
for ob in list(sc.objects):
 q=ob
 while q.parent and not q.parent.name.startswith('逐帧号'):q=q.parent
 carID=car_names.index(q.name) if q.name in car_names else 0
 if q.name in car_names:add(ob,groups[carID])
 if ob.type=='EMPTY':
  ob.empty_display_size=.075
 if ob.name.startswith(('胶片动轮','走行轮')):
  yturn(ob);r=round(ob.location.z,4)
  t0=-m.pi/2 if ob.name.startswith('胶片动轮 L') else 0
  driver(ob,'rotation_euler',1,f'{speed}/{r}+({t0})')
  wheels+=1
 if ob.name.startswith('偏心连杆'):
  a=m.pi/2 if ob.name.endswith('-1') else 0
  driver(ob,'location',0,f'1.23+0.34*sin({a}-{speed}/1.02)')
  driver(ob,'location',2,f'1.02-0.34*cos({a}-{speed}/1.02)')
  arms+=1
 if ob.name.startswith('指针 '):
  yturn(ob);th=[.736,-.33,-1.026][int(ob.name[-1])];driver(ob,'rotation_euler',1,f'{th}+0.024*sin({speed}*5)')
 if ob.name.startswith('调节手柄'):
  yturn(ob);ob.rotation_euler.y=-.056
print('TRAIN',wheels,arms,flush=True)
assert wheels==14 and arms==2
for mat in b.data.materials:
 if mat.use_nodes:
  bs=mat.node_tree.nodes.get('Principled BSDF')
  if bs:
   mat.diffuse_color=bs.inputs['Base Color'].default_value
   if mat.name.startswith('Observation glass'):
    mat.diffuse_color=(.16,.48,.68,.16)
    bs.inputs['Alpha'].default_value=.34
    bs.inputs['Transmission Weight'].default_value=.64
    bs.inputs['IOR'].default_value=1.46
    bs.inputs['Roughness'].default_value=.075
    mat.surface_render_method='DITHERED'
from mathutils import Quaternion
for j in [0,1]:
 b.ops.mesh.primitive_cube_add(size=1)
 ob=b.context.object;ob.name='活动车钩 '+str(j+1);ob.data.materials.append(b.data.materials['Gunmetal']);ob.rotation_mode='QUATERNION'
 add(ob,groups[j])
 xyz=[];rots=[];xs=[]
 for d,c in steps:
  a=Vector(c[j][0])+Quaternion(c[j][1])@Vector((0 if j==0 else -2.31,0,.975))
  z=Vector(c[j+1][0])+Quaternion(c[j+1][1])@Vector((2.27 if j==0 else 2.01,0,.975))
  xyz.append((a+z)*.5);xs.append((z-a).length+.12)
  q=(a-z).to_track_quat('X','Z')
  if rots and q.dot(rots[-1])<0:q.negate()
  rots.append(q)
 for k in range(3):curve(ob,'location',[p[k] for p in xyz],ob.name,k)
 for k in range(4):curve(ob,'rotation_quaternion',[r[k] for r in rots],ob.name,k)
 ob.scale=(1,.177,.197)
 curve(ob,'scale',xs,ob.name)
def finish(name,rough=.78,metal=0.0):
 mt=b.data.materials.new(name)
 mt.use_nodes=True
 nodes=mt.node_tree.nodes
 bs=nodes.get('Principled BSDF')
 bs.inputs['Roughness'].default_value=rough
 bs.inputs['Metallic'].default_value=metal
 return mt,bs
mount=col('06  山体与森林')
town=col('07  灯塔 · 车站 · 天文台')
sea=col('08  云雾与海面')
def node_geometry(file,row):
 n=row['verts'];nf=row['n'];name=row['name']
 tag=int(name[:2]) if name!='云' else 16
 mesh=b.data.meshes.new(name)
 arr=np.fromfile(file,np.float32,n*9).reshape(3,n,3)
 idx=np.fromfile(file,np.int32,nf)
 for a in (arr[0],arr[1]):
  a[:]=a[:,[0,2,1]];a[:,1]*=-1
 mesh.vertices.add(n);mesh.vertices.foreach_set('co',arr[0].ravel())
 mesh.loops.add(nf);mesh.loops.foreach_set('vertex_index',idx)
 mesh.polygons.add(nf//3);mesh.polygons.foreach_set('loop_start',np.arange(0,nf,3,dtype='int32'))
 mesh.update(calc_edges=True)
 mesh.polygons.foreach_set('use_smooth',np.ones(nf//3,dtype=bool))
 mesh.normals_split_custom_set_from_vertices(arr[1].tolist())
 colors=arr[2].copy()
 if tag==6:
  h=arr[0][:,2];rock=colors[:,1]<colors[:,0]
  colors[rock]*=1+.094*np.tanh(np.cos(h[rock]*3.16)*4)[:,None]
 a=mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
 a.data.foreach_set('color',np.column_stack((colors,np.ones(n,'f'))).astype('f').ravel())
 if tag==16 and '晴云' in b.data.materials:mt=b.data.materials['晴云']
 else:
  mt,bs=finish(name if tag!=16 else '晴云',.36 if tag in (2,10,14) else .76,.45 if tag in (2,10) else .0)
  mt.diffuse_color=tuple(colors.mean(0))+(1.0,)
  tex=mt.node_tree.nodes.new('ShaderNodeVertexColor');tex.layer_name='Tint';tex.location=(-485,245)
  mt.node_tree.links.new(tex.outputs[0],bs.inputs['Base Color'])
  if tag in (5,13):
   bs.inputs['Emission Color'].default_value=(1,.51,.09,1)
   bs.inputs['Emission Strength'].default_value=1.3
 ob=b.data.objects.new(name,mesh)
 objcol=groups[3] if tag<=5 else mount if tag<=8 else town if tag<14 else sea
 objcol.objects.link(ob);mesh.materials.append(mt)
 if tag==16:ob.visible_shadow=False
with open('scene.bin','rb') as f:
 for row in json.load(open('groups.json')):node_geometry(f,row)
print('Imported coast',flush=True)
b.ops.mesh.primitive_plane_add(size=1700)
o=b.context.object;add(o,sea);o.name='海湾 · 水面'
mt,bs=finish('海湾蓝',.385,.14)
mt.diffuse_color=bs.inputs['Base Color'].default_value=(.012,.287,.421,1)
nodes=mt.node_tree.nodes
no=nodes.new('ShaderNodeTexNoise');no.location=(-630,-200);no.inputs['Scale'].default_value=1.71;no.inputs['Detail'].default_value=2.0
co=nodes.new('ShaderNodeTexCoord');co.location=(-880,-240);mt.node_tree.links.new(co.outputs['Object'],no.inputs['Vector'])
bu=nodes.new('ShaderNodeBump');bu.location=(-363,-306);bu.inputs['Strength'].default_value=.196;bu.inputs['Distance'].default_value=.039
mt.node_tree.links.new(no.outputs['Fac'],bu.inputs['Height']);mt.node_tree.links.new(bu.outputs[0],bs.inputs['Normal'])
o.data.materials.append(mt)
def camera(n,eye,to,lens,car=None):
 c=b.data.cameras.new(n);o=b.data.objects.new(n,c);groups[4].objects.link(o)
 if car is not None:o.parent=cars[car]
 o.location=eye
 o.rotation_euler=(Vector(to)-Vector(eye)).to_track_quat('-Z','Y').to_euler();c.lens=lens;c.clip_start=.024;c.clip_end=1490
 return o
sc.camera=camera('01 群岛全景',(7,-363,180),(0,-4,12.9),73)
sc.camera.data.type='ORTHO';sc.camera.data.ortho_scale=189.5
camera('02 跟车',(12.4,-18.16,8.4),(-1.173,0,2.1),39,0)
camera('03 动轮',(3.21,-7.744,1.709),(2.39,-1,1.224),42,0)
camera('04 驾驶舱',(.265,0,4.244),(5.4,0,3.082),15.08,0)
camera('05 影院',(1.959,0,2.406),(-1.98,0,2.275),14.85,1)
camera('06 观景厅',(.016,0,2.402),(-3.1,0,2.174),13.75,2)
camera('07 尾车',(-8.4,-7.16,5.134),(-.18,0,1.94),36,2)
l=b.data.lights.new('日光','SUN');l.energy=2.43;l.angle=.083;l.color=(1,.863,.702)
o=b.data.objects.new(l.name,l);groups[4].objects.link(o);o.rotation_euler=Vector((66,57,-116)).to_track_quat('-Z','Y').to_euler()
for k,pt in enumerate([(1.27,0,4.18),(0,0,3.15),(-1.06,-.471,2.43)]):
 l=b.data.lights.new('室内灯 '+str(k),'POINT')
 o=b.data.objects.new(l.name,l);groups[4].objects.link(o);o.parent=cars[k];o.location=pt;l.energy=12;l.color=(1,.57,.24);l.shadow_soft_size=.37
for s in b.data.screens:
 for ar in s.areas:
  if ar.type=='VIEW_3D':
   space=ar.spaces.active;space.region_3d.view_perspective='CAMERA';space.overlay.show_overlays=False
   space.shading.type='SOLID';space.shading.color_type='MATERIAL';space.shading.show_cavity=True;space.clip_start=.02;space.clip_end=1800
b.ops.object.select_all(action='DESELECT')
t=b.data.texts.new('逐帧号 · 云海环线')
t.write('逐帧号  /  云海环线 · 线路试车版\n\n空格试车，数字键盘 0 进入相机。相机组有全景、跟车、动轮、驾驶舱、影院、观景厅与尾车。\n一圈 2590 帧，24 帧每秒。三节车厢分别沿轨道行驶，转弯及变坡段按车顶间隙调整车钩长度。\n轮对与连杆随里程联动，帘摆由纵向加速度驱动。\n地貌与建筑按组分开。用渲染模式查看顶点颜色。水纹、瀑布流光、云雾、蒸汽和昼夜交互在网页中运行。\n\n网页编辑源文件在下方文本列表，天空贴图 air.jpg 与封面 cover.jpg 已打包。\n')
for name in ('base.html','main.js','end.js','route.mjs','coast.mjs','cloth.mjs','letters.json','build.cjs','package.json','dev.js','field.txt','ambient.txt','bake_world.mjs','makeblend.py'):
 ft=b.data.texts.load(os.path.abspath(name),internal=True)
cov=b.data.images.load(os.path.abspath('cover.jpg'));cov.use_fake_user=True
t.write('将 Web 源文件和两份 txt 数据保存至同一目录，提取 air.jpg 与 cover.jpg 后用 npm install 和 npm run build 构建网页。\n')
sc.frame_set(1)
b.ops.file.pack_all()
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('dist/DZH-逐帧号-云海环线.blend'),compress=True)
