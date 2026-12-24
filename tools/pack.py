"""Pack models/*.glb into small models/*.dbm files (same mesh, 16-bit numbers, easy to compress).
usage: python3 tools/pack.py            unpacked in the browser by src/chars/unpack.js"""
import json, struct, sys, io, gzip, glob, os
import numpy as np
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def planes(q):                                  # q: ints (n, c), 16 bit -> per-channel deltas, zigzag, low bytes then high bytes
    q = q.astype(np.int64); d = np.diff(q, axis=0, prepend=np.zeros((1, q.shape[1]), np.int64)); d = ((d + 32768) & 65535) - 32768; z = ((d << 1) ^ (d >> 63)) & 65535; z = z.T.reshape(-1); return (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()
def octa(n):
    n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9); x, y, z = n.T; sx, sy = np.where(x >= 0, 1, -1), np.where(y >= 0, 1, -1); u, v = np.where(z < 0, (1 - np.abs(y)) * sx, x), np.where(z < 0, (1 - np.abs(x)) * sy, y); return np.stack([np.round(u * 1023) + 1023, np.round(v * 1023) + 1023], 1)
def squeeze(x, i):                              # colour map: a slightly lighter webp, only if it really is smaller
    try: from PIL import Image
    except ImportError: return x
    m = Image.open(io.BytesIO(x)); o = io.BytesIO(); m.save(o, 'WEBP', quality=[82, 72, 82][min(i, 2)], method=6); y = o.getvalue(); a, b = np.asarray(m.convert('RGB'), float), np.asarray(Image.open(io.BytesIO(y)).convert('RGB'), float); print('  image', i, m.size, len(x), '->', len(y), 'mean diff %.2f' % np.abs(a - b).mean()); return y if len(y) < .85 * len(x) else x
def pack(f):
    d = open(f, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); b = d[20 + n + 8:]; use = {}
    for m in j['meshes']:
        for p in m['primitives']:
            for k, a in p['attributes'].items(): use[a] = k
            for t in p.get('targets', []):
                for k, a in t.items(): use[a] = 'M' + k
            use[p['indices']] = 'IDX'
    out, acc = [], []; size = 0
    def put(x): nonlocal size; out.append(x); size += len(x); return len(x)
    for i, a in enumerate(j['accessors']):
        c = NC[a['type']]; t = CT[a['componentType']]
        def view(ref, t, n, c): bv = j['bufferViews'][ref['bufferView']]; assert 'byteStride' not in bv; return np.frombuffer(b, t, n * c, bv.get('byteOffset', 0) + ref.get('byteOffset', 0)).reshape(-1, c)
        v = view(a, t, a['count'], c) if 'bufferView' in a else np.zeros((a['count'], c), t); sp = a.pop('sparse', None)
        if sp: v = v.copy(); v[view(sp['indices'], CT[sp['indices']['componentType']], sp['count'], 1)[:, 0]] = view(sp['values'], t, sp['count'], c)
        k = use.get(i, 'RAW'); h = {'n': a['count'], 'c': c, 't': a['componentType']}
        if k in ('POSITION', 'MPOSITION', 'TEXCOORD_0'):
            lo, hi = v.min(0), v.max(0); s = np.maximum(hi - lo, 1e-9) / 65535; h.update(k='q', lo=[float(x) for x in lo], s=[float(x) for x in s]); put(planes(np.round((v - lo) / s)))
        elif k == 'NORMAL': h['k'] = 'o'; put(planes(octa(v.astype(np.float64))))
        elif k == 'WEIGHTS_0':
            w = np.round(v * 255).astype(int); w[np.arange(len(w)), w.argmax(1)] += 255 - w.sum(1); h['k'] = 'w'; put(np.ascontiguousarray(w.astype(np.uint8).T).tobytes())
        elif k == 'JOINTS_0': h['k'] = 'j'; put(np.ascontiguousarray(v.T).tobytes())
        elif k == 'IDX': h['k'] = 'i'; put(planes(v))
        else: h['k'] = 'r'; put(v.tobytes())
        acc.append(h)
    ims = []
    for im in j.get('images', []):
        bv = j['bufferViews'][im['bufferView']]; x = b[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]; x = squeeze(bytes(x), k2 := len(ims)); ims.append(len(x)); put(x)
    for a in j['accessors']: a.pop('bufferView', None); a.pop('byteOffset', None)
    for im in j.get('images', []): im.pop('bufferView')
    j.pop('bufferViews'); j.pop('buffers'); head = json.dumps({'j': j, 'a': acc, 'm': ims}, separators=(',', ':')).encode(); r = struct.pack('<I', len(head)) + head + b''.join(out); g = f.replace('.glb', '.dbm'); open(g, 'wb').write(r); print(os.path.basename(g), len(d), '->', len(r), 'gz', len(gzip.compress(r, 9)), 'images', ims)
for f in sorted(glob.glob(D + '/models/*.glb')): pack(f)
