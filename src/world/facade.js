// What hangs on the walls: sun shades, air conditioners, rain and waste pipes, wires. Each wall is planned first, so nothing lands on a door, a sign, a window or a wing of the next house.
import { rng, shade } from '../engine/builder.js'; import { Q } from '../engine/clay.js'; import { BUILDINGS, FH, GH, inR } from './layout.js';
const hp = Math.PI / 2;
// a box against the wall, without the side nobody can see
export function shelf(B, x0, x1, y0, y1, z0, z1, col, o = {}) {
  const P = [], N = [], I = [], f = (a, b, c, d, n) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...d); N.push(...n, ...n, ...n, ...n); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]); if (!o.nx) { f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]); f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]); } if (!o.ny) { f([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]); f([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]); }
  return B.emit(P, N, I, col, o, null, (x0 + x1) / 2, (y0 + y1) / 2, z1);
}
// dirt or rust running down from y1 to y0: strongest in the middle, nothing at the edges. base(y) = what the wall already has there
function run(B, x, w, y0, y1, a, rust, col, base = () => 0) { const P = [], N = [], W = [], X = []; for (const [y, k] of [[y1, 1], [y1 - (y1 - y0) * .45, .62], [y0, 0]]) for (const s of [-1, 0, 1]) { const b = base(y); P.push(x + s * w / 2, y, .007); N.push(0, 0, 1); W.push(Math.round(255 * Math.min(1, s ? b : b + a * k))); X.push(s ? 0 : rust ? 3 : 0); } const I = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const p = j * 3 + i; I.push(p + 3, p + 4, p + 1, p + 3, p + 1, p); } B.on('mid', () => B.emit(P, N, I, col, { mat: 'plaster', wv: W, xv: X }, null, x, y0, 0)); }

// ---- air conditioner outside unit: x middle, y bottom
const fan = (A, k) => A.draw('acfan' + k, 192, 132, (g, w, h) => {
  g.fillStyle = ['#d6d4cc', '#cfccc0', '#dcdbd6'][k]; g.fillRect(0, 0, w, h); const cx = k === 1 ? w * .60 : w * .40, cy = h / 2, r = h * .42; const G = g.createRadialGradient(cx, cy, r * .1, cx, cy, r); G.addColorStop(0, '#26282b'); G.addColorStop(.8, '#35383b'); G.addColorStop(1, '#1b1d1f'); g.fillStyle = G; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.fillStyle = '#565a5d'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r * .88, i * 2.094 + .4, i * 2.094 + 1.5); g.fill(); } g.strokeStyle = '#c4c3bd'; g.lineWidth = 1.7; for (let q = .24; q < 1.01; q += .125) { g.beginPath(); g.arc(cx, cy, r * q, 0, 7); g.stroke(); } g.lineWidth = 2.4; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * .2, cy + Math.sin(a) * r * .2); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); } g.fillStyle = '#b9b8b1'; g.beginPath(); g.arc(cx, cy, r * .2, 0, 7); g.fill();
  const sx = k === 1 ? 8 : w * .76, sw = w * .19; g.fillStyle = 'rgba(60,60,55,.55)'; for (let i = 0; i < 9; i++) g.fillRect(sx, h * .16 + i * h * .078, sw, 3.2); g.strokeStyle = 'rgba(70,68,60,.6)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3); const D = g.createLinearGradient(0, h * .55, 0, h); D.addColorStop(0, 'rgba(96,82,58,0)'); D.addColorStop(1, 'rgba(96,82,58,.42)'); g.fillStyle = D; g.fillRect(0, 0, w, h); });
export function ac(B, A, R, x, y, o = {}) {
  if (o.stand) y += .05; const w = R.r(.78, .90), h = R.r(.53, .60), d = R.r(.27, .32), z0 = .13, z1 = z0 + d, k = R.i(3), c = shade(['#d6d4cc', '#cfccc0', '#dcdbd6'][k], R.r(.90, 1.02)), s = o.side || (R.chance(.5) ? 1 : -1), tone = R.pick(['#c9c5ba', '#dad8d0', '#8f8c84']), rust = R.pick(['#8a8a86', '#7c6a58', '#94918a']);
  B.on('mid', () => { B.mat('paint', () => shelf(B, x - w / 2, x + w / 2, y, y + h, z0, z1, c)); B.sign(x, y + h / 2, z1 + .004, w * .985, h * .985, fan(A, k)); });
  if (o.stand) B.on('fine', () => { for (const q of [-1, 1]) shelf(B, x + q * w * .34 - .03, x + q * w * .34 + .03, y, y + .06, .16, z1 + .01, '#55565a', { mat: 'metal' }); }); else for (const q of [-1, 1]) { const X = x + q * w * .34; B.on(Q.low ? 'fine' : 'mid', () => shelf(B, X - .018, X + .018, y - .045, y, 0, z1 + .03, rust, { mat: 'metal' })); B.on('fine', () => shelf(B, X - .018, X + .018, y - .26, y - .045, 0, .035, rust, { mat: 'metal' })); }
  const e = x + s * w / 2, up = o.up ?? R.chance(.5) ? .16 : -.12; B.on('fine', () => { B.tube([[e - s * .02, y + h * .3, z0 + .1], [e + s * .07, y + h * .3, z0 + .08], [e + s * .09, y + h * .3 + up, .05], [e + s * .07, y + h * .3 + up * 1.7, -.02]], .021, tone, { n: 5 }); });
  const L = o.drop || .5; if (!o.stand) B.on('fine', () => B.tube([[x - s * .12, y + .01, .2], [x - s * .12, y - .08, .12], [x - s * .12, y - .12, .022], [x - s * .12, y - L, .022]], .010, '#b8b6ae', { n: 3 }));
  if (o.wall !== null) run(B, x - s * .12, .56, y - (o.run || .6), y + .04, R.r(.35, .8), R.chance(.6), o.wall || '#e9e6de', o.base);
}

// ---- pipes. y1 = where it leaves the roof
const PC = ['#c7c3b8', '#b7b4aa', '#d5d2c9', '#9a9c9b'];
export function rainPipe(B, R, x, y1, o = {}) {
  const c = o.c || R.pick(PC), r = o.r || R.r(.046, .056), z = o.z || .115, j = o.jog || 0, yj = o.yj || 3.1, P = [], bend = R.chance(.6); if (o.top === 'in') P.push([x, y1, z]); else { P.push([x, y1, -.03], [x, y1 - .02, z * .8], [x, y1 - .16, z]); }
  if (j) P.push([x, yj + .16, z], [x + j, yj - .16, z]); const X = x + j; if (bend) P.push([X, .26, z], [X, .12, z + .14]); else P.push([X, -.02, z]);
  B.on('mid', () => { B.tube(P, r, c, { n: 7 }); if (o.top !== 'in' && R.chance(.55)) shelf(B, x - .14, x + .14, y1 - .24, y1 + .02, 0, z + .13, shade(c, .96)); if (!bend) shelf(B, X - .16, X + .16, 0, .085, 0, .30, '#8d8a83', { mat: 'concrete' }); });
  B.on('fine', () => { for (let y = 1.1 + R() * .5; y < y1 - .4; y += 2.05) { const q = j && y > yj ? x : X; if (j && Math.abs(y - yj) < .3) continue; shelf(B, q - r - .045, q + r + .045, y, y + .045, z > .25 ? .18 : 0, z + r + .012, shade(c, .78), { mat: 'metal' }); shelf(B, q - r - .012, q + r + .012, y + .3, y + .42, z - r, z + r + .010, shade(c, .95)); } });
  if (R.chance(.5) && o.wall !== null) run(B, X + R.r(-.08, .08), .5, 1.0, R.r(2.4, 3.2), R.r(.3, .7), R.chance(.3), o.wall || '#e9e6de');
}
// bathroom waste: a thick and a thin pipe with a branch from every floor, open above the roof edge
export function stack(B, R, x, top, floors, o = {}) {
  const c = R.pick(['#d2cfc6', '#b9b6ad', '#8e9294']), c2 = R.pick(['#d2cfc6', '#c3c0b7']), z = .135, a = x - .09, e = x + .11;
  B.on('mid', () => { B.tube([[a, -.02, z], [a, top, z]], .058, c, { n: 7 }); B.tube([[e, -.02, z - .02], [e, floors[floors.length - 1] + .5, z - .02], [e, floors[floors.length - 1] + .6, -.02]], .03, c2, { n: 6 }); shelf(B, a - .17, e + .13, 0, .10, 0, .32, '#8d8a83', { mat: 'concrete' }); });
  B.on('fine', () => { B.cyl(a, top, z, .058, .03, shade(c, .8), { n: 7, b: 0 }).cyl(a, top + .06, z, .085, .035, shade(c, .8), { n: 7, b: 0 }); for (const s of [-1, 1]) B.box(a + s * .05, top + .02, z, .012, .06, .012, shade(c, .8), { hard: 1 });
    for (const y of floors) { shelf(B, a - .068, a + .068, y - .08, y + .10, 0, z + .070, shade(c, .93)); B.tube([[a - .20, y + .22, -.02], [a - .20, y + .20, .06], [a, y, z]], .034, c, { n: 5 }); B.tube([[e + .13, y + .36, -.02], [e + .13, y + .34, .05], [e, y + .2, z - .02]], .02, c2, { n: 4 }); shelf(B, a - .10, e + .06, y + 1.2, y + 1.245, 0, z + .062, shade(c, .74), { mat: 'metal' }); } });
  run(B, x, .7, .8, floors[0] + .2, R.r(.4, .8), 0, '#e9e6de');
}
// thin wires along the wall in pieces, and a grey box where they come down
export function wires(B, R, x0, x1, y, boxAt) { const c = R.pick(['#5d5f60', '#c9c6bc', '#7d7a73']); B.on('fine', () => { for (let x = x0; x < x1 - .1;) { const e = Math.min(x1, x + 6); B.tube([[x, y, .02], [(x + e) / 2, y - .012, .02], [e, y, .02]], .013, c, { n: 3 }); if (!Q.low) B.tube([[x, y - .05, .02], [x + (e - x) * .5, y - .085, .02], [e, y - .05, .02]], .008, '#3c3d3e', { n: 3 }); x = e; } if (boxAt !== undefined) B.tube([[boxAt, y, .024], [boxAt, 1.6, .024]], .016, c, { n: 4 }); });
  if (boxAt !== undefined) B.on('mid', () => { const w = R.r(.17, .24); shelf(B, boxAt - w, boxAt + w, 1.02, 1.62, 0, .17, '#8c9190', { mat: 'paint' }); B.on('fine', () => { shelf(B, boxAt - w + .025, boxAt + w - .025, 1.045, 1.595, .17, .178, '#9aa09e', { mat: 'paint' }); shelf(B, boxAt + w * .55, boxAt + w * .7, 1.28, 1.36, .178, .20, '#4a4d4e', { mat: 'metal' }); }); }); }

// ---- the plan of one wall
export const HN = [['C1', 'S', 33.5, 'C1'], ['C2', 'S', 46, 'C2'], ['C3', 'E', -34, 'C3'], ['C4', 'S', 70, 'C4'], ['C5', 'S', 87, 'C5'], ['D1', 'N', 33.5, 'D1'], ['D2', 'N', 46, 'D2'], ['D3', 'E', 43, 'D3'], ['D4', 'N', 70, 'D4'], ['D5', 'N', 87, 'D5'], ['E1', 'S', 143, 'E1'], ['E2', 'S', 124, 'E2'], ['E3', 'S', 124, 'E3'], ['F1', 'W', -30, 'F1'], ['C6', 'E', -205, 'C6'], ['C7', 'S', -29, 'C7'], ['C8', 'W', -205, 'C8'], ['C9', 'E', -205, 'C9'], ['C10', 'S', 71, 'C10'], ['C11', 'W', -205, 'C11'], ['C12', 'S', 143, 'C12'], ['D6', 'S', 94, 'D6']];
export const NAMES = [['A', 'S', -7, 'A', '#3f7fd6'], ['B', 'N', 7, 'B', '#3f7fd6'], ['C1', 'W', 0, 'C', '#e8663c'], ['D1', 'W', 0, 'D', '#ef7d9b'], ['C5', 'E', 0, 'C5', '#2e6fb8'], ['D5', 'E', 0, 'D5', '#2e6fb8'], ['E1', 'E', 0, 'E', '#4f8fd9'], ['M1', 'W', 0, 'M', '#2fa79b'], ['N3', 'E', 0, 'N', '#4c9c57'], ['P3', 'E', 0, 'P', '#4c9c57'], ['E4', 'W', 0, 'E', '#f2b233'], ['A', 'N', 0, 'A', '#3f7fd6'], ['B', 'S', 0, 'B', '#3f7fd6'], ['C8', 'E', 0, 'C8', '#2e6fb8'], ['C9', 'W', 0, 'C9', '#2e6fb8'], ['C6', 'W', 0, 'C6', '#2e6fb8'], ['C11', 'E', 0, 'C11', '#2e6fb8'], ['C12', 'N', 0, 'C12', '#2e6fb8'], ['D6', 'N', 0, 'D6', '#2e6fb8']];
// other doors and shop counters: building, side, place, half width
export const MORE = [['A', 'S', 1, 4.4], ['B', 'N', 1, 4.4], ['A', 'W', -36, 4.4], ['B', 'W', 26, 4.4], ['A', 'E', -38, 3], ['B', 'E', 38, 3], ['M1', 'E', 30, 3], ['M1', 'N', -51, 2.6], ['H1', 'W', 37, 3], ['N1', 'N', -104, 3.4], ['P1', 'S', -104, 3.4], ['S1', 'E', 104, 3], ['G', 'W', 26, 3.6], ['B', 'W', 44, 3.7], ['B', 'W', 53, 3.7], ['N1', 'N', -118, 3.7], ['N1', 'N', -90, 3.7], ['P1', 'S', -118, 3.7], ['P1', 'S', -90, 3.7], ['E4', 'W', -54, 3.7]];
const along = (b, k, v) => { const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; return k === 'S' ? v - cx : k === 'N' ? cx - v : k === 'E' ? cz - v : v - cz; };
// things that stand against the walls already: vending machines
const VEND = [[41.5, -10.9], [42.9, -10.9], [41.5, 10.9], [80.9, -11.4], [118.6, -11], [107.4, 31.5]];
export function plan(B, b, k, L, H) {
  const r = [], block = (x0, x1, y0 = 0, y1 = 99) => { r.push([x0, x1, y0, y1]); }, col = (x, m) => block(x - m, x + m); let door = false, sign = null; const doors = [];
  for (const [id, f, v] of HN) if (id === b.id && f === k) doors.push([along(b, k, v), 2.4]); for (const [id, f, v, h] of MORE) if (id === b.id && f === k) doors.push([along(b, k, v), h]); for (const [x, m] of doors) { col(x, m); door = true; }
  for (const [id, f, off] of NAMES) if (id === b.id && f === k) { sign = off; col(off, 1.2); }
  for (const [x, z] of VEND) { const d = k === 'S' ? z - b.z1 : k === 'N' ? b.z0 - z : k === 'E' ? x - b.x1 : b.x0 - x, u = along(b, k, k === 'S' || k === 'N' ? x : z); if (d > 0 && d < 2 && Math.abs(u) < L / 2) block(u - .75, u + .75, 0, 2.4); }
  const open = x => { const w = B.world(x, 0, .3); return !BUILDINGS.some(q => q !== b && inR(q, w[0], w[2], .12)); };
  const fit = (x0, x1, y0, y1) => x0 > -L / 2 + .03 && x1 < L / 2 - .03 && !r.some(q => x0 < q[1] && x1 > q[0] && y0 < q[3] && y1 > q[2]) && open(x0) && open(x1);
  const below = (x0, x1, y) => { let t = .1; for (const q of r) if (x0 < q[1] && x1 > q[0] && q[3] <= y + .01) t = Math.max(t, q[3]); return y - t; };               // free wall under a point
  return { b, L, H, door, sign, doors, block, fit, below, R: rng([...(b.id + k)].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7)), hidden: (x0, x1, y1) => sign !== null && x0 < sign + 1 && x1 > sign - 1 && y1 > H - 2.85 };
}
// inner corners first (that is where rain pipes go), then ends, then between bays. ok(i) = bay i is open to the air
export function pipes(B, p, n, o) {
  const { R, L, fit, block } = p, st = L / n, put = (x, m, f) => { if (!fit(x - m, x + m, 0, 98)) return false; block(x - m, x + m); f(x); return true; };
  const rain = x => { let j = 0; if (o.jog && R.chance(.35)) { const q = R.chance(.5) ? .2 : -.2; if (fit(x + q - .1, x + q + .1, 0, 3.2) || (x + q > -L / 2 + .1 && x + q < L / 2 - .1)) j = q; } rainPipe(B, R, x, o.y1, { ...o, jog: j, yj: R.r(2.9, 3.05) }); };
  for (let i = 0; i <= n; i++) { const l = i > 0 && o.ok(i - 1), r = i < n && o.ok(i), e = -L / 2 + i * st; if (l === r) continue; const s = r ? 1 : -1, end = i === 0 || i === n; if (end && !R.chance(p.door ? .35 : .65)) continue; for (let q = end ? R.r(.2, .42) : .2; q < 1.1; q += .08) if (put(e + s * q, .12, rain)) break; }
  if (o.stacks) for (const x of o.stacks) put(x, .3, () => stack(B, R, x, o.top, o.floors));
  const gap = p.door ? 7 : 4; for (let i = 1 + R.i(3); i < n; i += gap - 1 + R.i(3)) { if (!o.ok(i - 1) || !o.ok(i)) continue; const x = -L / 2 + i * st; if (o.stacks && R.chance(p.door ? .15 : .4) && put(x, .3, () => stack(B, R, x, o.top, o.floors))) continue; put(x, .12, rain); }
}
// one wire run along the open part of a wall, with its box near the ground
export function power(B, p, y, o = {}) {
  const { R, L, fit } = p; if (o.often !== undefined && !R.chance(o.often)) return; let best = null, a = null; for (let x = -L / 2 + .3; x <= L / 2 - .3; x += .25) { const ok = fit(x - .1, x + .1, y - .1, y + .05); if (ok && a === null) a = x; if ((!ok || x + .25 > L / 2 - .3) && a !== null) { const e = ok ? x : x - .25; if (!best || e - a > best[1] - best[0]) best = [a, e]; a = null; } } if (!best || best[1] - best[0] < 4) return;
  let at; for (let t = 0; t < 30 && at === undefined; t++) { const x = R.r(best[0] + .3, best[1] - .3); if (fit(x - .3, x + .3, 0, y - .12)) at = x; } if (at === undefined) return; p.block(at - .3, at + .3, 0, y); const len = R.r(5, 14), side = R.chance(.5) ? 1 : -1, x0 = side > 0 ? at : Math.max(best[0], at - len), x1 = side > 0 ? Math.min(best[1], at + len) : at; wires(B, R, x0, x1, y, at);
}
