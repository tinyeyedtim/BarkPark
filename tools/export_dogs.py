"""Makes the light web versions of Jax and Judge (one mesh, one material, painted colours, about 14k triangles).
  blender.exe -b --factory-startup --python export_dogs.py -- <folder with jax.blend, judge.blend, T_DogEye_*.png> <output folder>
Only reads the source files."""
import bpy, sys
src, out = sys.argv[-2:]
TARGET = {'Body': 9500, 'Tail': 1300, 'Ear_l': 350, 'Ear_r': 350, 'Bandana': 1000, 'Harness_Neck': 600, 'Eye_l': 720, 'Eye_r': 720, 'Nose': 260, 'Tongue': 260}
FLAT = {'Harness_Neck': (.035, .026, .022), 'Nose': (.012, .010, .010), 'Tongue': (.75, .20, .27)}
BANDANA = {'jax': (.02, .16, .62), 'judge': (.62, .025, .03)}
for n in ('jax', 'judge'):
    bpy.ops.wm.open_mainfile(filepath=f'{src}/{n}.blend', use_scripts=False)
    N = n.capitalize(); eye = bpy.data.images.load(f'{src}/T_DogEye_{N}.png'); W, H = eye.size; px = eye.pixels[:]
    def lin(c): return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    parts = []
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        k = o.name.split('_', 1)[1]; me = o.data
        if 'Col' not in me.color_attributes:
            c = me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT')
            if k.startswith('Eye'):
                uv = me.uv_layers[0].data
                for l in me.loops:
                    u, v = uv[l.index].uv; i = (min(H-1, max(0, int(v*H))) * W + min(W-1, max(0, int(u*W)))) * 4
                    c.data[l.vertex_index].color = (lin(px[i]), lin(px[i+1]), lin(px[i+2]), 1)
            else:
                rgb = BANDANA[n] if k == 'Bandana' else FLAT[k]
                for d in c.data: d.color = (*rgb, 1)
        while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
        me.calc_loop_triangles(); t = len(me.loop_triangles)
        if t > TARGET[k]:
            d = o.modifiers.new('dec', 'DECIMATE'); d.ratio = TARGET[k] / t
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_move_to_index(modifier='dec', index=0); bpy.ops.object.modifier_apply(modifier='dec')
        for p in me.polygons: p.use_smooth = True
        me.color_attributes.active_color = me.color_attributes['Col']; me.color_attributes.render_color_index = me.color_attributes.find('Col')
        parts.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.hide_set(False); o.select_set(True)
    body = next(o for o in parts if o.name.endswith('_Body')); bpy.context.view_layer.objects.active = body
    bpy.ops.object.join(); body.name = N
    m = bpy.data.materials.new('Dog'); m.use_nodes = True
    a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'
    m.node_tree.links.new(a.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    body.data.materials.clear(); body.data.materials.append(m)
    for p in body.data.polygons: p.material_index = 0
    arm = body.parent; arm.animation_data_clear(); arm.data.pose_position = 'REST'; arm.select_set(True); arm.hide_set(False)
    bpy.ops.export_scene.gltf(filepath=f'{out}/{n}.glb', export_format='GLB', use_selection=True, export_animations=False,
                              export_vertex_color='MATERIAL', export_yup=True, export_skins=True, export_texcoords=False)
    body.data.calc_loop_triangles(); print('@@', n, len(body.data.loop_triangles), 'tris')
