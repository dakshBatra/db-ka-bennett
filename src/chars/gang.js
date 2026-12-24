// The Claude gang: little box friends with big eyes. Each lives somewhere on campus.
import * as THREE from 'three';
import { mini, shade } from '../engine/builder.js';
import { M } from '../engine/clay.js';
export const GANG = {
  claude: { name: 'Claude', c: '#e88a5f' }, jalebi: { name: 'Jalebi', c: '#f2a541', acc: 'cap', ac: '#c8432f' }, pista: { name: 'Pista', c: '#9cc98a', acc: 'phones', ac: '#f0785e' }, gulab: { name: 'Gulab', c: '#ee9ab0', acc: 'bow', ac: '#e0475e' }, neela: { name: 'Neela', c: '#86b5de', acc: 'specs', ac: '#33303c' }, jamun: { name: 'Jamun', c: '#9b7bc8', acc: 'beanie', ac: '#f2d06b' }, barfi: { name: 'Barfi', c: '#eaddc3', acc: 'scarf', ac: '#3d6b8c' },
};
const W = .66, D = .42, H = .54, LEG = .24;
export class Buddy {
  constructor(id) {
    const o = this.o = GANG[id]; this.id = id; this.g = new THREE.Group(); this.body = new THREE.Group(); this.g.add(this.body); const c = o.c, dk = shade(c, .84);
    this.body.add(mini(b => { b.rbox(0, LEG, 0, W, H, D, c, { r: .085, n: 4, g0: .86 }); for (const s of [-1, 1]) b.sph(s * .24, LEG + .2, D / 2 - .005, .055, .034, .02, '#ff9a8a', { n: 8 }); b.tube([[-.045, LEG + .215, D / 2 + .008], [0, LEG + .19, D / 2 + .012], [.045, LEG + .215, D / 2 + .008]], .011, '#4a2a2c', { n: 5 }); const y = LEG + H;
      if (o.acc === 'cap') b.sph(0, y - .03, 0, .31, .2, .26, o.ac, { n: 14, cut: 0 }).rbox(0, y - .04, .3, .4, .045, .26, o.ac, { r: .02, n: 2 }).sph(0, y + .17, 0, .04, .03, .04, '#fff6ea', { n: 6 });
      if (o.acc === 'phones') { b.torus(0, y - .1, 0, .37, .035, '#fff6ea', { rx: Math.PI / 2, a0: Math.PI, a1: Math.PI * 2, m: 16, n: 6 }); for (const s of [-1, 1]) b.cyl(s * .37 - (s > 0 ? .02 : -.02) - .05, LEG + .34, 0, .12, .1, o.ac, { rz: Math.PI / 2, n: 14 }); }
      if (o.acc === 'bow') { for (const s of [-1, 1]) b.sph(.12 + s * .1, y + .06, .02, .11, .085, .05, o.ac, { n: 9, rz: s * .4 }); b.sph(.12, y + .05, .04, .05, .05, .05, shade(o.ac, .8), { n: 7 }); }
      if (o.acc === 'specs') { for (const s of [-1, 1]) b.torus(s * .145, LEG + .345, D / 2 + .05, .115, .018, o.ac, { rx: Math.PI / 2, m: 18, n: 6 }); b.rod([-.04, LEG + .36, D / 2 + .05], [.04, LEG + .36, D / 2 + .05], .015, o.ac); }
      if (o.acc === 'beanie') b.sph(0, y - .04, 0, .33, .27, .26, o.ac, { n: 14, cut: 0 }).cyl(0, y - .07, 0, .345, .11, shade(o.ac, .88), { n: 18 }).sph(0, y + .27, 0, .09, .09, .09, '#fffaf0', { n: 9 });
      if (o.acc === 'scarf') { b.rbox(0, LEG + .03, 0, W + .07, .13, D + .07, o.ac, { r: .05, n: 3 }); b.rbox(.18, LEG - .16, D / 2 + .05, .12, .24, .05, shade(o.ac, 1.15), { r: .02, n: 2 }); }
      if (id === 'claude') b.sph(0, y + .02, 0, .0, .0, .0, c); }));
    this.legs = [.23, .08, -.08, -.23].map((x, i) => { const g = new THREE.Group(); g.position.set(x, LEG + .03, 0); g.add(mini(b => b.box(0, -LEG - .03, 0, .075, LEG + .06, .085, dk, { r: .02 }))); this.g.add(g); return g; });
    this.arms = [1, -1].map(s => { const g = new THREE.Group(); g.position.set(s * W / 2, LEG + .25, 0); g.add(mini(b => b.rbox(s * .055, -.05, 0, .13, .1, .1, dk, { r: .03, n: 2 }))); this.body.add(g); return g; });
    this.eyes = [1, -1].map(s => { const g = new THREE.Group(); g.position.set(s * .145, LEG + .345, D / 2); g.add(mini(b => { b.sph(0, 0, 0, .074, .09, .04, '#241a1e', { n: 12, fx: [0, 0, 200, 0] }); b.sph(.024, .034, .034, .025, .03, .013, '#ffffff', { n: 7, fx: [30, 0, 0, 0] }).sph(-.022, -.03, .036, .012, .014, .008, '#ffffff', { n: 5, fx: [30, 0, 0, 0] }); })); this.body.add(g); return g; });
    this.g.scale.setScalar(1.18); this.ph = Math.random() * 6; this.sp = 0; this.nb = 1 + Math.random() * 3; this.hop = 0; this.happy = 0; this.y0 = 0; this.dance = 0;
  }
  update(dt, t) {
    const m = Math.min(1, this.sp / 3); this.ph += dt * (3 + this.sp * 3.1) * (this.sp > .1 ? 1 : 0); this.legs.forEach((l, i) => { l.rotation.x = Math.sin(this.ph + i * 1.9) * .65 * m; }); let y = Math.abs(Math.sin(this.ph)) * .05 * m + Math.sin(t * 2.3 + this.y0) * .008, rz = Math.sin(this.ph) * .05 * m, ry = 0; let up = 0;
    if (this.happy > 0) { this.happy -= dt; y += Math.abs(Math.sin(t * 9)) * .22; up = 1.1; } if (this.dance) { y += Math.abs(Math.sin(t * 5.97)) * .13; rz += Math.sin(t * 5.97) * .16; ry = Math.sin(t * 2.98) * .4; up = .8 + Math.sin(t * 11.9) * .4; } if (this.wave > 0) { this.wave -= dt; }
    this.body.position.y = y; this.body.rotation.set(0, ry, rz); this.arms.forEach((a, i) => { const s = i ? -1 : 1; a.rotation.z = s * (up + (this.wave > 0 && i ? .9 + Math.sin(t * 14) * .5 : 0)); }); this.nb -= dt; let e = 1; if (this.nb < .14) { e = 1 - Math.sin(Math.PI * (1 - Math.max(0, this.nb) / .14)) * .92; if (this.nb <= 0) this.nb = 1.5 + Math.random() * 3.5; } if (this.happy > 0) e = .35; this.eyes.forEach(q => q.scale.y = e);
  }
}
