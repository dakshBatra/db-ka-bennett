// Lawns, roads, plazas, kerbs, and the soft shade under buildings and trees.
import * as THREE from 'three';
import { patch, U, M } from '../engine/clay.js';
import { rng, rgb, mixc, shade, rr } from '../engine/builder.js';
import { BOUNDS, BUILDINGS, ROADS, PLAZAS, LAWNS, CIRCLE, inR, onRoad, onPlaza, inBuilding } from './layout.js';

function canvas(n, fn) { const c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const css = (c, a = 1) => { c = rgb(c); return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; };
function speck(g, n, R, k, a, s = 1.6) { for (let i = 0; i < k; i++) { g.fillStyle = R() < .5 ? `rgba(255,255,255,${a * R()})` : `rgba(60,40,60,${a * R()})`; const x = R() * n, y = R() * n, q = R.r(.5, s); g.fillRect(x, y, q, q); } }
const TILE = { g_grass: 9, g_slab: 9, g_brick: 6, g_tile: 6, g_yard: 10, g_road: 12, g_court: 8 };
export function groundMaterials() {
  const R = rng(4);
  const T = {
    g_grass: canvas(512, (g, n) => { g.fillStyle = '#efefef'; g.fillRect(0, 0, n, n); for (let i = 0; i < 26; i++) { const x = R() * n, y = R() * n, r = R.r(40, 110), q = R() < .5 ? '255,255,235' : '150,170,140'; for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { const e = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); e.addColorStop(0, `rgba(${q},.30)`); e.addColorStop(1, `rgba(${q},0)`); g.fillStyle = e; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); } } for (let i = 0; i < 2600; i++) { const x = R() * n, y = R() * n, h = R.r(5, 13), b = R.r(-3, 3); g.strokeStyle = R() < .5 ? `rgba(255,255,220,${R.r(.12, .4)})` : `rgba(90,120,70,${R.r(.08, .26)})`; g.lineWidth = R.r(1, 2.4); g.lineCap = 'round'; for (const dy of [0, y < 14 ? n : 0]) { g.beginPath(); g.moveTo(x, y + dy); g.quadraticCurveTo(x + b * .3, y + dy - h * .6, x + b, y + dy - h); g.stroke(); } } }),
    g_slab: canvas(1024, (g, n) => { g.fillStyle = '#c9bda8'; g.fillRect(0, 0, n, n); const C = ['#8fa9a6', '#a4b8b2', '#7f9a9b', '#b5c4bb', '#92a3a8', '#c3cdc2', '#86a19c'], u = n / 8; const used = []; for (let j = 0; j < 8; j++) used.push(new Array(8).fill(0)); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (!used[j][i]) { let w = R.pick([1, 2, 2, 1.0]), h = R.pick([1, 1, 1, 2]) | 0; w |= 0; w = Math.min(w, 8 - i); h = Math.min(h, 8 - j); while (w > 1 && used[j][i + w - 1]) w--; if (h > 1) for (let a = 0; a < w; a++) if (used[j + 1][i + a]) h = 1; for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) used[j + b][i + a] = 1; g.fillStyle = css(mixc(R.pick(C), '#ffffff', R.r(0, .16))); rr(g, i * u + 4, j * u + 4, w * u - 8, h * u - 8, 12); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.stroke(); } speck(g, n, R, 5000, .10, 3); }),
    g_brick: canvas(1024, (g, n) => { g.fillStyle = '#cdb396'; g.fillRect(0, 0, n, n); const C = ['#e8c9a6', '#dfb892', '#efd6b6', '#d9ab86', '#e6bfa0', '#f0dcc2'], h = n / 16, w = n / 8; for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const x = i * w + (j % 2) * w / 2, c = css(mixc(R.pick(C), '#ffffff', R.r(0, .12))); for (const dx of (i === -1 || i === 7) ? [0] : [0]) { g.fillStyle = (i === 7 && j % 2) ? css(C[j % 6]) : (i === -1 ? css(C[j % 6]) : c); rr(g, x + dx + 3, j * h + 3, w - 6, h - 6, 9); g.fill(); } } speck(g, n, R, 5000, .09, 3); }),
    g_tile: canvas(512, (g, n) => { g.fillStyle = '#b9cf8a'; g.fillRect(0, 0, n, n); const u = n / 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = css(mixc(R.pick(['#f6dcc0', '#f3d0b0', '#f8e6cf', '#efcbad']), '#ffffff', R.r(0, .2))); rr(g, i * u + 6, j * u + 6, u - 12, u - 12, 20); g.fill(); } speck(g, n, R, 1500, .08, 2); }),
    g_yard: canvas(1024, (g, n) => { g.fillStyle = '#efe4d2'; g.fillRect(0, 0, n, n); speck(g, n, R, 9000, .10, 4); g.strokeStyle = 'rgba(176,146,118,.75)'; g.lineWidth = 7; for (const q of [0, n / 2]) { g.beginPath(); g.moveTo(q + 3, 0); g.lineTo(q + 3, n); g.moveTo(0, q + 3); g.lineTo(n, q + 3); g.stroke(); } }),
    g_road: canvas(512, (g, n) => { g.fillStyle = '#f1f1f1'; g.fillRect(0, 0, n, n); speck(g, n, R, 7000, .14, 2.6); }),
    g_court: canvas(256, (g, n) => { g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, n, n); speck(g, n, R, 1500, .08, 2); }),
  };
  for (const k in T) M[k] = patch(new THREE.MeshStandardMaterial({ map: T[k], vertexColors: true, roughness: .93, envMapIntensity: .35 }), { ground: true, key: 'g', see: false });
}
export function patchRect(B, t, x0, x1, z0, z1, y, col, o = {}) {
  const nx = Math.max(1, Math.ceil((x1 - x0) / 7)), nz = Math.max(1, Math.ceil((z1 - z0) / 7)), s = TILE[t]; const c = typeof col === 'function' ? col : null;
  for (let a = 0; a < nx; a += 6) for (let b = 0; b < nz; b += 6) {                     // pieces, so that each goes to its own cell
    const P = [], N = [], I = [], UV = [], w = Math.min(6, nx - a), h = Math.min(6, nz - b);
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const x = x0 + (x1 - x0) * (a + i) / nx, z = z0 + (z1 - z0) * (b + j) / nz; P.push(x, y, z); N.push(0, 1, 0); UV.push(x / s, -z / s); if (i < w && j < h) { const k = j * (w + 1) + i; I.push(k, k + w + 1, k + 1, k + 1, k + w + 1, k + w + 2); } }
    B.emit(P, N, I, c ? '#ffffff' : (col || '#ffffff'), o, null, P[0] + 1, y, P[2] + 1, UV, t);
  }
}
export function patchDisc(B, t, cx, cz, rx, rz, y, col, r0 = 0, n = 48, o = {}) {
  const s = TILE[t], P = [], N = [], I = [], UV = [], m = Math.max(1, Math.ceil(Math.max(rx, rz) * (1 - r0) / 7)); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = 2 * Math.PI * i / n, q = r0 + (1 - r0) * j / m, wob = o.wob ? 1 + o.wob * (Math.sin(a * 3 + 1) + .6 * Math.sin(a * 5 + 2)) : 1, x = cx + Math.cos(a) * rx * q * wob, z = cz + Math.sin(a) * rz * q * wob; P.push(x, y, z); N.push(0, 1, 0); UV.push(x / s, -z / s); if (j < m && i < n) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } } B.emit(P, N, I, col, o, null, cx, y, cz, UV, t);
}
export function kerb(B, pts, cols = ['#fff6e8', '#3c3a46'], o = {}) { // a low painted kerb along points
  const w = o.w || .34, h = o.h || .2, step = o.step || 1.5; for (let k = 0; k < pts.length - 1; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / step)), dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx;
    for (let i = 0; i < n; i++) { const p0 = L * i / n, p1 = L * (i + 1) / n, mx = ax + dx * (p0 + p1) / 2, mz = az + dz * (p0 + p1) / 2; if (o.skip && o.skip(mx, mz)) continue; const e = .02, P = [], N = [], I = []; const V = (t, s, y, u, v) => { P.push(ax + dx * t + nx * s, y, az + dz * t + nz * s); N.push(nx * u, v, nz * u); }; const q = w / 2, a = p0 + e, b = p1 - e; V(a, -q, 0, -1, .1); V(b, -q, 0, -1, .1); V(a, -q * .8, h, -.5, .85); V(b, -q * .8, h, -.5, .85); V(a, q * .8, h, .5, .85); V(b, q * .8, h, .5, .85); V(a, q, 0, 1, .1); V(b, q, 0, 1, .1); for (let c = 0; c < 6; c += 2) I.push(c, c + 2, c + 1, c + 1, c + 2, c + 3); I.push(0, 6, 2, 2, 6, 4, 1, 3, 7, 3, 5, 7); B.emit(P, N, I, cols[i % cols.length], {}, null, mx, 0, mz); }
  }
}
export function buildGround(B) {
  const R = rng(9), b = BOUNDS;
  B.on('flat', () => {
    // grass in broad soft colour fields
    const cols = ['#93cf60', '#9ad567', '#8ac95b', '#a1d86a']; for (let x = -240; x < 250; x += 42) for (let z = -215; z < 210; z += 42) patchRect(B, 'g_grass', x, x + 42, z, z + 42, 0, cols[Math.abs((x * 7 + z * 13) | 0) % 4]);
    for (const [x0, x1, z0, z1, c] of LAWNS) patchRect(B, 'g_grass', x0, x1, z0, z1, .02, c);
    for (const r of ROADS) patchRect(B, 'g_road', r.x0, r.x1, r.z0, r.z1, .035 + (r.x1 - r.x0 > r.z1 - r.z0 ? .006 : 0), r.col || '#d9c8b4');
    const yc = { slab: '#ffffff', brick: '#ffffff', tile: '#ffffff', yard: '#ffffff' }; for (const p of PLAZAS) patchRect(B, 'g_' + p.t, p.x0, p.x1, p.z0, p.z1, p.y + .015, yc[p.t]);
    patchDisc(B, 'g_road', CIRCLE.x, CIRCLE.z, CIRCLE.R, CIRCLE.R, .052, '#dccbb6', 0, 56);
    // white dashes on the roads
    for (const r of ROADS) { const h = r.x1 - r.x0 > r.z1 - r.z0; const a0 = h ? r.x0 : r.z0, a1 = h ? r.x1 : r.z1, m = h ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2; for (let a = a0 + 3; a < a1 - 3; a += 6) { const x = h ? a : m, z = h ? m : a; if (Math.hypot(x - CIRCLE.x, z - CIRCLE.z) < CIRCLE.R + 2 || ROADS.some(q => q !== r && inR(q, x, z, 1.5)) || onPlaza(x, z, 1)) continue; h ? patchRect(B, 'g_court', a - 1.1, a + 1.1, m - .11, m + .11, .058, '#fff8ea') : patchRect(B, 'g_court', m - .11, m + .11, a - 1.1, a + 1.1, .058, '#fff8ea'); } }
    // zebra crossings where the avenue meets the roads
    const zeb = (x, z, w, vert) => { for (let i = -3; i <= 3; i++) vert ? patchRect(B, 'g_court', x - w / 2, x + w / 2, z + i * 1.1 - .32, z + i * 1.1 + .32, .064, '#fff8ea') : patchRect(B, 'g_court', x + i * 1.1 - .32, x + i * 1.1 + .32, z - w / 2, z + w / 2, .064, '#fff8ea'); };
    for (const x of [-64.5, -20.5, 22, 100.5]) { zeb(x, -10.6, 2.4, false); zeb(x, 10.6, 2.4, false); } zeb(154, -10.4, 2.4, false); zeb(174.5, -10.4, 2.4, false); zeb(48, 77, 2.4, false); zeb(100.5, 65, 2.4, false); zeb(22, -92, 2.4, false);
  });
  // kerbs: black and white by the roads
  const hard = (self) => (x, z) => ROADS.some(q => q !== self && inR(q, x, z, .4)) || Math.hypot(x - CIRCLE.x, z - CIRCLE.z) < CIRCLE.R || PLAZAS.some(q => inR(q, x, z, .5)) || x < b.x0 || x > b.x1;
  B.on('mid', () => {
    for (const r of ROADS) { const s = hard(r), P = (a, c, d, e) => kerb(B, [[a, c], [d, e]], r.n === 'avenue' || r.n === 'zero' || r.n === 'food' ? ['#fff6e8', '#4a4652'] : ['#fff3e2', '#f3b9a0'], { skip: s, step: 1.6 }); if (r.x1 - r.x0 > r.z1 - r.z0) { P(r.x0, r.z0, r.x1, r.z0); P(r.x0, r.z1, r.x1, r.z1); } else { P(r.x0, r.z0, r.x0, r.z1); P(r.x1, r.z0, r.x1, r.z1); } }
    const ring = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * 2 * Math.PI; ring.push([CIRCLE.x + Math.cos(a) * CIRCLE.R, CIRCLE.z + Math.sin(a) * CIRCLE.R]); } kerb(B, ring, ['#fff6e8', '#4a4652'], { skip: (x, z) => ROADS.some(q => inR(q, x, z, .2)) });
    // plain borders round the plazas
    for (const p of PLAZAS) { const s = (x, z) => ROADS.some(q => inR(q, x, z, .3)) || PLAZAS.some(q => q !== p && inR(q, x, z, .3)) || inBuilding(x, z, .3); kerb(B, [[p.x0, p.z0], [p.x1, p.z0], [p.x1, p.z1], [p.x0, p.z1], [p.x0, p.z0]], ['#f7ead6'], { skip: s, step: 3.5, h: .13, w: .4 }); }
  });
}
// soft contact shade, painted once from above
export function shadeMap(solids, trees) {
  const N = 2048, x0 = -200, z0 = -170, w = 400, h = 330, c = document.createElement('canvas'); c.width = N; c.height = Math.round(N * h / w); const g = c.getContext('2d'), k = N / w; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  const blurRect = (a, b, d, e, bl, al, gr = 0) => { g.save(); g.shadowColor = `rgba(0,0,0,${al})`; g.shadowBlur = bl * k; g.shadowOffsetX = 5000; g.fillStyle = '#000'; g.fillRect((a - gr - x0) * k - 5000, (d - gr - z0) * k, (b - a + 2 * gr) * k, (e - d + 2 * gr) * k); g.restore(); };
  for (const b of BUILDINGS) { blurRect(b.x0, b.x1, b.z0, b.z1, 9, .55, .5); blurRect(b.x0, b.x1, b.z0, b.z1, 2.2, .55, .1); }
  for (const s of solids) { if (s.b) continue; if (s.r) { const r = Math.min(s.r * 1.5, 2.2) * k, x = (s.x - x0) * k, y = (s.z - z0) * k, e = g.createRadialGradient(x, y, 0, x, y, r); e.addColorStop(0, 'rgba(0,0,0,.5)'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } else blurRect(s.x0, s.x1, s.z0, s.z1, 1.3, .5); }
  for (const t of trees) { const r = t.r * 1.35 * k, x = (t.x - x0) * k, y = (t.z - z0) * k, e = g.createRadialGradient(x, y, 0, x, y, r); e.addColorStop(0, 'rgba(0,0,0,.40)'); e.addColorStop(.6, 'rgba(0,0,0,.20)'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; U.uAO.value = t; U.uAORect.value.set(x0, z0, w, h * 1); return t;
}
