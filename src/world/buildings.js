// Every block on campus: painted walls with real window holes, glass fronts, rain pipes, air conditioners, and tanks and panels on the roofs.
import { rng, shade, mixc, GLOW } from '../engine/builder.js';
import { BUILDINGS, FH, GH, solid, inR } from './layout.js';
import { C, awning, letters, vending, person } from './props.js';
import { spot, DOORS, seat, STEAM } from './registry.js';

const FACES = (b) => { const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; return { S: [cx, b.z1, 0, b.x1 - b.x0], N: [cx, b.z0, Math.PI, b.x1 - b.x0], E: [b.x1, cz, Math.PI / 2, b.z1 - b.z0], W: [b.x0, cz, -Math.PI / 2, b.z1 - b.z0] }; };
export const heightOf = b => GH + (b.f - 1) * FH;

export const WALL = '#e9e6de', TRIM = '#d6d2c8', FR = '#e4e6e6', FRD = '#3a4048', PLINTH = '#6f6b66', CONC = '#a9a59b';
export const glass = (R) => ({ mat: 'glass', fx: [0, 0, 0, 1 + R.i(254)] }), TINT = ['#7f97a4', '#8aa3ae', '#768e9c'], BLUE = ['#4f86b8', '#4a7fb0', '#5a90c0'];
// flat piece of wall, x0..x1 along the face, y0..y1 up, z out
export function quad(B, x0, x1, y0, y1, z, col, o = {}) { if (x1 - x0 < .002 || y1 - y0 < .002) return; B.emit([x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 1, 2, 0, 2, 3], col, o, null, (x0 + x1) / 2, (y0 + y1) / 2, z); }
export function reveal(B, x0, x1, y0, y1, z0, z1, col, o = {}) { // the four sides of a hole that goes from z0 back to z1
  const f = (P, n) => B.emit(P, [...n, ...n, ...n, ...n], [0, 1, 2, 0, 2, 3], col, o, null, (x0 + x1) / 2, y0, z0); f([x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0].slice(), [1, 0, 0]); f([x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1], [-1, 0, 0]); f([x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1], [0, 1, 0]); f([x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0], [0, -1, 0]); }
// one strip of wall with holes in it. holes: [y0,y1,x0,x1,depth,fill(B,x0,x1,y0,y1,z)] from the ground up
export function strip(B, x0, x1, y0, y1, holes, col, o) { let y = y0; for (const h of holes) { quad(B, x0, x1, y, h[0], 0, col, o); quad(B, x0, h[2], h[0], h[1], 0, col, o); quad(B, h[3], x1, h[0], h[1], 0, col, o); reveal(B, h[2], h[3], h[0], h[1], 0, -h[4], h[6] || col, o); h[5](B, h[2], h[3], h[0], h[1], -h[4]); y = h[1]; } quad(B, x0, x1, y, y1, 0, col, o); }
export const bar = (B, x0, x1, y0, y1, z, d, col) => B.box((x0 + x1) / 2, y0, z + d / 2, x1 - x0, y1 - y0, d, col, { hard: 1, mat: 'paint' });
// aluminium window: frame, panes, one sliding sash in front of the other
export function pane(R, o = {}) { return (B, x0, x1, y0, y1, z) => { const c = o.frame || FR, t = o.t || .05, n = o.n || 2; quad(B, x0, x1, y0, y1, z + .012, o.tint || R.pick(TINT), glass(R)); bar(B, x0, x1, y0, y0 + t, z, .06, c); bar(B, x0, x1, y1 - t, y1, z, .06, c); bar(B, x0, x0 + t, y0 + t, y1 - t, z, .06, c); bar(B, x1 - t, x1, y0 + t, y1 - t, z, .06, c); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; bar(B, x - t * .6, x + t * .6, y0 + t, y1 - t, z, .05, c); } if (o.top) bar(B, x0 + t, x1 - t, y1 - o.top - t / 2, y1 - o.top + t / 2, z, .05, c); if (o.grill) for (let k = 1; k < 7; k++) { const y = y0 + (y1 - y0) * k / 7; bar(B, x0, x1, y - .008, y + .008, z + .1, .016, '#c9c9c4'); } }; }
function acUnit(B, R, x, y) { B.box(x, y, .27, .82, .56, .32, '#d9d7d0', { r: .02 }).cyl(x - .1, y + .28, .435, .2, .012, '#4b4d50', { rx: hp, n: 16, b: 0 }).cyl(x - .1, y + .28, .447, .05, .01, '#8d8f90', { rx: hp, n: 8, b: 0 }); for (const s of [-1, 1]) B.box(x + s * .3, y - .06, .2, .04, .05, .42, '#8a8a86', { hard: 1 }); B.tube([[x + .38, y + .2, .12], [x + .5, y + .2, .06], [x + .5, y - .5, .05]], .018, '#c9c5ba', { n: 5 }); }
const hp = Math.PI / 2;
const pipe = (B, x, H) => { B.cyl(x, .1, .1, .05, H - .1, '#c7c3b8', { n: 8, b: 0 }); for (let y = 1.6; y < H; y += 2.9) B.box(x, y, .05, .16, .05, .12, '#a5a298', { hard: 1 }); };
function clear(b, wx, wz) { return !BUILDINGS.some(q => q !== b && inR(q, wx, wz, .25)); }
// which bays of a face are open to the air (a wing may lean against the wall)
const bays = (B, b, L, n) => { const st = L / n, A = []; for (let i = 0; i < n; i++) { const u = -L / 2 + st * (i + .5), w = B.world(u, 0, .6); A.push({ i, u, a: u - st / 2, e: u + st / 2, ok: clear(b, w[0], w[2]) }); } return A; };

function hostel(B, b, R) {
  const H = heightOf(b), F = FACES(b); let ci = R.i(4);
  for (const k of ['S', 'N', 'E', 'W']) { const [x, z, ry, L] = F[k], n = Math.max(3, Math.round(L / 3.2)), short = L < 11;
    B.at(x, 0, z, ry, 1, () => { const Y = bays(B, b, L, n);
      for (const { i, u, a, e, ok } of Y) { if (!ok) { quad(B, a, e, 0, H, 0, WALL); continue; }
        const accent = !short && i % 6 === 2, blind = short ? i !== (n >> 1) : (i === 0 || i === n - 1) && n > 6, col = b.acc[ci % b.acc.length]; if (accent) ci++;
        if (accent) { // a tall recess painted in the block's colour, windows at its back
          const x0 = a + .18, x1 = e - .18, D = .62; strip(B, a, e, 0, H, [[GH + .05, H - .5, x0, x1, D, (B, p, q, y0, y1, z) => B.at(0, 0, z, 0, 1, () => { const m = (p + q) / 2; const Ho = []; for (let f = 1; f < b.f; f++) { const y = GH + (f - 1) * FH + .82; Ho.push([y, y + 1.4, m - .7, m + .7, .14, pane(R, { frame: FRD })]); } strip(B, p, q, y0, y1, Ho, col); for (let f = 2; f < b.f; f++) B.box(m, GH + (f - 1) * FH - .1, .3, q - p, .16, .6, WALL, { hard: 1, mat: 'plaster' }); }), col]], WALL); continue; }
        const Ho = [[.95, 2.55, u - .72, u + .72, .24, pane(R, { grill: 1 })]]; for (let f = 1; f < b.f; f++) { const y = GH + (f - 1) * FH + .82; Ho.push([y, y + 1.4, u - .62, u + .62, .24, pane(R)]); }
        strip(B, a, e, 0, H, blind ? [] : Ho, WALL); if (blind) continue; for (let f = 0; f < b.f; f++) { const y = f ? GH + (f - 1) * FH + .82 : .95; B.box(u, y - .07, .05, f ? 1.4 : 1.6, .07, .16, TRIM, { hard: 1, mat: 'concrete' }); if (f && R.chance(.30)) acUnit(B, R, u + (R.chance(.5) ? .9 : -.9) * .55, y - .78); }
        if (i % 6 === 5) pipe(B, e, H - .2); }
      const o = Y.filter(q => q.ok); if (!o.length) return; const A0 = o[0].a, E0 = o[o.length - 1].e, m = (A0 + E0) / 2, W = E0 - A0; for (let f = 1; f < b.f; f++) quad(B, A0, E0, GH + (f - 1) * FH - .035, GH + (f - 1) * FH, .004, shade(WALL, .72)); quad(B, A0, E0, 0, .5, .035, PLINTH, { mat: 'concrete' }); B.box(m, .5, .02, W, .035, .05, shade(PLINTH, 1.15), { hard: 1, mat: 'concrete' });
    }); }
}
export function curtain(R, tint, o = {}) { // glass wall with fine mullions; floors show as darker bands
  return (B, x0, x1, y0, y1, z) => { const w = x1 - x0, n = Math.max(1, Math.round(w / 1.25)), st = w / n; const lv = []; for (let y = o.base ?? GH; y < y1 - .3; y += FH) lv.push(y); if (!lv.length || lv[0] > y0 + .1) lv.unshift(y0);
    lv.forEach((y, f) => { const a = Math.max(y0, y), e = Math.min(y1, f + 1 < lv.length ? lv[f + 1] : y1); if (e - a < .1) return; const sp = o.nosp ? a : Math.min(e, a + .55); if (!o.nosp) { quad(B, x0, x1, a, sp, z + .01, shade(tint[0], .62), { mat: 'paint', fx: [0, 0, 160, 0] }); bar(B, x0, x1, sp - .03, sp + .03, z, .07, o.fr || '#c9ced2'); } for (let i = 0; i < n; i++) quad(B, x0 + st * i, x0 + st * (i + 1), sp, e, z + .01, R.pick(tint), glass(R)); bar(B, x0, x1, e - .035, e + .035, z, .08, o.fr || '#c9ced2'); const mid = sp + (e - sp) * .70; bar(B, x0, x1, mid - .02, mid + .02, z, .06, o.fr || '#c9ced2'); });
    for (let i = 0; i <= n; i++) bar(B, x0 + st * i - .03, x0 + st * i + .03, y0, y1, z, .09, o.fr || '#c9ced2'); }; }
function academic(B, b, R, tint) {
  const H = heightOf(b), F = FACES(b), T = tint ? ['#5a9a9c', '#549294', '#62a3a4'] : BLUE; for (const k of ['S', 'N', 'E', 'W']) { const [x, z, ry, L] = F[k], n = Math.max(2, Math.round(L / 6.6));
    B.at(x, 0, z, ry, 1, () => { const Y = bays(B, b, L, n); for (const { i, u, a, e, ok } of Y) { if (!ok) { quad(B, a, e, 0, H, 0, WALL); continue; } const x0 = a + .32, x1 = e - .32, kind = (i + (k === 'E' || k === 'N' ? 1 : 0)) % 4;
        const ground = [.42, GH - .45, x0, x1, .55, curtain(R, ['#6f8d9c', '#7896a4'], { nosp: 1, base: 99, fr: FRD })];
        if (kind === 1) { // sun louvres over a dark strip window
          strip(B, a, e, 0, H, [ground, [GH + .1, H - .7, x0, x1, .5, (B, p, q, y0, y1, z) => { curtain(R, ['#5f7480', '#68808c'], { fr: '#8b9298' })(B, p, q, y0, y1, z); for (let y = y0 + .12; y < y1 - .1; y += .36) B.box((p + q) / 2, y, z + .36, q - p, .035, .24, '#c4c6c4', { hard: 1, mat: 'metal', rx: .45 }); for (const s of [.02, .34, .66, .98]) bar(B, p + (q - p) * s - .03, p + (q - p) * s + .03, y0, y1, z + .22, .06, '#a9adad'); }]], WALL); }
        else if (kind === 3) { // glass box that stands out of the wall
          strip(B, a, e, 0, H, [ground], WALL); const y0 = GH + .25, y1 = H - 1.0, D = .95; B.box(u, y0 - .22, D / 2, x1 - x0 + .3, .22, D + .12, WALL, { hard: 1, mat: 'plaster' }).box(u, y1, D / 2, x1 - x0 + .3, .24, D + .12, WALL, { hard: 1, mat: 'plaster' }); curtain(R, T)(B, x0, x1, y0, y1, D - .02); for (const s of [-1, 1]) B.at(s < 0 ? x0 : x1, 0, D / 2, s * hp, 1, () => curtain(R, T)(B, -D / 2, D / 2, y0, y1, 0)); }
        else strip(B, a, e, 0, H, [ground, [GH + .05, H - .7, x0, x1, .34, curtain(R, T)]], WALL); quad(B, a, e, 0, .42, .03, PLINTH, { mat: 'concrete' }); }
      const ok = Y.filter(q => q.ok); if (ok.length) { const p = ok[0].a, q = ok[ok.length - 1].e; B.box((p + q) / 2, H - .62, .35, q - p + .1, .62, .78, WALL, { r: .03, mat: 'plaster' }); quad(B, p, q, GH - .3, GH - .27, .004, shade(WALL, .7)); } }); }
}
function white(B, b, R) {
  const H = heightOf(b), F = FACES(b); for (const k of ['S', 'N', 'E', 'W']) { const [x, z, ry, L] = F[k], n = Math.max(2, Math.round(L / 3.7));
    B.at(x, 0, z, ry, 1, () => { const Y = bays(B, b, L, n); for (const { i, u, a, e, ok } of Y) { if (!ok) { quad(B, a, e, 0, H, 0, WALL); continue; } const w = (e - a) / 2 - .42, Ho = []; for (let f = 0; f < b.f; f++) { const y = f ? GH + (f - 1) * FH + .8 : .9; Ho.push([y, y + (f ? 1.55 : 1.85), u - w, u + w, .26, pane(R, { n: 3, top: .42, frame: FRD })]); } strip(B, a, e, 0, H, Ho, WALL);
        for (let f = 0; f < b.f; f++) { const y = f ? GH + (f - 1) * FH + .8 : .9, h = f ? 1.55 : 1.85; B.box(u, y + h + .06, .3, w * 2 + .5, .09, .62, TRIM, { hard: 1, mat: 'concrete' }).box(u, y - .07, .06, w * 2 + .16, .07, .16, TRIM, { hard: 1, mat: 'concrete' }); if (f && R.chance(.16)) acUnit(B, R, u + w * .4, y - .78); } B.box(e, 0, .09, .34, H - .1, .2, shade(WALL, .97), { hard: 1, mat: 'plaster' }); if (i % 5 === 4) pipe(B, e + .28, H - .2); }
      const ok = Y.filter(q => q.ok); if (ok.length) { const p = ok[0].a, q = ok[ok.length - 1].e; quad(B, p, q, 0, .5, .03, '#7b4a3a', { mat: 'brick' }); } }); }
}
function tank(B, x, y, z, R) { const c = R.chance(.75) ? '#26272a' : '#d8d6cf'; B.box(x, y, z, 1.7, .25, 1.7, CONC, { hard: 1, mat: 'concrete' }).cyl(x, y + .25, z, .68, 1.25, c, { b: .12, n: 20 }); for (let i = 1; i < 5; i++) B.torus(x, y + .25 + i * .24, z, .685, .018, shade(c, 1.35), { m: 20, n: 4 }); B.cyl(x, y + 1.48, z, .24, .1, c, { b: .03, n: 14 }).tube([[x + .69, y + .4, z], [x + 1.0, y + .4, z], [x + 1.0, y + .06, z + .5]], .03, '#c9c5ba', { n: 6 }); }
function roof(B, b, R) {
  const H = heightOf(b), w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, ph = b.style === 'ab' || b.style === 'ab2' ? .5 : .95; B.box(cx, H - .22, cz, w - .1, .3, d - .1, '#b3aea2', { hard: 1, mat: 'concrete' });
  for (const [x, z, a, e] of [[cx, b.z0 + .1, w + .04, .2], [cx, b.z1 - .1, w + .04, .2], [b.x0 + .1, cz, .2, d - .36], [b.x1 - .1, cz, .2, d - .36]]) B.box(x, H - .02, z, a, ph, e, WALL, { hard: 1, mat: 'plaster' }).box(x, H + ph - .02, z, a + .08, .07, e + .1, TRIM, { hard: 1, mat: 'concrete' });
  const nx = Math.floor((w - 2.4) / 3.4), nz = Math.floor((d - 2.4) / 3.2); let room = 0; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = cx + (i - (nx - 1) / 2) * 3.4, z = cz + (j - (nz - 1) / 2) * 3.2, q = R();
    if (!b.solar && !room && nx * nz > 6 && (i + j * nx) > nx * nz * .4) { room = 1; B.box(x, H, z, 3.1, 2.5, 2.9, WALL, { hard: 1, mat: 'plaster' }).box(x, H + 2.5, z, 3.5, .14, 3.3, TRIM, { hard: 1, mat: 'concrete' }).box(x, H, z + 1.46, .9, 2.0, .04, '#6b4a35', { hard: 1, mat: 'wood' }); continue; }
    if (b.solar ? q < .94 : q < .34) { B.box(x, H + .62, z, 2.9, .045, 1.75, '#17243f', { hard: 1, rx: .34, fx: [0, 0, 225, 0], mat: 'paint' }); for (let k = -1; k <= 1; k++) B.box(x + k * .96, H + .64, z, .03, .03, 1.75, '#b9bdc2', { hard: 1, rx: .34 }); for (const s of [-1, 1]) B.box(x + s * 1.1, H, z - .6, .05, .92, .05, C.steel, { hard: 1 }).box(x + s * 1.1, H, z + .6, .05, .44, .05, C.steel, { hard: 1 }); }
    else if (q < .47) tank(B, x, H, z, R); else if (q < .60) B.box(x, H + .12, z, 1.3, .95, .9, '#c9c8c2', { r: .03, mat: 'metal' }).cyl(x, H + 1.06, z, .36, .06, '#4d4f52', { n: 16, b: 0 }); }
}
// entrance: x along the wall. returns world position in front of it
function entrance(B, A, b, face, at, o = {}) {
  const F = FACES(b)[face], vert = face === 'E' || face === 'W', x = vert ? F[0] : at, z = vert ? at : F[1]; let out; const R = rng(Math.round(at * 7 + F[0]));
  B.at(x, 0, z, F[2], 1, () => {
    const w = o.w || 3.4, c = o.c || '#4f8fd9', D = .5, W = w / 2; // portal box that carries steel and glass doors
    B.box(-W - .2, 0, D / 2, .4, 3.35, D + .1, WALL, { hard: 1, mat: 'plaster' }).box(W + .2, 0, D / 2, .4, 3.35, D + .1, WALL, { hard: 1, mat: 'plaster' }).box(0, 2.85, D / 2, w + .8, .5, D + .1, WALL, { hard: 1, mat: 'plaster' });
    const n = Math.max(2, Math.round(w / 1.05)); for (let i = 0; i < n; i++) quad(B, -W + w * i / n, -W + w * (i + 1) / n, .05, 2.85, D * .55, '#8aa2ac', { mat: 'glass', fx: [0, 0, 0, 0] }); for (let i = 0; i <= n; i++) bar(B, -W + w * i / n - .035, -W + w * i / n + .035, .04, 2.85, D * .55, .07, '#5b6066'); bar(B, -W, W, 2.2, 2.27, D * .55, .07, '#5b6066'); bar(B, -W, W, .04, .16, D * .55, .07, '#5b6066'); for (const s of [-1, 1]) B.cyl(s * .16, .85, D * .55 + .13, .018, .7, C.steel, { n: 8, b: 0 });
    // thin canopy on two steel posts, lights under it
    B.box(0, 3.08, 1.55, w + 1.7, .16, 2.9, TRIM, { hard: 1, mat: 'concrete' }).box(0, 3.03, 3.0, w + 1.74, .26, .05, shade(c, .8), { hard: 1, mat: 'paint' }); for (const s of [-1, 1]) B.cyl(s * (W + .5), 0, 2.7, .055, 3.08, '#8b8f93', { n: 12, b: 0, mat: 'metal' }).cyl(s * (W + .5), .0, 2.7, .11, .03, '#8b8f93', { n: 12, b: 0, mat: 'metal' }); for (let i = -1; i <= 1; i++) B.cyl(i * w * .3, 3.06, 1.6, .1, .025, '#fff0cf', { n: 12, b: 0, fx: GLOW(3) });
    B.box(0, .055, 1.55, w - .3, .02, 1.1, '#4c4a48', { hard: 1, mat: 'fabric' });
    if (o.label) { const W2 = o.lw || Math.max(3, o.label.length * .5); B.box(0, 3.3, 2.9, W2, .74, .1, shade(c, .62), { r: .015, mat: 'paint' }); B.sign(0, 3.67, 2.955, W2 * .97, .72, A.board(o.label, { w: W2, h: .74, bg: c, fg: '#fdfcf8', sub: o.sub, px: 84, r: .03 }), { glow: .8 }); for (const s of [-1, 1]) B.box(s * W2 * .36, 3.2, 2.86, .05, .14, .05, '#777', { hard: 1 }); }
    out = B.world(0, 0, 2.9);
  }); return out;
}
// food counter set in a wall
function counter(B, A, b, face, at, o) {
  const F = FACES(b)[face], vert = face === 'E' || face === 'W', x = vert ? F[0] : at, z = vert ? at : F[1]; let out;
  B.at(x, 0, z, F[2], 1, () => { const w = o.w || 5, W = w / 2, D = .95; // a small shop front that stands out of the wall: lit inside, counter, sign, awning
    B.box(-W, 0, D / 2, .16, 3.3, D, shade(o.c, .8), { hard: 1, mat: 'paint' }).box(W, 0, D / 2, .16, 3.3, D, shade(o.c, .8), { hard: 1, mat: 'paint' }).box(0, 2.72, D / 2, w + .16, .1, D, '#e9e4d8', { hard: 1 }); quad(B, -W, W, 0, 2.72, .03, '#e6dcc6', { mat: 'tile' }); for (let i = -2; i <= 2; i++) B.box(i * w * .18, 2.68, .5, .5, .04, .12, '#fff1cf', { hard: 1, fx: GLOW(4) });
    B.box(0, 0, D - .18, w - .1, 1.0, .1, shade(o.c, .92), { hard: 1, mat: 'paint' }).box(0, 1.0, D - .25, w, .05, .62, '#3f3d3c', { hard: 1, mat: 'slab', fx: [0, 0, 120, 0] }).box(0, .0, D - .12, w - .1, .12, .04, C.steel, { hard: 1 }); for (const y of [1.45, 1.95]) { B.box(W * .35, y, .2, w * .52, .03, .3, C.steel, { hard: 1 }); const Q = rng(at * 3 + y * 10 | 0); for (let k = 0; k < 9; k++) B.cyl(W * .35 - w * .24 + k * w * .06, y + .03, .2, Q.r(.035, .06), Q.r(.12, .24), Q.pick(['#a33b2c', '#c78b2e', '#4e7a3c', '#d8d4c8', '#7a4a2c', '#355a86']), { n: 9, b: .015 }); }
    awning(B, 0, 3.02, D - .05, w + .3, 1.35, .42, [shade(o.c, .92), '#e9e5da']); B.box(0, 3.0, D - .06, w + .3, .9, .12, shade(o.c, .7), { r: .015, mat: 'paint' }); B.sign(0, 3.45, D + .01, w + .22, .84, A.board(o.name, { w, h: .86, bg: o.c, fg: o.fg || '#fdfcf8', sub: o.sub, px: 80, r: .02 }), { glow: 1.1 }); B.at(-w * .22, 0, .36, 0, 1, () => person(B, { half: 1, top: o.shirt || '#e9e7e0', apron: o.c, chef: 1 })); o.stuff && B.at(w * .12, 1.05, D - .25, 0, 1, () => o.stuff(B)); B.sign(-W + .75, 2.1, .08, 1.0, .92, menu(A, o.menu, o.c)); out = B.world(0, 0, 2.6); }); return out;
}
export function menu(A, L, c) { return A.draw('menu' + L.join(), 150, 140, (g, w, h) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.fillStyle = typeof c === 'string' ? c : '#444'; g.fillRect(0, 0, w, 26); g.fillStyle = '#fff'; g.font = '700 18px Fredoka'; g.textAlign = 'center'; g.fillText('MENU', w / 2, 20); g.font = '600 17px Fredoka'; g.textAlign = 'left'; g.fillStyle = '#4a3a40'; L.slice(0, 5).forEach((t, i) => g.fillText(t, 10, 50 + i * 20)); }); }

function mess(B, b, R) { // white dining hall with blue window frames
  const H = heightOf(b), F = FACES(b); for (const k of ['S', 'N', 'E', 'W']) { const [x, z, ry, L] = F[k], n = Math.round(L / 4.4); B.at(x, 0, z, ry, 1, () => { for (const { u, a, e, ok } of bays(B, b, L, n)) { if (!ok) { quad(B, a, e, 0, H, 0, WALL); continue; } strip(B, a, e, 0, H, [[.6, 2.95, u - .75, u + .75, .3, pane(R, { frame: '#2d6da6', t: .08 })], [3.35, 5.2, u - 1.6, u + 1.6, .3, pane(R, { frame: '#2d6da6', t: .08, n: 4 })]], WALL); B.box(u, 5.28, .3, 3.6, .1, .6, '#2d6da6', { hard: 1, mat: 'paint' }); } quad(B, -L / 2, L / 2, 0, .5, .03, PLINTH, { mat: 'concrete' }); B.box(0, H - .5, .06, L + .1, .14, .16, '#c77a2a', { hard: 1, mat: 'paint' }); }); }
}
export function buildBuildings(B, A, S) {
  const R = rng(77);
  for (const b of BUILDINGS) { const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, H = heightOf(b); solid({ x0: b.x0 - .15, x1: b.x1 + .15, z0: b.z0 - .15, z1: b.z1 + .15, b: 1 }); B.mat('plaster', () => { B.box(cx, .02, cz, w - 1.5, H - .3, d - 1.5, WALL, { hard: 1 }); if (b.style === 'hostel') hostel(B, b, R); else if (b.style === 'ab') academic(B, b, R); else if (b.style === 'ab2') academic(B, b, R, 1); else if (b.style === 'white') white(B, b, R); else mess(B, b, R); }); roof(B, b, R); }
  const by = id => BUILDINGS.find(b => b.id === id), E = (id, f, at, o) => entrance(B, A, by(id), f, at, o);
  const door = (p, ry, to, name) => { DOORS.push({ x: p[0], z: p[2], ry, to, name }); };
  // A and B: glass front to the plaza, white portals, the library and the lounge
  let p; p = E('A', 'S', 1, { label: 'A BLOCK', c: '#3f7fd6', lw: 5, w: 6 }); p = E('B', 'N', 1, { label: 'B BLOCK', c: '#3f7fd6', lw: 5, w: 6 });
  door(E('A', 'W', -36, { label: 'CENTRAL LIBRARY', c: '#b06a3b', lw: 7, w: 4.4 }), -Math.PI / 2, 'library', 'Central Library'); door(E('B', 'W', 26, { label: 'RANGEELA LOUNGE', c: '#d9508a', lw: 7, w: 4.4 }), -Math.PI / 2, 'rangeela', 'Rangeela Lounge');
  E('A', 'E', -38, { label: 'A BLOCK', c: '#3f7fd6' }); E('B', 'E', 38, { label: 'B BLOCK', c: '#3f7fd6' });
  // hostels
  const HN = [['C1', 'S', 33.5, 'C1'], ['C2', 'S', 46, 'C2'], ['C3', 'E', -34, 'C3'], ['C4', 'S', 70, 'C4'], ['C5', 'S', 87, 'C5'], ['D1', 'N', 33.5, 'D1'], ['D2', 'N', 46, 'D2'], ['D3', 'E', 43, 'D3'], ['D4', 'N', 70, 'D4'], ['D5', 'N', 87, 'D5'], ['E1', 'S', 143, 'E1'], ['E2', 'S', 124, 'E2'], ['E3', 'S', 124, 'E3'], ['F1', 'W', -30, 'F1']]; for (const [id, f, at, t] of HN) { const b = by(id), q = E(id, f, at, { label: t, c: '#2e6fb8', lw: 1.9, w: 2.8 }); if (id === 'C5') door(q, 0, 'room', 'Hostel room, C5'); }
  E('M1', 'E', 30, { label: 'M BLOCK', c: '#2fa79b', lw: 4.4 }); E('M1', 'N', -51, { label: 'M', c: '#2fa79b', lw: 1.6, w: 2.8 }); E('H1', 'W', 37, { label: 'H BLOCK', c: '#7f8ba0', lw: 4 }); E('N1', 'N', -104, { label: 'N BLOCK', c: '#4c9c57', lw: 4.4, w: 4.4 }); E('P1', 'S', -104, { label: 'P BLOCK', c: '#4c9c57', lw: 4.4, w: 4.4 }); E('S1', 'E', 104, { label: 'SOLAR ROOF', c: '#f2a02e', lw: 4.6 });
  // outlets in the walls
  const eat = (q, o) => spot({ x: q[0], z: q[2], r: 2.6, icon: o.icon, label: 'Order ' + o.item, act: g => g.order(o), food: o });
  const cup = (c) => (b) => { b.cyl(0, 0, 0, .13, .26, c, { r2: .16, n: 10 }).cyl(.4, 0, .05, .13, .26, '#ffffff', { r2: .16, n: 10 }).rbox(.95, 0, 0, .5, .18, .4, '#ffc93c', { r: .06, n: 1 }); };
  eat(counter(B, A, by('B'), 'W', 44, { name: 'SNAPEATS', c: '#ee8a2d', w: 6, menu: ['Fries', 'Burger', 'Wrap', 'Cold coffee'], stuff: cup('#e2483d') }), { item: 'peri peri fries', icon: '🍟', price: 4, food: 'fries', from: 'SnapEats', say: 'Extra peri peri. Extra tissues too.' });
  eat(counter(B, A, by('B'), 'W', 53, { name: 'HOUSE OF CHOW', c: '#c8362e', w: 6, menu: ['Hakka noodle', 'Manchurian', 'Fried rice', 'Spring roll'], stuff: cup('#2f8f6b') }), { item: 'hakka noodles', icon: '🍜', price: 5, food: 'noodles', from: 'House of Chow', say: 'One plate. Four spoons. Friendship.' });
  eat(counter(B, A, by('N1'), 'N', -118, { name: 'SUBWAY', c: '#2f8f3e', fg: '#ffd83c', w: 6, menu: ['Paneer sub', 'Veggie sub', 'Cookie', 'Cold drink'], stuff: cup('#ffd83c') }), { item: 'a foot-long', icon: '🥪', price: 6, food: 'sub', from: 'Subway, N Block', say: 'All the sauces. Yes, all of them.' });
  eat(counter(B, A, by('N1'), 'N', -90, { name: "DOMINO'S", c: '#2b62a8', w: 6, menu: ['Margherita', 'Farmhouse', 'Garlic bread', 'Lava cake'], stuff: cup('#e2483d') }), { item: 'a slice', icon: '🍕', price: 6, food: 'pizza', from: "Domino's, N Block", say: 'Whose is the last slice? Rock paper scissors.' });
  eat(counter(B, A, by('P1'), 'S', -118, { name: 'GREENOX', c: '#6aa53a', w: 6, menu: ['Salad bowl', 'Fresh juice', 'Sprouts', 'Smoothie'], stuff: cup('#8fd05a') }), { item: 'a green juice', icon: '🥤', price: 4, food: 'juice', from: 'GreeNox', say: 'Healthy phase, day one.' });
  eat(counter(B, A, by('P1'), 'S', -90, { name: 'QUENCH CORNER', c: '#7c5cc4', w: 6, menu: ['Protein shake', 'Banana shake', 'Oats bowl', 'Black coffee'], stuff: cup('#7c5cc4') }), { item: 'a banana shake', icon: '🥛', price: 4, food: 'shake', from: 'Quench Corner', say: 'Shake first, gym later.' });
  eat(counter(B, A, by('E4'), 'W', -54, { name: 'SURYA TUCK SHOP', c: '#f29a2e', w: 6, menu: ['Lays', 'Parle-G', 'Cold drink', 'Maggi pack'], stuff: cup('#ffc93c') }), { item: 'chips', icon: '🍟', price: 2, food: 'chips', from: 'Surya Tuck Shop', say: '"One Lays, please!"' });
  // white portal frames over the plaza, and names on the walls
  B.mat('plaster', () => { for (const x of [-9, 1, 11]) { for (const s of [-1, 1]) B.box(x, 0, s * 7.6, .7, 8.2, .9, WALL, { r: .02 }).box(x, 0, s * 7.6, .78, .4, .98, PLINTH, { hard: 1, mat: 'concrete' }), solid({ x0: x - .45, x1: x + .45, z0: s * 7.6 - .45, z1: s * 7.6 + .45, h: 9 }); B.box(x, 7.6, 0, .7, .95, 16.1, WALL, { r: .02 }); for (let i = -3; i <= 3; i++) B.box(x, 7.57, i * 2, .14, .04, .8, '#ffeccb', { hard: 1, fx: GLOW(3) }); } });
  for (const [id, f, off, t, c] of [['A', 'S', -7, 'A', '#3f7fd6'], ['B', 'N', 7, 'B', '#3f7fd6'], ['C1', 'W', 0, 'C', '#e8663c'], ['D1', 'W', 0, 'D', '#ef7d9b'], ['C5', 'E', 0, 'C5', '#2e6fb8'], ['D5', 'E', 0, 'D5', '#2e6fb8'], ['E1', 'E', 0, 'E', '#4f8fd9'], ['M1', 'W', 0, 'M', '#2fa79b'], ['N3', 'E', 0, 'N', '#4c9c57'], ['P3', 'E', 0, 'P', '#4c9c57'], ['E4', 'W', 0, 'E', '#f2b233'], ['A', 'N', 0, 'A', '#3f7fd6'], ['B', 'S', 0, 'B', '#3f7fd6']]) { const b = by(id), F = FACES(b)[f], H = heightOf(b); B.at(F[0], 0, F[1], F[2], 1, () => { B.sign(off, H - 1.9, b.style[0] === 'a' ? .78 : .03, 2.2, 2.0, A.board(t, { w: 2.2, h: 2, bg: 'none', fg: b.style[0] === 'a' ? '#2a4f80' : '#33475c', px: 70 })); }); }
  // Gobble: white mess with blue T windows and tall letters
  const g = by('G'), gh = heightOf(g), F = FACES(g);
  door(E('G', 'W', 26, { label: 'GOBBLE', c: '#e8663c', lw: 5, w: 4.6 }), -Math.PI / 2, 'gobble', 'Gobble, the mess'); 'GOBBLE'.split('').forEach((c, i) => B.at(g.x0, 0, g.z0 + 3.2, -Math.PI / 2, 1, () => { }));
  B.at(F.N[0], 0, F.N[1], Math.PI, 1, () => { B.box(0, gh + .3, .1, 10, 1.7, .2, '#a9452a', { r: .02 }); for (const s of [-4, 0, 4]) B.box(s, gh - .4, 0, .08, .8, .08, C.steel, { hard: 1 }); B.sign(0, gh + 1.15, .21, 9.8, 1.6, A.board('GOBBLE', { w: 9, h: 1.5, bg: '#d8572f', fg: '#fdfcf8', px: 80, r: .02 }), { glow: 1 }); });
  // colour column pergola behind the mess
  const pc = ['#d9a52c', '#c9682a', '#4d8a4e', '#b5566e', '#36877c']; for (let i = 0; i < 7; i++) for (const z of [49, 58]) { const x = 111 + i * 4; B.cyl(x, 0, z, .2, 4.1, pc[(i + (z > 50 ? 2 : 0)) % 5], { b: .01, n: 18 }).cyl(x, 0, z, .3, .14, CONC, { b: .01, n: 18, mat: 'concrete' }); solid({ x, z, r: .3, h: 5 }); } for (let i = 0; i < 27; i++) B.box(110.6 + i * .96, 4.26, 53.5, .06, .16, 11, '#8d9296', { hard: 1, mat: 'metal' }); for (const z of [49, 58]) B.box(123, 4.06, z, 26, .22, .14, '#7c8185', { hard: 1, mat: 'metal' });
  // colonnades in front of N and P
  B.mat('plaster', () => { for (const [z, s] of [[29.4, 1], [-29.4, -1]]) { for (let i = 0; i <= 13; i++) { const x = -134 + i * 4.62; if (Math.abs(x + 104) < 3.6 || Math.abs(x + 118) < 3.7 || Math.abs(x + 90) < 3.7) continue; B.box(x, 0, z - s * 2.2, .45, 5.6, .45, WALL, { r: .02 }).box(x, 0, z - s * 2.2, .53, .35, .53, PLINTH, { hard: 1, mat: 'concrete' }); solid({ x, z: z - s * 2.2, r: .36, h: 6 }); } B.box(-104, 5.5, z - s * 2.2, 62, .5, .45, WALL, { r: .02 }); for (let i = 0; i < 62; i++) B.box(-134 + i, 5.75, z - s * .4, .09, .24, 4.2, TRIM, { hard: 1, mat: 'concrete' }); } });
  // blue vending corners under the hostels
  vending(B, A, 41.5, -10.9, 0); vending(B, A, 42.9, -10.9, 0, '#e2483d'); vending(B, A, 41.5, 10.9, Math.PI, '#2fa79b'); vending(B, A, 80.9, -11.4, 0, '#f2a02e'); vending(B, A, 118.6, -11, 0); vending(B, A, 107.4, 31.5, -Math.PI / 2, '#ef7d9b');
}
