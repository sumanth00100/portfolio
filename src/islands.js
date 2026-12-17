import * as THREE from 'three';
import { fbm, smooth, clamp, rng } from './util.js';

function heightFn(R, H, seed) {
  return (x, z) => {
    const r = Math.hypot(x, z) / R;
    const warp = fbm(x * 0.022 + seed, z * 0.022 - seed) * 0.5;
    const m = 1 - (r + warp - 0.22);
    if (m <= 0) return Math.max(-9, m * 26) - 1.2;
    const base = Math.pow(smooth(0, 0.7, m), 1.25);
    const detail = 0.5 + 0.95 * fbm(x * 0.045 + seed * 3, z * 0.045);
    const ridge = 1 - Math.abs(fbm(x * 0.03 - seed, z * 0.03 + seed) * 2 - 1);
    return base * H * detail * (0.7 + 0.6 * ridge * ridge) - 0.8;
  };
}

export function createIsland({ radius = 60, height = 26, seed = 1, res = 120, trees = 120, wire = false } = {}) {
  const grp = new THREE.Group();
  const hf = heightFn(radius, height, seed);
  const size = radius * 2.7;
  const geo = new THREE.PlaneGeometry(size, size, res, res);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hf(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();

  const n = geo.attributes.normal;
  const colors = new Float32Array(p.count * 3);
  const sand = new THREE.Color('#d8c08c'), foam = new THREE.Color('#f2f0e8'), grass = new THREE.Color('#4f7a3a'), grass2 = new THREE.Color('#33552a'),
    dry = new THREE.Color('#8e8a4a'), rock = new THREE.Color('#7b7266'), rock2 = new THREE.Color('#524a42'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), slope = 1 - n.getY(i);
    const nz = fbm(x * 0.15, z * 0.15);
    if (y < 1.7) c.copy(sand).lerp(foam, smooth(0.55, -0.1, y)).lerp(rock2, smooth(-0.8, -3, y) * 0.7);
    else if (slope > 0.34 || y > height * 0.78) c.copy(rock).lerp(rock2, nz);
    else c.copy(grass).lerp(grass2, nz).lerp(dry, smooth(0.45, 0.8, fbm(x * 0.06 + 9, z * 0.06)) * 0.7);
    if (y >= 1.7 && slope > 0.22) c.lerp(rock, smooth(0.22, 0.4, slope));
    const shade = 0.85 + 0.3 * fbm(x * 0.4, z * 0.4);
    colors[i * 3] = c.r * shade; colors[i * 3 + 1] = c.g * shade; colors[i * 3 + 2] = c.b * shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: wire }));
  grp.add(mesh);

  // trees
  if (trees) {
    const r = rng(seed * 977);
    const cone = new THREE.ConeGeometry(0.9, 4.2, 6); cone.translate(0, 2.1, 0);
    const trunk = new THREE.CylinderGeometry(0.12, 0.18, 0.9, 5); trunk.translate(0, 0.45, 0);
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
    const inst = new THREE.InstancedMesh(cone, mat, trees);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3();
    const col = new THREE.Color();
    let placed = 0;
    for (let tries = 0; tries < trees * 30 && placed < trees; tries++) {
      const x = (r() - 0.5) * radius * 2, z = (r() - 0.5) * radius * 2;
      const y = hf(x, z);
      if (y < 2.6 || y > height * 0.6) continue;
      const e = 1.5, slope = Math.hypot(hf(x + e, z) - hf(x - e, z), hf(x, z + e) - hf(x, z - e)) / (2 * e);
      if (slope > 0.55) continue;
      const sc = 0.7 + r() * 1.1;
      pos.set(x, y - 0.2, z); s.set(sc, sc * (0.9 + r() * 0.6), sc);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
      m.compose(pos, q, s); inst.setMatrixAt(placed, m);
      col.setHSL(0.27 + r() * 0.07, 0.4 + r() * 0.2, 0.16 + r() * 0.09); inst.setColorAt(placed, col);
      placed++;
    }
    inst.count = placed;
    grp.add(inst);
  }
  grp.userData.heightAt = hf;
  grp.userData.radius = radius;
  return grp;
}

/** A small Greek temple on a given island. */
export function createTemple() {
  const g = new THREE.Group();
  const marble = new THREE.MeshStandardMaterial({ color: '#e9e2d0', roughness: 0.8 });
  const warm = new THREE.MeshStandardMaterial({ color: '#d6c9a8', roughness: 0.9 });
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(16 - i * 1.2, 0.5, 9 - i * 1.0), warm);
    step.position.y = 0.25 + i * 0.5; g.add(step);
  }
  const cg = new THREE.CylinderGeometry(0.32, 0.38, 4.2, 12);
  for (let i = 0; i < 6; i++)
    for (const z of [-3, 3]) {
      if (i === 3 && z === 3) continue; // a ruined, missing column
      const col = new THREE.Mesh(cg, marble);
      col.position.set(-5.6 + i * 2.24, 3.6, z);
      if (i === 1 && z === -3) { col.scale.y = 0.55; col.position.y = 2.7; }
      g.add(col);
    }
  const arch = new THREE.Mesh(new THREE.BoxGeometry(14, 0.7, 7.4), marble); arch.position.y = 6.1; g.add(arch);
  const ped = new THREE.Shape(); ped.moveTo(-7.2, 0); ped.lineTo(7.2, 0); ped.lineTo(0, 2.1); ped.closePath();
  const pg = new THREE.ExtrudeGeometry(ped, { depth: 7.2, bevelEnabled: false });
  const pm = new THREE.Mesh(pg, marble); pm.position.set(0, 6.45, -3.6); g.add(pm);
  return g;
}

/** Lighthouse with a rotating beam. */
export function createLighthouse() {
  const g = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = 8; cv.height = 128;
  const x = cv.getContext('2d');
  for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#b02c20' : '#f1ece0'; x.fillRect(0, i * 32, 8, 32); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping;
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.6, 26, 20), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
  tower.position.y = 13; g.add(tower);
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.5, 20), new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.7 }));
  gallery.position.y = 26.2; g.add(gallery);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.6, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.2, 1.6) }));
  lamp.position.y = 27.8; g.add(lamp);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 2.2, 16), new THREE.MeshStandardMaterial({ color: '#2a2a2e', roughness: 0.6 }));
  roof.position.y = 30.2; g.add(roof);

  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uI: { value: 1 } },
    vertexShader: 'varying float vT; void main(){ vT = position.x; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying float vT; uniform float uI; void main(){ float a = smoothstep(0.0,40.0,vT) * (1.0 - smoothstep(60.0,320.0,vT)); gl_FragColor = vec4(vec3(1.0,0.85,0.5)*2.0, a*0.2*uI); }',
  });
  const pivot = new THREE.Group(); pivot.position.y = 27.8;
  for (const dir of [0, 1]) {
    const cg = new THREE.ConeGeometry(16, 320, 20, 1, true);
    cg.translate(0, -160, 0); cg.rotateZ(Math.PI / 2); // apex at origin, opening toward +x
    const beam = new THREE.Mesh(cg, beamMat);
    beam.rotation.y = dir * Math.PI;
    pivot.add(beam);
  }
  g.add(pivot);
  const light = new THREE.PointLight('#ffcf8a', 60, 90, 1.6); light.position.y = 28; g.add(light);
  g.userData.pivot = pivot;
  g.userData.beamMat = beamMat;
  return g;
}
