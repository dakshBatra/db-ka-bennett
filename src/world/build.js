import * as THREE from 'three';
import { Builder, Atlas, SEG } from '../engine/builder.js';
import { makeMaterials, U, M } from '../engine/clay.js';
import { buildGround, shadeMap } from './ground.js';
import { buildBuildings } from './buildings.js';
import { buildFoodPark } from './foodpark.js';
import { buildPlaces } from './places.js';
import { Scatter } from './props.js'; import { buildLived } from './lived.js'; import { buildCars } from './cars.js';
import { lampMap } from './lamplight.js';
import { solids } from './layout.js'; import { Turf, grassMask } from './turf.js'; import { BARE } from './registry.js'; import { Q } from '../engine/clay.js';
export async function buildWorld(scene, tick) {
  SEG.k = Q.low ? .6 : 1; const A = Q.low ? new Atlas(2048, 2048, .5) : new Atlas(4096, 4096); makeMaterials(A.tex); const root = new THREE.Group(); scene.add(root); const B = new Builder(60, A), S = new Scatter();
  await tick(.1, 'Ghaas bichha rahe hain'); buildGround(B); await tick(.25, 'Hostel khade ho rahe hain'); buildBuildings(B, A, S); await tick(.45, 'Food trucks garam ho rahe hain'); buildFoodPark(B, A, S); await tick(.58, 'Ped laga rahe hain'); buildPlaces(B, A, S, root); buildCars(B); buildLived(B, A, S); await tick(.75, 'Mitti ko shape de rahe hain');
  const L = B.meshes(root), I = S.build(root); SEG.k = 1;  for (const m of L) m.updateMatrix(); for (const m of [...L, ...I]) { const h = m.isInstancedMesh ? m : m.geometry; if (!h.boundingBox) h.computeBoundingBox(); const b = h.boundingBox; Object.assign(m.userData, { x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, cast: m.castShadow, clay: m.material === M.clay }); } shadeMap(solids, S.trees); lampMap([...L, ...I]); const turf = new Turf(root, grassMask(solids, BARE), Q.low ? { half: 11, step: .42, blades: 7, wide: 1.5 } : { half: 11, ring: { half: 23, inner: 11, step: .46, blades: 7, wide: 1.9 } }); scene.userData.before = (cam, hd) => { S.grove.update(cam, hd); if (turf.ring) turf.ring.visible = hd; };
  return { turf, root, meshes: [...L, ...I], atlas: A, tris: B.tris };
}
// what each piece needs from here: nothing at all, a material without the see-through test, a shadow
export function cull(list, p, hd) {
  const f = hd ? 46 : 30, m = hd ? 105 : 70, h = U.uHero.value, see = Math.hypot(h.x - p.x, h.z - p.z) + 2.5;
  for (const o of list) {
    const u = o.userData, l = u.layer; if (l === 'flat') continue; const dx = Math.max(u.x0 - p.x, 0, p.x - u.x1), dz = Math.max(u.z0 - p.z, 0, p.z - u.z1), d = Math.hypot(dx, dz);
    if (u.clay) o.material = d < see ? M.clay : M.clayFar;
    if (l === 'big') continue; o.visible = d < (l === 'fine' ? f : m); o.castShadow = u.cast && d < (l === 'fine' ? 14 : 34);
  }
}
