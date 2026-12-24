# blender -b -P leaves.py -- OUT_DIR : grass and leaf pictures made from real little 3D leaves (nothing is downloaded)
import bpy, sys, math, random, os
from mathutils import Vector, Matrix, Euler
OUT = sys.argv[sys.argv.index('--') + 1]; ONLY = sys.argv[sys.argv.index('--') + 2].split(',') if len(sys.argv) > sys.argv.index('--') + 2 else None; os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 4
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; sc.cycles.device = 'GPU'
except Exception as e: print('cpu', e)
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '16'; sc.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'; sc.cycles.filter_width = 1.2
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; cam.location = (0, 0, 20); cam.data.clip_end = 60; sc.collection.objects.link(cam); sc.camera = cam
W = bpy.data.worlds.new('w'); sc.world = W
MAT = bpy.data.materials.new('m'); MAT.use_nodes = True; nt = MAT.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); vc = nt.nodes.new('ShaderNodeAttribute'); vc.attribute_name = 'Col'; geo = nt.nodes.new('ShaderNodeNewGeometry'); ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = .12
def links(mode):                                                 # c: colour with soft shade, h: height, n: which way it looks
    for l in list(nt.links): nt.links.remove(l)
    nt.links.new(em.outputs[0], out.inputs[0]); L = nt.links
    if mode == 'c': m = N('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); m.inputs[0].default_value = 1; L.new(vc.outputs['Color'], m.inputs[6]); r = N('ShaderNodeMapRange'); r.inputs['To Min'].default_value = LO; L.new(ao.outputs['AO'], r.inputs['Value']); L.new(r.outputs[0], m.inputs[7]); L.new(m.outputs[2], em.inputs[0])
    if mode == 'h': s = N('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], s.inputs[0]); r = N('ShaderNodeMapRange'); r.inputs['From Min'].default_value = HR[0]; r.inputs['From Max'].default_value = HR[1]; L.new(s.outputs[2], r.inputs[0]); L.new(r.outputs[0], em.inputs[0])
    if mode == 'n': a = N('ShaderNodeVectorMath', operation='MULTIPLY_ADD'); a.inputs[1].default_value = (.5, .5, .5); a.inputs[2].default_value = (.5, .5, .5); L.new(geo.outputs['Normal'], a.inputs[0]); L.new(a.outputs[0], em.inputs[0])
def N(t, **k): n = nt.nodes.new(t); [setattr(n, a, b) for a, b in k.items()]; return n
LO = .30; HR = (0, .1)
class Mesh:
    def __init__(s): s.v = []; s.f = []; s.c = []
    def add(s, V, F, C): b = len(s.v); s.v += V; s.f += [tuple(b + i for i in f) for f in F]; s.c += C
    def obj(s):
        for o in list(bpy.data.objects):
            if o.type == 'MESH': bpy.data.objects.remove(o)
        me = bpy.data.meshes.new('x'); me.from_pydata(s.v, [], s.f); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [q for c in s.c for q in (*c, 1)]); me.materials.append(MAT); o = bpy.data.objects.new('x', me); sc.collection.objects.link(o); return o
def lin(r, g, b): return tuple((q / 255) ** 2.2 for q in (r, g, b))
def var(R, c, a, h=.12): k = 1 + R.uniform(-a, a); q = R.uniform(-h, h); return (max(0, c[0] * k * (1 + q)), max(0, c[1] * k), max(0, c[2] * k * (1 - q)))
def leaf(M, R, base, d, up, L, w, col, bend=.2, fold=.25, n=5, tip=1.0, shape=None, vein=1.12):   # one leaf: a folded, bent strip from base along d
    d = d.normalized(); s = d.cross(up); s = s.normalized() if s.length > 1e-4 else Vector((1, 0, 0)); u = s.cross(d).normalized(); V = []; C = []; F = []
    for i in range(n + 1):
        t = i / n; k = shape(t) if shape else math.sin(math.pi * min(1, t ** .8 * .97 + .03)); p = base + d * (L * t) - u * (bend * L * t * t); hw = w * k * .5; V += [tuple(p - s * hw + u * (fold * hw)), tuple(p), tuple(p + s * hw + u * (fold * hw))]; q = .82 + .26 * t; C += [tuple(x * q for x in col), tuple(x * q * vein for x in col), tuple(x * q for x in col)]
        if i: a = 3 * i - 3; F += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
    M.add(V, F, C)
def stick(M, a, b, r0, r1, col, n=5):
    d = (b - a).normalized(); s = d.cross(Vector((0, 0, 1))); s = s.normalized() if s.length > 1e-3 else Vector((1, 0, 0)); u = d.cross(s); V = []
    for p, r in ((a, r0), (b, r1)): V += [tuple(p + (s * math.cos(q * 2 * math.pi / n) + u * math.sin(q * 2 * math.pi / n)) * r) for q in range(n)]
    M.add(V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], [col] * (2 * n))
def shoot(name, size, px, hr, lo=.3, modes='ch'):
    global LO, HR; LO = lo; HR = hr; cam.data.ortho_scale = max(size); sc.render.resolution_x, sc.render.resolution_y = px; W.color = (0, 0, 0)
    for m in modes: links(m); sc.render.filepath = f'{OUT}/{name}_{m}.png'; sc.cycles.samples = 48 if m == 'c' else 24; bpy.ops.render.render(write_still=True)
want = lambda k: ONLY is None or k in ONLY
def tiled(M, R, n, T, fn):                                       # draw things near an edge twice, so the sheet repeats without a seam
    for _ in range(n):
        x, y = R.uniform(-T / 2, T / 2), R.uniform(-T / 2, T / 2); st = R.getstate()
        for dx in (-T, 0, T):
            for dy in (-T, 0, T):
                if abs(x + dx) < T / 2 + .14 and abs(y + dy) < T / 2 + .14: R.setstate(st); fn(x + dx, y + dy)
def ground(M, T, c): M.add([(-T, -T, 0), (T, -T, 0), (T, T, 0), (-T, T, 0)], [(0, 1, 2, 3)], [c] * 4)
UP = Vector((0, 0, 1))
if want('grass'):                                                # a cut lawn seen from above, 1.6 m wide
    R = random.Random(5); M = Mesh(); T = 1.6; ground(M, T, lin(74, 62, 40)); G = [lin(92, 116, 44), lin(80, 106, 38), lin(108, 128, 52), lin(122, 134, 60), lin(70, 96, 36)]; dry = [lin(168, 152, 92), lin(150, 132, 78)]
    def blade(x, y): a = R.uniform(0, 6.283); e = R.uniform(.35, 1.15); d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); c = var(R, R.choice(dry) if R.random() < .10 else R.choice(G), .22); leaf(M, R, Vector((x, y, 0)), d, UP, R.uniform(.035, .085), R.uniform(.0035, .0065), c, R.uniform(.2, .9), .3, 4, shape=lambda t: 1 - t ** 2.2 * .95)
    tiled(M, R, 46000, T, blade)
    def clover(x, y):
        c = var(R, lin(84, 118, 52), .15); h = R.uniform(.025, .045); r = R.uniform(0, 6.28)
        for k in range(3): a = r + k * 2.094; leaf(M, R, Vector((x, y, h)), Vector((math.cos(a), math.sin(a), .1)), UP, .017, .017, c, .1, .15, 3, shape=lambda t: math.sin(math.pi * min(1, t * .85 + .05)))
    tiled(M, R, 700, T, clover); M.obj(); shoot('grass', (T, T), (1024, 1024), (0, .085), .22)
if want('hedge'):                                                # a clipped hedge face, 0.9 m wide
    R = random.Random(8); M = Mesh(); T = .9; ground(M, T, lin(20, 24, 12)); G = [lin(62, 92, 34), lin(74, 106, 40), lin(54, 82, 34), lin(96, 126, 50)]
    def lf(x, y): z = R.uniform(.0, .11); a = R.uniform(0, 6.283); e = R.uniform(-.3, .9); d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); leaf(M, R, Vector((x, y, z)), d, UP, R.uniform(.022, .040), R.uniform(.012, .020), var(R, R.choice(G), .22), R.uniform(0, .5), .35, 5)
    tiled(M, R, 11000, T, lf); M.obj(); shoot('hedge', (T, T), (1024, 1024), (0, .13), .16)
# ---- leaf sprays for the trees: transparent pictures, 512 px each, drawn from the twig at the bottom upwards
def spray(name, seed, fn, size=1.0, modes='cn'): R = random.Random(seed); M = Mesh(); fn(R, M); M.obj(); shoot(name, (size, size), (512, 512), (-.2, .2), .38, modes)
TW = lin(92, 74, 54)
def pinnate(R, M, a, d, L, pairs, lw, ll, col, fork=1.0, hang=.35, spread=1.0):    # a stalk with leaflets on both sides
    d = d.normalized(); s = Vector((-d.y, d.x, 0)); p0 = a; b = R.uniform(-.25, .25)
    for i in range(1, pairs + 1):
        t = i / pairs; p = a + d * L * t + s * (b * L * t * t) + UP * R.uniform(-.004, .004) - UP * hang * L * t * t * .5; stick(M, p0, p, .0035 * (1.2 - t), .0033 * (1.2 - t), tuple(x * .9 for x in col), 4); p0 = p
        for q in (-1, 1): e = R.uniform(.55, .95) * fork; k = math.sin(math.pi * (t * .72 + .20)); v = (d * math.cos(e) + s * q * math.sin(e) + UP * R.uniform(-.25, .25)); leaf(M, R, p, v, UP + s * q * R.uniform(-.4, .4), ll * k * R.uniform(.85, 1.15), lw * R.uniform(.85, 1.15), var(R, col, .20), R.uniform(0, .5), .3, 5, shape=lambda u: math.sin(math.pi * min(1, u ** .75 * .96 + .04)) * (1 - .25 * u))
    leaf(M, R, p0, d, UP, ll * .8, lw, col)
def neem(R, M):
    G = [lin(92, 124, 44), lin(78, 110, 40), lin(108, 140, 54), lin(70, 100, 38)]; root = Vector((0, -.48, 0)); tip = Vector((.04, .30, 0)); stick(M, root, tip, .012, .004, TW)
    for i in range(17): t = (i + .5) / 17; p = root.lerp(tip, t) + UP * R.uniform(-.05, .05); a = (1 if i % 2 else -1) * R.uniform(.5, 1.35) * (1 - .55 * t) + math.pi / 2; pinnate(R, M, p, Vector((math.cos(a), math.sin(a), R.uniform(-.25, .25))), R.uniform(.30, .44) * (1 - .25 * t), 7, .034, .098, R.choice(G))
def gul(R, M, flowers=False):
    G = [lin(98, 134, 50), lin(84, 120, 44), lin(116, 148, 60)]; root = Vector((0, -.48, 0)); tip = Vector((0, .28, 0)); stick(M, root, tip, .012, .005, TW)
    for i in range(13): t = (i + .5) / 13; p = root.lerp(tip, t) + UP * R.uniform(-.05, .03); a = (1 if i % 2 else -1) * R.uniform(.6, 1.35) * (1 - .5 * t) + math.pi / 2; pinnate(R, M, p, Vector((math.cos(a), math.sin(a), R.uniform(-.2, .2))), R.uniform(.32, .46), 15, .012, .050, R.choice(G), 1.35)
    if flowers:
        for i in range(30):
            q = R.random() ** .6; a = R.uniform(0, 6.28); c = Vector((math.cos(a) * .32 * q, .06 + math.sin(a) * .32 * q, R.uniform(.05, .13))); base = R.choice([lin(214, 58, 28), lin(226, 78, 34), lin(196, 44, 24)])
            for k in range(5): e = k * 1.2566 + R.uniform(-.2, .2); leaf(M, R, c, Vector((math.cos(e), math.sin(e), R.uniform(0, .5))), UP, .062, .040, var(R, base, .16), .3, .3, 4, shape=lambda t: .25 + .95 * math.sin(math.pi * min(1, t * .8 + .1)))
def ashoka(R, M):
    G = [lin(58, 92, 34), lin(70, 108, 40), lin(50, 82, 32), lin(92, 130, 48)]; root = Vector((0, .48, 0)); tip = Vector((0, -.22, 0)); stick(M, root, tip, .010, .004, TW)
    for i in range(46): t = R.random(); p = root.lerp(tip, t) + Vector((R.uniform(-.05, .05), 0, R.uniform(-.06, .06))); a = -math.pi / 2 + R.uniform(-1.15, 1.15); leaf(M, R, p, Vector((math.cos(a), math.sin(a), R.uniform(-.4, .4))), UP + Vector((R.uniform(-.8, .8), 0, 0)), R.uniform(.20, .30), R.uniform(.040, .056), var(R, R.choice(G), .2), .25, .4, 7, shape=lambda u: math.sin(math.pi * min(1, u ** .8 * .96 + .04)) * (1 + .10 * math.sin(u * 30)))
def broad(R, M, G, n=64, ll=(.10, .17), w=.55, fl=None, nf=0, tri=0):
    root = Vector((0, -.48, 0)); tw = []
    for k in range(6): a = math.pi / 2 + (k - 2.5) * .33 + R.uniform(-.1, .1); e = root + Vector((0, .12 + .05 * k % .2, 0)) + Vector((math.cos(a), math.sin(a), R.uniform(-.2, .2))) * R.uniform(.45, .66); s = root + Vector((0, .06 * k, 0)); stick(M, s, e, .008, .003, TW); tw.append((s, e))
    for i in range(n): s, e = R.choice(tw); t = R.uniform(.25, 1.0); p = s.lerp(e, t) + UP * R.uniform(-.06, .06); d = (e - s).normalized(); a = math.atan2(d.y, d.x) + R.uniform(-1.3, 1.3); L = R.uniform(*ll); leaf(M, R, p, Vector((math.cos(a), math.sin(a), R.uniform(-.5, .5))), UP + Vector((R.uniform(-.7, .7), R.uniform(-.7, .7), 0)), L, L * w, var(R, R.choice(G), .20), R.uniform(.1, .5), .35, 6)
    for i in range(nf):
        s, e = R.choice(tw); p = s.lerp(e, R.uniform(.45, 1.05)) + Vector((R.uniform(-.06, .06), R.uniform(-.06, .06), R.uniform(.03, .12))); base = R.choice(fl); r = R.uniform(0, 6); m = 3 if tri else 5
        for k in range(m): a = r + k * 6.283 / m; leaf(M, R, p, Vector((math.cos(a), math.sin(a), R.uniform(.1, .6))), UP, R.uniform(.045, .06), .045, var(R, base, .14, .04), .3, .3, 4, shape=lambda t: .3 + .9 * math.sin(math.pi * min(1, t * .85 + .08)))
GB = [lin(76, 108, 42), lin(62, 92, 36), lin(92, 124, 50), lin(110, 138, 58)]
def cyp(R, M):
    G = [lin(52, 78, 42), lin(62, 90, 48), lin(44, 68, 38), lin(80, 104, 56)]; root = Vector((0, -.48, 0))
    for k in range(26):
        a = math.pi / 2 + R.uniform(-.62, .62); s = root + Vector((0, R.uniform(0, .3), R.uniform(-.05, .05))); L = R.uniform(.35, .75); d = Vector((math.cos(a), math.sin(a), R.uniform(-.1, .1)));
        for i in range(24): t = i / 24; p = s + d * L * t; b = a + R.uniform(-.75, .75); leaf(M, R, p, Vector((math.cos(b), math.sin(b), R.uniform(-.4, .4))), UP, R.uniform(.04, .08) * (1.1 - t * .5), .014, var(R, R.choice(G), .22), .1, .5, 3)
def palm(R, M):
    G = [lin(96, 122, 48), lin(82, 108, 42), lin(116, 138, 58)]; root = Vector((0, -.5, 0)); tip = Vector((0, .46, 0)); stick(M, root, tip, .012, .003, lin(130, 130, 70))
    for i in range(62):
        t = i / 62
        for q in (-1, 1): e = 1.15 - .75 * t; L = .40 * math.sin(math.pi * min(1, t * .78 + .20)) ** .7 * R.uniform(.88, 1.05); leaf(M, R, root.lerp(tip, t), Vector((q * math.sin(e), math.cos(e), R.uniform(-.25, .15))), UP, L, .017, var(R, R.choice(G), .18), R.uniform(.05, .3), .5, 6, shape=lambda u: 1 - u ** 3 * .9)
def blade_clump(R, M, G, n=90, tall=.9, w=.016, seed=False):
    for i in range(n): x = R.gauss(0, .13); a = math.pi / 2 + x * -2.0 + R.uniform(-.30, .30); L = tall * R.uniform(.45, 1.0); leaf(M, R, Vector((x, -.5, R.uniform(-.1, .1))), Vector((math.cos(a), math.sin(a), 0)), UP, L, w * R.uniform(.7, 1.3), var(R, R.choice(G), .22), 0, .4, 8, shape=lambda t: 1 - t ** 2 * .96)
    if seed: pass
GR = [lin(98, 122, 48), lin(84, 110, 42), lin(118, 136, 58), lin(150, 146, 84)]
def flower(R, M, cols):
    blade_clump(R, M, [lin(86, 116, 46), lin(74, 102, 40)], 26, .55, .03)
    for i in range(15): x = R.gauss(0, .2); y = R.uniform(-.10, .34); stick(M, Vector((x * .35, -.5, 0)), Vector((x, y, .02)), .005, .004, lin(88, 116, 48), 4); m = 12; r = R.uniform(0, 6); base = R.choice(cols); [leaf(M, R, Vector((x, y, .05)), Vector((math.cos(r + k * 6.283 / m), math.sin(r + k * 6.283 / m), .25)), UP, .075, .034, var(R, base, .12, .03), .2, .3, 4, shape=lambda t: .35 + .8 * math.sin(math.pi * min(1, t * .8 + .1))) for k in range(m)]; [leaf(M, R, Vector((x, y, .065)), Vector((math.cos(k), math.sin(k), .6)), UP, .022, .016, lin(206, 158, 40)) for k in range(10)]
J = dict(neem=(1, neem), gul=(2, gul), gulf=(3, lambda R, M: gul(R, M, True)), ashoka=(4, ashoka), broad=(5, lambda R, M: broad(R, M, GB)), cyp=(6, cyp), palm=(7, palm), clump=(8, lambda R, M: blade_clump(R, M, GR)), bou=(9, lambda R, M: broad(R, M, GB, 34, (.07, .11), .6, [lin(196, 30, 104), lin(214, 52, 124), lin(176, 24, 96)], 62, 1)), pink=(10, lambda R, M: broad(R, M, GB, 26, (.06, .10), .5, [lin(232, 176, 190), lin(240, 200, 210), lin(222, 150, 172)], 66)), fmix=(11, lambda R, M: flower(R, M, [lin(236, 232, 224)])), shrub=(12, lambda R, M: broad(R, M, GB, 110, (.055, .095), .5)))
for k, (sd, f) in J.items():
    if want(k): spray(k, sd, f)
print('DONE')
