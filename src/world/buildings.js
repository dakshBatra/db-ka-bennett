// Every block on campus: soft white walls, chunky windows that light up at night, coloured pockets, roofs worth a drone shot.
import { rng, shade, mixc, GLOW } from '../engine/builder.js';
import { BUILDINGS, FH, GH, solid, inR } from './layout.js';
import { C, awning, letters, vending, person } from './props.js';
import { spot, DOORS, seat, STEAM } from './registry.js';

const FACES = (b) => { const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; return { S: [cx, b.z1, 0, b.x1 - b.x0], N: [cx, b.z0, Math.PI, b.x1 - b.x0], E: [b.x1, cz, Math.PI / 2, b.z1 - b.z0], W: [b.x0, cz, -Math.PI / 2, b.z1 - b.z0] }; };
export const heightOf = b => GH + (b.f - 1) * FH;
const glassNight = (id) => [44, 0, 190, id];
const GL = ['#4f97cf', '#5aa5da', '#478bc2', '#66b0e0'];

function windowBox(B, x, y, w, h, R, o = {}) {
  const id = 1 + R.i(254); B.box(x, y - .09, .03, w + .26, h + .22, .2, o.frame || '#ffffff', { r: .06 }); const g = o.glass || R.pick(GL); B.box(x, y, .1, w, h, .08, shade(g, .82), { hard: 1, top: shade(g, 1.22), fx: glassNight(id) });
  if (o.bar !== false) B.box(x, y, .15, .07, h, .04, o.frame || '#ffffff', { hard: 1 }); if (o.sill !== false) B.box(x, y - .16, .16, w + .4, .1, .3, o.sillc || '#ffe9cf', { r: .03 });
  if (o.curtain && R.chance(.4)) B.box(x + (R.chance(.5) ? -1 : 1) * w * .3, y + .04, .125, w * .34, h - .08, .05, R.pick(['#ffd9a0', '#ffc2c9', '#bfe3d4', '#fff3df', '#c9d6ff']), { hard: 1, fx: [26, 0, 0, id] });
  if (o.ac && R.chance(.22)) B.box(x, y - .72, .3, .78, .46, .42, '#f7f3ec', { r: .05 }).box(x - .1, y - .62, .52, .4, .28, .02, '#c9c6cf', { hard: 1 });
}
function clear(b, wx, wz) { return !BUILDINGS.some(q => q !== b && inR(q, wx, wz, .25)); }

function hostel(B, b, R) {
  const H = heightOf(b), F = FACES(b); let ci = 0;
  for (const k of ['S', 'N', 'E', 'W']) { const [x, z, ry, L] = F[k]; const n = Math.max(2, Math.round((L - 1) / 2.75)), step = (L - .8) / n;
    B.at(x, 0, z, ry, 1, () => {
      const ok = (u) => { const w = B.world(u, 0, .6); return clear(b, w[0], w[2]); };
      const runs = []; for (let i = 0; i < n; i++) { const u = -L / 2 + .4 + step * (i + .5); if (ok(u)) runs.push([i, u]); } if (!runs.length) return;
      const a = runs[0][1] - step / 2, e = runs[runs.length - 1][1] + step / 2; for (let f = 1; f < b.f; f++) B.box((a + e) / 2, GH + (f - 1) * FH - .08, .02, e - a, .16, .16, '#ffe6cc', { r: .04 });
      for (const [i, u] of runs) {
        const acc = i % 4 === 2; const col = b.acc[ci % b.acc.length]; if (acc) ci++;
        if (acc) { B.box(u, GH + .1, .0, step * .84, H - GH - .5, .16, col, { r: .1 }); for (let f = 1; f < b.f; f++) { const y = GH + (f - 1) * FH + .75; windowBox(B, u, y, 1.0, 1.25, R, { frame: shade(col, 1.18), sill: false, bar: false, curtain: 1 }); B.box(u, y - .5, .2, step * .7, .1, .22, shade(col, .84), { r: .03 }); } }
        else for (let f = 1; f < b.f; f++) windowBox(B, u, GH + (f - 1) * FH + .82, 1.05, 1.25, R, { curtain: 1, ac: 1, glass: R.pick(['#46618a', '#4f6c98', '#5478a6']) });
        // ground floor
        if (i % 4 === 2) B.box(u, .1, .04, 1.7, 2.6, .18, shade(col, .92), { r: .08 }).box(u, .18, .13, 1.35, 2.3, .06, '#7cc0e8', { hard: 1, fx: glassNight(255) }).box(u, .18, .17, .07, 2.3, .04, '#ffffff', { hard: 1 }); else windowBox(B, u, 1.1, 1.3, 1.35, R, { glass: '#6db4e2' });
      }
      if (runs.length > 2) B.box((a + e) / 2, 2.86, .55, e - a - .2, .2, 1.2, '#fff6ea', { r: .08 }).box((a + e) / 2, 3.02, 1.1, e - a - .2, .14, .1, b.acc[0], { r: .04 });
    }); }
}
function academic(B, b, R, tint) {
  const H = heightOf(b), F = FACES(b); for (const k of ['S', 'N', 'E', 'W']) { const [x, z, ry, L] = F[k]; const n = Math.max(2, Math.round(L / 3.4)), step = L / n;
    B.at(x, 0, z, ry, 1, () => { for (let i = 0; i < n; i++) { const u = -L / 2 + step * (i + .5), w = B.world(u, 0, .6); if (!clear(b, w[0], w[2])) continue; const louv = i % 5 === 3; const id = 1 + R.i(254);
      if (louv) { B.box(u, GH, .02, step * .8, H - GH - .5, .16, '#54506a', { r: .06 }); for (let y = GH + .25; y < H - .7; y += .46) B.box(u, y, .14, step * .74, .16, .2, '#726d8c', { r: .04, rx: .5 }); }
      else for (let f = 1; f < b.f; f++) { const y = GH + (f - 1) * FH + .2, id2 = 1 + R.i(254), g = tint ? R.pick(['#4fb0b8', '#5bbcc0', '#46a4ae']) : R.pick(GL); B.box(u, y, .02, step - .34, FH - .42, .16, shade(g, .78), { hard: 1, top: shade(g, 1.28), fx: glassNight(id2) }); B.box(u, y, .1, .09, FH - .42, .1, '#ffffff', { hard: 1 }).box(u, y + 1.5, .1, step - .34, .09, .1, '#ffffff', { hard: 1 }); }
      B.box(u - step / 2, 0, .12, .36, H - .3, .42, '#fffaf2', { r: .12 });
      B.box(u, .32, .02, step - .5, 2.5, .14, '#5a9cc9', { hard: 1, top: '#a9dcf5', fx: glassNight(id) }).box(u, .3, .09, step - .5, .1, .1, '#ffffff', { hard: 1 }).box(u, 1.9, .09, step - .5, .08, .08, '#ffffff', { hard: 1 }); }
      for (let f = 1; f <= b.f; f++) { const y = GH + (f - 1) * FH - .22; if (f < b.f) B.box(0, y, .14, L - .1, .3, .34, '#fffaf2', { r: .1 }); } B.box(L / 2, 0, .1, .4, H - .3, .44, '#fffaf2', { r: .12 }); }); }
}
function white(B, b, R) {
  const H = heightOf(b), F = FACES(b); for (const k of ['S', 'N', 'E', 'W']) { const [x, z, ry, L] = F[k]; const n = Math.max(2, Math.round(L / 3.1)), step = L / n;
    B.at(x, 0, z, ry, 1, () => { for (let i = 0; i < n; i++) { const u = -L / 2 + step * (i + .5), w = B.world(u, 0, .6); if (!clear(b, w[0], w[2])) continue; for (let f = 0; f < b.f; f++) windowBox(B, u, f ? GH + (f - 1) * FH + .75 : .95, 1.6, f ? 1.4 : 1.7, R, { glass: R.pick(['#6fb4dd', '#7dbfe4', '#5fa6d2']), curtain: f > 0 }); } for (let f = 1; f < b.f; f++) B.box(0, GH + (f - 1) * FH - .1, .04, L - .3, .2, .22, '#f2b9a0', { r: .05 }); }); }
}
function roof(B, b, R) {
  const H = heightOf(b), w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; B.box(cx, H - .35, cz, w + .5, .7, d + .5, '#fffaf0', { r: .16 }).box(cx, H + .3, cz, w - .5, .1, d - .5, b.roof || '#f0e0cb', { r: .03 });
  for (const [x, z, a, e] of [[cx, b.z0 + .1, w + .4, .3], [cx, b.z1 - .1, w + .4, .3], [b.x0 + .1, cz, .3, d + .4], [b.x1 - .1, cz, .3, d + .4]]) B.box(x, H + .2, z, a, .55, e, b.acc ? shade(b.acc[0], 1.05) : '#fff3df', { r: .1 });
  const nx = Math.floor((w - 2) / 3.4), nz = Math.floor((d - 2) / 3.2); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = cx + (i - (nx - 1) / 2) * 3.4, z = cz + (j - (nz - 1) / 2) * 3.2, q = R(); if (b.solar ? q < .92 : q < .34) B.box(x, H + .75, z, 2.7, .1, 1.7, '#33549c', { r: .03, rx: .36 }).box(x, H + .82, z, 2.5, .05, .06, '#8fb2ee', { hard: 1, rx: .36 }).box(x - 1, H + .35, z - .5, .1, .7, .1, C.steel, { hard: 1 }).box(x + 1, H + .35, z - .5, .1, .7, .1, C.steel, { hard: 1 }); else if (q < .46) B.cyl(x, H + .38, z, .75, 1.35, R.pick(['#3b3744', '#4f8fd9', '#f2b233']), { b: .16, n: 14 }).cyl(x, H + 1.7, z, .3, .16, '#fff6ea', { n: 10 }); else if (q < .58) B.box(x, H + .38, z, 1.5, .9, 1.1, '#f6f1ea', { r: .1 }).cyl(x, H + 1.25, z, .4, .08, '#8f8c98', { n: 12 }); }
}
// entrance: x along the wall. returns world position in front of it
function entrance(B, A, b, face, at, o = {}) {
  const F = FACES(b)[face], vert = face === 'E' || face === 'W', x = vert ? F[0] : at, z = vert ? at : F[1]; let out;
  B.at(x, 0, z, F[2], 1, () => {
    const w = o.w || 3.4, c = o.c || '#4f8fd9'; B.box(0, 0, .12, w + .7, 3.2, .5, '#fffaf0', { r: .14 }).box(0, .06, .32, w, 2.75, .14, o.glass || '#5aa5da', { hard: 1, top: '#b9e6fb', fx: [70, 0, 200, 0] }); for (const s of [-1, 0, 1]) B.box(s * w / 2 * (s ? .98 : 1), .06, .42, .12, 2.75, .1, '#ffffff', { hard: 1 }); for (const s of [-1, 1]) B.box(s * .22, 1.1, .47, .07, .55, .08, C.yel, { r: .03 });
    B.rbox(0, 3.0, 1.1, w + 1.6, .34, 2.6, '#fffaf0', { r: .14, n: 2 }).box(0, 3.05, 2.42, w + 1.3, .24, .06, c, { r: .03 }); for (const s of [-1, 1]) B.cyl(s * (w / 2 + .45), 0, 2.05, .14, 3.05, '#fffaf0', { n: 10 }); B.box(0, .055, 1.6, w - .4, .04, 1.5, shade(c, .8), { r: .02 });
    if (o.label) { const W = o.lw || Math.max(3, o.label.length * .5); B.rbox(0, 3.45, 1.75, W, .86, .22, c, { r: .11, n: 2 }); B.sign(0, 3.88, 1.875, W * .95, .8, A.board(o.label, { w: W, h: .84, bg: c, fg: '#fffaf0', sub: o.sub, px: 84 }), { glow: .6 }); }
    out = B.world(0, 0, 2.9);
  }); return out;
}
// food counter set in a wall
function counter(B, A, b, face, at, o) {
  const F = FACES(b)[face], vert = face === 'E' || face === 'W', x = vert ? F[0] : at, z = vert ? at : F[1]; let out;
  B.at(x, 0, z, F[2], 1, () => { const w = o.w || 5; B.box(0, 0, .1, w, 3.3, .5, o.c, { r: .14 }).box(0, 1.15, .3, w - .7, 1.55, .16, '#ffdf9e', { r: .05, fx: GLOW(1.4) }); B.rbox(0, .1, .75, w - .3, 1.02, .8, o.c2 || '#fff3df', { r: .1, n: 2 }).rbox(0, 1.08, .78, w - .1, .14, 1.0, '#d8935b', { r: .06, n: 2 }); awning(B, 0, 2.95, .32, w + .2, 1.5, .55, [o.c, '#fff6ea']); B.rbox(0, 3.18, .5, w, .9, .3, o.c, { r: .12, n: 2 }); B.sign(0, 3.63, .66, w * .95, .82, A.board(o.name, { w, h: .86, bg: o.c, fg: o.fg || '#fffaf0', sub: o.sub, px: 80 }), { glow: .9 }); B.at(-w * .22, .2, .42, 0, .92, () => person(B, { half: 1, top: o.shirt || '#ffffff', apron: o.c, chef: 1 })); o.stuff && B.at(w * .12, 1.22, .8, 0, 1, () => o.stuff(B)); B.sign(w * .32, 2.05, .4, 1.2, 1.1, menu(A, o.menu, o.c)); out = B.world(0, 0, 2.6); }); return out;
}
export function menu(A, L, c) { return A.draw('menu' + L.join(), 150, 140, (g, w, h) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.fillStyle = typeof c === 'string' ? c : '#444'; g.fillRect(0, 0, w, 26); g.fillStyle = '#fff'; g.font = '700 18px Fredoka'; g.textAlign = 'center'; g.fillText('MENU', w / 2, 20); g.font = '600 17px Fredoka'; g.textAlign = 'left'; g.fillStyle = '#4a3a40'; L.slice(0, 5).forEach((t, i) => g.fillText(t, 10, 50 + i * 20)); }); }

export function buildBuildings(B, A, S) {
  const R = rng(77);
  for (const b of BUILDINGS) { const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, H = heightOf(b); solid({ x0: b.x0 - .15, x1: b.x1 + .15, z0: b.z0 - .15, z1: b.z1 + .15, b: 1 }); const wall = b.style === 'hostel' ? '#fff8ec' : b.style === 'mess' ? '#fffaf2' : '#fff9ef';
    B.box(cx, 0, cz, w, H, d, wall, { r: .3 }).box(cx, 0, cz, w + .3, .34, d + .3, '#e9c9a8', { r: .1 }); if (b.style === 'hostel') hostel(B, b, R); else if (b.style === 'ab') academic(B, b, R); else if (b.style === 'ab2') academic(B, b, R, 1); else if (b.style === 'white') white(B, b, R); roof(B, b, R); }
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
  eat(counter(B, A, by('B'), 'W', 44, { name: 'SNAPEATS', c: '#ee8a2d', w: 6, menu: ['Fries', 'Burger', 'Wrap', 'Cold coffee'], stuff: cup('#e2483d') }), { item: 'peri peri fries', icon: '🍟', price: 4, food: 'fries', from: 'SnapEats', say: 'Peri peri extra. Tissue bhi extra.' });
  eat(counter(B, A, by('B'), 'W', 53, { name: 'HOUSE OF CHOW', c: '#c8362e', w: 6, menu: ['Hakka noodle', 'Manchurian', 'Fried rice', 'Spring roll'], stuff: cup('#2f8f6b') }), { item: 'hakka noodles', icon: '🍜', price: 5, food: 'noodles', from: 'House of Chow', say: 'Ek plate. Chaar chammach. Dosti.' });
  eat(counter(B, A, by('N1'), 'N', -118, { name: 'SUBWAY', c: '#2f8f3e', fg: '#ffd83c', w: 6, menu: ['Paneer sub', 'Veggie sub', 'Cookie', 'Cold drink'], stuff: cup('#ffd83c') }), { item: 'a foot-long', icon: '🥪', price: 6, food: 'sub', from: 'Subway, N Block', say: 'Sab sauce. Haan, sab.' });
  eat(counter(B, A, by('N1'), 'N', -90, { name: "DOMINO'S", c: '#2b62a8', w: 6, menu: ['Margherita', 'Farmhouse', 'Garlic bread', 'Lava cake'], stuff: cup('#e2483d') }), { item: 'a slice', icon: '🍕', price: 6, food: 'pizza', from: "Domino's, N Block", say: 'Last slice kiska? Rock paper scissors.' });
  eat(counter(B, A, by('P1'), 'S', -118, { name: 'GREENOX', c: '#6aa53a', w: 6, menu: ['Salad bowl', 'Fresh juice', 'Sprouts', 'Smoothie'], stuff: cup('#8fd05a') }), { item: 'a green juice', icon: '🥤', price: 4, food: 'juice', from: 'GreeNox', say: 'Healthy phase, day one.' });
  eat(counter(B, A, by('P1'), 'S', -90, { name: 'QUENCH CORNER', c: '#7c5cc4', w: 6, menu: ['Protein shake', 'Banana shake', 'Oats bowl', 'Black coffee'], stuff: cup('#7c5cc4') }), { item: 'a banana shake', icon: '🥛', price: 4, food: 'shake', from: 'Quench Corner', say: 'Gym baad mein, shake pehle.' });
  eat(counter(B, A, by('E4'), 'W', -54, { name: 'SURYA TUCK SHOP', c: '#f29a2e', w: 6, menu: ['Lays', 'Parle-G', 'Cold drink', 'Maggi pack'], stuff: cup('#ffc93c') }), { item: 'chips', icon: '🍟', price: 2, food: 'chips', from: 'Surya Tuck Shop', say: '"Bhaiya, ek Lays."' });
  // white portal frames over the plaza, and names on the walls
  for (const x of [-9, 1, 11]) { for (const s of [-1, 1]) B.box(x, 0, s * 7.6, .8, 8.2, .8, '#fffaf2', { r: .2 }), solid({ x0: x - .45, x1: x + .45, z0: s * 7.6 - .45, z1: s * 7.6 + .45, h: 9 }); B.box(x, 7.7, 0, .8, .9, 16, '#fffaf2', { r: .22 }).box(x, 7.55, 0, .3, .14, 14.4, '#ffe0a0', { r: .04, fx: GLOW(2.4) }); }
  for (const [id, f, off, t, c] of [['A', 'S', -7, 'A', '#3f7fd6'], ['B', 'N', 7, 'B', '#3f7fd6'], ['C1', 'W', 0, 'C', '#e8663c'], ['D1', 'W', 0, 'D', '#ef7d9b'], ['C5', 'E', 0, 'C5', '#2e6fb8'], ['D5', 'E', 0, 'D5', '#2e6fb8'], ['E1', 'E', 0, 'E', '#4f8fd9'], ['M1', 'W', 0, 'M', '#2fa79b'], ['N3', 'E', 0, 'N', '#4c9c57'], ['P3', 'E', 0, 'P', '#4c9c57'], ['E4', 'W', 0, 'E', '#f2b233'], ['A', 'N', 0, 'A', '#3f7fd6'], ['B', 'S', 0, 'B', '#3f7fd6']]) { const b = by(id), F = FACES(b)[f], H = heightOf(b); B.at(F[0], 0, F[1], F[2], 1, () => { B.cyl(off, H - 3.1, .3, 1.35, .3, c, { rx: Math.PI / 2, n: 26 }); B.sign(off, H - 3.1, .64, 2.2, 2.0, A.board(t, { w: 2.2, h: 2, bg: 'none', fg: '#fffaf0', px: 70 }), { glow: .7 }); }); }
  // Gobble: white mess with blue T windows and tall letters
  const g = by('G'), gh = heightOf(g), F = FACES(g); for (const k of ['S', 'N', 'E', 'W']) { const [x, z, ry, L] = F[k]; B.at(x, 0, z, ry, 1, () => { const n = Math.round(L / 4.4); for (let i = 0; i < n; i++) { const u = -L / 2 + L / n * (i + .5); if (k === 'W' && Math.abs(u + 4) < 3.4) continue; B.box(u, 3.1, .04, 3.2, 1.7, .2, '#2f7fd0', { r: .08 }).box(u, 3.25, .12, 2.9, 1.4, .08, '#4d9be4', { hard: 1, top: '#a4d8fa', fx: glassNight(1 + R.i(250)) }).box(u, .6, .04, 1.3, 2.7, .2, '#2f7fd0', { r: .08 }).box(u, .75, .12, 1.05, 2.5, .08, '#4d9be4', { hard: 1, fx: glassNight(1 + R.i(250)) }); } B.box(0, gh - .75, .06, L - .4, .36, .2, '#f2a02e', { r: .08 }); }); }
  door(E('G', 'W', 26, { label: 'GOBBLE', c: '#e8663c', lw: 5, w: 4.6 }), -Math.PI / 2, 'gobble', 'Gobble, the mess'); 'GOBBLE'.split('').forEach((c, i) => B.at(g.x0, 0, g.z0 + 3.2, -Math.PI / 2, 1, () => { }));
  B.at(F.N[0], 0, F.N[1], Math.PI, 1, () => { B.rbox(0, gh - .1, .1, 12, 2.0, .5, '#e8663c', { r: .24, n: 2 }); B.sign(0, gh + .9, .37, 11, 1.8, A.board('GOBBLE', { w: 9, h: 1.5, bg: '#e8663c', fg: '#fffaf0', px: 80 }), { glow: 1 }); });
  // colour column pergola behind the mess
  const pc = ['#ffc93c', '#f0852d', '#4fb05a', '#ef7d9b', '#3fb7a5']; for (let i = 0; i < 7; i++) for (const z of [49, 58]) { const x = 111 + i * 4; B.cyl(x, 0, z, .28, 4.1, pc[(i + (z > 50 ? 2 : 0)) % 5], { b: .08, n: 14 }); solid({ x, z, r: .3, h: 5 }); } for (let i = 0; i < 13; i++) B.box(111 + i * 2, 4.1, 53.5, .3, .28, 11, pc[i % 5], { r: .1 }); for (const z of [49, 58]) B.box(123, 3.95, z, 26, .3, .36, '#fffaf0', { r: .1 });
  // pergola colonnades in front of N and P
  for (const [z, s] of [[29.4, 1], [-29.4, -1]]) { for (let i = 0; i <= 13; i++) { const x = -134 + i * 4.62; if (Math.abs(x + 104) < 3.6 || Math.abs(x + 118) < 3.7 || Math.abs(x + 90) < 3.7) continue; B.box(x, 0, z - s * 2.2, .5, 5.6, .5, '#fffaf2', { r: .14 }); solid({ x, z: z - s * 2.2, r: .36, h: 6 }); } B.box(-104, 5.5, z - s * 2.2, 62, .5, .6, '#fffaf2', { r: .16 }); for (let i = 0; i < 31; i++) B.box(-134 + i * 2, 5.7, z - s * .4, .22, .3, 4.4, '#ffe6cc', { r: .06 }); }
  // blue vending corners under the hostels
  vending(B, A, 41.5, -10.9, 0); vending(B, A, 42.9, -10.9, 0, '#e2483d'); vending(B, A, 41.5, 10.9, Math.PI, '#2fa79b'); vending(B, A, 80.9, -11.4, 0, '#f2a02e'); vending(B, A, 118.6, -11, 0); vending(B, A, 107.4, 31.5, -Math.PI / 2, '#ef7d9b');
}
