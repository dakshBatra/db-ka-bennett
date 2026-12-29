# python pack_sky.py PNG_DIR OUT_DIR : the painted skies, big and small, in one file each
import sys, io, struct, json
from PIL import Image
D, O = sys.argv[1:3]; K = ['morning', 'golden', 'night', 'rain']
for name, w, q in (('sky_big.dbt', 4096, 88), ('sky_small.dbt', 2048, 88)):
    P = []
    for k in K: b = io.BytesIO(); Image.open(f'{D}/sky_{k}.png').convert('RGB').resize((w, w // 4), Image.LANCZOS).save(b, 'WEBP', quality=q, method=6); P.append(b.getvalue())
    hd = json.dumps({'order': K, 'len': [len(p) for p in P]}).encode(); open(f'{O}/{name}', 'wb').write(struct.pack('<I', len(hd)) + hd + b''.join(P)); print(name, [len(p) // 1024 for p in P])
