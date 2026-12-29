# python -I sky_pack2.py PNG_DIR OUT_DIR : the sky photographs, big and small, in one file each. The streaks under the lowest clouds of a "pure sky" picture are smoothed sideways first.
import sys, io, struct, json, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d
D, O = sys.argv[1:3]; K = ['morning', 'golden', 'night', 'rain']; I = {}
for k in K:
    a = (np.asarray(Image.open(f'{D}/sky_{k}.png').convert('RGB')) / 255.0) ** 2.2; H = a.shape[0]; v = (np.arange(H) + .5) / H; b1 = gaussian_filter1d(a, 40, axis=1, mode='wrap'); b2 = gaussian_filter1d(a, 170, axis=1, mode='wrap')
    s = lambda e0, e1: np.clip((v - e0) / (e1 - e0), 0, 1)[:, None, None]; w1, w2 = s(.70, .80), s(.78, .92); c = a * (1 - w1) + b1 * w1; c = c * (1 - w2) + b2 * w2; I[k] = Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8))
for name, w, q in (('sky_big.dbt', 4096, 96), ('sky_small.dbt', 2048, 95)):
    P = []
    for k in K: b = io.BytesIO(); im = I[k]; im = im if im.width == w else im.resize((w, w // 4), Image.LANCZOS); im.save(b, 'WEBP', quality=q, method=6); P.append(b.getvalue())
    hd = json.dumps({'order': K, 'len': [len(p) for p in P]}).encode(); open(f'{O}/{name}', 'wb').write(struct.pack('<I', len(hd)) + hd + b''.join(P)); print(name, [len(p) // 1024 for p in P])
