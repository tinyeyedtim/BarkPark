"""Makes a dog model about a third smaller by storing directions, colours and bone weights in fewer bytes. The shape itself is untouched.   python shrink_glb.py file.glb ..."""
import sys, json, struct
from array import array
SMALL = {'NORMAL': ('b', 5120, 127), 'WEIGHTS_0': ('B', 5121, 255), 'COLOR_0': ('B', 5121, 255)}; KIND = {5120: 'b', 5121: 'B', 5122: 'h', 5123: 'H', 5125: 'I', 5126: 'f'}; WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
for path in sys.argv[1:]:
    raw = open(path, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; J = json.loads(raw[20:20 + n]); B = raw[28 + n:]; A = J['accessors']; out = bytearray(); views = []; job = {}
    if 'KHR_mesh_quantization' in J.get('extensionsUsed', []): print(path, 'is already small'); continue
    for m in J['meshes']:
        for p in m['primitives']:
            for k, i in p['attributes'].items(): job[i] = k
    def read(a):
        v = J['bufferViews'][a['bufferView']]; w = WIDE[a['type']]; assert 'byteStride' not in v; x = array(KIND[a['componentType']]); o = v.get('byteOffset', 0) + a.get('byteOffset', 0); x.frombytes(B[o:o + a['count'] * w * x.itemsize]); return x, w
    for i, a in enumerate(A):
        x, w = read(a); k = job.get(i); full = {5121: 255, 5123: 65535}.get(a['componentType'], 1) if a.get('normalized') else 1
        if k in SMALL:
            t, code, top = SMALL[k]; rows = []
            for r in range(a['count']):
                q = [round(max(-1, min(1, v / full)) * top) for v in x[r * w:r * w + w]]
                if k == 'WEIGHTS_0': q[q.index(max(q))] += 255 - sum(q)   # the weights must still add up to one
                rows += q + [255 if k == 'COLOR_0' else 0] * (4 - w)
            x = array(t, rows); a.update(componentType=code, normalized=True); a.pop('min', 0); a.pop('max', 0); stride = 4
            if k == 'COLOR_0': a['type'] = 'VEC4'
        else: stride = 0
        while len(out) % 4: out.append(0)
        v = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(x) * x.itemsize}
        if k: v['target'] = 34962
        if stride and k == 'NORMAL': v['byteStride'] = 4
        out += x.tobytes(); a['bufferView'] = len(views); a.pop('byteOffset', 0); views.append(v)
    while len(out) % 4: out.append(0)
    J['bufferViews'] = views; J['buffers'] = [{'byteLength': len(out)}]
    for k in ('extensionsUsed', 'extensionsRequired'): J.setdefault(k, []).append('KHR_mesh_quantization')
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(out)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(out), b'BIN\0') + out); print(path, len(raw) // 1024, '->', (28 + len(j) + len(out)) // 1024, 'KB')
