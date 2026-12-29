# python -I night.py IN.hdr CURRENT_NIGHT.png OUT.png : the night sky again, stored 20 times brighter so that its dark blues keep enough steps
import sys, numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
src = open(__file__.replace('night.py', 'sky_from_hdr.py')).read(); exec(src[:src.index('def old(')])
a = hdr(sys.argv[1]); H, W = a.shape[:2]; w, h = 4096, 1024; v = (np.arange(h) + .5) / h; e = (1 - v) ** 2 * np.pi / 2; X = ((np.arange(w) + .5) / w) * W % W; Y = (np.pi / 2 - e) / np.pi * H - .5; yy, xx = np.meshgrid(Y, X, indexing='ij'); pad = np.concatenate([a, a[:, :2]], 1)
c = np.stack([map_coordinates(pad[..., q], [yy, xx], order=1, mode='nearest') for q in range(3)], -1); r = (np.asarray(Image.open(sys.argv[2]).convert('RGB')) / 255.) ** 2.2 * 6
rows = r.mean(1, keepdims=True); cr = c.mean(1, keepdims=True); k = np.median(rows, 0, keepdims=True) / np.median(cr, 0, keepdims=True); c = c * k; print('gain', k.ravel(), 'max', c.max(), 'p99.9', np.percentile(c, 99.9)); c = np.minimum(c, .28)
o = (np.clip(c * 20 / 6, 0, 1) ** (1 / 2.2) * 255); o = np.floor(o + np.random.default_rng(1).random(o.shape[:2] + (1,))); Image.fromarray(o.clip(0, 255).astype(np.uint8)).save(sys.argv[3])
