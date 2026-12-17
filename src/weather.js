import * as THREE from 'three';
import { rng } from './util.js';

/** Streaking rain, drawn as line segments animated entirely on the GPU. */
export function createRain() {
  const N = 9000, r = rng(7);
  const pos = new Float32Array(N * 2 * 3), end = new Float32Array(N * 2), seed = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const x = (r() - 0.5) * 80, y = r() * 50, z = (r() - 0.5) * 80, s = r();
    for (let k = 0; k < 2; k++) {
      pos.set([x, y, z], (i * 2 + k) * 3);
      end[i * 2 + k] = k; seed[i * 2 + k] = s;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uAmount: { value: 0 }, uTint: { value: new THREE.Color('#aebccc') } },
    vertexShader: /* glsl */ `
      uniform float uTime; uniform vec3 uCam; attribute float aEnd; attribute float aSeed; varying float vA;
      void main(){
        vec3 p = position;
        float speed = 34.0 + aSeed * 12.0;
        p.y = mod(p.y - uTime * speed, 50.0);
        p.x += (p.y) * 0.22;                 // wind slant
        p = mod(p - uCam + 40.0, 80.0) - 40.0 + uCam; // wrap around camera
        p.y = mod(p.y - uCam.y + 25.0, 50.0) + uCam.y - 25.0;
        vec3 tail = vec3(0.22, 1.0, 0.0) * 0.9 * aEnd;
        vec4 mv = viewMatrix * vec4(p + tail, 1.0);
        vA = (1.0 - aEnd * 0.9) * (0.5 + aSeed * 0.5);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `uniform float uAmount; uniform vec3 uTint; varying float vA; void main(){ gl_FragColor = vec4(uTint * 1.6, vA * uAmount * 0.5); }`,
  });
  const lines = new THREE.LineSegments(g, mat);
  lines.frustumCulled = false;
  return lines;
}

/** Forked lightning bolts + scheduling of strikes. */
export function createLightning(scene) {
  const mat = new THREE.LineBasicMaterial({ color: new THREE.Color(2.4, 2.6, 3.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const group = new THREE.Group();
  scene.add(group);
  const r = Math.random;

  function bolt(origin, dir) {
    group.clear();
    const pts = [];
    const branch = (start, d, len, depth) => {
      let p = start.clone();
      const seg = [p.clone()];
      const steps = Math.floor(len / 12);
      for (let i = 0; i < steps; i++) {
        p.addScaledVector(d, 12).add(new THREE.Vector3((r() - 0.5) * 9, -r() * 3, (r() - 0.5) * 9));
        seg.push(p.clone());
        if (depth < 2 && r() < 0.14) branch(p.clone(), d.clone().add(new THREE.Vector3((r() - 0.5) * 0.8, 0.1, (r() - 0.5) * 0.8)).normalize(), len * 0.35, depth + 1);
      }
      for (let i = 0; i < seg.length - 1; i++) pts.push(seg[i], seg[i + 1]);
    };
    branch(origin, dir, 420, 0);
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    group.add(new THREE.LineSegments(geo, mat));
  }

  let timer = 2, flash = 0, queue = [];
  const camPos = new THREE.Vector3();

  return {
    flash: 0,
    onThunder: null,
    update(dt, camera, storm) {
      camera.getWorldPosition(camPos);
      timer -= dt;
      if (storm > 0.3 && timer <= 0) {
        timer = 2.2 + r() * 6.5 / storm;
        const ang = (r() - 0.5) * 2.2, dist = 500 + r() * 700;
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); fwd.y = 0; fwd.normalize();
        const side = new THREE.Vector3(fwd.z, 0, -fwd.x);
        const origin = camPos.clone().addScaledVector(fwd, dist * Math.cos(ang)).addScaledVector(side, dist * Math.sin(ang));
        origin.y = 330 + r() * 80;
        bolt(origin, new THREE.Vector3((r() - 0.5) * 0.3, -1, (r() - 0.5) * 0.3).normalize());
        queue = [0, 0.09 + r() * 0.07, 0.2 + r() * 0.1].slice(0, r() < 0.5 ? 2 : 3).map((t) => ({ t, p: 1 - r() * 0.4 }));
        const delay = dist / 340 * 0.6;
        setTimeout(() => this.onThunder && this.onThunder(storm, dist), delay * 1000);
        this._since = 0;
      }
      this._since = (this._since ?? 99) + dt;
      let f = 0;
      for (const q of queue) {
        const a = this._since - q.t;
        if (a > 0) f = Math.max(f, q.p * Math.exp(-a * 11));
      }
      flash = f;
      mat.opacity = Math.min(1, flash * 2.2);
      this.flash = flash;
      if (this._since > 1.5 && group.children.length) group.clear();
    },
  };
}
