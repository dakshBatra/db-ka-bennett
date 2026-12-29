// A way in: every entrance and shop counter gets a paved path to the nearest hard ground, a landing and an edge; whatever grew or stood in front of the door goes.
import { shade } from '../engine/builder.js'; import { BUILDINGS, solids, regrid, onRoad, onPlaza, inR, blocked } from './layout.js'; import { SEATS, BARE } from './registry.js'; import { HN, MORE } from './facade.js'; import { patchRect } from './ground.js';
const N = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] }, MAX = 11;
// where the doors are right now (small plan while the world is drawn, big plan afterwards): x, z on the wall, n = out of the wall, w = how wide, D = how far to hard ground
export function fronts(shift) {
  return [...HN.map(a => [a[0], a[1], a[2], 3.2]), ...MORE.map(a => [a[0], a[1], a[2], a[3] === 3.7 ? 6.3 : a[3] * 2 - 2.6, a[3] === 3.7])].map(([id, f, at, w, shop]) => {
    const b = BUILDINGS.find(q => q.id === id), n = N[f], q = shift ? shift(b) : [0, 0], x = f === 'E' ? b.x1 : f === 'W' ? b.x0 : at + q[0], z = f === 'S' ? b.z1 : f === 'N' ? b.z0 : at + q[1]; let D = .4; while (D < MAX && !(onRoad(x + n[0] * D, z + n[1] * D) || onPlaza(x + n[0] * D, z + n[1] * D))) D += .1;
    return { id, x, z, n, w, D, shop, open: D >= MAX, brick: b.style === 'hostel' };
  });
}
const local = (f, x, z) => [(x - f.x) * f.n[1] - (z - f.z) * f.n[0], (x - f.x) * f.n[0] + (z - f.z) * f.n[1]];             // sideways, outwards
let small = null;
export const dropped = (x, z) => { small ||= fronts(); return small.some(f => { const [u, d] = local(f, x, z); return !f.open && Math.abs(u) < f.w / 2 && d > .2 && d < f.D + .5; }); };   // the kerb is let into the ground here
const HERE = f => { const o = {}; for (const b of f) o[b.id] = [b.x0, b.z0]; return o; }; let before = null; export const remember = () => { before = HERE(BUILDINGS); };
export function doorsteps(B, S) {
  const F = fronts(b => [b.x0 - before[b.id][0], b.z0 - before[b.id][1]]), gone = [], KEEP = { lamp: 1, pole: 1, bollard: 1, planter: 1 }, TREE = { neem: 1, neem2: 1, peepal: 1, gulmohar: 1, blossom: 1, ashoka: 1, cypress: 1, palm: 1 };
  const hit = (k, x, z) => F.some(f => { const [u, d] = local(f, x, z), a = Math.abs(u), D = Math.max(5, f.open ? 5 : f.D), D1 = f.open ? 5 : f.D, seat = k === 'bench' || k === 'benchBlue' || k === 'ringSeat', big = k === 'bush' || k === 'bougain' || k === 'hedge'; return d > -.2 && (TREE[k] ? a < f.w / 2 + .9 && d < D + 2 : seat ? a < f.w / 2 + 1 && d < D + 2.2 : a < f.w / 2 + (big ? 1.15 : .3) && d < D1 + (big ? .8 : 0)); });
  for (const [k, l] of S.L) if (!KEEP[k]) for (let i = l.length - 1; i >= 0; i--) if (hit(k, l[i][0], l[i][2])) { gone.push([l[i][0], l[i][2], k]); l.splice(i, 1); }
  const at = (o, m) => { const x = o.x ?? (o.x0 + o.x1) / 2, z = o.z ?? (o.z0 + o.z1) / 2; return gone.some(g => Math.abs(g[0] - x) < m && Math.abs(g[1] - z) < m); };
  for (let i = solids.length - 1; i >= 0; i--) { const s = solids[i]; if (!s.b && !s.w && (s.r || s.x1 - s.x0 < 3) && at(s, .06)) solids.splice(i, 1); } for (let i = SEATS.length - 1; i >= 0; i--) if (gone.some(g => (g[2] === 'bench' || g[2] === 'benchBlue') && Math.hypot(g[0] - SEATS[i].x, g[1] - SEATS[i].z) < 1.1)) SEATS.splice(i, 1); S.trees = S.trees.filter(t => !at(t, .06)); regrid();
  for (const f of F) { const h = f.w / 2, D = f.open ? 4.2 : f.D + .12, [a, c] = f.n, q = (u, d) => [f.x + a * d + c * u, f.z + c * d - a * u], [x0, z0] = q(-h, .02), [x1, z1] = q(h, D), r = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) }; if (D > .8) { B.on('flat', () => { patchRect(B, f.brick ? 'g_brick' : 'g_slab', r.x0, r.x1, r.z0, r.z1, .032, f.brick ? '#a18e7b' : '#a5a196'); }); BARE.push(r);
      B.on('mid', () => B.at(f.x, 0, f.z, Math.atan2(a, c), 1, () => { for (const s of [-1, 1]) B.box(s * (h + .05), 0, D / 2, .11, .085, D, '#aaa69c', { hard: 1, mat: 'concrete' }); if (f.open) B.box(0, 0, D + .05, f.w + .2, .085, .11, '#aaa69c', { hard: 1, mat: 'concrete' }); })); }
    if (!f.shop) B.on('mid', () => B.at(f.x, 0, f.z, Math.atan2(a, c), 1, () => B.box(0, 0, 1.42, f.w + .5, .05, 2.8, '#b5b0a5', { hard: 1, mat: 'slab' })));
    if (!f.shop && (f.x * 7 + f.z * 3 | 0) % 3) for (const s of [-1, 1]) { const p = q(s * (h + .62), .75); if (!blocked(p[0], p[1], .3)) S.add('pot', p[0], p[1], { s: 1.15, ry: s + f.x }); } }
  return { gone, F };
}
