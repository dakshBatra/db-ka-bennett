// Every block on campus: painted walls with real window holes, glass fronts, rain pipes, air conditioners, and tanks and panels on the roofs.
import { rng, shade, mixc, GLOW } from '../engine/builder.js';
import { BUILDINGS, FH, GH, solid, inR } from './layout.js';
import { C, awning, letters, vending, person } from './props.js'; import { Q } from '../engine/clay.js';
import { spot, DOORS, seat, STEAM } from './registry.js';
import { shelf, ac, plan, pipes, power, HN, NAMES } from './facade.js';

const FACES = (b) => { const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; return { S: [cx, b.z1, 0, b.x1 - b.x0], N: [cx, b.z0, Math.PI, b.x1 - b.x0], E: [b.x1, cz, Math.PI / 2, b.z1 - b.z0], W: [b.x0, cz, -Math.PI / 2, b.z1 - b.z0] }; };
export const heightOf = b => GH + (b.f - 1) * FH;

export const WALL = '#e9e6de', TRIM = '#d6d2c8', FR = '#e4e6e6', FRD = '#3a4048', PLINTH = '#6f6b66', CONC = '#a9a59b';
export const glass = (R) => ({ mat: 'glass', fx: [0, 0, 0, 1 + R.i(254)] }), TINT = ['#7f97a4', '#8aa3ae', '#768e9c'], BLUE = ['#4f86b8', '#4a7fb0', '#5a90c0'];
// flat piece of wall, x0..x1 along the face, y0..y1 up, z out
export function quad(B, x0, x1, y0, y1, z, col, o = {}) { if (x1 - x0 < .002 || y1 - y0 < .002) return; B.emit([x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 1, 2, 0, 2, 3], col, o, null, (x0 + x1) / 2, (y0 + y1) / 2, z); }
export function reveal(B, x0, x1, y0, y1, z0, z1, col, o = {}) { // the four sides of a hole that goes from z0 back to z1, darker towards the back
  const f = (P, n, dk) => B.emit(P, [...n, ...n, ...n, ...n], [0, 1, 2, 0, 2, 3], col, { ...o, dk }, null, (x0 + x1) / 2, y0, z0); f([x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0], [1, 0, 0], [.94, .66, .52, .86]); f([x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1], [-1, 0, 0], [.66, .94, .86, .52]); f([x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1], [0, 1, 0], [.92, .92, .70, .70]); f([x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0], [0, -1, 0], [.48, .48, .74, .74]); }
const drip = (y, p) => .45 + .5 * Math.abs(Math.sin(y * 7.1 + p * 3.3));
// one strip of wall with holes in it. holes: [y0,y1,x0,x1,depth,fill(B,x0,x1,y0,y1,z)] from the ground up
const under = (B, x0, x1, y0, y1, col, o, a) => { const m = Math.max(y0, y1 - 1.15), k = Math.round(a * 255); if (m > y0 + .01) quad(B, x0, x1, y0, m, 0, col, o); quad(B, x0, x1, m, y1, 0, col, { ...o, wv: [1, 1, k, k] }); };   // dark at the top, clean lower down
export function strip(B, x0, x1, y0, y1, holes, col, o) { let y = y0; for (const h of holes) { if (h[0] - y > .3 && h[3] - h[2] < 6) { const p = h[2] - .05, q = h[3] + .05; quad(B, x0, p, y, h[0], 0, col, o); quad(B, q, x1, y, h[0], 0, col, o); under(B, p, q, y, h[0], col, o, drip(h[0], p)); } else quad(B, x0, x1, y, h[0], 0, col, o); quad(B, x0, h[2], h[0], h[1], 0, col, o); quad(B, h[3], x1, h[0], h[1], 0, col, o); reveal(B, h[2], h[3], h[0], h[1], 0, -h[4], h[6] || col, o); h[5](B, h[2], h[3], h[0], h[1], -h[4]); y = h[1]; } if (y1 - y > .3 && y1 > 6) under(B, x0, x1, y, y1, col, o, .85); else quad(B, x0, x1, y, y1, 0, col, o); }
export const bar = (B, x0, x1, y0, y1, z, d, col) => shelf(B, x0, x1, y0, y1, z, z + d, col, { mat: 'paint', nx: x1 - x0 > (y1 - y0) * 4, ny: y1 - y0 > (x1 - x0) * 4 });   // ends of long bars are always hidden
// a frame round a hole: front and the four inner sides
export function ring(B, x0, x1, y0, y1, z0, z1, t, col) { const P = [], N = [], I = [], q = (a, b, c, d, n) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...d); N.push(...n, ...n, ...n, ...n); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }, X0 = x0 + t, X1 = x1 - t, Y0 = y0 + t, Y1 = y1 - t, F = [0, 0, 1], z = z1;
  q([x0, y0, z], [x1, y0, z], [X1, Y0, z], [X0, Y0, z], F); q([x1, y0, z], [x1, y1, z], [X1, Y1, z], [X1, Y0, z], F); q([x1, y1, z], [x0, y1, z], [X0, Y1, z], [X1, Y1, z], F); q([x0, y1, z], [x0, y0, z], [X0, Y0, z], [X0, Y1, z], F);
  q([X0, Y0, z], [X0, Y0, z0], [X0, Y1, z0], [X0, Y1, z], [1, 0, 0]); q([X1, Y0, z0], [X1, Y0, z], [X1, Y1, z], [X1, Y1, z0], [-1, 0, 0]); q([X0, Y0, z], [X1, Y0, z], [X1, Y0, z0], [X0, Y0, z0], [0, 1, 0]); q([X0, Y1, z0], [X1, Y1, z0], [X1, Y1, z], [X0, Y1, z], [0, -1, 0]); B.emit(P, N, I, col, { mat: 'paint' }, null, (x0 + x1) / 2, (y0 + y1) / 2, z); }
// aluminium window: an outer frame, and sliding sashes that run one in front of the other
export function pane(R, o = {}) { return (B, x0, x1, y0, y1, z) => { const c = o.frame || FR, t = o.t || .045, n = o.n || 2, c2 = shade(c, .9), tint = o.tint || R.pick(TINT), g = glass(R), X0 = x0 + t, X1 = x1 - t, Y0 = y0 + t, Y1 = y1 - t - (o.top || 0), w = (X1 - X0) / n; ring(B, x0, x1, y0, y1, z, z + .10, t, c); if (o.top) { quad(B, X0, X1, Y1, y1 - t, z + .03, tint, g); bar(B, X0, X1, Y1 - t / 2, Y1 + t / 2, z, .085, c); }
  for (let i = 0; i < n; i++) { const f = i % 2 ? .055 : .012, a = X0 + w * i - (i % 2 ? .02 : 0), e = X0 + w * (i + 1) + (i % 2 && i < n - 1 ? .02 : 0); quad(B, a, e, Y0, Y1, z + f, tint, g); bar(B, a, a + .045, Y0, Y1, z + f, .03, c2); bar(B, e - .045, e, Y0, Y1, z + f, .03, c2); if (!Q.low) { bar(B, a, e, Y0, Y0 + .045, z + f, .028, c2); bar(B, a, e, Y1 - .04, Y1, z + f, .028, c2); } }
  if (o.grill) { for (let k = 1; k < 7; k++) { const y = y0 + (y1 - y0) * k / 7; bar(B, x0, x1, y - .007, y + .007, z + .15, .014, '#bcbcb6'); } for (const k of [.25, .5, .75]) bar(B, x0 + (x1 - x0) * k - .008, x0 + (x1 - x0) * k + .008, y0, y1, z + .164, .014, '#bcbcb6'); } }; }
// sill with a drip edge, and the concrete shade over a window
const sill = (B, x0, x1, y, out = .11) => { shelf(B, x0 - .09, x1 + .09, y - .065, y + .012, -.02, out, TRIM, { mat: 'concrete', dk: [.86, .86, 1, 1, .8, .8, 1, 1, .8, .8, 1, 1, 1, 1, 1, 1, .5, .5, .5, .5] }); };
const chajja = (B, x0, x1, y, out) => shelf(B, x0, x1, y, y + .085, 0, out, TRIM, { mat: 'concrete', dk: [.82, .82, 1, 1, .8, .8, 1, 1, .8, .8, 1, 1, 1, 1, .84, .84, .5, .5, .66, .66] });
const hp = Math.PI / 2;
function clear(b, wx, wz) { return !BUILDINGS.some(q => q !== b && inR(q, wx, wz, .25)); }
// which bays of a face are open to the air (a wing may lean against the wall)
const bays = (B, b, L, n) => { const st = L / n, A = []; for (let i = 0; i < n; i++) { const u = -L / 2 + st * (i + .5), w = B.world(u, 0, .6); A.push({ i, u, a: u - st / 2, e: u + st / 2, ok: clear(b, w[0], w[2]) }); } return A; };

const vent = (B, x0, x1, y0, y1, z) => { quad(B, x0, x1, y0, y1, z + .01, '#59686f', { mat: 'glass', fx: [0, 0, 0, 1] }); ring(B, x0, x1, y0, y1, z, z + .08, .04, FR); for (let k = 1; k < 4; k++) shelf(B, x0 + .04, x1 - .04, y0 + (y1 - y0) * k / 4 - .008, y0 + (y1 - y0) * k / 4 + .012, z, z + .07, '#a9b4b6', { mat: 'paint', nx: 1 }); };
function hostel(B, A, b, R) {
  const H = heightOf(b), F = FACES(b); let ci = R.i(4);
  for (const k of ['S', 'N', 'E', 'W']) { const [x, z, ry, L] = F[k], n = Math.max(3, Math.round(L / 3.2)), short = L < 11;
    B.at(x, 0, z, ry, 1, () => { const Y = bays(B, b, L, n), p = plan(B, b, k, L, H), wins = [], stacks = [];
      for (const { i, u, a, e, ok } of Y) { if (!ok) { quad(B, a, e, 0, H, 0, WALL); continue; }
        const accent = !short && i % 6 === 2 && !(p.sign !== null && Math.abs(p.sign - u) < L / n / 2 + 1), blind = short ? i !== (n >> 1) : (i === 0 || i === n - 1) && n > 6, col = b.acc[ci % b.acc.length]; if (accent) ci++;
        if (accent) { // a tall recess painted in the block's colour, windows at its back
          const x0 = a + .18, x1 = e - .18, D = .62; p.block(x0 - .06, x1 + .06, GH, H); strip(B, a, e, 0, H, [[GH + .05, H - .5, x0, x1, D, (B, p, q, y0, y1, z) => B.at(0, 0, z, 0, 1, () => { const m = (p + q) / 2; const Ho = []; for (let f = 1; f < b.f; f++) { const y = GH + (f - 1) * FH + .82; Ho.push([y, y + 1.4, m - .7, m + .7, .2, pane(R, { frame: FRD })]); } strip(B, p, q, y0, y1, Ho, col); for (const h of Ho) sill(B, h[2], h[3], h[0], .07); for (let f = 2; f < b.f; f++) B.box(m, GH + (f - 1) * FH - .1, .3, q - p, .16, .6, WALL, { hard: 1, mat: 'plaster' }); }), col]], WALL); continue; }
        const Ho = []; if (!blind) { Ho.push([.95, 2.55, u - .72, u + .72, .32, pane(R, { grill: 1 })]); for (let f = 1; f < b.f; f++) { const y = GH + (f - 1) * FH + .82; Ho.push([y, y + 1.4, u - .62, u + .62, .30, pane(R)]); } }
        else if (!short) { const s = i ? -1 : 1, v = u + s * .72; stacks.push(v - s * .72); for (let f = 0; f < b.f; f++) { const y = f ? GH + (f - 1) * FH + 1.75 : 2.05; Ho.push([y, y + .5, v - .28, v + .28, .24, vent]); } }                 // bathrooms at the ends: small high windows
        const H1 = Ho.filter(h => !p.hidden(h[2], h[3], h[1]) && !p.doors.some(q => h[0] < 3.4 && Math.abs(q[0] - u) < q[1] - 1.7)); strip(B, a, e, 0, H, H1, WALL);
        for (const h of H1) { const low = h[0] < 3; sill(B, h[2], h[3], h[0], blind ? .06 : .11); if (blind) { p.block(h[2] - .1, h[3] + .1, h[0] - .1, h[1] + .05); continue; } chajja(B, h[2] - .15, h[3] + .15, h[1] + .06, low ? .36 : .42); p.block(h[2] - .16, h[3] + .16, h[0] - .08, h[1] + .16); if (!low) wins.push([u, h[0], Math.floor((h[0] - GH) / FH)]); } }
      pipes(B, p, n, { ok: i => Y[i].ok, y1: H + .06, jog: 1, stacks, top: H + 1.4, floors: Array.from({ length: b.f }, (_, f) => f ? GH + (f - 1) * FH + .25 : .55) });
      power(B, p, 3.05, { often: p.door ? .4 : .75 }); const rich = p.R.pick([.10, .22, .34, .46]), fav = p.R.chance(.5) ? 1 : -1;
      for (const [u, y, f] of wins) { if (!p.R.chance(rich * (f > 1 ? 1.15 : .8))) continue; const s = p.R.chance(.72) ? fav : -fav, w = .5, side = [u + s * p.R.r(1.27, 1.33), y + p.R.r(-.45, .35)], low = [u + p.R.r(-.24, .24), y - .10 - p.R.r(.64, .74)];
        for (const [x, v, dn] of p.R.chance(.6) ? [[...side, 0], [...low, 1]] : [[...low, 1], [...side, 0]]) { if (!p.fit(x - w, x + w, v - .3, v + .64)) continue; const free = p.below(x - .3, x + .3, v); ac(B, A, p.R, x, v, { drop: Math.min(free - .05, p.R.pick([.35, .6, 1.1, 1.5])), run: Math.min(free - .04, p.R.r(.7, 1.5)), base: dn ? q => Math.max(0, drip(y, u - .67) * (q - y + 1.15) / 1.15) : undefined }); p.block(x - w - .04, x + w + .04, v - .3, v + .66); break; } }
      const o = Y.filter(q => q.ok); if (!o.length) return; const A0 = o[0].a, E0 = o[o.length - 1].e, m = (A0 + E0) / 2, W = E0 - A0; for (let f = 1; f < b.f; f++) quad(B, A0, E0, GH + (f - 1) * FH - .035, GH + (f - 1) * FH, .005, shade(WALL, .72)); quad(B, A0, E0, 0, .5, .035, PLINTH, { mat: 'concrete' }); B.box(m, .5, .02, W, .035, .05, shade(PLINTH, 1.15), { hard: 1, mat: 'concrete' });
    }); }
}
export function curtain(R, tint, o = {}) { // glass wall with fine mullions; floors show as darker bands
  return (B, x0, x1, y0, y1, z) => { const w = x1 - x0, n = Math.max(1, Math.round(w / 1.25)), st = w / n; const lv = []; for (let y = o.base ?? GH; y < y1 - .3; y += FH) lv.push(y); if (!lv.length || lv[0] > y0 + .1) lv.unshift(y0);
    lv.forEach((y, f) => { const a = Math.max(y0, y), e = Math.min(y1, f + 1 < lv.length ? lv[f + 1] : y1); if (e - a < .1) return; const sp = o.nosp ? a : Math.min(e, a + .55); if (!o.nosp) { quad(B, x0, x1, a, sp, z + .01, shade(tint[0], .62), { mat: 'paint', fx: [0, 0, 160, 0] }); bar(B, x0, x1, sp - .03, sp + .03, z, .07, o.fr || '#c9ced2'); } for (let i = 0; i < n; i++) quad(B, x0 + st * i, x0 + st * (i + 1), sp, e, z + .01, R.pick(tint), glass(R)); bar(B, x0, x1, e - .035, e + .035, z, .08, o.fr || '#c9ced2'); const mid = sp + (e - sp) * .70; bar(B, x0, x1, mid - .02, mid + .02, z, .06, o.fr || '#c9ced2'); });
    for (let i = 0; i <= n; i++) bar(B, x0 + st * i - .03, x0 + st * i + .03, y0, y1, z, .09, o.fr || '#c9ced2'); }; }
function academic(B, b, R, tint) {
  const H = heightOf(b), F = FACES(b), T = tint ? ['#5a9a9c', '#549294', '#62a3a4'] : BLUE; for (const k of ['S', 'N', 'E', 'W']) { const [x, z, ry, L] = F[k], n = Math.max(2, Math.round(L / 6.6));
    B.at(x, 0, z, ry, 1, () => { const Y = bays(B, b, L, n), pl = plan(B, b, k, L, H); for (const { i, u, a, e, ok } of Y) { if (!ok) { quad(B, a, e, 0, H, 0, WALL); continue; } const x0 = a + .32, x1 = e - .32, kind = (i + (k === 'E' || k === 'N' ? 1 : 0)) % 4;
        const ground = [.42, GH - .45, x0, x1, .55, curtain(R, ['#6f8d9c', '#7896a4'], { nosp: 1, base: 99, fr: FRD })];
        if (kind === 1) { // sun louvres over a dark strip window
          strip(B, a, e, 0, H, [ground, [GH + .1, H - .7, x0, x1, .5, (B, p, q, y0, y1, z) => { curtain(R, ['#5f7480', '#68808c'], { fr: '#8b9298' })(B, p, q, y0, y1, z); for (let y = y0 + .12; y < y1 - .1; y += .36) B.box((p + q) / 2, y, z + .36, q - p, .035, .24, '#c4c6c4', { hard: 1, mat: 'metal', rx: .45 }); for (const s of [.02, .34, .66, .98]) bar(B, p + (q - p) * s - .03, p + (q - p) * s + .03, y0, y1, z + .22, .06, '#a9adad'); }]], WALL); }
        else if (kind === 3) { // glass box that stands out of the wall
          strip(B, a, e, 0, H, [ground], WALL); const y0 = GH + .25, y1 = H - 1.0, D = .95; B.box(u, y0 - .22, D / 2, x1 - x0 + .3, .22, D + .12, WALL, { hard: 1, mat: 'plaster' }).box(u, y1, D / 2, x1 - x0 + .3, .24, D + .12, WALL, { hard: 1, mat: 'plaster' }); curtain(R, T)(B, x0, x1, y0, y1, D - .02); for (const s of [-1, 1]) B.at(s < 0 ? x0 : x1, 0, D / 2, s * hp, 1, () => curtain(R, T)(B, -D / 2, D / 2, y0, y1, 0)); }
        else strip(B, a, e, 0, H, [ground, [GH + .05, H - .7, x0, x1, .44, curtain(R, T)]], WALL); quad(B, a, e, 0, .42, .03, PLINTH, { mat: 'concrete' }); sill(B, x0, x1, .42, .10); if (kind !== 3) sill(B, x0 + .02, x1 - .02, GH + (kind === 1 ? .1 : .05), .12); pl.block(x0 - .12, x1 + .12, .3, H - .7); }
      pipes(B, pl, n, { ok: i => Y[i].ok, y1: H - .6, top: 'in', wall: null });
      const ok = Y.filter(q => q.ok); if (ok.length) { const p = ok[0].a, q = ok[ok.length - 1].e; B.box((p + q) / 2, H - .62, .35, q - p + .1, .62, .78, WALL, { r: .03, mat: 'plaster' }); quad(B, p, q, GH - .3, GH - .27, .004, shade(WALL, .7)); } }); }
}
function white(B, A, b, R) {
  const H = heightOf(b), F = FACES(b); for (const k of ['S', 'N', 'E', 'W']) { const [x, z, ry, L] = F[k], n = Math.max(2, Math.round(L / 3.7));
    B.at(x, 0, z, ry, 1, () => { const Y = bays(B, b, L, n), p = plan(B, b, k, L, H), front = b.id + k === 'N1N' || b.id + k === 'P1S', busy = p.R.pick([.10, .2, .34]); for (const { i, u, a, e, ok } of Y) { if (!ok) { quad(B, a, e, 0, H, 0, WALL); continue; } const w = (e - a) / 2 - .42, Ho = []; for (let f = 0; f < b.f; f++) { const y = f ? GH + (f - 1) * FH + .8 : .9; Ho.push([y, y + (f ? 1.55 : 1.85), u - w, u + w, .34, pane(R, { n: 3, top: .42, frame: FRD })]); } const H1 = Ho.filter(h => !p.hidden(h[2], h[3], h[1])); strip(B, a, e, 0, H, H1, WALL);
        H1.forEach((h, f) => { const top = h[1] + .145; sill(B, h[2], h[3], h[0]); chajja(B, h[2] - .2, h[3] + .2, h[1] + .06, .6); p.block(h[2] - .22, h[3] + .22, h[0] - .08, top + .01);
          if (h[1] + 1.3 < H && !p.doors.some(q => Math.abs(q[0] - u) < q[1] + .5) && p.R.chance(busy) && !(p.sign !== null && Math.abs(p.sign - u) < 1.9 && f === b.f - 2)) ac(B, A, p.R, u + p.R.r(-1, 1) * (w - .5), top, { stand: 1, wall: null }); });       // these stand on the shade of the window below
        shelf(B, e - .17, e + .17, 0, H - .1, 0, .19, shade(WALL, .97), { mat: 'plaster' }); }
      if (!front) { pipes(B, p, n, { ok: i => Y[i].ok, y1: H + .06, z: .30, wall: null }); power(B, p, 3.2, { often: .6 }); }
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
    B.box(0, 3.08, 1.55, w + 1.7, .16, 2.9, TRIM, { hard: 1, mat: 'paint' }).box(0, 3.03, 3.0, w + 1.74, .26, .05, shade(c, .8), { hard: 1, mat: 'paint' }); for (const s of [-1, 1]) B.cyl(s * (W + .5), 0, 2.7, .055, 3.08, '#8b8f93', { n: 12, b: 0, mat: 'metal' }).cyl(s * (W + .5), .0, 2.7, .11, .03, '#8b8f93', { n: 12, b: 0, mat: 'metal' }); for (let i = -1; i <= 1; i++) B.cyl(i * w * .3, 3.06, 1.6, .1, .025, '#fff0cf', { n: 12, b: 0, fx: GLOW(3) });
    B.box(0, .055, 1.55, w - .3, .02, 1.1, '#4c4a48', { hard: 1, mat: 'fabric' });
    if (o.label) { const W2 = o.lw || Math.max(3, o.label.length * .5); B.box(0, 3.3, 2.9, W2, .74, .1, shade(c, .62), { r: .015, mat: 'paint' }); B.sign(0, 3.67, 2.955, W2 * .97, .72, A.board(o.label, { w: W2, h: .74, bg: c, fg: '#fdfcf8', sub: o.sub, px: 84, r: .03 }), { glow: .8 }); for (const s of [-1, 1]) B.box(s * W2 * .36, 3.2, 2.86, .05, .14, .05, '#777', { hard: 1 }); }
    out = B.world(0, 0, 2.9);
  }); return out;
}
// what stands on a shelf: jars, cans, bottles, boxes and packets in small groups of the same kind, as people really stack them
function goods(B, Q, x0, x1, y, z) {
  const C2 = ['#a33b2c', '#c78b2e', '#4e7a3c', '#d8d4c8', '#7a4a2c', '#355a86', '#c9a24a', '#8c2f3a', '#e3ddd0']; let x = x0 + .04, last = -1;
  while (x < x1 - .1) { let k = Q.i(5); if (k === last) k = (k + 1) % 5; last = k; const c = Q.pick(C2), e = Q.pick(C2), n = Q.i(3) + 2; for (let i = 0; i < n && x < x1 - .1; i++) {
    if (k === 0) { B.cyl(x + .05, y, z, .048, .13, '#d9cdb0', { n: 10, b: .008, mat: 'paint', fx: [0, 0, 190, 0] }).cyl(x + .05, y + .13, z, .05, .03, c, { n: 10, b: .006 }); x += .115; }                 // jar with a lid
    else if (k === 1) { for (const r of [0, 1]) B.cyl(x + .036, y + r * .122, z + .02, .033, .118, c, { n: 9, b: .006, mat: 'metal' }); x += .075; }                                                    // cans, two high
    else if (k === 2) { B.cyl(x + .04, y, z, .036, .19, c, { n: 9, b: .012 }).cyl(x + .04, y + .18, z, .014, .07, shade(c, .8), { n: 7, b: 0 }).cyl(x + .04, y + .25, z, .017, .02, e, { n: 7, b: 0 }); x += .09; }  // bottle
    else if (k === 3) { const h = .16 + (i % 2) * .03; B.box(x + .055, y, z, .1, h, .16, c, { hard: 1 }).box(x + .055, y + h * .3, z + .081, .1, h * .35, .003, e, { hard: 1 }); x += .108; }              // carton with a band
    else { B.box(x + .07, y + .005, z, .12, .17, .045, c, { r: .018, rx: -.12 }).box(x + .07, y + .055, z + .022, .07, .06, .012, '#efe9dc', { r: .004, rx: -.12 }); x += .125; } }                         // packet leaning back
    x += Q.r(.03, .1); }
}
// what a small kitchen counter really has: a bottle fridge at the back, a till, a jar with straws, a gas ring with a pot
function gear(B, Q, w, D, c) {
  const W = w / 2, x = W - .5; B.box(x, 0, .3, .64, 1.36, .5, '#e4e3de', { hard: 1, mat: 'paint' }).box(x, .12, .556, .54, 1.14, .012, '#22282b', { hard: 1, mat: 'paint', fx: [0, 0, 200, 0] }).box(x, 1.27, .56, .6, .08, .02, shade(c, .9), { hard: 1, mat: 'paint' }).box(x + .25, .55, .575, .02, .34, .02, '#b9bdc0', { hard: 1, mat: 'metal' });
  B.box(-W * .12, 1.05, D - .28, .3, .09, .26, '#2c2f31', { r: .012 }).box(-W * .12, 1.13, D - .3, .27, .2, .02, '#1f2528', { hard: 1, rx: -.35, fx: [0, 0, 170, 0] });
  B.cyl(-W * .88, 1.05, D - .2, .045, .13, '#cfd3d2', { n: 10, b: .006, mat: 'metal' }); for (let i = 0; i < 5; i++) B.rod([-W * .88 + Math.cos(i * 1.3) * .02, 1.1, D - .2 + Math.sin(i * 1.3) * .02], [-W * .88 + Math.cos(i * 1.3) * .05, 1.29, D - .2 + Math.sin(i * 1.3) * .05], .005, i % 2 ? '#d8483c' : '#f1efe8', { n: 4 });
  B.box(W * .62, 1.05, D - .3, .5, .07, .34, '#5c6063', { r: .01, mat: 'metal' }).cyl(W * .62, 1.12, D - .3, .15, .17, '#b7babb', { n: 16, b: .015, mat: 'metal' }).cyl(W * .62, 1.29, D - .3, .155, .018, '#a4a8a9', { n: 16, b: .004, mat: 'metal' }).cyl(W * .62, 1.306, D - .3, .02, .03, '#2a2a2a', { n: 8, b: .006 });
}
// food counter set in a wall
function counter(B, A, b, face, at, o) {
  const F = FACES(b)[face], vert = face === 'E' || face === 'W', x = vert ? F[0] : at, z = vert ? at : F[1]; let out;
  B.at(x, 0, z, F[2], 1, () => { const w = o.w || 5, W = w / 2, D = .95; // a small shop front that stands out of the wall: lit inside, counter, sign, awning
    B.box(-W, 0, D / 2, .16, 3.3, D, shade(o.c, .8), { hard: 1, mat: 'paint' }).box(W, 0, D / 2, .16, 3.3, D, shade(o.c, .8), { hard: 1, mat: 'paint' }).box(0, 2.72, D / 2, w + .16, .1, D, '#e9e4d8', { hard: 1 }); quad(B, -W, W, 0, 2.72, .03, '#e6dcc6', { mat: 'tile' }); for (let i = -2; i <= 2; i++) B.box(i * w * .18, 2.68, .5, .5, .04, .12, '#fff1cf', { hard: 1, fx: GLOW(4) });
    B.box(0, 0, D - .18, w - .1, 1.0, .1, shade(o.c, .92), { hard: 1, mat: 'paint' }).box(0, 1.0, D - .25, w, .05, .62, '#3f3d3c', { hard: 1, mat: 'slab', fx: [0, 0, 120, 0] }).box(0, .0, D - .12, w - .1, .12, .04, C.steel, { hard: 1 }); for (const y of [1.45, 1.95]) { B.box(W * .35, y, .2, w * .52, .03, .3, C.steel, { hard: 1 }); const Q = rng(at * 3 + y * 10 | 0); goods(B, Q, W * .35 - w * .25, W * .35 + w * .25, y + .015, .2); } gear(B, rng(at * 5 | 0), w, D, o.c);
    awning(B, 0, 3.02, D - .05, w + .3, 1.35, .42, [shade(o.c, .92), '#e9e5da']); B.box(0, 3.0, D - .06, w + .3, .9, .12, shade(o.c, .7), { r: .015, mat: 'paint' }); B.sign(0, 3.45, D + .01, w + .22, .84, A.board(o.name, { w, h: .86, bg: o.c, fg: o.fg || '#fdfcf8', sub: o.sub, px: 80, r: .02 }), { glow: 1.1 }); B.at(-w * .22, 0, .36, 0, 1, () => person(B, { half: 1, top: o.shirt || '#e9e7e0', apron: o.c, chef: 1 })); o.stuff && B.at(w * .12, 1.05, D - .25, 0, 1, () => o.stuff(B)); B.sign(-W + .75, 2.1, .08, 1.0, .92, menu(A, o.menu, o.c)); out = B.world(0, 0, 2.6); }); return out;
}
export function menu(A, L, c) { return A.draw('menu' + L.join(), 150, 140, (g, w, h) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.fillStyle = typeof c === 'string' ? c : '#444'; g.fillRect(0, 0, w, 26); g.fillStyle = '#fff'; g.font = '700 18px Fredoka'; g.textAlign = 'center'; g.fillText('MENU', w / 2, 20); g.font = '600 17px Fredoka'; g.textAlign = 'left'; g.fillStyle = '#4a3a40'; L.slice(0, 5).forEach((t, i) => g.fillText(t, 10, 50 + i * 20)); }); }

function mess(B, A, b, R) { // white dining hall with blue window frames
  const H = heightOf(b), F = FACES(b); for (const k of ['S', 'N', 'E', 'W']) { const [x, z, ry, L] = F[k], n = Math.round(L / 4.4); B.at(x, 0, z, ry, 1, () => { const Y = bays(B, b, L, n), p = plan(B, b, k, L, H); for (const { u, a, e, ok } of Y) { if (!ok) { quad(B, a, e, 0, H, 0, WALL); continue; } strip(B, a, e, 0, H, [[.6, 2.95, u - .75, u + .75, .38, pane(R, { frame: '#2d6da6', t: .06 })], [3.35, 5.2, u - 1.6, u + 1.6, .38, pane(R, { frame: '#2d6da6', t: .06, n: 4 })]], WALL); shelf(B, u - 1.8, u + 1.8, 5.28, 5.38, 0, .6, '#2d6da6', { mat: 'paint' }); sill(B, u - .75, u + .75, .6); sill(B, u - 1.6, u + 1.6, 3.35); p.block(u - .9, u + .9, .5, 3); p.block(u - 1.82, u + 1.82, 3.2, 5.45); }
    pipes(B, p, n, { ok: i => Y[i].ok, y1: H + .06, z: .2 }); power(B, p, 3.12, { often: .8 }); for (let i = 1; i < n; i++) { const x = -L / 2 + L / n * i + p.R.r(-.12, .12); if (!p.doors.length && p.R.chance(k === 'W' ? .15 : .42) && p.fit(x - .5, x + .5, 1.9, 3.02)) { ac(B, A, p.R, x, 2.32, { drop: p.R.r(.5, 1.7), run: p.R.r(.7, 1.6) }); p.block(x - .5, x + .5, 1.9, 3.1); } } quad(B, -L / 2, L / 2, 0, .5, .03, PLINTH, { mat: 'concrete' }); B.box(0, H - .5, .06, L + .1, .14, .16, '#c77a2a', { hard: 1, mat: 'paint' }); }); }
}
export function buildBuildings(B, A, S) {
  const R = rng(77);
  for (const b of BUILDINGS) { const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, H = heightOf(b); solid({ x0: b.x0 - .15, x1: b.x1 + .15, z0: b.z0 - .15, z1: b.z1 + .15, b: 1 }); B.mat('plaster', () => { B.box(cx, .02, cz, w - 2.4, H - .3, d - 2.4, WALL, { hard: 1 }); if (b.style === 'hostel') hostel(B, A, b, R); else if (b.style === 'ab') academic(B, b, R); else if (b.style === 'ab2') academic(B, b, R, 1); else if (b.style === 'white') white(B, A, b, R); else mess(B, A, b, R); }); roof(B, b, R); }
  const by = id => BUILDINGS.find(b => b.id === id), E = (id, f, at, o) => entrance(B, A, by(id), f, at, o);
  const door = (p, ry, to, name) => { DOORS.push({ x: p[0], z: p[2], ry, to, name }); };
  // A and B: glass front to the plaza, white portals, the library and the lounge
  let p; p = E('A', 'S', 1, { label: 'A BLOCK', c: '#3f7fd6', lw: 5, w: 6 }); p = E('B', 'N', 1, { label: 'B BLOCK', c: '#3f7fd6', lw: 5, w: 6 });
  door(E('A', 'W', -36, { label: 'CENTRAL LIBRARY', c: '#b06a3b', lw: 7, w: 4.4 }), -Math.PI / 2, 'library', 'Central Library'); door(E('B', 'W', 26, { label: 'RANGEELA LOUNGE', c: '#d9508a', lw: 7, w: 4.4 }), -Math.PI / 2, 'rangeela', 'Rangeela Lounge');
  E('A', 'E', -38, { label: 'A BLOCK', c: '#3f7fd6' }); E('B', 'E', 38, { label: 'B BLOCK', c: '#3f7fd6' });
  // hostels
  for (const [id, f, at, t] of HN) { const b = by(id), q = E(id, f, at, { label: t, c: '#2e6fb8', lw: 1.9, w: 2.8 }); if (id === 'C5') door(q, 0, 'room', 'Hostel room, C5'); }
  E('M1', 'E', 30, { label: 'M BLOCK', c: '#2fa79b', lw: 4.4 }); E('M1', 'N', -51, { label: 'M', c: '#2fa79b', lw: 1.6, w: 2.8 }); E('H1', 'W', 37, { label: 'H BLOCK', c: '#7f8ba0', lw: 4 }); E('N1', 'N', -104, { label: 'N BLOCK', c: '#4c9c57', lw: 4.4, w: 4.4 }); E('P1', 'S', -104, { label: 'P BLOCK', c: '#4c9c57', lw: 4.4, w: 4.4 }); E('I1', 'S', 94, { label: 'INNOVATION HUB', c: '#3f7fd6', lw: 6, w: 6 }); E('I2', 'W', 300, { label: 'RESEARCH', c: '#7f8ba0', lw: 4 }); E('I3', 'E', 306, { label: 'START-UP LAB', c: '#2fa79b', lw: 5 }); E('S1', 'E', 104, { label: 'SOLAR ROOF', c: '#f2a02e', lw: 4.6 });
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
  for (const [id, f, off, t, c] of NAMES) { const b = by(id), F = FACES(b)[f], H = heightOf(b); B.at(F[0], 0, F[1], F[2], 1, () => { const up = b.style[0] === 'a'; if (up) B.keep = 1, B.mat('metal', () => { for (const s of [-.5, .5]) B.box(off + s, H + .3, .16, .07, 1.75, .07, '#6c7174', { hard: 1 }).rod([off + s, H + 1.75, .13], [off + s, H + .3, -.75], .025, '#6c7174', { n: 5 }); for (const y of [.98, 1.82]) B.box(off, H + y, .21, 1.5, .05, .05, '#6c7174', { hard: 1 }); }), B.keep = 0;   // on the glass blocks the letter stands on the roof edge, on a small steel frame
    B.sign(off, H + (up ? 1.45 : -1.9), up ? .25 : .03, 2.2, 2.0, A.board(t, { w: 2.2, h: 2, bg: 'none', fg: b.style[0] === 'a' ? '#2a4f80' : '#33475c', px: 70 })); }); }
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
