// Small helpers for aiming and shooting, shared by action.js, guns.js and gunpose.js.
export const mkHit = () => ({ k: 0, x: 0, y: 0, z: 0, n: null, N: [0, 0, 0], who: null, tgt: null, ball: null, m: null }); // what a ray met
export const AS = { yaw: 0, pit: 0, a: 9 }; // the target the aim help looks at; a = how far off (radians), 9 = none
// starts softly and stops softly: o[k] goes to T, w is how fast (0 to 90% in about 3.9 / w seconds)
const VEL = { k: 'kV', ads: 'adsV' };
export const ease = (o, k, T, w, dt) => { const n = VEL[k], d = o[k] - T, v = o[n] || 0, m = (v + w * d) * dt, e = Math.exp(-w * dt); o[k] = T + (d + m) * e; o[n] = (v - w * m) * e; if (Math.abs(o[k] - T) < 5e-4 && Math.abs(o[n]) < .01) { o[k] = T; o[n] = 0; } };
