// Light rain: thin streaks that always fall around the camera, drawn in one go.
import * as THREE from 'three';
import { U, Q } from '../engine/clay.js';
export class Rain {
  constructor(scene) {
    const n = this.n = Q.low ? 700 : 1600, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    this.k = { value: 0 }; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uCam: U.uCam, k: this.k, c: U.uSkyA }, vertexShader: `attribute vec4 seed; uniform float uTime,k; uniform vec3 uCam; varying float a; varying vec2 q; void main(){ vec3 B=vec3(26.,15.,26.); float v=8.5+seed.w*3.; vec3 w=seed.xyz*B+vec3(1.1,-v,.5)*uTime; vec3 o=uCam-B*vec3(.5,.42,.5); w=o+mod(w-o,B); vec3 d=normalize(vec3(1.1,-v,.5)); vec3 side=normalize(cross(d,w-uCam)); float L=length(w-uCam); w+=-d*position.y*(.34+.30*seed.w)+side*position.x*(.0022+L*.00052); q=vec2(position.x,position.y); a=k*smoothstep(1.,2.6,L)*(1.-smoothstep(9.,13.,L))*(.45+.55*seed.x); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: 'uniform vec3 c; varying float a; varying vec2 q; void main(){ gl_FragColor=vec4(c*1.5+.16,a*.42*(1.-q.x*q.x)*smoothstep(0.,.25,q.y)*smoothstep(1.,.55,q.y)); }' });
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; scene.add(this.m);
  }
  update(on) { this.k.value += ((on ? 1 : 0) - this.k.value) * .04; this.m.visible = this.k.value > .02; }
}
