// All trees and bushes. Each one gets its own level of detail from its own distance, and only those in the picture are drawn; the ones behind the camera are kept at the end of each list for their shadows.
import * as THREE from 'three'; import { Q } from '../engine/clay.js';
const NEAR = 32;
export class Grove {
  constructor(root, mat, depth) { this.root = root; this.mat = mat; this.depth = depth; this.K = []; this.f = new THREE.Frustum(); this.m = new THREE.Matrix4(); this.hd = null; this.flat = []; this.t0 = 0; }
  // a car went over this bush: down quickly, flat for a few seconds, then it slowly stands up again
  press(s) {
    let f = s.bent; if (f === undefined) { f = s.bent = null; for (const k of this.K) if (k.mid && !f) for (let i = 0, j = 0; i < k.n; i++, j += 5) if (Math.abs(k.P[j] - s.x) < .02 && Math.abs(k.P[j + 1] - s.z) < .02) { f = s.bent = { k, i, m: k.M.slice(i * 16, i * 16 + 16), a: 0, wait: 0, on: false }; break; } }
    if (!f) return; f.wait = 6; if (!f.on) { f.on = true; this.flat.push(f); }
  }
  spring(dt) {
    for (let n = this.flat.length - 1; n >= 0; n--) { const f = this.flat[n], { k, i, m } = f; f.wait -= dt; const was = f.a; f.a = f.wait > 0 ? Math.min(1, f.a + dt * 9) : Math.max(0, f.a - dt * .45); if (f.a === was && f.a) continue; const e = f.a * f.a * (3 - 2 * f.a), y = 1 - .74 * e, w = 1 + .16 * e, o = i * 16; for (let q = 0; q < 3; q++) { k.M[o + q] = m[q] * w; k.M[o + 4 + q] = m[4 + q] * y; k.M[o + 8 + q] = m[8 + q] * w; }
      for (const { u } of k.lv) for (let q = 0; q < u.all; q++) if (u.last[q] === i) u.last[q] = -1; if (!f.a && f.wait <= 0) { f.on = false; this.flat.splice(n, 1); } }
  }
  add(list, geos, mid) { // list: [x,y,z,ry,s,tint,sy]; geos: from finest to coarsest, four of them
    const n = list.length, M = new Float32Array(n * 16), C = new Float32Array(n * 3), P = new Float32Array(n * 5), m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(); geos[1].computeBoundingSphere(); const bs = geos[1].boundingSphere;
    list.forEach((e, i) => { const hs = Math.abs(Math.sin(e[0] * 12.9898 + e[2] * 78.233) * 43758.5453) % 1, h2 = hs * 97.13 % 1, h3 = hs * 531.7 % 1, z = mid ? .92 + .16 * hs : .84 + .34 * hs; p.set(e[0], e[1], e[2]); q.setFromAxisAngle(up, e[3]); s.set(e[4] * z, e[4] * e[6] * z * (.93 + .16 * h2), e[4] * z); m.compose(p, q, s).toArray(M, i * 16); c.set(e[5] || '#ffffff'); { const w = h3 * h3 * .16, k = .82 + .22 * h2; c.r *= k * (1 + w); c.g *= k * (1 + w * .2); c.b *= k * (1 - w * 1.6); } c.toArray(C, i * 3); p.copy(bs.center).applyMatrix4(m); P.set([e[0], e[2], p.y, bs.radius * Math.max(s.x, s.y) + Math.hypot(p.x - e[0], p.z - e[2]), 0], i * 5); });
    const lv = [0, 1, 2, 3].map(i => { const o = new THREE.InstancedMesh(geos[i], this.mat, n); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceColor.setUsage(THREE.DynamicDrawUsage); o.customDepthMaterial = this.depth; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; const u = { vis: 0, all: 0, near: false, last: new Int32Array(n).fill(-1), ll: -1 };
      o.onBeforeShadow = (r, ob, cam, sc) => { o.count = sc.right > 60 || u.near ? u.all : 0; }; o.onAfterShadow = () => { o.count = u.vis; }; o.count = 0; this.root.add(o); return { o, u, V: [], H: [] }; }); this.K.push({ n, M, C, P, geos, mid, lv });
  }
  update(cam, hd) {
    const now = performance.now(), dt = Math.min(.1, (now - this.t0) / 1000); this.t0 = now; if (this.flat.length) this.spring(dt); if (!this.root.visible) return; if (hd !== this.hd) { this.hd = hd; for (const k of this.K) k.lv.forEach((l, i) => { l.o.geometry = k.geos[hd ? i : [1, 2, 2, 3][i]]; }); }
    this.f.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const F = this.f.planes, cx = cam.position.x, cz = cam.position.z, u2 = hd && Q.ultra, E = u2 ? [16, 62, 160] : hd ? [7, NEAR + 2, 85] : [9, NEAR, 52], far = u2 ? 210 : hd ? 105 : 70, back = u2 ? 190 : 135;
    for (const k of this.K) {
      for (const l of k.lv) l.V.length = l.H.length = 0; const P = k.P;
      for (let i = 0, j = 0; i < k.n; i++, j += 5) { const x = P[j], z = P[j + 1], d = Math.hypot(x - cx, z - cz); if (k.mid && d > far) continue; const y = P[j + 2], r = P[j + 3]; let see = true; for (let q = 0; q < 5; q++) { const f = F[q], n = f.normal; if (n.x * x + n.y * y + n.z * z + f.constant < -r) { see = false; break; } } if (!see && d > (k.mid ? NEAR : back)) continue; const l = k.lv[d < E[0] ? 0 : d < E[1] ? 1 : d < E[2] ? 2 : 3]; (see ? l.V : l.H).push(i); }
      k.lv.forEach(({ o, u, V, H }, b) => { const n = V.length + H.length; let same = n === u.ll && V.length === u.vis; for (let i = 0; same && i < n; i++) if (u.last[i] !== (i < V.length ? V[i] : H[i - V.length])) same = false; u.near = b < 2; o.castShadow = !k.mid || b < 2; if (same) return; u.ll = u.all = n; u.vis = o.count = V.length; const A = o.instanceMatrix.array, C = o.instanceColor.array;
        for (let i = 0; i < n; i++) { const e = i < V.length ? V[i] : H[i - V.length]; if (u.last[i] === e) continue; u.last[i] = e; for (let q = 0; q < 16; q++) A[i * 16 + q] = k.M[e * 16 + q]; C[i * 3] = k.C[e * 3]; C[i * 3 + 1] = k.C[e * 3 + 1]; C[i * 3 + 2] = k.C[e * 3 + 2]; }
        o.visible = n > 0; for (const [a, w] of [[o.instanceMatrix, 16], [o.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * w); a.needsUpdate = true; } });
    }
  }
}
