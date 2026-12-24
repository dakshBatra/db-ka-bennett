// Sky, sun, haze and shadows, and the moods of the day. The skies are painted ahead of time (tools/sky.html): real air scattering and marched clouds.
import * as THREE from 'three';
import { U } from '../engine/clay.js';
const col = (h) => new THREE.Color(h);
// sky: which painting, amp: how bright, cover: how much plain haze hides it, haze: start, length and sun glow of the distance haze
export const MOODS = {
  morning: { name: 'Morning', icon: '🌤️', sky: 'morning', amp: 1.0, cover: 0, plain: '#dfe6ea', sunC: '#fff2e0', sunI: 5.2, az: 118, el: 44, gr: '#7a776a', hs: '#d6e0ec', hg: '#8d877a', hI: .32, fog: '#c3d2de', start: 18, len: 560, glow: .8, night: 0, exp: 1.34, rim: '#fff3dc', env: 1.0, warm: .15 },
  golden: { name: 'Golden hour', icon: '🌇', sky: 'golden', amp: .92, cover: 0, plain: '#ffd9b0', sunC: '#ffc081', sunI: 5.0, az: 244, el: 13, gr: '#7a6c5a', hs: '#ccd2e4', hg: '#94806c', hI: .36, fog: '#dcc3a4', start: 14, len: 430, glow: 2.2, night: .24, exp: 1.52, rim: '#ffca8a', env: .92, warm: 1 },
  night: { name: 'Night', icon: '🌙', sky: 'night', amp: .85, cover: 0, plain: '#18203a', sunC: '#a9bdf2', sunI: .40, az: 150, el: 52, gr: '#0c0e14', hs: '#5f72a6', hg: '#3b3644', hI: .27, fog: '#151c33', start: 16, len: 380, glow: .2, night: 1, exp: 1.6, rim: '#aebfff', env: 1.0, warm: .2 },
  kohra: { name: 'Kohra', icon: '🌫️', sky: 'morning', amp: .8, cover: .97, plain: '#cfd3d4', sunC: '#fff0da', sunI: .9, az: 130, el: 34, gr: '#6d6a62', hs: '#e2e8ee', hg: '#8d867a', hI: .42, fog: '#c6cacb', start: 1, len: 62, glow: .5, night: .5, exp: 1.15, rim: '#ffffff', env: .85, warm: 0 },
  inside: { name: '', icon: '', sky: 'morning', amp: .8, cover: 1, plain: '#ece8e0', sunC: '#ffe8c6', sunI: 2.9, az: 202, el: 66, gr: '#ddd3c4', hs: '#fff6ea', hg: '#ecdfcd', hI: 1.12, fog: '#ece8e0', start: 80, len: 900, glow: 0, night: .85, exp: 1.16, rim: '#fff0dc', env: .8, warm: .15 },
};
const CK = ['plain', 'sunC', 'gr', 'hs', 'hg', 'fog', 'rim'], NK = ['amp', 'cover', 'sunI', 'az', 'el', 'hI', 'start', 'len', 'glow', 'night', 'exp', 'env', 'warm'];
export class Sky {
  constructor(scene, renderer, tex) {
    this.scene = scene; this.r = renderer; this.tex = tex; this.cur = {}; this.from = null; this.k = 1; this.mood = 'morning'; const m = MOODS.morning; for (const c of CK) this.cur[c] = col(m[c]); for (const n of NK) this.cur[n] = m[n];
    const uni = this.uni = { ta: { value: tex.morning }, tb: { value: tex.morning }, mixK: { value: 1 }, amp: { value: 1 }, cover: { value: 0 }, plain: { value: this.cur.plain }, fogC: { value: this.cur.fog }, sunC: { value: this.cur.sunC }, sd: { value: new THREE.Vector3() }, disc: { value: 1 }, night: U.uNight, uTime: U.uTime };
    this.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uni, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: `varying vec3 d; uniform sampler2D ta,tb; uniform vec3 plain,fogC,sunC,sd; uniform float mixK,amp,cover,disc,night,uTime;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.7)))*43758.5); }
      vec3 un(vec3 c){ return pow(c,vec3(2.2))*6.; }
      void main(){ vec3 v=normalize(d); float el=asin(clamp(v.y,0.,1.)); float az=atan(v.x,-v.z)/6.2831853; vec2 q=vec2(az+uTime*.00004,1.-sqrt(el/1.5707963)); vec2 gx=vec2(1./4096.,0.);
        vec3 c=un(mix(textureGrad(ta,q,gx,gx.yx).rgb,textureGrad(tb,q,gx,gx.yx).rgb,mixK))*amp; float s=max(dot(v,sd),0.);
        c=mix(c,plain*(1.+.25*pow(s,8.)*disc),cover*mix(1.,.86,smoothstep(.2,1.,v.y))); c=mix(c,fogC+sunC*pow(s,8.)*.12*(1.-night),(1.-smoothstep(-.02,.09,v.y))*.75); if(disc<.5) c=mix(vec3(dot(c,vec3(.30,.59,.11))),c,.45);
        if(disc>.5){ float vis=1.-cover*.7; float sun=smoothstep(.99990,.99996,s); float moon=smoothstep(.99972,.99978,s); c+=sunC*(pow(s,900.)*.9+pow(s,90.)*.16)*(1.-night)*vis; c=mix(c+sunC*sun*26.*vis*step(night,.6),c+vec3(1.5,1.52,1.45)*moon*(.75+.25*h(floor(v*420.)))+vec3(.25,.3,.4)*pow(s,300.)*.5,step(.6,night)*(1.-cover));
          if(night>.6&&cover<.5){ vec3 g=v*150.; vec3 i=floor(g); float r=h(i); vec3 f=fract(g)-.5; float tw=.7+.3*sin(uTime*2.+r*60.); c+=step(.991,r)*smoothstep(.22,.0,length(f))*tw*(night-.6)*(.4+3.*fract(r*913.))*smoothstep(.04,.4,v.y)*(1.-smoothstep(.02,.09,dot(c,vec3(.33)))); } }
        gl_FragColor=vec4(c,1.); }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), this.mat); this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    // two shadow maps for one sun: a sharp one round the hero, a wide one for everything else. Only the first one gives light.
    const sun = (size, half) => { const l = new THREE.DirectionalLight('#fff', 3); l.castShadow = true; const s = l.shadow; s.mapSize.set(size, size); s.camera.near = 1; s.camera.far = 320; const c = s.camera; c.left = c.bottom = -half; c.right = c.top = half; c.updateProjectionMatrix(); l.userData.half = half; scene.add(l, l.target); return l; };
    this.sun = sun(2048, 15); this.sun.shadow.bias = -.0002; this.sun.shadow.normalBias = .018; this.sun.shadow.radius = 2.2; this.far = sun(2048, 92); this.far.shadow.bias = -.0006; this.far.shadow.normalBias = .10; this.far.shadow.radius = 1.4; this.far.intensity = 0; this.far.shadow.autoUpdate = false; this.fp = new THREE.Vector3(1e4, 0, 0);
    this.hemi = new THREE.HemisphereLight('#fff', '#888', 1); scene.add(this.hemi);
    this.pm = new THREE.PMREMGenerator(renderer); this.envScene = new THREE.Scene(); this.envScene.add(new THREE.Mesh(this.dome.geometry, this.mat)); const fl = new THREE.Mesh(new THREE.CircleGeometry(9.6, 40), new THREE.MeshBasicMaterial({ color: '#777' })); fl.rotation.x = -Math.PI / 2; fl.position.y = -.35; this.envScene.add(fl); this.envFloor = fl; const wl = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 4, 96, 1, true), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { c: { value: new THREE.Color() }, w: { value: new THREE.Color() }, f: { value: new THREE.Color() }, k: { value: 0 } }, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 p; uniform vec3 c,w,f; uniform float k; float h(float n){ return fract(sin(n*12.9898)*43758.5453); } float ns(float x){ float i=floor(x),t=fract(x); t=t*t*(3.-2.*t); return mix(h(mod(i,96.)),h(mod(i+1.,96.)),t); } void main(){ float a=(atan(p.x,p.z)/6.2831853+.5)*96.; float t=ns(a*.25)*.55+ns(a)*.28+ns(mod(a*4.,96.))*.12; float b=step(.62,h(floor(a/8.)+3.)); float top=mix(.25+t*.95,.9+.42*h(floor(a/8.)),b); float al=1.-smoothstep(-.09,.09,p.y-top); if(al<.01) discard; vec3 q=mix(c*(.55+.9*t),w*(.75+.25*step(.4,fract(p.y*5.))),b); gl_FragColor=vec4(mix(q,f,k),al); }`, transparent: true })); this.envScene.add(wl); this.envTree = wl;
    this.apply(true);
  }
  setHalf(h) { this.room = h < 40; this.fp.x = 1e4; }
  to(mood, instant) { const m = MOODS[mood]; this.mood = mood; this.from = {}; for (const c of CK) this.from[c] = this.cur[c].clone(); for (const n of NK) this.from[n] = this.cur[n]; this.uni.ta.value = this.uni.tb.value; this.uni.tb.value = this.tex[m.sky]; this.goal = m; this.k = instant ? 1 : 0; if (instant) this.step(1); }
  step(k) { const e = k * k * (3 - 2 * k); for (const c of CK) this.cur[c].copy(this.from[c]).lerp(tmp.set(this.goal[c]), e); for (const n of NK) this.cur[n] = this.from[n] + (this.goal[n] - this.from[n]) * e; this.uni.mixK.value = e; this.apply(k >= 1); }
  apply(env) {
    const c = this.cur, u = this.uni, a = c.az * Math.PI / 180, e = c.el * Math.PI / 180; this.dir = u.sd.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); this.sun.color.copy(c.sunC); this.sun.intensity = c.sunI; this.hemi.color.copy(c.hs); this.hemi.groundColor.copy(c.hg); this.hemi.intensity = c.hI; u.amp.value = c.amp; u.cover.value = c.cover;
    U.uNight.value = c.night; U.uRim.value.copy(c.rim); U.uRimK.value = .10 + c.warm * .08; U.uSun.value.copy(this.dir); U.uSunC.value.copy(c.sunC); U.uSkyA.value.copy(c.fog); U.uHaze.value.set(c.start, c.len, c.glow * (1 - c.night * .7), 0); this.fp.x = 1e4;
    if (env) { u.disc.value = 0; const g = Math.max(.02, (c.sunI * Math.sin(e) / 3.1 + .55 * c.amp * (1 - c.night * .9)) * .8); this.envFloor.material.color.copy(c.gr).multiplyScalar(g); { const t = this.envTree.material.uniforms; t.c.value.set('#4a5338').multiplyScalar(g * .7); t.w.value.set('#c9c4b8').multiplyScalar(g * .5); t.f.value.copy(c.fog); t.k.value = Math.min(1, .16 + c.cover); } const old = this.env; this.env = this.pm.fromScene(this.envScene, 0, .1, 40); this.scene.environment = this.env.texture; if (old) old.dispose(); u.disc.value = 1; }
    this.scene.environmentIntensity = c.env;
  }
  place(l, p) { // whole shadow pixels, so edges do not swim
    const h = l.userData.half, tx = 2 * h / l.shadow.mapSize.x, d = this.dir; right.crossVectors(UP, d).normalize(); up2.crossVectors(d, right); const cx = Math.round(p.dot(right) / tx) * tx, cy = Math.round(p.dot(up2) / tx) * tx; l.target.position.set(0, 0, 0).addScaledVector(right, cx).addScaledVector(up2, cy).addScaledVector(d, d.dot(p)); l.position.copy(l.target.position).addScaledVector(d, 160); l.updateMatrixWorld(); l.target.updateMatrixWorld();
  }
  update(dt, t, p, cam) {
    if (this.k < 1) { this.k = Math.min(1, this.k + dt / 2.2); this.step(this.k); } this.dome.position.copy(cam.position);
    // the sharp map sits a little ahead of the hero, where the camera looks
    cam.getWorldDirection(ahead); ahead.y = 0; ahead.normalize(); near3.set(p.x, p.y, p.z).addScaledVector(ahead, 7); this.place(this.sun, near3); if (Math.hypot(near3.x - this.fp.x, near3.z - this.fp.z) > 14) { this.fp.set(p.x, 0, p.z).addScaledVector(ahead, 40); this.place(this.far, this.fp); this.fp.copy(near3); this.far.shadow.needsUpdate = true; }
  }
}
const tmp = new THREE.Color(), right = new THREE.Vector3(), up2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ahead = new THREE.Vector3(), near3 = new THREE.Vector3();
