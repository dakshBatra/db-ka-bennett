// Sky, sun, clouds, stars, and the moods of the day.
import * as THREE from 'three';
import { U, M } from '../engine/clay.js';
import { mini, rng } from '../engine/builder.js';
const col = (h) => new THREE.Color(h);
export const MOODS = {
  morning: { name: 'Morning', icon: '🌤️', top: '#58aef0', mid: '#a9dcf7', hor: '#fff0dc', sunC: '#fff0d2', sunI: 3.1, az: 118, el: 44, hs: '#d6ebff', hg: '#e6c79c', hI: 1.62, fog: '#d9ecf5', near: 70, far: 330, night: 0, exp: 1.0, rim: '#fff3dc', cloud: '#ffffff', warm: .0 },
  golden: { name: 'Golden hour', icon: '🌇', top: '#5f8df0', mid: '#ffcfae', hor: '#ffe2b4', sunC: '#ffc07a', sunI: 3.5, az: 244, el: 21, hs: '#d9dcff', hg: '#d39a80', hI: 1.2, fog: '#ffdcc0', near: 70, far: 340, night: .22, exp: 1.02, rim: '#ffca8a', cloud: '#ffe0cf', warm: 1 },
  night: { name: 'Night', icon: '🌙', top: '#111b46', mid: '#2b3777', hor: '#6a5fa3', sunC: '#b4c4ff', sunI: 1.5, az: 150, el: 52, hs: '#7f95e6', hg: '#5a4c7c', hI: 1.3, fog: '#3d437f', near: 40, far: 260, night: 1, exp: 1.12, rim: '#aebfff', cloud: '#56619f', warm: .2 },
  kohra: { name: 'Kohra', icon: '🌫️', top: '#cfd9e6', mid: '#e3e8ee', hor: '#f3efe8', sunC: '#ffeccf', sunI: 1.15, az: 130, el: 34, hs: '#eef3fa', hg: '#cbbfae', hI: 1.7, fog: '#e6e8ea', near: 5, far: 74, night: .5, exp: .94, rim: '#ffffff', cloud: '#ffffff', warm: 0 },
  inside: { name: '', icon: '', top: '#ffe3c4', mid: '#ffe9d2', hor: '#fff1e0', sunC: '#ffe2b8', sunI: 2.3, az: 205, el: 56, hs: '#fff1df', hg: '#d9a987', hI: 1.65, fog: '#ffe6cc', near: 60, far: 200, night: .85, exp: 1.0, rim: '#ffe6c8', cloud: '#ffffff', warm: .4 },
};
const CK = ['top', 'mid', 'hor', 'sunC', 'hs', 'hg', 'fog', 'rim', 'cloud'], NK = ['sunI', 'az', 'el', 'hI', 'near', 'far', 'night', 'exp', 'warm'];
export class Sky {
  constructor(scene, renderer) {
    this.scene = scene; this.r = renderer; this.cur = {}; this.from = null; this.k = 1; this.mood = 'morning'; const m = MOODS.morning; for (const c of CK) this.cur[c] = col(m[c]); for (const n of NK) this.cur[n] = m[n];
    const uni = this.uni = { top: { value: this.cur.top }, mid: { value: this.cur.mid }, hor: { value: this.cur.hor }, sunC: { value: this.cur.sunC }, sd: { value: new THREE.Vector3() }, night: U.uNight, uTime: U.uTime };
    this.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uni, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: `varying vec3 d; uniform vec3 top,mid,hor,sunC,sd; uniform float night,uTime;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.7)))*43758.5); }
      void main(){ vec3 v=normalize(d); float y=v.y+.06; vec3 c=mix(hor,mid,smoothstep(0.,.26,y)); c=mix(c,top,smoothstep(.16,.78,y)); float s=dot(v,sd);
        float disc=smoothstep(.9984,.9990,s); c+=sunC*(pow(max(s,0.),18.)*.28*(1.-night*.7)+pow(max(s,0.),220.)*.5)+mix(vec3(1.6,1.45,1.1),vec3(1.25,1.25,1.1),night)*disc;
        if(night>.6){ vec3 q=v*90.; vec3 i=floor(q); float r=h(i); vec3 f=fract(q)-.5; float tw=.6+.4*sin(uTime*2.+r*60.); c+=step(.985,r)*smoothstep(.32,.0,length(f))*tw*(night-.6)*2.6*smoothstep(.02,.3,v.y); }
        gl_FragColor=vec4(c,1.); }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), this.mat); this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(2048, 2048); s.camera.near = 1; s.camera.far = 190; this.half = 46; s.bias = -.0005; s.normalBias = .05; s.radius = 3; scene.add(this.sun, this.sun.target); this.setHalf(46);
    this.hemi = new THREE.HemisphereLight('#fff', '#888', 1); scene.add(this.hemi); scene.fog = new THREE.Fog('#fff', 60, 300);
    this.pm = new THREE.PMREMGenerator(renderer); this.envScene = new THREE.Scene(); this.envScene.add(new THREE.Mesh(this.dome.geometry, this.mat)); const fl = new THREE.Mesh(new THREE.CircleGeometry(9, 24), new THREE.MeshBasicMaterial({ color: '#9aa27a' })); fl.rotation.x = -Math.PI / 2; fl.position.y = -1.6; this.envScene.add(fl); this.envFloor = fl;
    const R = rng(3), cg = [0, 1, 2].map(i => mini(b => { const n = 5 + i; for (let k = 0; k < n; k++) b.sph((k - (n - 1) / 2) * 2.1 + R.r(-.4, .4), R.r(-.2, .5), R.r(-1.1, 1.1), R.r(1.7, 2.9), R.r(1.2, 1.9), R.r(1.5, 2.3), '#ffffff', { n: 12, cut: -.5 }); }).geometry);
    this.cloudMat = new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: .32, fog: false }); this.clouds = []; for (let i = 0; i < 22; i++) { const m = new THREE.Mesh(cg[i % 3], this.cloudMat); m.scale.setScalar(R.r(1.5, 3.4)); m.userData = { a: R() * 6.28, d: R.r(110, 260), y: R.r(44, 84), v: R.r(.0016, .004) }; m.rotation.y = R() * 6; m.renderOrder = -5; scene.add(m); this.clouds.push(m); }
    this.apply(true);
  }
  setHalf(h) { this.half = h; const c = this.sun.shadow.camera; c.left = c.bottom = -h; c.right = c.top = h; c.updateProjectionMatrix(); }
  to(mood, instant) { const m = MOODS[mood]; this.mood = mood; this.from = {}; for (const c of CK) this.from[c] = this.cur[c].clone(); for (const n of NK) this.from[n] = this.cur[n]; this.goal = m; this.k = instant ? 1 : 0; if (instant) this.step(1); }
  step(k) { const e = k * k * (3 - 2 * k); for (const c of CK) this.cur[c].copy(this.from[c]).lerp(tmp.set(this.goal[c]), e); for (const n of NK) this.cur[n] = this.from[n] + (this.goal[n] - this.from[n]) * e; this.apply(k >= 1); }
  apply(env) {
    const c = this.cur, a = c.az * Math.PI / 180, e = c.el * Math.PI / 180; this.dir = this.uni.sd.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); this.sun.color.copy(c.sunC); this.sun.intensity = c.sunI; this.hemi.color.copy(c.hs); this.hemi.groundColor.copy(c.hg); this.hemi.intensity = c.hI; this.scene.fog.color.copy(c.fog); this.scene.fog.near = c.near; this.scene.fog.far = c.far; U.uNight.value = c.night; U.uRim.value.copy(c.rim); U.uRimK.value = .28 + c.warm * .14; this.cloudMat.color.copy(c.cloud); this.cloudMat.emissive.copy(c.cloud);
    if (env) { this.envFloor.material.color.copy(c.hg); const old = this.env; this.env = this.pm.fromScene(this.envScene, 0, .1, 40); this.scene.environment = this.env.texture; if (old) old.dispose(); }
    this.scene.environmentIntensity = .55 - c.night * .12;
  }
  update(dt, t, p, cam) {
    if (this.k < 1) { this.k = Math.min(1, this.k + dt / 2.2); this.step(this.k); }
    this.dome.position.copy(cam.position); const tx = 2 * this.half / this.sun.shadow.mapSize.x, s = this.sun, d = this.dir; // follow the hero, in whole shadow pixels so edges do not swim
    right.crossVectors(UP, d).normalize(); up2.crossVectors(d, right); const cx = Math.round((p.x * right.x + p.y * right.y + p.z * right.z) / tx) * tx, cy = Math.round((p.x * up2.x + p.y * up2.y + p.z * up2.z) / tx) * tx; s.target.position.set(0, 0, 0).addScaledVector(right, cx).addScaledVector(up2, cy).addScaledVector(d, d.dot(p)); s.position.copy(s.target.position).addScaledVector(d, 95);
    for (const m of this.clouds) { const u = m.userData; u.a += u.v * dt; m.position.set(cam.position.x * .6 + Math.cos(u.a) * u.d, u.y, cam.position.z * .6 + Math.sin(u.a) * u.d); }
  }
}
const tmp = new THREE.Color(), right = new THREE.Vector3(), up2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
