"""Step 1 of the people on campus: takes the CC0 human base meshes from Blender Studio, finds the joints, and drapes clothes over them with a cloth simulation.
blender -b human_base_meshes_bundle.blend -P folk_body.py -- OUT_FOLDER [names]
Every garment is saved as a dense .npz; folk_pack.py makes the light game version."""
import bpy, bmesh, sys, os, math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
OUT = sys.argv[sys.argv.index('--') + 1]; ONLY = sys.argv[sys.argv.index('--') + 2:]; os.makedirs(OUT, exist_ok=True)
rs = np.random.RandomState(4)
BONES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR']
PAR = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 0, 16, 17]

def arr(me):
    v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); return v.reshape(-1, 3)
def body(sex):
    src = bpy.data.objects['GEO-body_%s_realistic' % sex]; me = src.data; co = arr(me); fs = np.empty(len(me.polygons), int); me.attributes['.sculpt_face_set'].data.foreach_get('value', fs)
    F = [tuple(p.vertices) for p in me.polygons]; bm = [set() for _ in range(104)]
    for f, s in zip(F, fs): bm[s].update(f)
    ring = lambda a, b: co[sorted(bm[a] & bm[b])].mean(0)
    J = {'wrist': ring(9, 12), 'elbow': ring(12, 21), 'knee': ring(15, 24), 'ankle': ring(15, 14)}
    eye = []
    for s in 'LR':
        e = bpy.data.objects['GEO-body_%s_realistic.eye.%s' % (sex, s)]; ec = arr(e.data) * np.array(e.scale); ec = ec + np.array(e.location) - np.array(src.location); eye.append((ec.mean(0) * 0 + (ec.max(0) + ec.min(0)) / 2, (ec[:, 0].max() - ec[:, 0].min()) / 2))
    H = co[:, 2].max(); sh = co[sorted(bm[21] & bm[1])]; top = sh[sh[:, 2] > np.percentile(sh[:, 2], 60)].mean(0); arm = np.array([sh[:, 0].mean() - .012, sh[:, 1].mean() + .0, sh[:, 2].mean() + .012])
    k = H / 1.684; hip = np.array([.088 * k, .012, .895 * k if sex == 'male' else .875 * k]); toe = co[sorted(bm[25])]; toe = np.array([toe[:, 0].mean(), toe[:, 1].min() + .03, .02]); mir = lambda p: np.array([-p[0], p[1], p[2]])
    P = np.array([[0, .01, .955 * k], [0, .005, 1.06 * k], [0, .012, 1.20 * k], [0, .018, 1.435 * k], [0, -.012, 1.52 * k], [.025, .0, 1.395 * k], arm, J['elbow'], J['wrist'], mir([.025, .0, 1.395 * k]), mir(arm), mir(J['elbow']), mir(J['wrist']), hip, J['knee'], J['ankle'], mir(hip), mir(J['knee']), mir(J['ankle'])], float)
    tail = {4: [0, -.02, H], 8: J['wrist'] + (J['wrist'] - J['elbow']) * .42, 12: mir(J['wrist'] + (J['wrist'] - J['elbow']) * .42), 15: toe, 18: mir(toe)}
    return dict(sex=sex, co=co, F=F, fs=fs, J=P, tail=tail, eye=eye, H=H, k=k)
def mk(name, co, F):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, c)) for c in co], [], F); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def weights(B):
    o = mk('w_' + B['sex'], B['co'], B['F']); ar = bpy.data.armatures.new('a'); a = bpy.data.objects.new('a', ar); bpy.context.scene.collection.objects.link(a); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = a; a.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); E = []
    ch = {0: 1, 1: 2, 2: 3, 3: 4, 5: 6, 6: 7, 7: 8, 9: 10, 10: 11, 11: 12, 13: 14, 14: 15, 16: 17, 17: 18}
    for i, n in enumerate(BONES):
        e = ar.edit_bones.new(n); e.head = Vector(B['J'][i]); e.tail = Vector(B['tail'][i] if i in B['tail'] else B['J'][ch[i]]); E.append(e)
        if PAR[i] >= 0: e.parent = E[PAR[i]]
    bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); a.select_set(True); bpy.context.view_layer.objects.active = a; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    W = np.zeros((len(B['co']), len(BONES))); gi = {g.index: BONES.index(g.name) for g in o.vertex_groups}
    for v in o.data.vertices:
        for g in v.groups: W[v.index, gi[g.group]] = g.weight
    W /= np.maximum(W.sum(1, keepdims=True), 1e-6); print('weights', B['sex'], 'none:', int((W.sum(1) < .5).sum())); bpy.data.objects.remove(a); bpy.data.objects.remove(o); return W
def normals(co, F):
    n = np.zeros_like(co)
    for q in (3, 4):
        f = np.array([x for x in F if len(x) == q]); 
        if not len(f): continue
        a, b, c = co[f[:, 0]], co[f[:, 1]], co[f[:, 2]]; m = np.cross(b - a, c - a) if q == 3 else np.cross(c - a, co[f[:, 3]] - b)
        for i in range(q): np.add.at(n, f[:, i], m)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
def nbr(n, F):
    E = set()
    for f in F:
        for a, b in zip(f, f[1:] + f[:1]): E.add((min(a, b), max(a, b)))
    return np.array(sorted(E))
def smooth(co, E, it, k=.5, hold=None):
    d = np.bincount(E.ravel(), minlength=len(co)).astype(float)[:, None]
    for _ in range(it):
        s = np.zeros_like(co); np.add.at(s, E[:, 0], co[E[:, 1]]); np.add.at(s, E[:, 1], co[E[:, 0]]); q = co + (s / np.maximum(d, 1) - co) * k
        if hold is not None: q = q * (1 - hold[:, None]) + co * hold[:, None]
        co = q
    return co
def fbm(p, f, seed=0):
    from mathutils import noise; return np.array([noise.fractal(Vector((x[0] * f + seed * 7.3, x[1] * f, x[2] * f)), .8, 2.0, 3) for x in p])

def cutout(B, keep, planes, sub):
    """faces of the body where keep(centre) holds, cut clean along planes [(point, normal, where(co)->bool)], then made finer"""
    bm = bmesh.new(); V = [bm.verts.new(c) for c in B['co']]; ok = set(range(1, 13)) | set(range(15, 25)); 
    for f, s in zip(B['F'], B['fs']):
        c = B['co'][list(f)].mean(0)
        if s in keep['fs'] and keep['at'](c): bm.faces.new([V[i] for i in f])
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    for p, n, w in planes:
        g = [f for f in bm.faces if w(np.array(f.calc_center_median()))]; es = {e for f in g for e in f.edges}; vs = {v for f in g for v in f.verts}
        bmesh.ops.bisect_plane(bm, geom=list(vs) + list(es) + g, plane_co=Vector(p), plane_no=Vector(n), clear_outer=False, clear_inner=False, dist=1e-5); n_ = np.array(n) / np.linalg.norm(n)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if w(np.array(f.calc_center_median())) and np.dot(np.array(f.calc_center_median()) - np.array(p), n_) > 1e-4], context='FACES')
    # only the largest piece
    seen, best = set(), []
    for v in bm.verts:
        if v in seen or not v.link_faces: continue
        st, isl = [v], []; seen.add(v)
        while st:
            q = st.pop(); isl.append(q)
            for e in q.link_edges:
                w = e.other_vert(q)
                if w not in seen: seen.add(w); st.append(w)
        if len(isl) > len(best): best = isl
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in set(best)], context='VERTS')
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0012); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('g', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('s', 'SUBSURF'); m.levels = sub; m.subdivision_type = 'CATMULL_CLARK'; m.boundary_smooth = 'PRESERVE_CORNERS'; dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg).to_mesh(); co = arr(ev); F = [tuple(p.vertices) for p in ev.polygons]; bpy.data.objects.remove(o); return co, F
def loops(F):
    c = {}
    for f in F:
        for a, b in zip(f, f[1:] + f[:1]): k = (min(a, b), max(a, b)); c[k] = c.get(k, 0) + 1
    nx = {}
    for f in F:
        for a, b in zip(f, f[1:] + f[:1]):
            if c[(min(a, b), max(a, b))] == 1: nx[a] = b
    L = []
    while nx:
        a = next(iter(nx)); l = [a]; b = nx.pop(a)
        while b in nx and b != l[0]: l.append(b); b = nx.pop(b)
        L.append(l)
    return L
def drape(co, F, B, pin, frames=36, tens=18, bend=.6, grow=.06, mass=.25, solid=None, gap=.004, press=0):
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames + 1; c = mk('col', B['co'], B['F']); s = c.modifiers.new('s', 'SUBSURF'); s.levels = 1; c.modifiers.new('c', 'COLLISION'); c.collision.thickness_outer = gap; c.collision.cloth_friction = 12; X = [c]
    for q in (solid or []): k = mk('col2', *q); k.modifiers.new('c', 'COLLISION'); k.collision.thickness_outer = gap; X.append(k)
    o = mk('cloth', co, F); g = o.vertex_groups.new(name='pin')
    for i in np.nonzero(pin > .001)[0]: g.add([int(i)], float(pin[i]), 'REPLACE')
    m = o.modifiers.new('cl', 'CLOTH'); t = m.settings; t.quality = 7; t.mass = mass; t.tension_stiffness = t.compression_stiffness = tens; t.shear_stiffness = tens * .5; t.bending_stiffness = bend; t.air_damping = 4; t.vertex_group_mass = 'pin'; t.pin_stiffness = 1; t.shrink_min = -grow; m.collision_settings.collision_quality = 3; m.collision_settings.distance_min = gap; m.collision_settings.use_self_collision = False; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames + 1
    for f in range(1, frames + 2): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); r = arr(o.evaluated_get(dg).to_mesh()); bpy.data.objects.remove(o)
    for x in X: bpy.data.objects.remove(x)
    return r
def push(co, B, d, far=.03):
    """nothing may sink into the body"""
    bv = B.setdefault('bvh', BVHTree.FromPolygons([tuple(c) for c in B['co']], B['F']))
    for i, c in enumerate(co):
        p, n, _, dist = bv.find_nearest(Vector(c))
        if p is None: continue
        s = (Vector(c) - p).dot(n)
        if s < d: co[i] = np.array(p + n * d) if dist < far else co[i]
    return co
def dressed(B):
    """the body with its trousers on, as one closed shape for the tops to fall on"""
    if 'dr' in B: return B['dr']
    co = B['co'].copy(); N = normals(co, B['F']); E = nbr(len(co), B['F']); d = np.zeros(len(co)); low = (co[:, 2] < 1.04 * B['k']) & (np.abs(co[:, 0]) < .235) & (co[:, 2] > .12)
    for g in (('m_jeans', 'm_loose') if B['sex'] == 'male' else ('f_jeans', 'f_wide')):
        z = np.load(OUT + '/' + g + '.npz'); bv = BVHTree.FromPolygons([tuple(c) for c in z['co']], [tuple(map(int, t)) for t in z['tri']])
        for i in np.nonzero(low)[0]:
            h = bv.ray_cast(Vector(co[i]), Vector(N[i]), .07)
            if h[0] is not None: d[i] = max(d[i], h[3] + .002)
    d = np.maximum(d, smooth(d[:, None], E, 6)[:, 0]); d = smooth(d[:, None], E, 5)[:, 0]; B['dr'] = dict(co=co + N * d[:, None], F=B['F'], k=B['k']); return B['dr']
def save(name, B, co, F, **k):
    T = [t for f in F for t in ([f] if len(f) == 3 else [(f[0], f[1], f[2]), (f[0], f[2], f[3])])]; np.savez_compressed(OUT + '/' + name + '.npz', co=co, tri=np.array(T, np.int32), nor=normals(co, F), **k); print('saved', name, len(co), len(T))
def on(n): return not ONLY or any(n.startswith(x) for x in ONLY)

UP = {1, 2, 3, 19, 20, 21, 18, 11, 12, 17}; LO = {18, 19, 23, 24, 15, 16, 14, 13}
def arm_t(B, c, s):
    a, e, w = B['J'][6 if s > 0 else 10], B['J'][7 if s > 0 else 11], B['J'][8 if s > 0 else 12]; u = (e - a) / np.linalg.norm(e - a); v = (w - e) / np.linalg.norm(w - e); return a, e, w, u, v
def top(B, name, hem, sleeve, ease, neck=(1.392, 1.452), grow=.06, bend=.6, tens=18, sub=2, frames=38, skirt=None, cuff=None, relax=10, rib=0, arm=1):
    k = B['k']; pl = []
    for s in (1, -1):
        a, e, w, u, v = arm_t(B, None, s); p, n = (a + (e - a) * sleeve, u) if sleeve <= 1 else (e + (w - e) * (sleeve - 1), v); pl.append((p, n, (lambda s, a: lambda c: c[0] * s > abs(a[0]) + .015)(s, a)))
    f, b = neck; yf, yb = -.075, .07; n = np.array([0, -(b - f) * k, yb - yf]); pl.append(((0, yf, f * k), n, lambda c: abs(c[0]) < .125 * k and c[2] > 1.3 * k)); pl.append(((0, 0, hem * k), (0, 0, -1), lambda c: abs(c[0]) < .24 and c[2] < 1.05 * k and abs(c[0]) < .22))
    co, F = cutout(B, dict(fs=UP, at=lambda c: c[2] > (hem - .06) * k or abs(c[0]) > .2), pl, sub); N = normals(co, F); E = nbr(len(co), F); L = loops(F); hemL = max((l for l in L), key=lambda l: -co[l][:, 2].mean() if abs(co[l][:, 0].mean()) < .05 else -9)
    x = np.abs(co[:, 0]); down = np.clip((1.36 * k - co[:, 2]) / .25, 0, 1); inner = np.clip((x - .13) / .05, 0, 1); ar = np.clip((x - .17) / .06, 0, 1); d = ease * (.30 + .70 * np.maximum(down, inner)) * (1 - ar + ar * arm); co = co + N * d[:, None]; hold = np.zeros(len(co)); 
    for l in L: hold[l] = .7
    co = smooth(co, E, relax, .5, hold)
    if skirt:
        zb, wx, wy, nr = skirt; ring = co[hemL].copy(); c0 = ring.mean(0); an = np.arctan2(ring[:, 1] - c0[1], ring[:, 0] - c0[0]); base = len(co); add = []
        for i in range(1, nr + 1):
            t = i / nr; e = np.stack([c0[0] + np.cos(an) * wx, c0[1] + np.sin(an) * wy + .005, np.full(len(an), zb * k)], 1); r = ring * (1 - t) + e * t; q = min(1, t * 1.6); r[:, :2] = ring[:, :2] * (1 - q) + (ring[:, :2] * (1 - t) + e[:, :2] * t) * q; r += np.stack([np.cos(an), np.sin(an), 0 * an], 1) * (.010 * t * np.sin(an * 9 + 1) + .006 * t * np.sin(an * 14))[:, None]; add.append(r)
        n = len(hemL); prev = list(hemL); co = np.concatenate([co] + add)
        for i in range(nr):
            cur = [base + i * n + j for j in range(n)]
            for j in range(n): a, b = prev[j], prev[(j + 1) % n]; F.append((b, a, cur[j], cur[(j + 1) % n]))
            prev = cur
        E = nbr(len(co), F); L = loops(F)
    co += normals(co, F) * (fbm(co, 9, 2) * .004)[:, None]; pin = np.zeros(len(co)); nl = max(L, key=lambda l: co[l][:, 2].mean()); z = co[:, 2]; r = np.hypot(co[:, 0] / .115, (co[:, 1] - .0) / .1); pin = np.where((z > 1.37 * k) & (np.abs(co[:, 0]) < .12), np.clip((z - 1.385 * k) / .03, 0, .9), 0); pin[nl] = 1
    if rib:
        hl = min(L, key=lambda l: co[l][:, 2].mean()); zz = co[hl][:, 2].mean(); pin = np.maximum(pin, np.clip((zz + .045 - co[:, 2]) / .03, 0, 1) * (np.abs(co[:, 0]) < .25) * .85)
        for s in (1, -1):
            a, e, w, u, v = arm_t(B, None, s); t = (co - w) @ v; pin = np.maximum(pin, np.clip((t + .06) / .03, 0, 1) * (co[:, 0] * s > .3) * .85)
    D = dressed(B); co = push(co, D, .008, .09); r = drape(co, F, D, pin, frames=frames, tens=tens, bend=bend, grow=grow); r = push(r, D, .004); r = smooth(r, E, 2, .4, None if not len(L) else np.isin(np.arange(len(r)), np.concatenate(L)).astype(float) * .8); save(name, B, r, F, **{'loops_%d' % i: np.array(l) for i, l in enumerate(L)}); return r, F
def pants(B, name, ease, hemr, grow=.07, bend=2.2, tens=30, sub=2, frames=34, zt=.985, zh=.075, knee=None, relax=12, stack=1):
    k = B['k']; pl = [((0, 0, zt * k), (0, 0, 1), lambda c: c[2] > .85 * k)]
    for s in (1, -1): kn, an = B['J'][14 if s > 0 else 17], B['J'][15 if s > 0 else 18]; pl.append(((an[0], an[1], zh), (an - kn), (lambda s: lambda c: c[0] * s > 0 and c[2] < .3)(s)))
    co, F = cutout(B, dict(fs=LO, at=lambda c: c[2] < zt * k + .05 and (c[2] > zh - .035)), pl, sub); N = normals(co, F); E = nbr(len(co), F); L = loops(F); z = co[:, 2]; co = co + N * (ease * np.clip((zt * k - z) / .12, .25, 1))[:, None]
    for s in (1, -1):
        h, kn, an = [B['J'][i] for i in ((13, 14, 15) if s > 0 else (16, 17, 18))]; m = (co[:, 0] * s > 0) & (co[:, 2] < h[2] - .02); q = co[m]; t = np.clip((kn[2] - q[:, 2]) / (kn[2] - an[2]), 0, 1); up = np.clip((h[2] - q[:, 2]) / (h[2] - kn[2]), 0, 1); ax = np.where(q[:, 2:3] < kn[2], kn + (an - kn) * t[:, None], h + (kn - h) * up[:, None]); ax[:, 2] = q[:, 2]; ax[:, 1] += np.where(q[:, 2] < kn[2], .012 * t - .01, -.004 * up); v = q - ax; r = np.hypot(v[:, 0], v[:, 1]); R = (knee or hemr) * (1 - t) + hemr * t; R = np.where(q[:, 2] < kn[2], R, (knee or hemr) + .015 * (1 - up)); tgt = np.maximum(r, R * np.clip(up * 1.6 - .5, 0, 1)); co[m] = ax + v * (tgt / np.maximum(r, 1e-4))[:, None]
    hold = np.zeros(len(co)); 
    for l in L: hold[l] = .6
    co = smooth(co, E, relax, .5, hold); co += normals(co, F) * (fbm(co, 11, 5) * .003)[:, None]; pin = np.clip((co[:, 2] - (zt - .035) * k) / .02, 0, 1)
    for s in (1, -1):
        an = B['J'][15 if s > 0 else 18]; pin = np.maximum(pin, np.clip((zh + .012 - co[:, 2]) / .012, 0, 1) * .55 * stack)
    r = drape(co, F, B, pin, frames=frames, tens=tens, bend=bend, grow=grow); r = push(r, B, .005); r = smooth(r, E, 2, .4); save(name, B, r, F, **{'loops_%d' % i: np.array(l) for i, l in enumerate(L)}); return r, F
for sex in ('male', 'female'):
    B = body(sex); S = sex[0]; F3 = B['F']; 
    if on(S + '_body'): save(S + '_body', B, B['co'], B['F'], W=weights(B), J=B['J'], fs=np.repeat(B['fs'], [1 if len(f) == 3 else 2 for f in B['F']]), eye=np.array([[*e, r] for e, r in B['eye']]), H=B['H'], k=B['k'])
    if S == 'm':
        if on('m_jeans'): pants(B, 'm_jeans', .011, .074, knee=.084)
        if on('m_loose'): pants(B, 'm_loose', .016, .094, knee=.098, grow=.09, bend=1.4)
        if on('m_tee'): top(B, 'm_tee', .845, .74, .030, grow=.07)
        if on('m_shirt'): top(B, 'm_shirt', .835, 1.16, .026, arm=.6, neck=(1.372, 1.462), grow=.07, bend=1.0)
        if on('m_hoodie'): top(B, 'm_hoodie', .865, 1.97, .040, arm=.52, neck=(1.385, 1.450), grow=.06, bend=2.4, rib=1, relax=16)
        if on('m_kurta'): top(B, 'm_kurta', .88, 1.9, .024, arm=.62, neck=(1.390, 1.462), grow=.05, skirt=(.50, .245, .19, 14))
    else:
        if on('f_jeans'): pants(B, 'f_jeans', .008, .062, knee=.070, grow=.05)
        if on('f_wide'): pants(B, 'f_wide', .012, .115, knee=.100, grow=.05, bend=1.2, stack=0)
        if on('f_tee'): top(B, 'f_tee', .885, .60, .022, neck=(1.372, 1.435), grow=.06)
        if on('f_hoodie'): top(B, 'f_hoodie', .845, 1.97, .036, arm=.5, neck=(1.375, 1.435), grow=.055, bend=2.4, rib=1, relax=16)
        if on('f_kurti'): top(B, 'f_kurti', .90, 1.45, .016, arm=.55, neck=(1.352, 1.440), grow=.045, skirt=(.52, .245, .19, 14))
        if on('f_shirt'): top(B, 'f_shirt', .84, 1.60, .022, arm=.5, neck=(1.350, 1.445), grow=.07, bend=1.0)
