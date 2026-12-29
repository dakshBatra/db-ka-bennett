import * as THREE from 'three';
import { Builder, Atlas, SEG } from '../engine/builder.js';
import { makeMaterials, U, M } from '../engine/clay.js';
import { buildGround, mainKerbs, shadeMap } from './ground.js';
import { buildBuildings } from './buildings.js';
import { buildFoodPark } from './foodpark.js';
import { buildPlaces } from './places.js';
import { Scatter } from './props.js'; import { buildLived } from './lived.js'; import { buildCars } from './cars.js'; import { buildNewland } from './newland.js'; import { buildSouth } from './south.js';
import { SP } from './spread.js'; import { settle } from './settle.js'; import { buildEdge } from './edge.js';
import { lampMap, Halos } from './lamplight.js';
import { solids } from './layout.js'; import { Turf, Weeds, grassMask } from './turf.js'; import { BARE } from './registry.js'; import { Q } from '../engine/clay.js';
import { plots } from '../play/spots.js'; import { doorsteps, remember } from './doorstep.js';
export async function buildWorld(scene, tick) {
  SEG.k = Q.low ? .6 : 1; const A = Q.low ? new Atlas(2048, 2048, .5) : new Atlas(4096, 4096); makeMaterials(A.tex); const root = new THREE.Group(); scene.add(root); const B = new Builder(60, A), S = new Scatter();
  SP.on = true; await tick(.1, 'Rolling out the grass'); buildGround(B); await tick(.25, 'Putting up the hostels'); buildBuildings(B, A, S); await tick(.45, 'Warming up the food trucks'); buildFoodPark(B, A, S); await tick(.58, 'Planting the trees'); buildNewland(B, A, S); buildSouth(B, A, S); buildPlaces(B, A, S, root); buildCars(B); buildLived(B, A, S); remember(); settle(S); const steps = doorsteps(B, S); mainKerbs(B); await tick(.68, 'Building the wall'); buildEdge(B, A, S); await tick(.75, 'Shaping the ground');
  const L = B.meshes(root), I = S.build(root); SEG.k = 1;  for (const m of L) m.updateMatrix(); for (const m of [...L, ...I]) { const h = m.isInstancedMesh ? m : m.geometry; if (!h.boundingBox) h.computeBoundingBox(); const b = h.boundingBox; Object.assign(m.userData, { x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, cast: m.castShadow, clay: m.material === M.clay }); } shadeMap(solids, S.trees); lampMap([...L, ...I]); plots(); const mask = grassMask(solids, BARE), turf = new Turf(root, mask, Q.low ? { half: 11, step: .42, blades: 7, wide: 1.5 } : { half: 11, ring: { half: 21, inner: 11, step: .46, blades: 5, wide: 2.1 } }); const weeds = new Weeds(root, mask, Q.low ? { half: 13, step: .86 } : { half: 26, step: .72 }); const halo = new Halos(root); const wide = {}; scene.userData.before = (cam, hd, h) => { S.grove.update(cam, hd); halo.update(hd, cam, h); if (turf.ring) turf.ring.visible = hd && !Q.ultra; if (wide.on) turf.mesh.visible = false; };
  // Ultra: thicker grass that reaches twice as far, made the first time it is asked for
  const ultra = on => { wide.on = on; if (on && !wide.t) { wide.g = new THREE.Group(); root.add(wide.g); wide.t = new Turf(wide.g, mask, { half: 13, step: .30, blades: 13, ring: { half: 38, inner: 13, step: .54, blades: 6, wide: 2.3 } }); wide.w = new Weeds(wide.g, mask, { half: 46, step: .66 }); } if (wide.g) wide.g.visible = on; turf.mesh.visible = weeds.mesh.visible = !on; };
  return { ultra, wide, steps, turf, root, meshes: [...L, ...I], atlas: A, tris: B.tris };
}
// what each piece needs from here: nothing at all, a material without the see-through test, a shadow
// (the numbers lie in one flat list, and nothing is asked again until the camera has moved a hand's width: no litter)
let CL = null, CB, CO, CN = 0, cx = 1e9, cz = 1e9, cs = 0, ce = 0, ck = -1;
export function cull(list, p, hd) {
  if (CL !== list || CN !== list.length) { CL = list; CN = list.length; ck = -1; CO = list.filter(o => o.userData.layer !== 'flat'); CB = new Float32Array(CO.length * 5); CO.forEach((o, i) => { const u = o.userData; CB.set([u.x0, u.x1, u.z0, u.z1, (u.layer === 'big' ? 1 : u.layer === 'fine' ? 2 : 0) + (u.clay ? 4 : 0) + (u.cast ? 8 : 0)], i * 5); }); }
  const z = U.uHaze.value, end = z.x + z.y * 1.9, u2 = Q.ultra && hd, h = U.uHero.value, hx = h.x - p.x, hz = h.z - p.z, see = Math.sqrt(hx * hx + hz * hz) + 2.5, k = (u2 ? 2 : 0) + (hd ? 1 : 0), mx = p.x - cx, mz = p.z - cz;   // past `end` the haze has swallowed everything
  if (k === ck && mx * mx + mz * mz < .02 && Math.abs(see - cs) < .15 && Math.abs(end - ce) < .5) return; ck = k; cx = p.x; cz = p.z; cs = see; ce = end;
  const e2 = end * end, s2 = see * see, F = u2 ? 110 : hd ? 46 : 30, N = u2 ? 230 : hd ? 105 : 70, f2 = F * F, n2 = N * N, a = u2 ? 34 : 14, b = u2 ? 80 : 34, a2 = a * a, b2 = b * b, x = p.x, y = p.z;
  for (let i = 0, j = 0; i < CO.length; i++, j += 5) {
    const o = CO[i], t = CB[j + 4], dx = x < CB[j] ? CB[j] - x : x > CB[j + 1] ? x - CB[j + 1] : 0, dz = y < CB[j + 2] ? CB[j + 2] - y : y > CB[j + 3] ? y - CB[j + 3] : 0, d = dx * dx + dz * dz;
    if (t & 4) o.material = d < s2 ? M.clay : M.clayFar;
    if (t & 1) o.visible = d < e2; else { const fine = (t & 2) > 0; o.visible = d < (fine ? f2 : n2); o.castShadow = (t & 8) > 0 && d < (fine ? a2 : b2); }
  }
}
