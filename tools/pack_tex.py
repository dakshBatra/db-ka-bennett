# python pack_tex.py TEX_DIR LEAF_DIR OUT_DIR : gathers all surface pictures into three sheets (colour, height, leaves), big and small, in one file each
import sys, os, io, struct, json, numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter
T, L, O = sys.argv[1:4]; ORDER = 'paint plaster concrete brick pave slab asphalt wood metal bark soil fabric tile yard roof grass hedge'.split(); C = 4; RW = 5; N = 1024
def load(n, k):
    if n in ('grass', 'hedge'):
        a = np.asarray(Image.open(f'{L}/{n}_{k}.png').convert('RGB')).astype(float) / 255
        if k == 'c': a = np.clip(a * 1.7, 0, 1) ** (1 / 2.2)
        return a if k == 'c' else a[..., 0]
    return np.asarray(Image.open(f'{T}/{n}_{k}.png').convert('RGB' if k == 'c' else 'L')).astype(float) / 255
col = np.zeros((RW * N, C * N, 3)); hei = np.zeros((RW * N, C * N)); mean = []
for i, n in enumerate(ORDER):
    c, h = load(n, 'c'), load(n, 'h'); y, x = i // C * N, i % C * N; col[y:y + N, x:x + N] = c; hei[y:y + N, x:x + N] = h; mean.append([round(float(v), 4) for v in (c ** 2.2).reshape(-1, 3).mean(0)])
# leaves: several sprays laid over each other, the ones behind darker, colour spread out under the clear parts
def spray(n):
    a = np.asarray(Image.open(f'{L}/{n}_c.png').convert('RGBA')).astype(float) / 255; a[..., :3] = np.clip(a[..., :3] * 1.5, 0, 1) ** (1 / 2.2); return Image.fromarray((a * 255).astype(np.uint8))
def bunch(names, seed, n=6, turn=48, sc=(.62, .82), up=.06, pivot=.94):
    r = np.random.default_rng(seed); S = 512; out = Image.new('RGBA', (S, S))
    for i in range(n):
        im = spray(names[i % len(names)]); k = r.uniform(*sc); s = int(S * k); im = im.resize((s, s), Image.LANCZOS); im = im.transpose(Image.FLIP_LEFT_RIGHT) if r.random() < .5 else im; a = (i / max(1, n - 1) * 2 - 1) * turn * (1 if i % 2 else -1) + r.uniform(-9, 9); big = Image.new('RGBA', (S * 2, S * 2)); big.paste(im, (S - s // 2, S - int(s * pivot))); big = big.rotate(a, Image.BICUBIC, center=(S, S)); d = .52 + .48 * i / max(1, n - 1); q = np.asarray(big).astype(float); q[..., :3] *= d; big = Image.fromarray(q.astype(np.uint8)); out.alpha_composite(big.crop((S - S // 2, S - int(S * (.90 - up * r.random() * 2)), S + S // 2, S + S - int(S * (.90 - up * r.random() * 2))))
                            if False else big.crop((S // 2, int(S * .08), S // 2 + S, int(S * .08) + S)))
    return out
CELLS = [bunch(['neem'], 1, 7), bunch(['gul'], 2, 11, 60), bunch(['gulf', 'gul', 'gulf'], 3, 7, 52), bunch(['broad'], 5, 7), bunch(['cyp'], 6, 7, 42), spray('palm'), spray('clump'), bunch(['bou'], 9, 6, 50), bunch(['pink'], 10, 6, 50), spray('fmix'), bunch(['shrub'], 12, 9, 62), None, bunch(['neem', 'broad'], 21, 7, 60), None, None, None]
a = spray('ashoka'); m = Image.new('RGBA', (512, 512)); r = np.random.default_rng(4)
for i in range(6): k = r.uniform(.72, .95); s = int(512 * k); b = a.resize((s, s), Image.LANCZOS); b = b.transpose(Image.FLIP_LEFT_RIGHT) if i % 2 else b; b = b.rotate(r.uniform(-20, 20), Image.BICUBIC, center=(s // 2, 0)); q = np.asarray(b).astype(float); q[..., :3] *= .55 + .09 * i; b = Image.fromarray(q.astype(np.uint8)); t = Image.new('RGBA', (512, 512)); t.paste(b, (256 - s // 2 + int(r.uniform(-60, 60)), int(r.uniform(0, 30)))); m.alpha_composite(t)
CELLS[11] = m
AT = np.zeros((2048, 2048, 4))
for i, im in enumerate(CELLS):
    if im is None: continue
    q = np.asarray(im).astype(float) / 255; q[:4] = q[-4:] = 0 if i not in (6, 9) else q[-4:]; q[:, :4, 3] = 0; q[:, -4:, 3] = 0; q[:4, :, 3] = 0; al = q[..., 3]; near = distance_transform_edt(al < .5, return_distances=False, return_indices=True); c = q[..., :3][near[0], near[1]]; far = gaussian_filter(c, (12, 12, 0)); d = distance_transform_edt(al < .5); w = np.clip(d / 24, 0, 1)[..., None]; c = c * (1 - w) + far * w; y, x = i // 4 * 512, i % 4 * 512; AT[y:y + 512, x:x + 512] = np.dstack([c, al]); print(i, round(float(al.mean()), 2), end=' | ')
def webp(a, q, size=None, **k): im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im = im.resize(size, Image.LANCZOS) if size else im; b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, **k); return b.getvalue()
def write(name, s, qc, qh, ql):
    P = [webp(col, qc, (C * s, RW * s)), webp(hei, qh, (C * s, RW * s)), webp(AT, ql, (4 * s // 2, 4 * s // 2), alpha_quality=70)]; hd = json.dumps({'n': s, 'cols': C, 'order': ORDER, 'mean': mean, 'len': [len(p) for p in P]}).encode(); open(f'{O}/{name}', 'wb').write(struct.pack('<I', len(hd)) + hd + b''.join(P)); print(name, [len(p) // 1024 for p in P], 'KB')
os.makedirs(O, exist_ok=True); write('surf_big.dbt', 1024, 72, 62, 80); write('surf_small.dbt', 512, 74, 66, 76)
Image.fromarray((AT * 255).astype(np.uint8)).resize((1200, 1200)).save(sys.argv[4]) if len(sys.argv) > 4 else None
