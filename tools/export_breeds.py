"""Makes the light web versions of the breeds: one mesh, one material, the classic coat painted in.
  blender.exe -b --factory-startup --python export_breeds.py -- <folder with breed_*.blend, breeds.py, T_DogEye_*.png> <output folder> Husky Beagle ...
Only reads the source files. Jax and Judge come from export_dogs.py."""
import bpy, sys
src, out, *names = sys.argv[sys.argv.index('--') + 1:]; sys.dont_write_bytecode = True; sys.path.insert(0, src); from breeds import BREEDS
TARGET = {'Body': 9500, 'Tail': 1300, 'Ear_l': 350, 'Ear_r': 350, 'Bandana': 1000, 'Eye_l': 720, 'Eye_r': 720, 'Nose': 260, 'Tongue': 260}; TAIL = {'Husky': 2200, 'Pomeranian': 2600, 'Golden': 1800, 'Collie': 1800}
FLAT = {'Nose': (.012, .010, .010), 'Tongue': (.75, .20, .27)}
BANDANA = {'Husky': (.03, .22, .42), 'Beagle': (.70, .16, .03), 'Dachshund': (.72, .42, .03), 'Labrador': (.08, .32, .10), 'Golden': (.05, .16, .50), 'Shepherd': (.55, .03, .03), 'Collie': (.62, .10, .04), 'Boxer': (.04, .12, .30), 'JackRussell': (.60, .03, .05), 'Aussie': (.10, .30, .30), 'Pomeranian': (.30, .10, .45)}
EYES = {'Husky': 'ice'}; COAT = {'Labrador': 1}   # which coat of the breed (0 = the first). A black Labrador would look like Judge
lin = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
hexa = lambda h: tuple(lin(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)); mix = lambda a, b, t: tuple(x + (y - x) * t for x, y in zip(a, b))
for n in names:
    bpy.ops.wm.open_mainfile(filepath=f'{src}/breed_{n}.blend', use_scripts=False); _, main, dark, second, white = BREEDS[n]['coats'][COAT.get(n, 0)]; main, dark, second, white = map(hexa, (main, dark, second, white))
    eye = bpy.data.images.load(f'{src}/T_DogEye_Jax.png'); W, H = eye.size; px = eye.pixels[:]; parts = []
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        k = o.name.split('_', 1)[1]; me = o.data
        if me.shape_keys: o.shape_key_clear()
        if 'Col' in me.color_attributes:   # pattern masks: r = dark, g = second colour, b = white, a = shade
            for d in me.color_attributes['Col'].data: r, g, b, a = d.color; c = mix(mix(mix(main, dark, r), second, g), white, b); d.color = (*(v * (.62 + .38 * a) for v in c), 1)
        else:
            c = me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT')
            if k.startswith('Eye'):
                uv = me.uv_layers[0].data
                for l in me.loops:
                    u, v = uv[l.index].uv; i = (min(H-1, max(0, int(v*H))) * W + min(W-1, max(0, int(u*W)))) * 4; q = [lin(x) for x in px[i:i+3]]
                    if EYES.get(n) == 'ice' and q[0] > q[2] * 1.6 and q[0] > .02: s = max(q); q = [s * .55, s * 1.25, s * 2.1]   # brown iris to pale blue
                    c.data[l.vertex_index].color = (*(min(1, x) for x in q), 1)
            else:
                for d in c.data: d.color = (*(BANDANA[n] if k == 'Bandana' else FLAT[k]), 1)
        while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
        me.calc_loop_triangles(); t = len(me.loop_triangles); want = TAIL.get(n, TARGET[k]) if k == 'Tail' else TARGET[k]
        if t > want:
            m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = want / t; bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_move_to_index(modifier='dec', index=0); bpy.ops.object.modifier_apply(modifier='dec')
        for p in me.polygons: p.use_smooth = True
        me.color_attributes.active_color = me.color_attributes['Col']; me.color_attributes.render_color_index = me.color_attributes.find('Col'); parts.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.hide_set(False); o.select_set(True)
    body = next(o for o in parts if o.name.endswith('_Body')); bpy.context.view_layer.objects.active = body; bpy.ops.object.join(); body.name = n
    m = bpy.data.materials.new('Dog'); m.use_nodes = True; a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; m.node_tree.links.new(a.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    body.data.materials.clear(); body.data.materials.append(m)
    for p in body.data.polygons: p.material_index = 0
    arm = body.parent; arm.animation_data_clear(); arm.data.pose_position = 'REST'; arm.select_set(True); arm.hide_set(False)
    bpy.ops.export_scene.gltf(filepath=f'{out}/{n.lower()}.glb', export_format='GLB', use_selection=True, export_animations=False, export_vertex_color='MATERIAL', export_yup=True, export_skins=True, export_texcoords=False, export_morph=False)
    body.data.calc_loop_triangles(); print('@@', n, len(body.data.loop_triangles), 'tris')
