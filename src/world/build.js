import * as THREE from 'three';
import { Builder, Atlas } from '../engine/builder.js';
import { makeMaterials, U } from '../engine/clay.js';
import { buildGround, shadeMap } from './ground.js';
import { buildBuildings } from './buildings.js';
import { buildFoodPark } from './foodpark.js';
import { buildPlaces } from './places.js';
import { Scatter } from './props.js'; import { buildLived } from './lived.js';
import { lampMap } from './lamplight.js';
import { solids } from './layout.js'; import { Turf, grassMask } from './turf.js'; import { BARE } from './registry.js'; import { Q } from '../engine/clay.js';
export async function buildWorld(scene, tick) {
  const A = Q.low ? new Atlas(2048, 2048, .5) : new Atlas(4096, 4096); makeMaterials(A.tex); const root = new THREE.Group(); scene.add(root); const B = new Builder(60, A), S = new Scatter();
  await tick(.1, 'Ghaas bichha rahe hain'); buildGround(B); await tick(.25, 'Hostel khade ho rahe hain'); buildBuildings(B, A, S); await tick(.45, 'Food trucks garam ho rahe hain'); buildFoodPark(B, A, S); await tick(.58, 'Ped laga rahe hain'); buildPlaces(B, A, S, root); buildLived(B, A, S); await tick(.75, 'Mitti ko shape de rahe hain');
  const L = B.meshes(root), I = S.build(root); for (const m of L) m.updateMatrix(); shadeMap(solids, S.trees); lampMap([...L, ...I]); const turf = new Turf(root, grassMask(solids, BARE), Q.low ? { half: 11, step: .42, blades: 7, wide: 1.5 } : {}); return { turf, root, meshes: [...L, ...I], atlas: A, tris: B.tris };
}
// hide small far things
export function cull(list, p, hd) { const f = hd ? 46 : 30, m = hd ? 105 : 70; for (const o of list) { const l = o.userData.layer, u = o.userData; if (!u.hi && (l === 'big' || l === 'flat')) continue; const s = o.boundingSphere || o.geometry.boundingSphere, d = Math.hypot(s.center.x - p.x, s.center.z - p.z) - s.radius; if (u.hi) o.geometry = d < (hd ? 7 : -99) ? u.top : d < (hd ? 30 : 9) ? u.hi : u.lo; if (l === 'big') continue; o.visible = d < (l === 'fine' ? f : m); } }
