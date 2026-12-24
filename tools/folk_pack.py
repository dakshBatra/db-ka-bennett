"""Step 2 of the people on campus: hair, shoes, bags and faces, then everything made light and packed into models/folk.dbt.
blender -b -P folk_pack.py -- FOLDER_WITH_NPZ OUT_FILE [preview.png]"""
import bpy, sys, math, json, struct, numpy as np
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
A = sys.argv[sys.argv.index('--') + 1:]; D, OUTF = A[:2]; PNG = A[2] if len(A) > 2 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
SKIN, TOP, BOT, SHOE, HAIR, RAW, ACC, EYE = range(8); pi = math.pi
lerp = lambda a, b, t: a + (b - a) * t
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def nz(p, f, s=0.): return np.array([noise.noise(Vector((x[0] * f[0] + s, x[1] * f[1] + s * 1.7, x[2] * f[2] - s))) for x in p])
def tree(co, tri): return BVHTree.FromPolygons([tuple(c) for c in co], [tuple(map(int, t)) for t in tri])
def kd(co):
    k = KDTree(len(co)); [k.insert(Vector(c), i) for i, c in enumerate(co)]; k.balance(); return k
def nors(co, tri):
    n = np.zeros_like(co); a, b, c = co[tri[:, 0]], co[tri[:, 1]], co[tri[:, 2]]; m = np.cross(b - a, c - a)
    for i in range(3): np.add.at(n, tri[:, i], m)
    return unit(n)
LINE = {'m': [(0, 58), (25, 60), (45, 66), (62, 82), (78, 97), (92, 93), (112, 108), (140, 122), (180, 127)], 'f': [(0, 57), (25, 60), (45, 68), (62, 82), (78, 96), (92, 96), (112, 112), (140, 126), (180, 131)]}
class G:
    """a growing mesh: points, normals, triangles, what it is (slot), tint, bone weights"""
    def __init__(s): s.co, s.no, s.tr, s.sl, s.cl, s.w, s.n = [], [], [], [], [], [], 0
    def add(s, co, tri, slot, col=1., w=None, no=None):
        co = np.asarray(co, float); tri = np.asarray(tri, int); n = len(co); col = np.asarray(col, float); col = np.broadcast_to(col if col.ndim == 2 else (col[:, None] if col.ndim == 1 and len(col) == n and n != 3 else col.reshape(1, -1)), (n, 3)); s.co.append(co); s.no.append(nors(co, tri) if no is None else no); s.tr.append(tri + s.n); s.sl.append(np.full(n, slot) if np.isscalar(slot) else slot); s.cl.append(col.copy()); s.w.append(w if w is not None else np.zeros((n, 19))); s.n += n; return s
    def done(s): return dict(co=np.concatenate(s.co), no=np.concatenate(s.no), tri=np.concatenate(s.tr), sl=np.concatenate(s.sl), cl=np.concatenate(s.cl), w=np.concatenate(s.w))
def one(b, n): w = np.zeros((n, 19)); w[:, b] = 1; return w
def grid(nu, nv, wrap=False):
    t = []; m = nu if wrap else nu - 1
    for i in range(m):
        for j in range(nv - 1): a, b = i * nv + j, ((i + 1) % nu) * nv + j; t += [(a, b, a + 1), (b, b + 1, a + 1)]
    return np.array(t)
def deci(co, tri, target, dens=None):
    """fewer triangles, same shape"""
    if len(tri) <= target: return co, tri
    me = bpy.data.meshes.new('d'); me.from_pydata([tuple(map(float, c)) for c in co], [], [tuple(map(int, t)) for t in tri]); o = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = target / len(tri)
    if dens is not None:
        g = o.vertex_groups.new(name='g'); [g.add([i], float(x), 'REPLACE') for i, x in enumerate(dens)]; m.vertex_group = 'g'; m.vertex_group_factor = 1.0
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); c = np.empty(len(ev.vertices) * 3); ev.vertices.foreach_get('co', c); t = np.array([p.vertices[:] if len(p.vertices) == 3 else p.vertices[:3] for p in ev.polygons]); bpy.data.objects.remove(o); return c.reshape(-1, 3), t
def pick(k, co, *arrs):
    ix = np.array([k.find(Vector(c))[1] for c in co]); return [a[ix] for a in arrs]
def compact(co, tri, *arrs): u, inv = np.unique(tri, return_inverse=True); return (co[u], inv.reshape(-1, 3), *[a[u] for a in arrs])
def comps(n, tri):
    p = np.arange(n)
    def f(a):
        while p[a] != a: p[a] = p[p[a]]; a = p[a]
        return a
    for t in tri:
        a, b, c = f(t[0]), f(t[1]), f(t[2]); p[b] = a; p[f(c)] = f(a)
    return np.array([f(i) for i in range(n)])

class Sex:
    def __init__(s, x):
        z = np.load(D + '/' + x + '_body.npz'); s.x = x; s.co, s.tri, s.no, s.W, s.J, s.fs, s.eye, s.H, s.k = z['co'], z['tri'], z['nor'], z['W'], z['J'], z['fs'], z['eye'], float(z['H']), float(z['k']); ex = np.abs(s.eye[:, 0]).mean(); s.eye = s.eye.copy(); s.eye[:, 0] = [ex, -ex]; hd = ss(s.J[4][2] - .015, s.J[4][2] + .035, s.co[:, 2])[:, None]; s.W = s.W * (1 - hd); s.W[:, 4] += hd[:, 0]; s.relax(); s.kd = kd(s.co); s.bv = tree(s.co, s.tri); s.E = s.eye[:, :3].mean(0); s.C = np.array([0, -.014, s.E[2] + .012]); s.zm = s.H - (.182 if x == 'm' else .174); s.pal = s.paint(); s.beard = s.beardmask() if x == 'm' else np.zeros(len(s.co))
        ed = np.unique(np.sort(np.concatenate([s.tri[:, [0, 1]], s.tri[:, [1, 2]], s.tri[:, [2, 0]]]), 1), axis=0); dg = np.bincount(ed.ravel(), minlength=len(s.co))[:, None]; W = s.W
        for _ in range(8): q = np.zeros_like(W); np.add.at(q, ed[:, 0], W[ed[:, 1]]); np.add.at(q, ed[:, 1], W[ed[:, 0]]); W = W * .5 + .5 * q / np.maximum(dg, 1)
        s.Ws = W * (1 - hd); s.Ws[:, 4] += hd[:, 0]
    def relax(S):
        """open hands become relaxed hands: fingers closer together and softly curled"""
        for w, e in ((8, 7), (12, 11)):
            d = unit(S.J[w] - S.J[e]); m = (S.W[:, w] > .5) & ((S.co - S.J[w]) @ d > 0); q = S.co[m] - S.J[w]; t = q @ d; f = q - t[:, None] * d; ev, V = np.linalg.eigh(np.cov(f[t > .05].T)); lat, n = V[:, 2], V[:, 1]
            if abs(n @ d) > abs(lat @ d) and abs(n @ d) > .5: n = V[:, 0]
            n = unit(np.cross(d, lat)); inw = np.array([-np.sign(S.J[w][0]), 0, -.6]); n = n if n @ inw > 0 else -n; lat = lat if lat[1] < 0 else -lat; k = .082 if S.x == 'm' else .074; s = np.maximum(0, t - k); u = f @ lat; h = f @ n; c = np.median(u[(t > .06) & (t < .09)]); far = ss(k * .55, k * 1.9, t); u = c + (u - c) * (1 - .34 * far); K = np.radians(62 + 16 * ss(.02, -.045, u - c)) / .085 * ss(.062, .040, u - c); K = np.maximum(K, 1.5); a = K * s
            q2 = np.minimum(t, k)[:, None] * d + (np.sin(a) / K)[:, None] * d + ((1 - np.cos(a)) / K)[:, None] * n + h[:, None] * (np.cos(a)[:, None] * n - np.sin(a)[:, None] * d) + u[:, None] * lat; S.co[m] = S.J[w] + q2
        S.no = np.where((S.W[:, 8] + S.W[:, 12] > .4)[:, None], nors(S.co, S.tri), S.no)
    @property
    def out(S):
        r = []
        for sd in (1, -1):
            f = S.co[np.unique(S.tri[np.isin(S.fs, (14, 25) if sd > 0 else (13, 26))])]; low = f[f[:, 2] < .03]; heel = low[np.argmax(low[:, 1])]; toe = low[low[:, 1] < low[:, 1].min() + .03].mean(0); r.append(round(float(math.atan2(toe[0] - heel[0], -(toe[1] - heel[1]))), 4))
        return r
    def paint(s):
        """skin tint on top of one skin colour: lips, cheeks, stubble, knuckles"""
        c, e, m = s.co, s.E, s.x == 'm'; T = np.ones((len(c), 3)); f = (c[:, 1] < -.05) & (c[:, 2] > s.zm - .07); x = np.abs(c[:, 0]); z = c[:, 2]; mul = lambda k, col: T.__imul__(1 - k[:, None] * (1 - np.array(col)))
        lip = np.clip(1.35 - np.hypot(x / .0255, (z - s.zm) / (.0085 if m else .0098)) * 1.0, 0, 1) * f; pass
        mul(np.exp(-((x - .045) ** 2 + (z - e[2] + .036) ** 2) / .022 ** 2) * f * .5, (1, .84, .82)); mul(np.exp(-(x ** 2 + (z - e[2] + .032) ** 2) / .014 ** 2) * f * .4, (1, .84, .80)); eyeS = np.exp(-(((x - .033) / .021) ** 2 + ((z - e[2]) / .013) ** 2)) * f; mul(eyeS * .55, (.72, .62, .60))
        if m: j = ss(s.zm + .034, s.zm - .002, z) * ss(.004, -.02, c[:, 1]) * (z > s.H - .30) * ss(-.0, -.03, c[:, 1] + .02 + (z < s.zm - .05) * .0); j *= 1 - np.minimum(1, lip * 2.2); mul(j * .42, (.70, .70, .74))
        d = c - s.C; r = np.linalg.norm(d, axis=1); f_ = np.arccos(np.clip(d[:, 2] / r, -1, 1)); a_ = np.arctan2(d[:, 0], -d[:, 1]); q = np.array(LINE[s.x], float); ln = np.radians(np.interp(np.abs(np.degrees(a_)), q[:, 0], q[:, 1])); ear = np.isin(np.arange(len(c)), np.unique(s.tri[np.isin(s.fs, (4, 5))])); mul(ss(.075, -.06, f_ - ln) * (z > s.H - .30) * ~ear * (.80 if m else .7), (.30, .27, .27))
        mul(ear * .35, (1, .80, .76)); hand = np.isin(np.arange(len(c)), np.unique(s.tri[(s.fs >= 64) | np.isin(s.fs, (9, 10))])); mul(hand * .25, (1, .86, .84)); return T
    def beardmask(S):
        c, z = S.co, S.co[:, 2]; x = np.abs(c[:, 0]); lip = np.hypot(x / .029, (z - S.zm) / .0125); chin = S.zm - .047; y = c[:, 1]
        low = ss(S.zm + .036, S.zm + .004, z - .55 * np.maximum(0, x - .030)) * ss(.016, -.008, y) * ss(chin - .022, chin + .004, z - .38 * np.maximum(0, y + .10) + .02)
        mous = ss(.010, .0, np.abs(z - S.zm - .0165 + .16 * x)) * ss(.036, .027, x) * (y < -.08); q = np.maximum(low, mous) * ss(.92, 1.18, lip) * (z > S.H - .30); ear = np.isin(np.arange(len(c)), np.unique(S.tri[np.isin(S.fs, (4, 5))])); q = q * ~ear
        ed = np.unique(np.sort(np.concatenate([S.tri[:, [0, 1]], S.tri[:, [1, 2]], S.tri[:, [2, 0]]]), 1), axis=0); dg = np.maximum(np.bincount(ed.ravel(), minlength=len(c)), 1)
        for _ in range(3): t = np.zeros(len(c)); np.add.at(t, ed[:, 0], q[ed[:, 1]]); np.add.at(t, ed[:, 1], q[ed[:, 0]]); q = q * .5 + .5 * t / dg
        return np.clip(q, 0, 1)
    def head(s, d):
        h = s.bv.ray_cast(Vector(s.C + d * .35), Vector(-d), .36); return .35 - h[3] if h[0] is not None else .09
    def wt(s, co, sm=True): return pick(s.kd, co, s.Ws if sm else s.W)[0]
def az(a, f): return np.stack([np.sin(f) * np.sin(a), -np.sin(f) * np.cos(a), np.cos(f)], -1)

def eyes(S, g, lod):
    for (x, y, z, r), sd in zip(S.eye, (1, -1)):
        n, m = (16, 8) if lod == 0 else (8, 4); th = np.array([0, .24, .27, .52, .57, .80, 1.15, 1.5]) if lod == 0 else np.array([0, .5, .56, 1.45]); C = [(.02, .02, .02), (.02, .02, .02), (.055, .028, .016), (.035, .018, .011), (.50, .46, .44), (.60, .56, .54), (.56, .48, .46), (.4, .32, .32)] if lod == 0 else [(.03, .02, .015), (.04, .025, .018), (.56, .52, .50), (.5, .43, .41)]
        a = np.arange(n) / n * 2 * pi; co = np.array([[x + r * math.sin(t) * math.cos(q) - .0004 * sd, y - r * 1.012 * math.cos(t), z + r * math.sin(t) * math.sin(q)] for q in a for t in th]); cl = np.array([c for _ in a for c in C]); tr = grid(n, m, True)[:, ::-1]; g.add(co, tr, EYE, cl, one(4, len(co)), unit(co - np.array([x, y, z])))
def brows(S, g, lod):
    m = S.x == 'm'
    for sd in (1, -1):
        P, n = [], 9 if lod == 0 else 5
        for i in range(n):
            t = i / (n - 1); x = lerp(.012, .056, t) * sd; z = S.E[2] + (.0215 if m else .0245) + .0075 * math.sin(min(1, t * 1.25) * pi * .62) - .007 * max(0, t - .7) / .3; h = (.0040 if m else .0028) * (1 - .72 * t ** 2.2) * (.75 if t == 0 else 1)
            for q in (-1, 0, 1):
                r = S.bv.ray_cast(Vector((x, -.4, z + q * h)), Vector((0, 1, 0))); P.append(np.array(r[0]) + np.array(r[1]) * (.0022 if q == 0 else .0003))
        t = grid(n, 3); g.add(P, t if sd < 0 else t[:, ::-1], HAIR, 1.5, one(4, len(P)))
def shoes(S, g, lod, kind='sneaker'):
    L = (.292 if S.x == 'm' else .252); wd = .0505 if S.x == 'm' else .042
    for sd, fb in ((1, 15), (-1, 18)):
        an = S.J[fb]; ids = np.unique(S.tri[np.isin(S.fs, (14, 25) if sd > 0 else (13, 26))]); f = S.co[ids]; low = f[f[:, 2] < .03]; heel = low[np.argmax(low[:, 1])]; toe = low[np.argmin(low[:, 1])]; toe = np.array([low[low[:, 1] < toe[1] + .03][:, 0].mean(), toe[1], 0]); u = unit(np.array([toe[0] - heel[0], toe[1] - heel[1], 0.])); v = np.array([-u[1], u[0], 0.]) * -1; o = np.array([heel[0], heel[1], 0]) - u * .012; up = np.array([0, 0, 1.]); 
        n, m = (17, 11) if lod == 0 else (8, 7); P, Cc, T = [], [], []; ws = lambda t: wd * (np.interp(t, [0, .06, .25, .45, .68, .85, .95, 1], [.45, .70, .74, .78, 1.0, .88, .58, .16])); off = lambda t: np.interp(t, [0, .3, .65, 1], [0, .002, .004, -.004]) * 1.; hs = lambda t: np.interp(t, [0, .05, .16, .30, .42, .62, .82, .94, 1], [.066, .088, .094, .092, .084, .062, .050, .040, .020])
        zs = lambda t: np.interp(t, [0, .5, .8, 1], [.0, .0, .003, .012]); th = lambda t: np.interp(t, [0, .4, .8, 1], [.032, .028, .025, .022]); t0 = .5 - .5 * np.cos(np.linspace(0, pi, n)); 
        for t in t0:
            for j in range(m): a = pi * j / (m - 1); c, q = math.cos(a), math.sin(a); W = ws(t) * (1 - .10 * q); H = hs(t); z0 = zs(t) + th(t) * .85; P.append(o + u * (L * t) + v * sd * off(t) + v * (np.sign(c) * abs(c) ** .72 * W * (1 - .28 * q * ss(.62, .2, t))) + up * (z0 + (H - z0 + .006) * q ** .72))
        base = np.array(P); tr = grid(n, m); sh = np.ones(len(base)); tt = np.repeat(t0, m); jj = np.tile(np.arange(m), n) / (m - 1); sh *= 1 - .22 * ((tt > .30) & (tt < .68) & (np.abs(jj - .5) < .16)); sh *= 1 - .12 * (tt > .80); g.add(base, tr if sd < 0 else tr, SHOE, sh, one(fb, len(base)))
        k = 26 if lod == 0 else 12; ring = [lerp(0, 1, .5 - .5 * math.cos(pi * i / (k // 2))) for i in range(k // 2 + 1)]; R = [(t, 1) for t in ring] + [(t, -1) for t in ring[-2:0:-1]]; P = []
        for t, s2 in R:
            w = ws(t) * 1.10 + .002; b = o + u * (L * (t * 1.03 - .015)) + v * sd * off(t); P += [b + v * s2 * w * .94 + up * zs(t), b + v * s2 * w + up * (zs(t) + th(t) * .5), b + v * s2 * w * .985 + up * (zs(t) + th(t))]
        P += [o + u * L * .5, o + u * L * .5 + up * .03]; nr = len(R); tr = list(grid(nr, 3, True)); c0 = nr * 3
        for i in range(nr): tr += [(c0, i * 3, (i + 1) % nr * 3), (c0 + 1, (i + 1) % nr * 3 + 2, i * 3 + 2)]
        g.add(P, tr, RAW, (.80, .79, .76), one(fb, len(P)))
        if lod == 0:
            for i in range(5):
                t = .36 + i * .062; P = []
                for a in np.linspace(pi * .33, pi * .67, 4): c, q = math.cos(a), math.sin(a); W = ws(t) * (1 - .10 * q); H = hs(t); z0 = zs(t) + th(t) * .85; b = lambda dt: o + u * (L * (t + dt)) + v * sd * off(t) + v * (np.sign(c) * abs(c) ** .72 * W * (1 - .28 * q * ss(.62, .2, t))) + up * (z0 + (lerp(hs(t), hs(t + dt), 1) - z0 + .006) * q ** .72 + .0032); P += [b(-.012), b(.012)]
                g.add(P, grid(4, 2)[:, ::-1] if sd < 0 else grid(4, 2)[:, ::-1], RAW, (.86, .85, .82), one(fb, len(P)))

def fix(g):
    """all faces look outwards, seen from the middle of each piece"""
    return g
OUTFITS = {'m_tee': ('m_tee', 'm_jeans'), 'm_shirt': ('m_shirt', 'm_jeans'), 'm_hoodie': ('m_hoodie', 'm_loose'), 'm_kurta': ('m_kurta', 'm_jeans'), 'f_tee': ('f_tee', 'f_wide'), 'f_shirt': ('f_shirt', 'f_jeans'), 'f_hoodie': ('f_hoodie', 'f_jeans'), 'f_kurti': ('f_kurti', 'f_jeans')}
LODS = [dict(head=2300, arm=620, top=2300, bot=1500, one=9), dict(head=420, arm=90, top=420, bot=340)]
def hoodie_extra(S, g, w, bv, lod):
    n, m = (26, 7) if lod == 0 else (13, 5); P = []; zc = S.J[3][2] - .022
    for i in range(n):
        a = i / n * 2 * pi; c, s = math.sin(a), -math.cos(a); b = (1 + -math.cos(a) * -1) / 2; back = (1 - math.cos(a)) / 2; cx, cy, cz = c * (.078 + .012 * back), .012 + s * -1 * -1 * (.074 + .016 * back), zc - .030 * (1 - back) + .034 * back
        for j in range(m): q = 2 * pi * j / m; r = .017 + .010 * back; P.append([cx + c * math.cos(q) * r, cy + s * math.cos(q) * r, cz + math.sin(q) * (r * 1.35)])
    P = np.array(P); t = [(i * m + j, ((i + 1) % n) * m + j, i * m + (j + 1) % m) for i in range(n) for j in range(m)] + [(((i + 1) % n) * m + j, ((i + 1) % n) * m + (j + 1) % m, i * m + (j + 1) % m) for i in range(n) for j in range(m)]; g.add(P, np.array(t), TOP, .92, S.wt(P))
    n, m = (18, 12) if lod == 0 else (9, 6); P = []
    for i in range(n):
        for j in range(m):
            u, v = i / (n - 1) * 2 - 1, j / (m - 1); x = u * (.112 - .030 * v ** 2) * (.62 + .38 * ss(0, .35, v)); y = .070 + .052 * (1 - abs(u) ** 2.2) * (1 - .35 * v) + .022 * math.sin(v * pi) * (1 - u * u); z = zc + .030 - .165 * v ** .9 * (1 - .22 * u * u) + .006 * math.sin(u * 9 + v * 3) * v; P.append([x, y, z])
    P = np.array(P); g.add(P, grid(n, m)[:, ::-1], TOP, .97, S.wt(P))
def collar(S, g, lod, stand=False):
    n, m = (28, 6) if lod == 0 else (13, 4); P = []; zc = S.J[3][2] - .012; open_ = .20 if not stand else .10
    for i in range(n):
        a = lerp(open_, 2 * pi - open_, i / (n - 1)); back = (1 - math.cos(a)) / 2; r = .066 * (1.06 if S.x == 'm' else .94)
        for j in range(m):
            v = j / (m - 1); hgt = (.036 if stand else .040); 
            if stand: rr, z = r + .004 * v + .002, zc - .038 * (1 - back) + .012 * back + hgt * v
            else: q = min(1, v * 2.2); f = max(0, v - .45) / .55; rr = r + .006 * q + .026 * f + .010 * f * (1 - back); z = zc - .052 * (1 - back) + .020 * back + hgt * q - (.050 + .016 * (1 - back) ** 3) * f
            P.append([math.sin(a) * rr, .012 - math.cos(a) * rr * (1.0 + .10 * (1 - back)), z])
    P = np.array(P); g.add(P, grid(n, m)[:, ::-1], TOP, 1.04, S.wt(P))
def slim(S, c, k):
    if not k: return c
    c = c.copy()
    for a, b, sd in ((14, 15, 1), (17, 18, -1)):
        m = (c[:, 0] * sd > 0) & (c[:, 2] < .56 * S.k); u = np.clip((S.J[a][2] - c[m, 2]) / (S.J[a][2] - S.J[b][2]), -.3, 1.2); o = S.J[a][:2] + (S.J[b][:2] - S.J[a][:2]) * u[:, None]; q = ss(.56 * S.k, .10, c[m, 2]); p = c[m, :2] - o; r = np.linalg.norm(p, axis=1); r2 = r * (1 - k * q); r2 = np.maximum(r2, np.minimum(r, .050)); c[m, :2] = o + p * (r2 / np.maximum(r, 1e-6))[:, None]; c[m, 2] += .026 * ss(.40, .03, c[m, 2])
    return c
def outfit(name, lod):
    x = name[0]; S = SX[x]; T = LODS[lod]; g = G(); tn, bn = OUTFITS[name]; zt = np.load(D + '/' + tn + '.npz'); zb = np.load(D + '/' + bn + '.npz'); tc, tt, bc, bt = zt['co'].copy(), zt['tri'], zb['co'], zb['tri']; bvb = tree(bc, bt)
    for i, c in enumerate(tc):
        if c[2] < 1.03 * S.k and abs(c[0]) < .235:
            p, n, _, d = bvb.find_nearest(Vector(c)); q = (Vector(c) - p).dot(n)
            if q < .007 and d < .05: tc[i] = np.array(p + n * .007)
    bvt = tree(tc, tt); hem = np.percentile(tc[np.abs(tc[:, 0]) < .1][:, 2], .3)
    # what the clothes hide is left out
    N = S.no; cov = np.zeros(len(S.co), bool); foot = np.zeros(len(S.co), bool); foot[np.unique(S.tri[(np.isin(S.fs, (13, 14))) | ((S.fs >= 25) & (S.fs <= 63))])] = 1
    for i, c in enumerate(S.co):
        if foot[i] or c[2] < .97 * S.k and abs(c[0]) < .235: cov[i] = 1; continue
        if c[2] > S.J[4][2] - .03: continue
        for bv in (bvt, bvb):
            h = bv.ray_cast(Vector(c - N[i] * .002), Vector(N[i]), .075)
            if h[0] is not None: cov[i] = 1; break
    keep = ~cov; 
    for _ in range(2): k2 = keep.copy(); k2[np.unique(S.tri[keep[S.tri].any(1)])] = 1; keep = k2 & ~foot & ~((S.co[:, 2] < .97 * S.k) & (np.abs(S.co[:, 0]) < .235))
    tri = S.tri[keep[S.tri].all(1)]; co, tri, no, W, pal = compact(S.co, tri, S.no, S.W, S.pal); cp = comps(len(co), tri); k = kd(co)
    for c in np.unique(cp):
        m = cp == c
        if m.sum() < 40: continue
        cc, tr, nn = compact(co, tri[m[tri[:, 0]]], no); isH = cc[:, 2].max() > S.J[4][2]; dens = None
        if isH: f = np.exp(-((cc[:, 0] / .06) ** 2 + ((cc[:, 2] - lerp(S.E[2], S.zm, .4)) / .055) ** 2)) * (cc[:, 1] < -.06); dens = np.clip(1 - .93 * f, .05, 1)
        c2, t2 = deci(cc, tr, T['head'] if isH else T['arm'], dens); n2, w2, p2 = pick(k, c2, no, W, pal); g.add(c2, t2, SKIN, p2, w2, unit(n2 * .7 + nors(c2, t2) * .3))
    eyes(S, g, lod); brows(S, g, lod)
    # trousers: only what the top leaves free
    m = bc[:, 2] < hem + .05; b2, t2, n2 = compact(bc, bt[m[bt].all(1)], zb['nor']); kb = kd(b2); c, t = deci(b2, t2, T['bot']); n = pick(kb, c, n2)[0]; c = slim(S, c, {'f_wide': 0, 'm_loose': .22}.get(bn, .36)); hx = np.abs(c[:, 0]); fade = 1 + .22 * np.exp(-((c[:, 2] - .66) / .12) ** 2) * ss(.03, -.05, c[:, 1]) - .10 * ss(.35, .10, c[:, 2]); fade *= 1 + .10 * nz(c, (9, 9, 5), 3); g.add(c, t, BOT, fade, S.wt(c), unit(n * .75 + nors(c, t) * .25))
    kt = kd(tc); c, t = deci(tc, tt, T['top'] + (500 if 'kurt' in name and lod == 0 else 0)); n = pick(kt, c, zt['nor'])[0]; w = S.wt(c)
    if 'kurt' in name: # the skirt follows both legs a little
        q = ss(.92 * S.k, .55, c[:, 2]) * (np.abs(c[:, 0]) < .3); l = ss(-.09, .09, c[:, 0]); sk = np.zeros_like(w); sk[:, 0] = 1 - .62 * q; sk[:, 13] = .62 * q * l; sk[:, 16] = .62 * q * (1 - l); q = ss(.97 * S.k, .88 * S.k, c[:, 2])[:, None] * (np.abs(c[:, 0]) < .3)[:, None]; w = w * (1 - q) + sk * q
    g.add(c, t, TOP, 1 + .05 * nz(c, (6, 6, 6), 9), w, unit(n * .75 + nors(c, t) * .25))
    if 'hoodie' in name: hoodie_extra(S, g, None, None, lod)
    if 'shirt' in name: collar(S, g, lod)
    if name == 'm_kurta': collar(S, g, lod, True)
    shoes(S, g, lod); r = g.done(); bv = tree(r['co'], r['tri']); rays = [unit(np.array([math.cos(i * 2.39996) * math.sqrt(1 - ((i + .5) / 22) ** 2), math.sin(i * 2.39996) * math.sqrt(1 - ((i + .5) / 22) ** 2), (i + .5) / 22])) for i in range(22)]; ao = np.ones(len(r['co']))
    for i, (c, n) in enumerate(zip(r['co'], r['no'])):
        if r['sl'][i] == EYE: continue
        a = np.array([1., 0, 0]) if abs(n[0]) < .8 else np.array([0, 1., 0]); u = unit(np.cross(a, n)); v = np.cross(n, u); o = Vector(c + n * .006); hit = 0
        for d in rays:
            h = bv.ray_cast(o, Vector(u * d[0] + v * d[1] + n * d[2]), .22)
            if h[0] is not None: hit += 1 - h[3] / .22
        ao[i] = 1 - hit / len(rays)
    md = np.exp(-((r['co'][:, 0] / .034) ** 2 + ((r['co'][:, 2] - S.zm) / .016) ** 2) ** 2) * (r['sl'] == SKIN) * (r['co'][:, 1] < -.05); ao = ao + (np.maximum(ao, .92) - ao) * md; r['cl'] = r['cl'] * (.42 + .58 * ao[:, None] ** .8); return r

# ------------------------------------------------------------------ hair
def line(S, a, d=0): q = np.array(LINE[S.x], float); return np.radians(np.interp(np.abs(np.degrees(a)), q[:, 0], q[:, 1]) + d)
def cap(S, thick, na=56, nv=13, d=0, amp=.004, fr=(60, 60, 8), s0=1., tintf=None):
    P, C = [], []; aa = np.arange(na) / na * 2 * pi - pi
    for a in aa:
        fm = line(S, a, d)
        for j in range(nv): v = j / (nv - 1); f = fm * v ** .85; dd = az(a, f); r = S.head(dd); t = thick(a, f, v); t = t * (1 - v ** 6) - .0030 * v ** 6; n = noise.noise(Vector((math.cos(a) * fr[0] * .1, math.sin(a) * fr[1] * .1, f * fr[2] * .3 + s0))); P.append(S.C + dd * (r + t + amp * n * min(1, t / .012))); C.append(.82 + .5 * noise.noise(Vector((a * 9, f * 1.3, s0 * 3))))
    P = np.array(P); return P, grid(na, nv, True), np.array(C)
def locks(S, g, n, start, flow, length, lift, width, seg=4, seed=1, w=None, curl=0):
    """thin flat strands that lie on the hair and break its edge"""
    R = np.random.RandomState(seed); P, T, C, K = [], [], [], 0
    for i in range(n):
        a, f = start(R); L = length(R); wd = width * R.uniform(.7, 1.3); li = lift(R); tint = R.uniform(.72, 1.35); p = az(a, f); q = p.copy(); r0 = R.uniform(-1, 1)
        for k in range(seg + 1):
            t = k / seg; dd = unit(q); r = S.head(dd); rr = r + THK(a, f, S) * 1.0 + li * math.sin(t * pi * .62) + .002; c = S.C + dd * rr; fl = unit(flow(dd, R) - dd * np.dot(flow(dd, R), dd)); sd = unit(np.cross(dd, fl)); fl = unit(fl + sd * (r0 * .35 + curl * math.sin(t * 5 + i))); h = wd * (1 - t * .92) * (.65 if k == 0 else 1); P += [c - sd * h, c + dd * h * .45, c + sd * h]; C += [tint * .8, tint * 1.1, tint * .8]
            if k < seg: b = K + k * 3; T += [(b, b + 3, b + 1), (b + 1, b + 3, b + 4), (b + 1, b + 4, b + 2), (b + 2, b + 4, b + 5)]
            q = dd * rr + fl * (L / seg)
        K += (seg + 1) * 3
    P = np.array(P); T = np.array(T); a = nors(P, T); out = unit(P - S.C); T = T if (a * out).sum() > 0 else T[:, ::-1]; g.add(P, T, HAIR, np.array(C), one(4, len(P)) if w is None else w(P))
THK = lambda a, f, S: .012
def tube(P, r, m=8, flat=1.):
    P = np.array(P, float); n = len(P); T = unit(np.gradient(P, axis=0)); up = np.array([1., 0, 0]); O = []
    for i in range(n):
        s = unit(np.cross(T[i], up)); u2 = np.cross(s, T[i])
        for j in range(m): q = 2 * pi * j / m; rr = r[i] * (1 + .13 * math.sin(q * 4 + i * .5)); O.append(P[i] + s * math.cos(q) * rr * flat + u2 * math.sin(q) * rr)
    t = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m)] + [(i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m)]; O = np.array(O); t = np.array(t); a = nors(O, t); c = np.repeat(P, m, 0); t = t if (a * (O - c)).sum() > 0 else t[:, ::-1]; return O, t
def curtain(S, g, lod, zend, front=70, seed=3, layers=2):
    """long hair: from the crown over the head, then straight down the back"""
    bv = tree(*[(lambda z: (z['co'], z['tri']))(np.load(D + '/f_tee.npz'))][0]); na = 46 if lod == 0 else 19; nv = 20 if lod == 0 else 9
    for lay in range(layers if lod == 0 else 1):
        P, C = [], []; R = np.random.RandomState(seed + lay)
        for i in range(na):
            u = i / (na - 1) * 2 - 1; a = pi - (1 - abs(u)) * 0 - 0; b = u * math.radians(180 - front); wav = noise.noise(Vector((u * 9 + lay * 5, 0, 0))); ze = zend + .05 * abs(u) ** 2 + .020 * wav - lay * .02; tint = .82 + .55 * noise.noise(Vector((u * 26 + lay * 9, 1.3, 0)))
            f0 = math.radians(76); a0 = pi - abs(b); a0 = math.copysign(a0, b if b else 1); st = S.C + az(a0, f0) * (S.head(az(a0, f0)) + .015 + lay * .004); r0 = math.hypot(st[0], st[1] - .01)
            for j in range(nv):
                v = j / (nv - 1); z = lerp(st[2] + .03 * (1 - v) * 0, ze, v); q = ss(st[2], st[2] - .16, z); rr = np.interp(st[2] - z, [0, .06, .13, .22, .34, .50], [r0, r0 * .97, r0 * .93, .098, .104, .098]); bb = b * (1 - .45 * q); rr -= .022 * ss(.16, 0, v); p = np.array([math.sin(bb) * rr, .012 + math.cos(bb) * rr * (1 + .05 * q), z]); k = .004 * math.sin(u * 60 + lay) + .010 * wav * v; p += np.array([math.sin(bb), math.cos(bb), 0]) * k
                h = bv.find_nearest(Vector(p)); 
                if h[0] is not None:
                    s = (Vector(p) - h[0]).dot(h[1])
                    if s < .012 and h[3] < .10: p = np.array(h[0] + h[1] * .012)
                P.append(p); C.append(tint * (1.05 - .15 * v))
        P = np.array(P); q = P.reshape(na, nv, 3); 
        for _ in range(3): q[1:-1] = q[1:-1] * .5 + .25 * (q[2:] + q[:-2]); q[:, 1:-1] = q[:, 1:-1] * .5 + .25 * (q[:, 2:] + q[:, :-2])
        t = grid(na, nv); w = np.zeros((len(P), 19)); h = ss(S.zm - .10, S.zm + .02, P[:, 2]); w[:, 4] = h * .9 + .1; w[:, 2] = .9 * (1 - h); n = nors(P, t); out = np.stack([P[:, 0], P[:, 1] - .01, 0 * P[:, 0]], 1); t = t if (n * out).sum() > 0 else t[:, ::-1]; g.add(P, t, HAIR, np.array(C), w)
def hair(kind, lod):
    global THK
    x = kind[0]; S = SX[x]; g = G(); na, nv = (56, 13) if lod == 0 else (22, 7); nl = (lambda k: k if lod == 0 else 0); fw = np.array([0, -1., 0]); bk = np.array([0, 1., -.2])
    side = lambda a: ss(math.radians(35), math.radians(80), abs(a))
    if kind in ('m_short', 'm_cap', 'm_turban'):
        q = {'m_short': 1, 'm_cap': .35, 'm_turban': .3}[kind]; th = lambda a, f, v: q * lerp(.021 + .013 * ss(1.1, .5, f) * ss(1.4, .3, abs(a)), .005, ss(math.radians(50), math.radians(76), f) * max(.25, side(a))); THK = lambda a, f, S: th(a, f, 0) * .8; P, t, c = cap(S, th, na, nv, 0, .010); g.add(P, t, HAIR, c, one(4, len(P)))
        if kind == 'm_short' and nl(1): locks(S, g, 130, lambda R: (R.uniform(-1.3, 1.3) if R.rand() < .75 else R.uniform(-pi, pi), R.uniform(.05, .80)), lambda d, R: fw + np.array([.55, 0, .25]), lambda R: R.uniform(.028, .045), lambda R: R.uniform(.004, .013), .0070, 3, 2)
    if kind == 'm_curly':
        th = lambda a, f, v: lerp(.044, .016, ss(math.radians(62), math.radians(92), f) * side(a)); THK = lambda a, f, S: th(a, f, 0) * .75; P, t, c = cap(S, th, na, nv, 2, .020, (90, 90, 26)); g.add(P, t, HAIR, c, one(4, len(P))); locks(S, g, nl(230), lambda R: (lambda a: (a, line(S, a) * math.sqrt(R.uniform(0, .72))))(R.uniform(-pi, pi)), lambda d, R: np.cross(d, np.array([math.sin(d[0] * 80), math.cos(d[1] * 70), math.sin(d[2] * 90)])), lambda R: R.uniform(.03, .05), lambda R: R.uniform(.004, .013), .0062, 4, 5, curl=1.3) if lod == 0 else 0
    if kind == 'm_mid':
        th = lambda a, f, v: lerp(.027, .013, ss(1.0, 1.6, f)); THK = lambda a, f, S: th(a, f, 0) * .85; P, t, c = cap(S, th, na, nv, 7, .010); g.add(P, t, HAIR, c, one(4, len(P)))
        if nl(1): locks(S, g, 170, lambda R: (R.uniform(-pi, pi), R.uniform(.1, .80)), lambda d, R: np.array([d[0] * 1.4 + .25, d[1] * .9 - .15, -.75]), lambda R: R.uniform(.045, .07), lambda R: R.uniform(.001, .008), .0085, 4, 7)
    if x == 'f':
        part = lambda a, f: .010 * math.exp(-(math.sin(a) * math.sin(f) / .07) ** 2) * (math.cos(a) > -.3)
        if kind in ('f_long', 'f_bob'):
            th = lambda a, f, v: lerp(.022, .016, ss(.9, 1.6, f)) - part(a, f); THK = lambda a, f, S: th(a, f, 0) * .9; P, t, c = cap(S, th, na, nv, -1, .004, (120, 120, 2)); g.add(P, t, HAIR, c, one(4, len(P)))
            if nl(1): locks(S, g, 120, lambda R: (R.choice([-1, 1]) * R.uniform(.5, 2.9), R.uniform(.15, .6)), lambda d, R: np.array([d[0] * 1.2, d[1] * .8 + .35, -.6]), lambda R: R.uniform(.09, .13), lambda R: R.uniform(.000, .004), .0085, 5, 9)
            curtain(S, g, lod, S.zm - (.235 if kind == 'f_long' else .055), 66 if kind == 'f_long' else 58)
        if kind in ('f_pony', 'f_bun'):
            th = lambda a, f, v: .013; THK = lambda a, f, S: .011; P, t, c = cap(S, th, na, nv, -1, .003, (140, 140, 2)); g.add(P, t, HAIR, c, one(4, len(P))); kd_ = unit(np.array([0, .085, S.E[2] + .062]) - S.C); K = S.C + kd_ * (S.head(kd_) + .004); 
            if nl(1): locks(S, g, 110, lambda R: (R.uniform(-2.4, 2.4), R.uniform(.35, .85)), lambda d, R: unit(K - S.C) * 1.2 - d * .4 + np.array([0, 0, .1]), lambda R: R.uniform(.07, .11), lambda R: R.uniform(.000, .003), .008, 5, 11)
            if kind == 'f_pony':
                n = 13 if lod == 0 else 6; Q = [K + np.array([.012 * math.sin(3 * t), .012 + .075 * math.sin(min(1, t * 2.0) * pi * .55), .012 + .030 * math.sin(min(1, t * 4) * pi) - .30 * t ** 1.25]) for t in np.linspace(0, 1, n)]; r = [np.interp(t, [0, .10, .35, .75, 1], [.014, .027, .032, .022, .004]) for t in np.linspace(0, 1, n)]
                for k in range(3 if lod == 0 else 1): O, t = tube(np.array(Q) + np.array([.012 * (k - 1), .006 * (k % 2), 0]) * np.linspace(0, 1, n)[:, None] * 1.6, np.array(r) * (.86 if lod == 0 else 1), 9 if lod == 0 else 5); w = one(4, len(O)); d = ss(S.zm + .04, S.zm - .12, O[:, 2]) * .45; w[:, 4] -= d; w[:, 2] += d; g.add(O, t, HAIR, .78 + .45 * np.abs(nz(O, (60, 60, 6), 4 + k)), w)
                O, t = tube([K + np.array([0, .004 + .012 * i, .012]) for i in range(3)], [.019] * 3, 9 if lod == 0 else 5); g.add(O, t, RAW, (.12, .10, .12), one(4, len(O)))
            else:
                n, m = (20, 11) if lod == 0 else (9, 6); P = []; c = []
                for i in range(n):
                    for j in range(m): a, b = 2 * pi * i / n, pi * j / (m - 1); r = .041 * (1 + .10 * math.sin(a * 3 + b * 7)); P.append(K + np.array([math.cos(a) * math.sin(b) * r, .022 + math.cos(b) * r * -.82, .012 + math.sin(a) * math.sin(b) * r])); c.append(.8 + .35 * math.sin(a * 3 + b * 7))
                t = grid(n, m, True); P = np.array(P); q = nors(P, t); t = t if (q * (P - K - np.array([0, .022, .012]))).sum() > 0 else t[:, ::-1]; g.add(P, t, HAIR, np.array(c), one(4, len(P)))
    if kind == 'm_cap':
        n, m = (30, 9) if lod == 0 else (14, 5); P = []
        for i in range(n):
            for j in range(m): a, v = 2 * pi * i / n - pi, j / (m - 1); fm = math.radians(np.interp(abs(math.degrees(a)), [0, 60, 90, 180], [60, 72, 80, 88])); d = az(a, fm * v); P.append(S.C + d * (S.head(d) + .020 + .010 * (1 - v) + .0016 * (math.cos(a * 6) > .97)))
        P = np.array(P); t = grid(n, m, True); q = nors(P, t); g.add(P, t if (q * (P - S.C)).sum() > 0 else t[:, ::-1], ACC, 1, one(4, len(P))); P = []; n, m = (15, 5) if lod == 0 else (7, 3)
        for lay in (0, 1):
            for i in range(n):
                for j in range(m): u, v = i / (n - 1) * 2 - 1, j / (m - 1); a = u * 1.05; fm = math.radians(60 + 10 * abs(u) ** 2); d = az(a, fm); b = S.C + d * (S.head(d) + .019); P.append(b + np.array([0, -.074 * v * math.sqrt(max(0, 1 - (u * .97) ** 2)) ** .8, -.018 * v - .012 * u * u * v - .004 * lay]))
        t = grid(n, m); g.add(P, np.concatenate([t, t[:, ::-1] + n * m]), ACC, .9, one(4, len(P)))
    if kind == 'm_turban':
        n = 40 if lod == 0 else 18
        for k in range(9 if lod == 0 else 5):
            K = 9 if lod == 0 else 5; q = k / (K - 1); P, r = [], []
            for i in range(n + 1): a = 2 * pi * i / n; sd = 1 if k % 2 else -1; tl = .22 * sd * (1 - q * .4); f = math.radians(lerp(78, 26, q)) + tl * math.sin(a) * .6 - .16 * math.cos(a); d = az(a, f); P.append(S.C + d * (S.head(d) + lerp(.030, .052, math.sin(q * pi)))); r.append(.0215 * (1 + .10 * math.sin(a * 2 + k)))
            O, t = tube(P, r, 8 if lod == 0 else 5); g.add(O, t, ACC, .90 + .14 * (k % 2), one(4, len(O)))
        n, m = (18, 5) if lod == 0 else (9, 3); P = [S.C + az(2 * pi * i / n, .62 * j / (m - 1)) * (S.head(az(2 * pi * i / n, .62 * j / (m - 1))) + .060) for i in range(n) for j in range(m)]; t = grid(n, m, True); q = nors(np.array(P), t); g.add(P, t if q[:, 2].sum() > 0 else t[:, ::-1], ACC, .95, one(4, len(P)))
    return g.done()
def beard(lod):
    S = SX['m']; j = S.beard; t = S.tri[(j[S.tri] > .86).all(1)]; co, tri, no, jj = compact(S.co, t, S.no, j); th = .0002 + .0050 * ss(.86, 1., jj) + .002 * nz(co, (140, 140, 60), 2) * jj; P = co + no * th[:, None] - np.array([0, 0, .004]) * jj[:, None]
    if lod: P, tri = deci(P, tri, 160)
    else: P, tri = deci(P, tri, 900)
    g = G(); g.add(P, tri, HAIR, .85 + .35 * nz(P, (150, 150, 40), 6), one(4, len(P))); return g.done()
# ------------------------------------------------------------------ things they carry
def wrapT(S, top): z = np.load(D + '/' + top + '.npz'); return tree(z['co'], z['tri'])
def hitin(bvs, o, d, far=.6):
    """first cloth met when coming from outside"""
    b = None
    for bv in bvs:
        h = bv.ray_cast(Vector(np.array(o) + np.array(d) * far), Vector(-np.array(d)), far)
        if h[0] is not None and (b is None or h[3] < b[1]): b = (np.array(h[0]), h[3], np.array(h[1]))
    return b
def ribbon(P, side, w, slot, col, S, g, th=.004):
    P = np.array(P); n = len(P); side = np.array(side, float); T = unit(np.gradient(P, axis=0)); O = []
    for i in range(n): s = side if side.ndim == 1 else side[i]; u = unit(np.cross(T[i], s)); O += [P[i] - s * w / 2, P[i] + s * w / 2, P[i] - s * w / 2 + u * th, P[i] + s * w / 2 + u * th]
    O = np.array(O); t = []
    for i in range(n - 1): a = i * 4; b = a + 4; t += [(a + 2, a + 3, b + 2), (a + 3, b + 3, b + 2), (a, b, a + 1), (a + 1, b, b + 1), (a, a + 2, b), (a + 2, b + 2, b), (a + 1, b + 1, a + 3), (a + 3, b + 1, b + 3)]
    t = np.array(t); q = nors(O, t); mid = np.repeat(P, 4, 0); t = t if (q * (O - mid)).sum() > 0 else t[:, ::-1]; g.add(O, t, slot, col, S.wt(O))
def pack(x, lod):
    S = SX[x]; k = S.k; g = G(); bvs = [wrapT(S, x + '_' + q) for q in ('tee', 'hoodie', 'shirt')]; n, m = (22, 16) if lod == 0 else (10, 7); z0, z1, w = 1.00 * k, 1.42 * k, .148; yb = max(h[0][1] for h in [hitin(bvs, (xx, 0, zz * k), (0, 1, 0)) for xx in (-.06, 0, .06) for zz in (1.1, 1.2, 1.3)] if h) + .004
    def box(cx, cy, cz, hx, hy, hz, e, col):
        P = []
        for i in range(n):
            a = 2 * pi * i / n
            for j in range(m): b = pi * j / (m - 1) - pi / 2; f = lambda c, p: math.copysign(abs(c) ** p, c); P.append([cx + hx * f(math.cos(a), e) * f(math.cos(b), e), cy + hy * f(math.sin(a), e) * f(math.cos(b), e), cz + hz * f(math.sin(b), e)])
        P = np.array(P); t = grid(n, m, True); q = nors(P, t); t = t if (q * (P - np.array([cx, cy, cz]))).sum() > 0 else t[:, ::-1]; W = np.zeros((len(P), 19)); W[:, 2] = .7; W[:, 1] = .3; g.add(P, t, ACC, col, W)
    box(0, yb + .072, (z0 + z1) / 2, w, .074, (z1 - z0) / 2, .42, 1); box(0, yb + .142, z0 + .13 * k, w * .80, .030, .095, .45, .86)
    for sd in (1, -1):
        P = []
        for i in range(15 if lod == 0 else 7):
            t = i / (14 if lod == 0 else 6); a = lerp(pi * .60, -pi * .42, t); h = hitin(bvs, (sd * (.098 - .012 * math.sin(t * pi) + .040 * ss(.72, 1, t)), .0, 1.27 * k), (0, math.cos(a - pi / 2 + pi / 2) * 0 + math.sin(a + 0) * 0 + math.cos(pi / 2 - a + pi / 2 * 0) * 0 + math.sin(a) * 1.0, math.cos(a))); 
            if h: P.append(h[0] + unit(np.array([0, math.sin(a), math.cos(a)])) * .006)
        if len(P) > 3: ribbon(P, (1, 0, 0), .042, ACC, .8, S, g, .007)
    return g.done()
def apron(lod):
    S = SX['m']; k = S.k; bvs = [wrapT(S, 'm_tee'), wrapT(S, 'm_shirt'), tree(*[(z['co'], z['tri']) for z in [np.load(D + '/m_jeans.npz')]][0])]; n, m = (19, 24) if lod == 0 else (9, 10); g = G(); P = []
    for i in range(n):
        for j in range(m):
            u, v = i / (n - 1) * 2 - 1, j / (m - 1); z = lerp(1.33, .60, v) * k; w = np.interp(v, [0, .24, .38, 1], [.095, .105, .175, .185]); x = u * w; h = hitin(bvs, (x, .02, z), (0, -1, 0)); y = (h[0][1] - .008) if h else np.nan; P.append([x, y, z])
    P = np.array(P).reshape(n, m, 3); y = P[:, :, 1]
    for j in range(m):
        q = y[:, j]; ok = ~np.isnan(q); y[:, j] = np.interp(np.arange(n), np.nonzero(ok)[0], q[ok]) if ok.sum() > 2 else y[:, j - 1]
    for j in range(1, m): y[:, j] = np.minimum(y[:, j], y[:, j - 1] + .012)
    for _ in range(3): y[1:-1] = np.minimum(y[1:-1], .5 * y[1:-1] + .25 * (y[2:] + y[:-2])); y[:, 1:-1] = np.minimum(y[:, 1:-1], .5 * y[:, 1:-1] + .25 * (y[:, 2:] + y[:, :-2]))
    P[:, :, 1] = y + .003 * np.sin(np.arange(n) * 1.9)[:, None] * np.linspace(0, 1, m)[None, :] ** 2; P = P.reshape(-1, 3); w = S.wt(P); q = ss(.95 * k, .70 * k, P[:, 2]); l = ss(-.08, .08, P[:, 0]); sk = np.zeros_like(w); sk[:, 0] = 1 - .5 * q; sk[:, 13] = .5 * q * l; sk[:, 16] = .5 * q * (1 - l); q = ss(1.0 * k, .9 * k, P[:, 2])[:, None]; g.add(P, grid(n, m)[:, ::-1], ACC, 1, w * (1 - q) + sk * q); L = []
    for i in range(17 if lod == 0 else 8): a = lerp(-.62, .62, i / (16 if lod == 0 else 7)) * pi; b = abs(a) / pi; L.append([math.sin(a) * -.082 * (1 if abs(a) < 2.2 else 1), .010 + math.cos(a) * .082, (1.455 - .10 * ss(.25, .62, b)) * k])
    Q = [np.array(p) for p in L]; Q = [q + np.array([0, -.03, 0]) * ss(1.40 * k, 1.34 * k, q[2]) for q in Q]; ribbon(Q, np.array([unit(np.array([0, .3, 1.])) for _ in Q]), .016, ACC, .9, S, g, .003)
    for sd in (1, -1):
        Q = []
        for i in range(9): a = lerp(.32, 1.0, i / 8) * pi * sd; d = np.array([math.sin(a), -math.cos(a), 0]); h = hitin(bvs, (0, .0, 1.03 * k), d, .20); Q.append((h[0] if h else d * .15 + np.array([0, 0, 1.03 * k])) + d * .006)
        ribbon(Q, (0, 0, 1), .022, ACC, .9, S, g, .003)
    return g.done()
def dupatta(lod):
    S = SX['f']; k = S.k; bvs = [wrapT(S, 'f_kurti')]; g = G(); n, m = (46, 7) if lod == 0 else (18, 4); P = []
    for i in range(n):
        t = i / (n - 1) * 2 - 1; s = abs(t); sd = 1 if t > 0 else -1
        for j in range(m):
            v = j / (m - 1) - .5; q = ss(0, .30, s)
            if s < .30: a = s / .30 * pi * .62; r = .074 + .040 * (v + .5); p = np.array([sd * math.sin(a) * r * 1.05, .012 + math.cos(a) * r, (1.405 - .030 * (1 - math.cos(a)) - .055 * (v + .5)) * k])
            else:
                u = (s - .30) / .70; z = lerp(1.335, .72, u) * k; x = sd * (.074 + .012 * u + v * .075 * (1 + .25 * u)); h = hitin(bvs, (x, .02, z), (0, -1, 0)); y = h[0][1] - .007 if h else -.13; p = np.array([x, y - .004 * math.sin(v * 22 + u * 3), z])
            P.append(p)
    P = np.array(P).reshape(n, m, 3)
    for _ in range(4): P[1:-1] = .5 * P[1:-1] + .25 * (P[2:] + P[:-2])
    P = P.reshape(-1, 3); bk = tree(*[(z['co'], z['tri']) for z in [np.load(D + '/f_kurti.npz')]][0])
    for it in range(2):
        for i, c in enumerate(P):
            p, nn, _, d = bk.find_nearest(Vector(c)); q = (Vector(c) - p).dot(nn); need = .014 + .004 * math.sin(i * 1.7)
            if q < need and d < .09: P[i] = np.array(p + nn * need)
    w = S.wt(P); w[:, [5, 6, 9, 10]] *= .3; w = w / w.sum(1, keepdims=True); q = (ss(.95 * k, .80 * k, P[:, 2]))[:, None]; sk = np.zeros_like(w); sk[:, 0] = .6; sk[:, 13] = np.where(P[:, 0] > 0, .4, 0); sk[:, 16] = np.where(P[:, 0] > 0, 0, .4); t = grid(n, m); a = nors(P, t); t = t if a[P[:, 2] < 1.2 * k][:, 1].sum() < 0 else t[:, ::-1]; g.add(P, t, ACC, .9 + .2 * nz(P, (30, 30, 3), 8), w * (1 - q) + sk * q); return g.done()
def specs(x, lod):
    S = SX[x]; g = G(); c = (.05, .05, .055)
    for sd in (1, -1):
        n = 20 if lod == 0 else 10; Q = []
        for i in range(n + 1): a = 2 * pi * i / n; X, Z = math.copysign(abs(math.cos(a)) ** .8, math.cos(a)) * .0245, math.copysign(abs(math.sin(a)) ** .8, math.sin(a)) * .0195; Q.append([sd * (.0345 + X * 1), S.E[1] - .0225 + .55 * abs(.0345 + X * sd * sd) ** 2 * 6, S.E[2] - .003 + Z])
        O, t = tube(Q, [.0018] * len(Q), 5 if lod == 0 else 3); g.add(O, t, RAW, c, one(4, len(O))); O, t = tube([[sd * .058, S.E[1] - .010, S.E[2] + .008], [sd * .074, S.E[1] + .012, S.E[2] + .009], [sd * .078, S.E[1] + .095, S.E[2] + .006]], [.0017] * 3, 4); g.add(O, t, RAW, c, one(4, len(O)))
    O, t = tube([[-.011, S.E[1] - .0215, S.E[2] + .002], [0, S.E[1] - .0235, S.E[2] + .005], [.011, S.E[1] - .0215, S.E[2] + .002]], [.0017] * 3, 4); g.add(O, t, RAW, c, one(4, len(O))); return g.done()
def phone(x, lod):
    S = SX[x]; w, e = S.J[12], S.J[11]; d = unit(w - e); p = w + d * .105 + np.array([.016, -.030, .0]); u = d; f = unit(np.cross(u, np.array([0, 1., 0]))); s = np.cross(u, f); g = G(); P = np.array([p + u * a * .074 + s * b * .0365 + f * c * .0042 for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]); t = np.array([(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)]); n = nors(P, t); t = t if (n * (P - p)).sum() > 0 else t[:, ::-1]; V, T = P[t].reshape(-1, 3), np.arange(36).reshape(-1, 3); g.add(V, T, RAW, (.06, .06, .07), one(12, 36)); return g.done()

def bat(lod):
    S = SX['m']; w, e = S.J[12], S.J[11]; d = unit(w - e); n = np.array([1., 0, 0]); n = unit(n - d * (n @ d)); l = np.cross(d, n); p = w + d * .085 + n * .030; g = G()
    def bx(a, b, hw, ht, c, off=0):
        P = np.array([p + d * t + l * (u * hw) + n * (v * ht + off) for t in (a, b) for u in (-1, 1) for v in (-1, 1)]); T = np.array([(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)]); q = nors(P, T); T = T if (q * (P - P.mean(0))).sum() > 0 else T[:, ::-1]; V = P[T].reshape(-1, 3); g.add(V, np.arange(36).reshape(-1, 3), RAW, c, one(12, 36))
    O, t = tube([p + d * k for k in (-.13, -.04, .05, .14)], [.0165, .0155, .0155, .018], 8 if lod == 0 else 5); g.add(O, t, RAW, (.03, .03, .035), one(12, len(O))); bx(.13, .20, .036, .016, (.50, .36, .20)); bx(.19, .70, .054, .013, (.56, .41, .24)); bx(.24, .69, .020, .012, (.52, .37, .21), .018); return g.done()
SX = {x: Sex(x) for x in 'mf'}; M = {}; import time; t0 = time.time()
for lod in (0, 1):
    for n in OUTFITS: M[n + str(lod)] = outfit(n, lod); print('outfit', n, lod, len(M[n + str(lod)]['co']), len(M[n + str(lod)]['tri']), round(time.time() - t0, 1))
    for h in ('m_short', 'm_curly', 'm_mid', 'm_cap', 'm_turban', 'f_long', 'f_bob', 'f_pony', 'f_bun'): M['h_' + h + str(lod)] = hair(h, lod); print('hair', h, lod, len(M['h_' + h + str(lod)]['tri']))
    for n, f in (('beard', beard), ('apron', apron), ('dupatta', dupatta), ('packm', lambda l: pack('m', l)), ('packf', lambda l: pack('f', l)), ('specsm', lambda l: specs('m', l)), ('specsf', lambda l: specs('f', l)), ('phonem', lambda l: phone('m', l)), ('phonef', lambda l: phone('f', l)), ('bat', bat)): M['a_' + n + str(lod)] = f(lod)
np.savez_compressed(D + '/_all.npz', **{k + '/' + a: v for k, m in M.items() for a, v in m.items()}, Jm=SX['m'].J, Jf=SX['f'].J)
# ------------------------------------------------------------------ pack
parts, H = [], {'n': 0, 'mesh': {}, 'J': {x: np.stack([SX[x].J[:, 0], SX[x].J[:, 2], -SX[x].J[:, 1]], 1).round(4).tolist() for x in 'mf'}, 'H': {x: SX[x].H for x in 'mf'}, 'toe': {x: SX[x].out for x in 'mf'}, 'zm': {x: round(float(SX[x].zm), 4) for x in 'mf'}, 'len': [], 'order': []}
buf = {k: [] for k in ('pos', 'nor', 'col', 'bi', 'bw', 'idx')}; v0 = i0 = 0
for k, m in M.items():
    co = np.stack([m['co'][:, 0], m['co'][:, 2], -m['co'][:, 1]], 1); no = np.stack([m['no'][:, 0], m['no'][:, 2], -m['no'][:, 1]], 1); mk = np.zeros(len(co)); sk = m['sl'] == SKIN; mk[sk] = pick(SX[k[0]].kd, m['co'][sk], SX[k[0]].beard)[0] if sk.any() else 0; w = np.clip(m['w'], 0, None); w[w.sum(1) < 1e-4, 2] = 1; ix = np.argsort(-w, 1)[:, :4]; q = np.take_along_axis(w, ix, 1); q = q / q.sum(1, keepdims=True); qi = np.round(q * 255).astype(int); qi[:, 0] += 255 - qi.sum(1); buf['pos'].append(np.round(np.clip(co, -2, 2) / 2 * 32767).astype('<i2')); buf['nor'].append(np.round(np.concatenate([no, mk[:, None]], 1) * 127).astype(np.int8)); c = np.round(np.clip(m['cl'] / 1.4, 0, 1) * 255).astype(np.uint8); buf['col'].append(np.concatenate([c, m['sl'][:, None].astype(np.uint8)], 1)); buf['bi'].append(ix.astype(np.uint8)); buf['bw'].append(np.clip(qi, 0, 255).astype(np.uint8)); buf['idx'].append(m['tri'].astype('<u2')); H['mesh'][k] = [v0, len(co), i0, len(m['tri']) * 3]; v0 += len(co); i0 += len(m['tri']) * 3
H['n'] = v0; blobs = []
for k in ('pos', 'nor', 'col', 'bi', 'bw', 'idx'): b = np.concatenate(buf[k]).T.tobytes() if k != 'idx' else np.concatenate(buf[k]).tobytes(); blobs.append(b); H['len'].append(len(b)); H['order'].append(k)
h = json.dumps(H, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 4); open(OUTF, 'wb').write(struct.pack('<I', len(h)) + h + b''.join(blobs)); print('packed', v0, 'points', i0 // 3, 'triangles', round(sum(map(len, blobs)) / 1e6, 2), 'MB', round(time.time() - t0, 1), 's')
