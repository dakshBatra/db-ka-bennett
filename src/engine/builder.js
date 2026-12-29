// Collects thousands of small soft shapes and melts them into a few meshes, cell by cell.
import * as THREE from 'three';
import { M } from './clay.js'; import { SP, dx, dz, whole } from '../world/spread.js'; import { MAT } from './surf.js';
// what a thing is made of, told by its colour when nobody says it
const BYCOL = { '#c98d5a': 7, '#8d5a3a': 7, '#d8935b': 7, '#e0a06a': 7, '#a8754f': 9, '#b9bcc6': 8, '#a9714a': 10 };
const GROUND = { g_grass: 15, g_slab: 5, g_brick: 4, g_tile: 12, g_yard: 13, g_road: 6, g_court: 0 };

const hexCache = new Map();
export function rgb(h) {                                    // '#rrggbb' or [r,g,b] 0..255 -> [r,g,b]
  if (typeof h !== 'string') return h;
  let c = hexCache.get(h); if (!c) { const n = parseInt(h.slice(1), 16); c = [n >> 16 & 255, n >> 8 & 255, n & 255]; hexCache.set(h, c); } return c;
}
export const mixc = (a, b, t) => { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const shade = (c, k) => { c = rgb(c); return [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)]; };
export function rng(seed) { let a = seed >>> 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.r = (a, b) => a + (b - a) * f(); f.i = (n) => Math.floor(f() * n); f.pick = (L) => L[Math.floor(f() * L.length)]; f.chance = (p) => f() < p; return f; }

class Store {
  constructor(uv) { this.nv = 0; this.ni = 0; this.cv = 2048; this.ci = 6144; this.p = new Float32Array(this.cv * 3); this.n = new Int8Array(this.cv * 4); this.c = new Uint8Array(this.cv * 4); this.f = new Uint8Array(this.cv * 4); this.i = new Uint32Array(this.ci); this.uv = uv ? new Float32Array(this.cv * 2) : null; }
  need(v, i) {
    if (this.nv + v > this.cv) { while (this.nv + v > this.cv) this.cv *= 2; const g = (A, k) => { const b = new A.constructor(this.cv * k); b.set(A); return b; }; this.p = g(this.p, 3); this.n = g(this.n, 4); this.c = g(this.c, 4); this.f = g(this.f, 4); if (this.uv) this.uv = g(this.uv, 2); }
    if (this.ni + i > this.ci) { while (this.ni + i > this.ci) this.ci *= 2; const b = new Uint32Array(this.ci); b.set(this.i); this.i = b; }
  }
  geometry() {
    const g = new THREE.BufferGeometry(), nv = this.nv;
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, nv * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.n.slice(0, nv * 4), 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(this.c.slice(0, nv * 4), 4, true));
    g.setAttribute('fx', new THREE.BufferAttribute(this.f.slice(0, nv * 4), 4, true));
    if (this.uv) g.setAttribute('uv', new THREE.BufferAttribute(this.uv.slice(0, nv * 2), 2));
    g.setIndex(new THREE.BufferAttribute(nv < 65536 ? new Uint16Array(this.i.subarray(0, this.ni)) : this.i.slice(0, this.ni), 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

// ---- templates in unit space ------------------------------------------------------------
const TPL = new Map();
const tpl = (k, f) => { let t = TPL.get(k); if (!t) { t = f(); TPL.set(k, t); } return t; };
function sphereT(n, m) {
  const P = [], I = []; for (let j = 0; j <= m; j++) { const a = Math.PI * j / m, y = Math.cos(a), r = Math.sin(a); for (let i = 0; i <= n; i++) { const b = 2 * Math.PI * i / n; P.push(Math.cos(b) * r, y, Math.sin(b) * r); } }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; if (j) I.push(a, a + 1, b); if (j < m - 1) I.push(a + 1, b + 1, b); } return { P, I };
}
const v3 = new THREE.Vector3();
const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];               // rows: X axis, Y axis, Z axis, origin (affine)
function mul(a, b) { // a after b : point -> a(b(p)). columns stored as axis vectors
  const o = new Array(12);
  for (let k = 0; k < 4; k++) { const x = b[k * 3], y = b[k * 3 + 1], z = b[k * 3 + 2]; o[k * 3] = a[0] * x + a[3] * y + a[6] * z + (k === 3 ? a[9] : 0); o[k * 3 + 1] = a[1] * x + a[4] * y + a[7] * z + (k === 3 ? a[10] : 0); o[k * 3 + 2] = a[2] * x + a[5] * y + a[8] * z + (k === 3 ? a[11] : 0); } return o;
}
export function xf(x, y, z, ry = 0, s = 1, rx = 0, rz = 0) {
  const c = Math.cos(ry), n = Math.sin(ry); let m = [c * s, 0, -n * s, 0, s, 0, n * s, 0, c * s, x, y, z];
  if (rx) { const a = Math.cos(rx), b = Math.sin(rx); m = mul(m, [1, 0, 0, 0, a, b, 0, -b, a, 0, 0, 0]); }
  if (rz) { const a = Math.cos(rz), b = Math.sin(rz); m = mul(m, [a, b, 0, -b, a, 0, 0, 0, 1, 0, 0, 0]); } return m;
}

export class Builder {
  constructor(cell = 60, atlas = null) { this.cell = cell; this.S = new Map(); this.m = ID; this.layer = 'big'; this.atlas = atlas; this.tris = 0; this.col = []; this.anc = null; this.solid = null; this.mt = null; this.kd = null; }
  mat(name, fn) { const o = this.mt; this.mt = MAT[name]; fn(this); this.mt = o; return this; }
  at(x, y, z, ry, s, fn, rx = 0, rz = 0) { const o = this.m, a = this.anc; if (SP.on && !a) { const w = this.world(x, y, z); this.anc = [dx(w[0], w[2]), dz(w[0], w[2])]; } this.m = mul(o, xf(x, y, z, ry, s, rx, rz)); fn(this); this.m = o; this.anc = a; return this; } // a thing with its own middle moves as one piece
  // where in the big campus these points go: one shift for all of them, or null when the piece has to stretch
  shift(P, m, o) { if (SP.hold || this.anc) return SP.hold || this.anc; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let k = 0; k < P.length; k += 3) { const x = m[0] * P[k] + m[3] * P[k + 1] + m[6] * P[k + 2] + m[9], z = m[2] * P[k] + m[5] * P[k + 1] + m[8] * P[k + 2] + m[11]; if (x < a) a = x; if (x > b) b = x; if (z < c) c = z; if (z > d) d = z; } return whole(a, b, c, d) || (this.layer === 'flat' || o.st || Math.max(b - a, d - c) > 3 ? null : [dx((a + b) / 2, (c + d) / 2), dz((a + b) / 2, (c + d) / 2)]); }
  on(layer, fn) { const o = this.layer; this.layer = layer; fn(this); this.layer = o; return this; }
  world(x, y, z) { const m = this.m; return [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]]; }
  store(kind, x, y, z, h) {
    const w = this.world(x, y, z); if (h) { w[0] += h[0]; w[2] += h[1]; } else if (SP.on) { const X = w[0]; w[0] += dx(X, w[2]); w[2] += dz(X, w[2]); } const c = this.cell * (this.layer === 'fine' ? .5 : 1), k = this.layer + '|' + kind + '|' + (this.cell ? Math.floor(w[0] / c) + ',' + Math.floor(w[2] / c) : 0);
    let s = this.S.get(k); if (!s) { s = new Store(kind === 'sign' || kind === 'plant'); s.kind = kind; s.layer = this.layer; this.S.set(k, s); } return s;
  }
  // raw: local points/normals -> store.  l = extra local matrix
  emit(P, N, I, col, o = {}, l = null, cx = 0, cy = 0, cz = 0, UV = null, kind = 'clay') {
    let kd = o.kind || (kind === 'clay' && this.kd) || kind, mt = o.mat !== undefined ? MAT[o.mat] : null; if (GROUND[kd] !== undefined) { if (mt === null) mt = GROUND[kd]; kd = 'ground'; } if (mt === null) mt = (o.fx && o.fx[2] >= 180 && o.fx[0] >= 40) ? 20 : (typeof col === 'string' ? BYCOL[col] : undefined) ?? this.mt ?? 0;
    const L0 = this.layer; if (L0 === 'big' && !this.keep && this.cell && kd === 'clay' && !(o.fx && o.fx[0] > 0)) { const q = Math.hypot(this.m[0], this.m[1], this.m[2]), [e2, e1] = extent(P); if (e1 * q < .6 || e2 * q < .1) this.layer = e1 * q < .17 ? 'fine' : 'mid'; } // small parts leave the picture before large ones
    const m = l ? mul(this.m, l) : this.m, sh = SP.on ? this.shift(P, m, o) : null, s = this.store(kd, l ? l[9] : cx, l ? l[10] : cy, l ? l[11] : cz, sh), nv = P.length / 3; s.need(nv, I.length); this.layer = L0; this.tris += I.length / 3;
    const c = rgb(col), c2 = o.top ? rgb(o.top) : null, f = o.fx || F0, b = s.nv; let y0 = 1e9, y1 = -1e9; const g = o.g0 !== undefined || c2; if (g) for (let k = 1; k < P.length; k += 3) { if (P[k] < y0) y0 = P[k]; if (P[k] > y1) y1 = P[k]; }
    for (let k = 0; k < nv; k++) {
      const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2], j = b + k; s.p[j * 3] = m[0] * x + m[3] * y + m[6] * z + m[9]; s.p[j * 3 + 1] = m[1] * x + m[4] * y + m[7] * z + m[10]; s.p[j * 3 + 2] = m[2] * x + m[5] * y + m[8] * z + m[11]; if (sh) { s.p[j * 3] += sh[0]; s.p[j * 3 + 2] += sh[1]; } else if (SP.on) { const X = s.p[j * 3], Z = s.p[j * 3 + 2]; s.p[j * 3] = X + dx(X, Z); s.p[j * 3 + 2] = Z + dz(X, Z); }
      const a = N[k * 3], d = N[k * 3 + 1], e = N[k * 3 + 2]; let nx = m[0] * a + m[3] * d + m[6] * e, ny = m[1] * a + m[4] * d + m[7] * e, nz = m[2] * a + m[5] * d + m[8] * e; let hl = Math.hypot(nx, ny, nz); if (!(hl > 1e-6)) { nx = 0; ny = 1; nz = 0; hl = 1; } const q = 127 / hl; s.n[j * 4] = nx * q; s.n[j * 4 + 1] = ny * q; s.n[j * 4 + 2] = nz * q;
      let r = c[0], gg = c[1], bb = c[2]; if (g) { const t = (y - y0) / (y1 - y0 || 1); if (c2) { r += (c2[0] - r) * t; gg += (c2[1] - gg) * t; bb += (c2[2] - bb) * t; } if (o.g0 !== undefined) { const w = o.g0 + (1 - o.g0) * t; r *= w; gg *= w; bb *= w; } }
      if (o.dk) { const q = o.dk[k]; r *= q; gg *= q; bb *= q; } s.c[j * 4] = r; s.c[j * 4 + 1] = gg; s.c[j * 4 + 2] = bb; s.c[j * 4 + 3] = mt; s.f[j * 4] = f[0]; s.f[j * 4 + 1] = o.sway ? o.sway(x, y, z) * 255 : f[1]; s.f[j * 4 + 2] = o.xv ? o.xv[k] : f[2]; s.f[j * 4 + 3] = o.wv ? o.wv[k] : f[3];
      if (UV && s.uv) { s.uv[j * 2] = UV[k * 2]; s.uv[j * 2 + 1] = UV[k * 2 + 1]; }
    }
    for (let k = 0; k < I.length; k++) s.i[s.ni + k] = b + I[k]; s.nv += nv; s.ni += I.length; return this;
  }
  // soft box: y is the bottom. o: r corner, ry rx rz turn, fx, g0 (darker foot), top (second colour)
  box(x, y, z, w, h, d, col, o = {}) {
    const r = Math.min(o.r ?? .06, w * .49, h * .49, d * .49), hx = w / 2, hy = h / 2, hz = d / 2, l = o.ry || o.rx || o.rz ? xf(x, y + hy, z, o.ry || 0, 1, o.rx || 0, o.rz || 0) : [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y + hy, z];
    if (r < .004 || o.hard) return this.emit(...hardBox(hx, hy, hz), col, o, l);
    const P = [], N = []; // 6 faces x 4 points, order: +x -x +y -y +z -z
    const q = (a, s) => { for (const [u, v] of UVQ) { const p = [0, 0, 0], n = [0, 0, 0], H = [hx, hy, hz], b = (a + 1) % 3, c = (a + 2) % 3; p[a] = s * H[a]; p[b] = u * (H[b] - r); p[c] = v * (H[c] - r); n[a] = s; P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); } };
    for (let a = 0; a < 3; a++) { q(a, 1); q(a, -1); }
    return this.emit(P, N, CHI, col, o, l);
  }
  // really round box for things seen up close
  rbox(x, y, z, w, h, d, col, o = {}) {
    const n = Math.max(1, Math.round((o.n || 3) * SEG.k)), r = Math.min(o.r ?? .15, w * .499, h * .499, d * .499), T = tpl('rb' + n, () => roundT(n)), hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, P = new Array(T.D.length); for (let k = 0; k < T.D.length; k += 3) { P[k] = T.D[k] * r + T.S[k] * hx; P[k + 1] = T.D[k + 1] * r + T.S[k + 1] * hy; P[k + 2] = T.D[k + 2] * r + T.S[k + 2] * hz; }
    return this.emit(P, T.D, T.I, col, o, xf(x, y + h / 2, z, o.ry || 0, 1, o.rx || 0, o.rz || 0));
  }
  sph(x, y, z, rx, ry, rz, col, o = {}) {
    const n = Math.max(6, Math.round((o.n || 12) * SEG.k)), T = tpl('s' + n, () => sphereT(n, Math.max(4, Math.round(n * .65)))), nv = T.P.length, P = new Array(nv), N = new Array(nv); const lo = o.cut ?? -2;
    for (let k = 0; k < nv; k += 3) { let yy = T.P[k + 1]; if (yy < lo) yy = lo; P[k] = T.P[k] * rx; P[k + 1] = yy * ry; P[k + 2] = T.P[k + 2] * rz; const a = T.P[k] / rx, b = T.P[k + 1] / ry, c = T.P[k + 2] / rz, q = 1 / Math.hypot(a, b, c); N[k] = a * q; N[k + 1] = b * q; N[k + 2] = c * q; }
    return this.emit(P, N, T.I, col, o, xf(x, y, z, o.ry || 0, 1, o.rx || 0, o.rz || 0));
  }
  // upright turned shape from [radius,height] points
  lathe(x, y, z, prof, col, o = {}) {
    const n = Math.max(o.n < 6 ? 3 : 6, Math.round((o.n || 16) * SEG.k)), P = [], N = [], I = [], m = prof.length; const nr = [];
    for (let j = 0; j < m; j++) { const a = prof[Math.max(0, j - 1)], b = prof[Math.min(m - 1, j + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const q = 1 / (Math.hypot(dx, dy) || 1); nr.push([dy * q, -dx * q]); }
    for (let j = 0; j < m; j++) for (let i = 0; i <= n; i++) { const a = 2 * Math.PI * i / n, c = Math.cos(a), s = Math.sin(a); P.push(prof[j][0] * c, prof[j][1], prof[j][0] * s); N.push(nr[j][0] * c, nr[j][1], nr[j][0] * s); }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    return this.emit(P, N, I, col, o, xf(x, y, z, o.ry || 0, 1, o.rx || 0, o.rz || 0));
  }
  cyl(x, y, z, r, h, col, o = {}) {                         // o.r2 top radius, o.b bevel
    const r2 = o.r2 ?? r, b = Math.min(o.b ?? .05, h * .45, Math.max(r, r2) * .6), n = o.n || (r < .12 ? 8 : r < .5 ? 12 : 20);
    if (o.b === 0 || (r < .09 && o.b === undefined)) return this.lathe(x, y, z, [[r, 0], [r2, h]], col, { ...o, n }).lathe2(x, y, z, r2, h, col, o, n);
    return this.lathe(x, y, z, [[0, 0], [r - b, 0], [r - b, 0], [r, b], [r, b], [r2, h - b], [r2, h - b], [Math.max(0, r2 - b), h], [Math.max(0, r2 - b), h], [0, h]], col, { ...o, n });
  }
  lathe2(x, y, z, r, h, col, o, n) { n = Math.max(n < 6 ? 3 : 6, Math.round(n * SEG.k)); const P = [0, h, 0], N = [0, 1, 0], I = []; for (let i = 0; i <= n; i++) { const a = 2 * Math.PI * i / n; P.push(Math.cos(a) * r, h, Math.sin(a) * r); N.push(0, 1, 0); if (i < n) I.push(0, i + 2, i + 1); } return this.emit(P, N, I, col, o, xf(x, y, z, o.ry || 0, 1, o.rx || 0, o.rz || 0)); }
  cone(x, y, z, r, h, col, o = {}) { return this.lathe(x, y, z, [[0, 0], [r * .94, 0], [r, h * .04], [r * .05, h * .97], [0, h]], col, o); }
  // tube along points
  tube(pts, r, col, o = {}) {
    const n = Math.max(3, Math.round((o.n || 6) * SEG.k)), P = [], N = [], I = [], m = pts.length; let up = [0, 1, 0]; const R = typeof r === 'function' ? r : () => r;
    for (let j = 0; j < m; j++) {
      const a = pts[Math.max(0, j - 1)], b = pts[Math.min(m - 1, j + 1)]; let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; let q = 1 / (Math.hypot(...d) || 1); d = d.map(v => v * q); if (Math.abs(d[1]) > .95) up = [1, 0, 0]; else if (j === 0) up = [0, 1, 0];
      let s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; q = 1 / (Math.hypot(...s) || 1); s = s.map(v => v * q); const u = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]];
      for (let i = 0; i <= n; i++) { const t = 2 * Math.PI * i / n, c = Math.cos(t), e = Math.sin(t), nx = s[0] * c + u[0] * e, ny = s[1] * c + u[1] * e, nz = s[2] * c + u[2] * e, rr = R(j / (m - 1)); P.push(pts[j][0] + nx * rr, pts[j][1] + ny * rr, pts[j][2] + nz * rr); N.push(nx, ny, nz); }
    }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    return this.emit(P, N, I, col, o, null, pts[0][0], pts[0][1], pts[0][2]);
  }
  rod(a, b, r, col, o) { return this.tube([a, b], r, col, o); }
  torus(x, y, z, R, r, col, o = {}) { const p = [], n = o.m || 20, a0 = o.a0 || 0, a1 = o.a1 ?? Math.PI * 2; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([Math.cos(a) * R, 0, Math.sin(a) * R]); } return this.at(x, y, z, o.ry || 0, 1, () => this.tube(p, r, col, { n: 8, ...o, ry: 0, rx: 0, rz: 0 }), o.rx || 0, o.rz || 0); }
  // free quad surface from a grid function (u,v 0..1) -> [x,y,z]; both = visible from both sides
  sheet(nu, nv, fn, col, o = {}) {
    const P = [], N = [], I = [], cols = o.stripes;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...fn(i / nu, j / nv));
    const g = (i, j) => { const k = (j * (nu + 1) + i) * 3; return [P[k], P[k + 1], P[k + 2]]; };
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = g(Math.max(0, i - 1), j), b = g(Math.min(nu, i + 1), j), c = g(i, Math.max(0, j - 1)), d = g(i, Math.min(nv, j + 1)), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; N.push(v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]); }
    const mk = (k0, k1, cc) => { const Q = [], NN = [], J = []; let b = 0; for (let i = k0; i < k1; i++) { for (let j = 0; j <= nv; j++) for (const e of [i, i + 1]) { const k = (j * (nu + 1) + e) * 3; Q.push(P[k], P[k + 1], P[k + 2]); NN.push(N[k], N[k + 1], N[k + 2]); } for (let j = 0; j < nv; j++) { const a = b + j * 2; J.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } b += (nv + 1) * 2; } this.emit(Q, NN, J, cc, o, null, P[0], P[1], P[2]); if (o.both !== false) this.emit(Q, NN.map(v => -v), J.slice().reverse(), shade(cc, .86), o, null, P[0], P[1], P[2]); };
    if (cols) { const w = o.sw || 1; for (let i = 0; i < nu; i += w) mk(i, Math.min(nu, i + w), cols[(i / w) % cols.length]); } else mk(0, nu, col); return this;
  }
  // flat picture on a wall: centre x,y,z, turned by ry; r = rect from the atlas
  sign(x, y, z, w, h, r, o = {}) {
    if (!r) return this; const a = w / 2, b = h / 2, P = [-a, -b, 0, a, -b, 0, a, b, 0, -a, b, 0], N = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], u = [r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]];
    return this.emit(P, N, [0, 1, 2, 0, 2, 3], o.tint || '#ffffff', { fx: o.glow ? [Math.round(o.glow * 60), 0, 0, 0] : F0, mat: o.mat || 'paint' }, xf(x, y, z, o.ry || 0, 1, o.rx || 0, o.rz || 0), 0, 0, 0, u, 'sign');
  }
  meshes(root, onMesh) {
    const L = []; for (const s of this.S.values()) { if (!s.nv) continue; const g = s.geometry(), m = new THREE.Mesh(g, M[s.kind] || M.clay); m.castShadow = s.layer !== 'flat' && s.kind !== 'water' && s.kind !== 'ground'; if (s.kind === 'plant') m.customDepthMaterial = M.plantDepth; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.layer = s.layer; onMesh && onMesh(m, s); root.add(m); L.push(m); } this.S.clear(); return L;
  }
  one(mat = M.clayIn) { const L = [...this.S.values()].filter(s => s.nv); if (!L.length) return new THREE.Group(); if (L.length === 1) { const m = new THREE.Mesh(L[0].geometry(), L[0].kind === 'clay' ? mat : M[L[0].kind]); m.castShadow = m.receiveShadow = true; if (L[0].kind === 'plant') m.customDepthMaterial = M.plantDepth; return m; } const g = new THREE.Group(); for (const s of L) { const m = new THREE.Mesh(s.geometry(), s.kind === 'clay' ? mat : M[s.kind]); m.castShadow = m.receiveShadow = true; if (s.kind === 'plant') m.customDepthMaterial = M.plantDepth; g.add(m); } return g; }
}
export const mini = (fn, atlas, mat) => { const b = new Builder(0, atlas); fn(b); return b.one(mat); };
export const F0 = [0, 0, 0, 0];
export const GLOW = (k = 1, id = 0) => [Math.round(60 * k), 0, 0, id];
export const GLOSS = (k = 1) => [0, 0, Math.round(255 * k), 0];

const extent = (P) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9, e = 1e9, f = -1e9; for (let k = 0; k < P.length; k += 3) { const x = P[k], y = P[k + 1], z = P[k + 2]; if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; if (z < e) e = z; if (z > f) f = z; } const X = b - a, Y = d - c, Z = f - e, m = Math.max(X, Y, Z); return [X + Y + Z - m - Math.min(X, Y, Z), m]; }; // second longest and longest side
export const SEG = { k: 1 };                            // fewer sides on round things, for phones
const UVQ = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
// index list of the 24-point soft box
const CHI = (() => {
  const I = [], id = (a, s, u, v) => (a * 2 + (s < 0 ? 1 : 0)) * 4 + (v < 0 ? (u < 0 ? 0 : 1) : (u < 0 ? 3 : 2));
  const P = (a, S) => { const b = (a + 1) % 3, c = (a + 2) % 3; return id(a, S[a], S[b], S[c]); };
  const pos = (k) => { const f = k >> 2, a = f >> 1, s = f & 1 ? -1 : 1, [u, v] = UVQ[k & 3], p = [0, 0, 0]; p[a] = s; p[(a + 1) % 3] = u * .8; p[(a + 2) % 3] = v * .8; return p; };
  const tri = (a, b, c) => { const A = pos(a), B = pos(b), C = pos(c), u = B.map((v, i) => v - A[i]), w = C.map((v, i) => v - A[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = A.map((v, i) => v + B[i] + C[i]); (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0) ? I.push(a, b, c) : I.push(a, c, b); };
  for (let f = 0; f < 6; f++) { const b = f * 4; tri(b, b + 1, b + 2); tri(b, b + 2, b + 3); }
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const s of [1, -1]) for (const t of [1, -1]) { const S = [0, 0, 0]; S[b] = s; S[c] = t; const m = [...S], p = [...S]; m[a] = -1; p[a] = 1; const A = P(b, m), B = P(b, p), C = P(c, p), D = P(c, m); tri(A, B, C); tri(A, C, D); } }
  for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) tri(P(0, [x, y, z]), P(1, [x, y, z]), P(2, [x, y, z])); return I;
})();
const HB = new Map();
function hardBox(x, y, z) {
  const P = [], N = [], I = []; const H = [x, y, z]; let b = 0;
  for (let a = 0; a < 3; a++) for (const s of [1, -1]) { const u = (a + 1) % 3, v = (a + 2) % 3; for (const [i, j] of UVQ) { const p = [0, 0, 0], n = [0, 0, 0]; p[a] = s * H[a]; p[u] = i * H[u]; p[v] = j * H[v]; n[a] = s; P.push(...p); N.push(...n); } s > 0 ? I.push(b, b + 1, b + 2, b, b + 2, b + 3) : I.push(b, b + 2, b + 1, b, b + 3, b + 2); b += 4; }
  return [P, N, I];
}
function roundT(n) { // directions D and corner signs S of a box with really round edges
  const D = [], S = [], I = []; const g = []; for (let k = 0; k <= n; k++) g.push([k / n * .5, -1]); for (let k = 0; k <= n; k++) g.push([.5 + k / n * .5, 1]); const m = g.length;
  for (let a = 0; a < 3; a++) for (const s of [1, -1]) {
    const u = (a + 1) % 3, v = (a + 2) % 3, b = D.length / 3;
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const A = (g[i][0] - .5) * Math.PI / 2, B = (g[j][0] - .5) * Math.PI / 2; let d = [0, 0, 0]; d[a] = s; d[u] = Math.tan(A); d[v] = Math.tan(B); const q = 1 / Math.hypot(...d); d = d.map(w => w * q); D.push(...d); const c = [0, 0, 0]; c[a] = s; c[u] = g[i][1]; c[v] = g[j][1]; S.push(...c); }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const p = b + j * m + i; s > 0 ? I.push(p, p + 1, p + m, p + 1, p + m + 1, p + m) : I.push(p, p + m, p + 1, p + 1, p + m, p + m + 1); }
  } return { D, S, I };
}

// ---- one big picture that holds every sign -----------------------------------------------
export class Atlas {
  constructor(w = 4096, h = 4096, k = 1) { this.k = k; this.w = w; this.h = h; this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h; this.g = this.cv.getContext('2d'); this.y = 2; this.rows = []; this.key = new Map(); this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; this.tex.generateMipmaps = true; }
  fits(ph) { return this.y + ph + 4 <= this.h; }                                          // room for one more row
  draw(key, pw, ph, fn) {
    if (this.key.has(key)) return this.key.get(key); const k = this.k, W0 = pw, H0 = ph; pw = Math.ceil(pw * k); ph = Math.ceil(ph * k); let sh = null; for (const q of this.rows) if (q.h >= ph && q.x + pw + 4 <= this.w && (q.h <= ph * 1.3 + 6 || !this.fits(ph)) && (!sh || q.h < sh.h)) sh = q; if (!sh) { if (!this.fits(ph)) { console.warn('sign atlas is full', key); return null; } sh = { y: this.y, h: ph, x: 2 }; this.rows.push(sh); this.y += ph + 6; }
    const g = this.g; g.save(); g.translate(sh.x, sh.y); g.beginPath(); g.rect(-1, -1, pw + 2, ph + 2); g.clip(); g.scale(pw / W0, ph / H0); fn(g, W0, H0); g.restore(); const r = [(sh.x + .5) / this.w, 1 - (sh.y + ph - .5) / this.h, (sh.x + pw - .5) / this.w, 1 - (sh.y + .5) / this.h]; sh.x += pw + 6; this.key.set(key, r); this.tex.needsUpdate = true; return r;
  }
  // rounded board with one or two lines of words
  board(text, o = {}) {
    const { w = 4, h = 1, bg = '#2f6f73', fg = '#fff7e6', sub = '', px = 72, border = null, font = '"Avenir Next","Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif', weight = 700, r = .06, icon = '' } = o; const pw = Math.round(w * px), ph = Math.round(h * px);
    return this.draw('b' + text + sub + bg + fg + w + h + border + icon + font, pw, ph, (g) => {
      const R = Math.min(pw, ph) * r; g.fillStyle = bg; if (bg !== 'none') { rr(g, 0, 0, pw, ph, R); g.fill(); } if (border) { g.strokeStyle = border; g.lineWidth = Math.max(1.5, ph * .022); const q = Math.max(3, ph * .05); rr(g, q, q, pw - q * 2, ph - q * 2, R * .8); g.stroke(); }
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const t = icon ? icon + ' ' + text : text; let s = ph * (sub ? .46 : .6); const fit = (str, s0) => { let q = s0; g.font = `${weight} ${q}px ${font}`; const m = g.measureText(str).width; if (m > pw * .88) q *= pw * .88 / m; g.font = `${weight} ${q}px ${font}`; return q; }; s = fit(t, s); g.fillText(t, pw / 2, ph * (sub ? .40 : .53)); if (sub) { fit(sub, ph * .24); g.globalAlpha = .9; g.fillText(sub, pw / 2, ph * .77); g.globalAlpha = 1; }
    });
  }
}
export function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
