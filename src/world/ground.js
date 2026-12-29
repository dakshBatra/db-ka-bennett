// Lawns, roads, plazas, kerbs, and the soft shade under buildings and trees.
import * as THREE from 'three';
import { U, Q } from '../engine/clay.js';
import { SP, hold, whole } from './spread.js';
import { dropped } from './doorstep.js';
import { rng, rgb, mixc, shade } from '../engine/builder.js';
import { PLACES, WALL, OUT, AREA, BUILDINGS, ROADS, PLAZAS, LAWNS, CIRCLE, inR, onRoad, onPlaza, inBuilding } from './layout.js';

export function patchRect(B, t, x0, x1, z0, z1, y, col, o = {}) {
  const g = SP.on && y > .001 && t !== 'g_grass' && !B.anc && !whole(x0, x1, z0, z1) ? 2.2 : 7, nx = Math.max(1, Math.ceil((x1 - x0) / g)), nz = Math.max(1, Math.ceil((z1 - z0) / g)), s = 1; const c = typeof col === 'function' ? col : null;
  for (let a = 0; a < nx; a += 6) for (let b = 0; b < nz; b += 6) {                     // pieces, so that each goes to its own cell
    const P = [], N = [], I = [], UV = [], w = Math.min(6, nx - a), h = Math.min(6, nz - b);
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const x = x0 + (x1 - x0) * (a + i) / nx, z = z0 + (z1 - z0) * (b + j) / nz; P.push(x, y, z); N.push(0, 1, 0); UV.push(x / s, -z / s); if (i < w && j < h) { const k = j * (w + 1) + i; I.push(k, k + w + 1, k + 1, k + 1, k + w + 1, k + w + 2); } }
    B.emit(P, N, I, c ? '#ffffff' : (col || '#ffffff'), o, null, P[0] + 1, y, P[2] + 1, UV, t);
  }
}
export function patchDisc(B, t, cx, cz, rx, rz, y, col, r0 = 0, n = 48, o = {}) {
  const s = 1, P = [], N = [], I = [], UV = [], m = Math.max(1, Math.ceil(Math.max(rx, rz) * (1 - r0) / 7)); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = 2 * Math.PI * i / n, q = r0 + (1 - r0) * j / m, wob = o.wob ? 1 + o.wob * (Math.sin(a * 3 + 1) + .6 * Math.sin(a * 5 + 2)) : 1, x = cx + Math.cos(a) * rx * q * wob, z = cz + Math.sin(a) * rz * q * wob; P.push(x, y, z); N.push(0, 1, 0); UV.push(x / s, -z / s); if (j < m && i < n) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } } hold(cx, cz, () => B.emit(P, N, I, col, o, null, cx, y, cz, UV, t));
}
export function kerb(B, pts, cols = ['#fff6e8', '#3c3a46'], o = {}) { // a low painted kerb along points; pieces meet at the corners without gaps
  const w = o.w || .34, h = o.h || .2, step = o.step || 1.5, m = pts.length - 1, loop = Math.hypot(pts[0][0] - pts[m][0], pts[0][1] - pts[m][1]) < .01, dir = (k) => { const a = pts[k], b = pts[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; }; let c0 = 0;
  const side = (k) => { const a = k > 0 ? dir(k - 1) : loop ? dir(m - 1) : dir(0), b = k < m ? dir(k) : loop ? dir(0) : dir(m - 1); let x = -(a[1] + b[1]), z = a[0] + b[0]; const L = Math.hypot(x, z) || 1; x /= L; z /= L; const q = 1 / Math.max(.4, x * -b[1] + z * b[0]); return [x * q, z * q]; };
  for (let k = 0; k < m; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / step)), dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx, s0 = side(k), s1 = side(k + 1);
    for (let i = 0; i < n; i++) { const p0 = L * i / n, p1 = L * (i + 1) / n, mx = ax + dx * (p0 + p1) / 2, mz = az + dz * (p0 + p1) / 2; if (o.skip && o.skip(mx, mz)) continue; const e = .004, P = [], N = [], I = []; const V = (t, s, y, u, v) => { const S = t <= e && i === 0 ? s0 : t >= L - e && i === n - 1 ? s1 : [nx, nz]; P.push(ax + dx * t + S[0] * s, y, az + dz * t + S[1] * s); N.push(nx * u, v, nz * u); }; const q = w / 2, a = p0 + (i ? e : 0), b = p1 - (i < n - 1 ? e : 0); V(a, -q, 0, -1, .1); V(b, -q, 0, -1, .1); V(a, -q * .82, h, -.25, .97); V(b, -q * .82, h, -.25, .97); V(a, q * .82, h, .25, .97); V(b, q * .82, h, .25, .97); V(a, q, 0, 1, .1); V(b, q, 0, 1, .1); for (let c = 0; c < 6; c += 2) I.push(c, c + 2, c + 1, c + 1, c + 2, c + 3); I.push(0, 6, 2, 2, 6, 4, 1, 3, 7, 3, 5, 7); B.emit(P, N, I, cols[c0++ % cols.length], ST, null, mx, 0, mz); }
  }
}
const ST = { st: 1 }, LAWN = '#75853f', ROUGH = '#7d8148', TAR = '#706d68', PAINTW = '#d9d6cc', KERBW = '#cfcbc2', KERBB = '#35353a', CONC = '#aaa69c';
export function buildGround(B) {
  const R = rng(9), b = WALL;
  B.on('flat', () => {
    for (let x = -330; x < 340; x += 42) for (let z = -400; z < 600; z += 42) patchRect(B, 'g_grass', x, x + 42, z, z + 42, 0, ROUGH);
    for (const [x0, x1, z0, z1] of LAWNS) patchRect(B, 'g_grass', x0, x1, z0, z1, .02, LAWN);
    for (const r of ROADS) r.col ? patchRect(B, 'g_yard', r.x0, r.x1, r.z0, r.z1, .035, '#a59d8c') : patchRect(B, 'g_road', r.x0, r.x1, r.z0, r.z1, .035 + (r.x1 - r.x0 > r.z1 - r.z0 ? .006 : 0), TAR);
    for (const [x0, x1, z0, z1] of OUT) patchRect(B, 'g_road', x0, x1, z0, z1, .036, TAR);                                                       // the public roads outside the gates
    const yc = { slab: '#a5a196', brick: '#a18e7b', tile: '#b0a28e', yard: '#a8a194' }, band = { slab: '#7c7a74', brick: '#7a5548', tile: '#8c7763', yard: '#8f897d' };
    for (const p of PLAZAS) { patchRect(B, 'g_' + p.t, p.x0, p.x1, p.z0, p.z1, p.y + .015, yc[p.t]);
      if (p.t === 'yard') continue; const w = p.x1 - p.x0, d = p.z1 - p.z0, L = w > d, n = Math.floor((L ? w : d) / 7.2), y = p.y + .019; // darker bands across, as on the real paths
      for (let i = 1; i < n; i++) { const q = (L ? p.x0 : p.z0) + (L ? w : d) * i / n; L ? patchRect(B, 'g_brick', q - .3, q + .3, p.z0, p.z1, y, band[p.t]) : patchRect(B, 'g_brick', p.x0, p.x1, q - .3, q + .3, y, band[p.t]); }
      for (const e of [.55, (L ? d : w) - .55]) L ? patchRect(B, 'g_brick', p.x0, p.x1, p.z0 + e - .2, p.z0 + e + .2, y + .001, band[p.t]) : patchRect(B, 'g_brick', p.x0 + e - .2, p.x0 + e + .2, p.z0, p.z1, y + .001, band[p.t]); }
    patchDisc(B, 'g_road', CIRCLE.x, CIRCLE.z, CIRCLE.R, CIRCLE.R, .052, TAR, 0, 56);
    // worn white dashes on the roads
    const mark = (x0, x1, z0, z1, y) => patchRect(B, 'g_court', x0, x1, z0, z1, y, PAINTW, { mat: 'asphalt' });
    for (const r of ROADS) { if (r.col || r.n === 'pad') continue; const h = r.x1 - r.x0 > r.z1 - r.z0; const a0 = h ? r.x0 : r.z0, a1 = h ? r.x1 : r.z1, m = h ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2; for (let a = a0 + 3; a < a1 - 3; a += 6) { const x = h ? a : m, z = h ? m : a; if (Math.hypot(x - CIRCLE.x, z - CIRCLE.z) < CIRCLE.R + 2 || ROADS.some(q => q !== r && inR(q, x, z, 1.5)) || onPlaza(x, z, 1)) continue; h ? mark(a - 1.1, a + 1.1, m - .06, m + .06, .058) : mark(m - .06, m + .06, a - 1.1, a + 1.1, .058); } }
    const zeb = (x, z, w, vert) => { for (let i = -3; i <= 3; i++) vert ? mark(x - w / 2, x + w / 2, z + i * 1.0 - .25, z + i * 1.0 + .25, .064) : mark(x + i * 1.0 - .25, x + i * 1.0 + .25, z - w / 2, z + w / 2, .064); };
    for (const [x0, x1, z0, z1] of OUT) { const h = x1 - x0 > z1 - z0, m = h ? (z0 + z1) / 2 : (x0 + x1) / 2; for (let a = (h ? x0 : z0) + 6; a < (h ? x1 : z1) - 6; a += 7) { h ? mark(a - 1.5, a + 1.5, m - .07, m + .07, .058) : mark(m - .07, m + .07, a - 1.5, a + 1.5, .058); } if ((h ? z1 - z0 : x1 - x0) > 12) for (const e of [.5, -.5]) h ? mark(x0 + 16, x1 - 16, (e > 0 ? z0 : z1) + e - .06, (e > 0 ? z0 : z1) + e + .06, .058) : mark((e > 0 ? x0 : x1) + e - .06, (e > 0 ? x0 : x1) + e + .06, z0 + 14, z1 - 14, .058); }
    for (const x of [-65, -21.7, 22.1, 100.7]) { zeb(x, -10.6, 2.4, false); zeb(x, 10.6, 2.4, false); } zeb(154, -10.4, 2.4, false); zeb(174.5, -10.4, 2.4, false); zeb(48.2, 77, 2.4, false); zeb(100.7, 64.6, 2.4, false); zeb(21, -170, 2.4, false); zeb(48.2, 134, 2.4, false); zeb(22, -92, 2.4, false);
  });
  const hard = (self) => (x, z) => dropped(x, z) || ROADS.some(q => q !== self && inR(q, x, z, .4)) || Math.hypot(x - CIRCLE.x, z - CIRCLE.z) < CIRCLE.R || PLAZAS.some(q => inR(q, x, z, .5)) || x < b.x0 || x > b.x1;
  B.on('mid', () => B.mat('concrete', () => {
    for (const r of ROADS) { if (r.n === 'avenue' || r.n === 'zero') continue; const s = hard(r), P = (a, c, d, e) => kerb(B, [[a, c], [d, e]], r.n === 'avenue' || r.n === 'zero' ? [KERBW, KERBB] : [CONC], { skip: s, step: r.n === 'avenue' || r.n === 'zero' ? 1.0 : 2.0, h: .15, w: .2 }); if (r.x1 - r.x0 > r.z1 - r.z0) { P(r.x0, r.z0, r.x1, r.z0); P(r.x0, r.z1, r.x1, r.z1); } else { P(r.x0, r.z0, r.x0, r.z1); P(r.x1, r.z0, r.x1, r.z1); } }
    for (const p of PLAZAS) { const s = (x, z) => dropped(x, z) || ROADS.some(q => inR(q, x, z, .3)) || PLAZAS.some(q => q !== p && inR(q, x, z, .3)) || inBuilding(x, z, .3); kerb(B, [[p.x0, p.z0], [p.x1, p.z0], [p.x1, p.z1], [p.x0, p.z1], [p.x0, p.z0]], [CONC], { skip: s, step: 2.4, h: .1, w: .16 }); }
  }));
}
// the painted kerbs of the avenue and the circle, drawn in the big plan so that they meet without gaps
export function mainKerbs(B) {
  B.on('mid', () => B.mat('concrete', () => {
    const o = { step: 1, h: .15, w: .2 }, C2 = CIRCLE, off = (r, x, z) => ROADS.some(q => q !== r && inR(q, x, z, .1)) || Math.hypot(x - C2.x, z - C2.z) < C2.R - .1 || PLAZAS.some(q => inR(q, x, z, .5)) || x < WALL.x0 || x > WALL.x1;
    for (const r of ROADS) { if (r.n !== 'avenue' && r.n !== 'zero') continue; const H = r.x1 - r.x0 > r.z1 - r.z0, skip = (x, z) => off(r, x, z); for (const e of H ? [r.z0, r.z1] : [r.x0, r.x1]) kerb(B, H ? [[r.x0, e], [r.x1, e]] : [[e, r.z0], [e, r.z1]], [KERBW, KERBB], { ...o, skip }); }
    const ring = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * 2 * Math.PI; ring.push([C2.x + Math.cos(a) * C2.R, C2.z + Math.sin(a) * C2.R]); } kerb(B, ring, [KERBW, KERBB], { ...o, skip: (x, z) => ROADS.some(q => inR(q, x, z, 0)) || PLAZAS.some(q => inR(q, x, z, 0)) });
  }));
}
// the short cuts people really take: over the corner of a lawn between two roads, and from a building door or a place to the nearest hard ground
let WORN = null;
export function worn() {
  if (WORN) return WORN; const R = rng(41), L = WORN = [], hard = (x, z) => onRoad(x, z, .2) || onPlaza(x, z, .2), bad = (x, z) => inBuilding(x, z, .8);
  const go = (a, b) => { const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6)), P = [], w = R.r(-1, 1) * n * .06, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; let soft = 0; for (let i = 0; i <= n; i++) { const t = i / n, s = Math.sin(t * Math.PI) * w + Math.sin(t * 9 + w * 7) * .14, x = a[0] + (b[0] - a[0]) * t + nx * s, z = a[1] + (b[1] - a[1]) * t + nz * s; if (bad(x, z)) return; if (!hard(x, z)) soft++; P.push([x, z]); } if (soft > n * .4) L.push(P); };
  for (let i = 0; i < ROADS.length; i++) for (let j = i + 1; j < ROADS.length; j++) { const a = ROADS[i], b = ROADS[j], ah = a.x1 - a.x0 > a.z1 - a.z0, bh = b.x1 - b.x0 > b.z1 - b.z0; if (ah === bh || a.col || b.col) continue; const h = ah ? a : b, v = ah ? b : a; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const cx = sx < 0 ? v.x0 : v.x1, cz = sz < 0 ? h.z0 : h.z1; if (!inR(h, cx, (h.z0 + h.z1) / 2, .5) || !inR(v, (v.x0 + v.x1) / 2, cz, .5)) continue; const p = R.r(4, 8), q = R.r(4, 8); if (!R.chance(.55) || !inR(h, cx + sx * (p + 1), (h.z0 + h.z1) / 2) || !inR(v, (v.x0 + v.x1) / 2, cz + sz * (q + 1))) continue; go([cx + sx * p, cz], [cx, cz + sz * q]); } }
  const reach = (x, z, m) => { let best = null, bd = m; for (let a = 0; a < 24; a++) { const c = Math.cos(a / 24 * 6.2832), s = Math.sin(a / 24 * 6.2832); for (let d = 2; d < bd; d += .5) if (hard(x + c * d, z + s * d)) { bd = d; best = [x + c * d, z + s * d]; break; } } return best; };
  for (const p of PLACES) { if (hard(p.x, p.z)) continue; const q = reach(p.x, p.z, 26); if (q) go([p.x, p.z], q); }
  for (const p of PLAZAS) for (const [x, z, sx, sz] of [[p.x0, p.z0, -1, -1], [p.x1, p.z0, 1, -1], [p.x0, p.z1, -1, 1], [p.x1, p.z1, 1, 1]]) { if (!R.chance(.6)) continue; for (let d = 4; d < 22; d += 1) if (onRoad(x + sx * d, z + sz * d * .7, 0)) { go([x, z], [x + sx * d, z + sz * d * .7]); break; } }
  return L;
}
// soft contact shade, painted once from above
export function shadeMap(solids, trees) {
  const N = Q.low ? 1536 : 2560, x0 = AREA.x, z0 = AREA.z, w = AREA.w, h = AREA.h, c = document.createElement('canvas'); c.width = N; c.height = Math.round(N * h / w); const g = c.getContext('2d'), k = N / w; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  const blurRect = (a, b, d, e, bl, al, gr = 0) => { g.save(); g.shadowColor = `rgba(0,0,0,${al})`; g.shadowBlur = bl * k; g.shadowOffsetX = 5000; g.fillStyle = '#000'; g.fillRect((a - gr - x0) * k - 5000, (d - gr - z0) * k, (b - a + 2 * gr) * k, (e - d + 2 * gr) * k); g.restore(); };
  for (const b of BUILDINGS) { blurRect(b.x0, b.x1, b.z0, b.z1, 9, .55, .5); blurRect(b.x0, b.x1, b.z0, b.z1, 2.2, .55, .1); }
  for (const s of solids) { if (s.b) continue; if (s.r) { const r = Math.min(s.r * 1.5, 2.2) * k, x = (s.x - x0) * k, y = (s.z - z0) * k, e = g.createRadialGradient(x, y, 0, x, y, r); e.addColorStop(0, 'rgba(0,0,0,.5)'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } else blurRect(s.x0, s.x1, s.z0, s.z1, 1.3, .5); }
  for (const t of trees) { const r = t.r * 1.35 * k, x = (t.x - x0) * k, y = (t.z - z0) * k, e = g.createRadialGradient(x, y, 0, x, y, r); e.addColorStop(0, 'rgba(0,0,0,.40)'); e.addColorStop(.6, 'rgba(0,0,0,.20)'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'multiply'; const line = (P, w, s) => { g.lineWidth = w * k; g.strokeStyle = s; g.beginPath(); P.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((x - x0) * k, (z - z0) * k)); g.stroke(); }; g.lineCap = 'butt';
  const other = (r, x, z) => ROADS.some(q => q !== r && inR(q, x, z, .3)) || Math.hypot(x - CIRCLE.x, z - CIRCLE.z) < CIRCLE.R;
  for (const r of [...ROADS, ...OUT.map(a => ({ x0: a[0], x1: a[1], z0: a[2], z1: a[3] }))]) { const H = r.x1 - r.x0 > r.z1 - r.z0, a0 = H ? r.x0 : r.z0, a1 = H ? r.x1 : r.z1; for (const [e, s] of H ? [[r.z0, 1], [r.z1, -1]] : [[r.x0, 1], [r.x1, -1]]) for (let a = a0; a < a1; a += 2) { const m = a + 1, x = H ? m : e + s * .4, z = H ? e + s * .4 : m; if (other(r, x, z)) continue; const b = Math.min(a1, a + 2.05); for (const [d, w, q] of [[.18, .5, 90], [.42, .9, 165]]) line(H ? [[a, e + s * d], [b, e + s * d]] : [[e + s * d, a], [e + s * d, b]], w, `rgb(255,${q},255)`); } }
  for (const p of PLAZAS) { line([[p.x0 + .2, p.z0 + .2], [p.x1 - .2, p.z0 + .2], [p.x1 - .2, p.z1 - .2], [p.x0 + .2, p.z1 - .2], [p.x0 + .2, p.z0 + .2]], .5, 'rgb(255,185,255)'); }
  for (const b of BUILDINGS) line([[b.x0 - .3, b.z0 - .3], [b.x1 + .3, b.z0 - .3], [b.x1 + .3, b.z1 + .3], [b.x0 - .3, b.z1 + .3], [b.x0 - .3, b.z0 - .3]], .8, 'rgb(255,150,150)');
  g.lineCap = 'round'; g.lineJoin = 'round'; for (const P of worn()) { line(P, 1.5, 'rgb(255,255,175)'); line(P, .8, 'rgb(255,255,110)'); } g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; U.uAO.value = t; U.uAORect.value.set(x0, z0, w, h * 1); return t;
}
