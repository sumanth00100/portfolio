import * as THREE from 'three';

/**
 * The captain — a bronze-helmeted figure at the stern, one arm pointing at the horizon,
 * a spear in the other hand and a cloak that streams harder as the storm builds.
 * Built entirely from primitives. Faces −Z (the bow). Feet at y = 0.
 */
export function createCaptain() {
  const g = new THREE.Group();
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
  const skin = M('#c58f6a', { roughness: 0.75 });
  const crimson = M('#8c2418', { roughness: 0.85, side: THREE.DoubleSide });
  const leather = M('#4a2c18', { roughness: 0.8 });
  const bronze = M('#c8903d', { roughness: 0.38, metalness: 0.45 });
  const darkBronze = M('#8a5f24', { roughness: 0.45, metalness: 0.45 });
  const cloth = M('#5a4630', { roughness: 0.9 });
  const hair = M('#2a1a10', { roughness: 0.95 });

  const add = (geo, mat, x = 0, y = 0, z = 0, parent = g) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // legs + boots
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.085, 0.07, 0.78, 10), cloth, s * 0.1, 0.5, 0);
    add(new THREE.CylinderGeometry(0.095, 0.085, 0.26, 10), leather, s * 0.1, 0.13, -0.01);
    add(new THREE.BoxGeometry(0.11, 0.07, 0.2), leather, s * 0.1, 0.035, -0.04);
  }
  // tunic skirt (pteruges), belt, torso, cuirass
  add(new THREE.CylinderGeometry(0.2, 0.29, 0.46, 18, 1, true), crimson, 0, 0.96, 0);
  for (let i = 0; i < 12; i++) { // leather straps over the skirt
    const a = (i / 12) * Math.PI * 2;
    const st = add(new THREE.BoxGeometry(0.09, 0.26, 0.012), leather, Math.sin(a) * 0.255, 0.86, Math.cos(a) * 0.255);
    st.rotation.y = a; st.rotation.x = 0.17 * 0;
  }
  add(new THREE.CylinderGeometry(0.205, 0.18, 0.5, 16), crimson, 0, 1.3, 0);
  const cuirass = add(new THREE.CylinderGeometry(0.215, 0.185, 0.38, 16, 1, true), bronze, 0, 1.33, 0);
  cuirass.scale.z = 0.82;
  const belt = add(new THREE.TorusGeometry(0.19, 0.028, 8, 20), M('#d8a84a', { metalness: 0.6, roughness: 0.35 }), 0, 1.07, 0);
  belt.rotation.x = Math.PI / 2;
  // neck + head
  add(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10), skin, 0, 1.56, 0);
  const head = new THREE.Group(); head.position.set(0, 1.68, 0); g.add(head);
  add(new THREE.SphereGeometry(0.115, 20, 16), skin, 0, 0, 0, head);
  const beard = add(new THREE.SphereGeometry(0.1, 16, 12), hair, 0, -0.07, -0.045, head);
  beard.scale.set(0.95, 1.15, 0.85);
  add(new THREE.BoxGeometry(0.09, 0.025, 0.03), hair, 0, 0.0, -0.105, head); // moustache
  // helmet: dome, brim, nose guard, cheek plates, crest
  const dome = add(new THREE.SphereGeometry(0.135, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), bronze, 0, 0.03, 0, head);
  dome.scale.set(1, 1.08, 1.05);
  add(new THREE.TorusGeometry(0.132, 0.014, 8, 24), darkBronze, 0, 0.032, 0, head).rotation.x = Math.PI / 2;
  add(new THREE.BoxGeometry(0.022, 0.1, 0.02), bronze, 0, -0.03, -0.128, head);
  for (const s of [-1, 1]) {
    const c = add(new THREE.BoxGeometry(0.02, 0.1, 0.1), bronze, s * 0.118, -0.04, -0.02, head);
    c.rotation.y = s * 0.2;
  }
  const crestShape = new THREE.Shape();
  crestShape.moveTo(-0.15, 0); crestShape.quadraticCurveTo(-0.12, 0.2, 0.05, 0.19);
  crestShape.quadraticCurveTo(0.22, 0.18, 0.3, -0.06); crestShape.lineTo(0.2, -0.02);
  crestShape.quadraticCurveTo(0.08, 0.1, -0.1, 0.03); crestShape.closePath();
  const crestGeo = new THREE.ExtrudeGeometry(crestShape, { depth: 0.035, bevelEnabled: false });
  crestGeo.translate(0, 0, -0.0175);
  const crest = new THREE.Mesh(crestGeo, crimson);
  crest.rotation.y = Math.PI / 2; crest.position.set(0, 0.145, 0.02);
  head.add(crest);

  // pauldrons
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.085, 14, 10), bronze, s * 0.235, 1.5, 0);

  // arms: shoulder → upper arm → forearm → hand
  function arm(side) {
    const sh = new THREE.Group(); sh.position.set(side * 0.235, 1.5, 0); g.add(sh);
    add(new THREE.CapsuleGeometry(0.052, 0.26, 4, 10), crimson, 0, -0.19, 0, sh);
    const fore = new THREE.Group(); fore.position.set(0, -0.37, 0); sh.add(fore);
    add(new THREE.CapsuleGeometry(0.046, 0.24, 4, 10), skin, 0, -0.17, 0, fore);
    add(new THREE.CylinderGeometry(0.052, 0.05, 0.1, 10), darkBronze, 0, -0.07, 0, fore); // bracer
    add(new THREE.SphereGeometry(0.05, 10, 8), skin, 0, -0.33, 0, fore);
    return { sh, fore };
  }
  const left = arm(-1), right = arm(1);
  // left arm: sweeps out toward the horizon
  left.sh.rotation.set(1.42, 0, 0.1);
  left.fore.rotation.set(0.12, 0, 0);
  // right arm: grips the spear
  right.sh.rotation.set(0.35, 0, -0.08);
  right.fore.rotation.set(1.15, 0, 0);

  // spear (in the right hand)
  const spear = new THREE.Group(); spear.position.set(0.3, 0.0, -0.33); g.add(spear);
  add(new THREE.CylinderGeometry(0.018, 0.022, 2.5, 8), leather, 0, 1.15, 0, spear);
  add(new THREE.ConeGeometry(0.04, 0.28, 8), bronze, 0, 2.54, 0, spear);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 8), darkBronze, 0, 2.4, 0, spear);
  spear.rotation.x = -0.04;

  // cloak — a cloth sheet pinned at the shoulders, simulated by simple wind flutter
  const CW = 0.62, CH = 1.45, cloakGeo = new THREE.PlaneGeometry(CW, CH, 10, 18);
  cloakGeo.translate(0, -CH / 2, 0);
  const cloak = new THREE.Mesh(cloakGeo, crimson);
  cloak.position.set(0, 1.53, 0.15);
  g.add(cloak);
  const base = cloakGeo.attributes.position.array.slice();
  add(new THREE.SphereGeometry(0.035, 10, 8), M('#e0b24e', { metalness: 0.7, roughness: 0.3 }), 0, 1.5, -0.2); // clasp
  // trim along the cloak hem is baked into vertex colours
  const cols = new Float32Array(cloakGeo.attributes.position.count * 3);
  const c1 = new THREE.Color('#ffffff'), c2 = new THREE.Color('#e8c46a');
  for (let i = 0; i < cloakGeo.attributes.position.count; i++) {
    const v = -base[i * 3 + 1] / CH, c = v > 0.94 ? c2 : c1;
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  cloakGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  cloak.material = crimson.clone(); cloak.material.vertexColors = true;

  const cp = cloakGeo.attributes.position;

  function update(t, storm, wind) {
    // balance on the heaving deck + lean into the weather
    g.rotation.z = Math.sin(t * 0.9) * 0.018;
    g.rotation.x = 0.03 + storm * 0.1 + Math.sin(t * 0.7 + 1) * 0.012;
    head.rotation.y = Math.sin(t * 0.35) * 0.18 - 0.05;          // surveying the sea
    head.rotation.x = Math.sin(t * 0.5) * 0.03;
    left.sh.rotation.x = 1.42 + Math.sin(t * 0.6) * 0.04;
    spear.rotation.z = Math.sin(t * 0.8) * 0.015;
    crest.rotation.z = -0.12 - wind * 0.35 + Math.sin(t * 4.2) * 0.04 * (1 + storm * 3);

    const w = 0.35 + wind * 0.9 + storm * 0.9;
    const arr = cp.array;
    for (let i = 0; i < cp.count; i++) {
      const x = base[i * 3], r = -base[i * 3 + 1] / CH; // r: 0 at shoulders, 1 at hem
      const fl = Math.sin(t * (3.2 + storm * 3) + x * 6 + r * 5) * 0.06 + Math.sin(t * 5.1 + r * 9) * 0.03;
      arr[i * 3 + 2] = r * (0.12 + w * 0.5) + fl * r * (0.6 + w * 1.4);
      arr[i * 3 + 1] = base[i * 3 + 1] + r * r * w * 0.06 * Math.sin(t * 2 + x * 4);
      arr[i * 3] = x * (1 + r * 0.25) + Math.sin(t * 2.4 + r * 3) * 0.03 * r * w;
    }
    cp.needsUpdate = true;
    cloakGeo.computeVertexNormals();
  }

  return { group: g, update };
}
