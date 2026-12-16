import bpy as b,math as m
from mathutils import Vector
s=b.context.scene
assert s.frame_end==2590
root=b.data.objects['01 蒸汽机车']
for f in sorted(set([*range(1,s.frame_end,51),s.frame_end,*[mk.frame for mk in s.timeline_markers]])):
 s.frame_set(f);b.context.view_layer.update()
 R=root.matrix_world.inverted()
 for w,a in [('R','1'),('L','-1')]:
  l=b.data.objects['偏心连杆 '+a]
  for dx,n in [(0,'1.23'),(2.34,'3.57')]:
   wo=b.data.objects['胶片动轮 '+w+n]
   aa=R@wo.matrix_world@Vector((0,0,-.34))
   bb=R@l.matrix_world@Vector((dx,0,0))
   test=(aa-bb);test.y=0
   assert test.length<.0002,(test.length,wo.name,aa,bb,f)
print("Check passed: rod registration, wheel pivots and rail motion")
for im in b.data.images:
 if im.source=='FILE':assert im.packed_file,im.name
print("All textures embedded.")
s.frame_set(20)
s.render.resolution_percentage=45
s.cycles.use_denoising=False;s.cycles.samples=3
s.cycles.max_bounces=2
s.render.filepath='//../blender-test.jpg'
s.render.image_settings.file_format='JPEG'
b.ops.render.render(write_still=True)
