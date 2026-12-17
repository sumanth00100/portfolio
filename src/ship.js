import * as THREE from 'three';
import { heightAt } from './waves.js';
import { clamp, damp, fbm } from './util.js';
import { createCaptain } from './captain.js';

const L = 22; // hull length (stern +z, bow -z)

const hullW = (u) => 1.95 * Math.pow(Math.sin(Math.PI * (0.035 + 0.93 * u)), 0.62) * (1 - 0.32 * u * u);
const gunwale = (u) => 1.45 + 3.4 * Math.pow(1 - u, 5.5) + 1.05 * Math.pow(u, 6);
const bottom = (u) => -0.95 * Math.pow(Math.sin(Math.PI * (0.02 + 0.96 * u)), 0.5) + 0.9 * Math.pow(Math.abs(2 * u - 1), 4);

function buildHull() {
  const NU = 56, NV = 18;
  const pos = [], col = [], idx = [];
  const wood = new THREE.Color('#6b4426'), tar = new THREE.Color('#1c130d'), band = new THREE.Color('#a8321f'), gold = new THREE.Color('#d9a441');
  const c = new THREE.Color();
  for (let i = 0; i <= NU; i++) {
    const u = i / NU, z = L / 2 - u * L, w = hullW(u), g = gunwale(u), b = bottom(u);
    for (let j = 0; j <= NV; j++) {
      const th = (j / NV) * Math.PI;
      const s = Math.pow(Math.sin(th), 0.72);
      const x = Math.cos(th) * w * (1 + 0.1 * Math.sin(th));
      const y = g + (b - g) * s;
      pos.push(x, y, z);
      const rel = (y - b) / Math.max(0.01, g - b);
      if (y < 0.15) c.copy(tar);
      else if (rel > 0.88) c.copy(gold);
      else if (rel > 0.72) c.copy(band);
      else c.copy(wood).lerp(tar, 0.25 + 0.25 * (1 - rel));
      const grain = 0.88 + 0.24 * fbm(i * 0.7, j * 2.3);
      col.push(c.r * grain, c.g * grain, c.b * grain);
    }
  }
  for (let i = 0; i < NU; i++)
    for (let j = 0; j < NV; j++) {
      const a = i * (NV + 1) + j, b = a + 1, c2 = a + NV + 1, d = c2 + 1;
      idx.push(a, b, c2, b, d, c2);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function buildDeck() {
  const NU = 40, pos = [], idx = [], uv = [];
  for (let i = 0; i <= NU; i++) {
    const u = i / NU, z = L / 2 - u * L, w = hullW(u) * 0.9, y = 0.78 + 0.5 * Math.pow(1 - u, 5);
    pos.push(-w, y, z, w, y, z);
    uv.push(0, u * 6, 1, u * 6);
  }
  for (let i = 0; i < NU; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function sailTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const x = c.getContext('2d');
  const stripes = 9;
  for (let i = 0; i < stripes; i++) {
    x.fillStyle = i % 2 ? '#e8dcc0' : '#9c2a1c';
    x.fillRect((i * 512) / stripes, 0, 512 / stripes + 1, 512);
  }
  // weave + weathering
  for (let i = 0; i < 9000; i++) {
    x.fillStyle = `rgba(${Math.random() < 0.5 ? '40,25,10' : '255,245,220'},${Math.random() * 0.07})`;
    x.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 3, 1);
  }
  const grad = x.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(30,18,6,0.45)');
  x.fillStyle = grad; x.fillRect(0, 0, 512, 512);
  // emblem
  x.strokeStyle = 'rgba(25,14,6,.85)'; x.lineWidth = 7;
  x.beginPath(); x.arc(256, 250, 70, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.moveTo(190, 250); x.lineTo(322, 250); x.moveTo(256, 184); x.lineTo(256, 316); x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function deckTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#8a5f37'; x.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(30,15,5,${0.25 + Math.random() * 0.2})`; x.fillRect(i * 16, 0, 1.5, 256); }
  for (let i = 0; i < 600; i++) { x.fillStyle = `rgba(20,10,0,${Math.random() * 0.12})`; x.fillRect(Math.random() * 128, Math.random() * 256, 1, 4 + Math.random() * 8); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function createShip() {
  const root = new THREE.Group();   // world placement + buoyancy
  const body = new THREE.Group();   // local contents
  root.add(body);

  const hull = new THREE.Mesh(buildHull(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.02, side: THREE.DoubleSide }));
  body.add(hull);
  body.add(new THREE.Mesh(buildDeck(), new THREE.MeshStandardMaterial({ map: deckTexture(), roughness: 0.9, side: THREE.DoubleSide })));

  const wood = new THREE.MeshStandardMaterial({ color: '#4a2f1a', roughness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2a1a0e', roughness: 0.9 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#c99a3e', roughness: 0.45, metalness: 0.55 });

  // ram at the bow, just under the waterline
  const ram = new THREE.Mesh(new THREE.ConeGeometry(0.42, 3.4, 8), new THREE.MeshStandardMaterial({ color: '#7c5a2a', roughness: 0.5, metalness: 0.5 }));
  ram.rotation.x = -Math.PI / 2; ram.position.set(0, -0.55, -L / 2 - 1.3);
  body.add(ram);
  // bow post + painted eyes
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.6, 8), wood);
  stem.position.set(0, 2.5, -L / 2 + 0.05); stem.rotation.x = -0.3; body.add(stem);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshStandardMaterial({ color: '#f4ecd6', roughness: 0.6, side: THREE.DoubleSide }));
    eye.position.set(s * (hullW(0.97) + 0.02), 1.55, -L / 2 + 1.4); eye.rotation.y = s * Math.PI / 2;
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), new THREE.MeshBasicMaterial({ color: '#06121c' }));
    pupil.position.z = 0.01; eye.add(pupil); body.add(eye);
  }
  // stern post fan (aphlaston)
  const sternTop = gunwale(0);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 2.2, 8), wood);
  post.position.set(0, sternTop + 0.7, L / 2 - 0.15); body.add(post);
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.1, 24, 1, false, -1.0, 2.0), goldMat);
  fan.rotation.set(Math.PI / 2, 0, Math.PI / 2); fan.position.set(0, sternTop + 2.3, L / 2 - 0.2); body.add(fan);

  // mast, yard, sail
  const mastH = 12.5, mastZ = -1.2;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.27, mastH, 10), wood);
  mast.position.set(0, mastH / 2 + 0.8, mastZ); body.add(mast);
  const yardY = 11.4;
  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 11.6, 8), dark);
  yard.rotation.z = Math.PI / 2; yard.position.set(0, yardY, mastZ); body.add(yard);
  const boom = yard.clone(); boom.position.y = 3.9; boom.scale.set(1.1, 0.95, 1.1); body.add(boom);

  const SW = 10.6, SH = yardY - 3.9;
  const sailGeo = new THREE.PlaneGeometry(SW, SH, 28, 22);
  const sailTex = sailTexture();
  const sailMat = new THREE.MeshStandardMaterial({ map: sailTex, emissiveMap: sailTex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.4, roughness: 0.95, side: THREE.DoubleSide });
  const sail = new THREE.Mesh(sailGeo, sailMat);
  sail.position.set(0, (yardY + 3.9) / 2, mastZ - 0.1);
  body.add(sail);
  const sailBase = sailGeo.attributes.position.array.slice();

  // rigging
  const rig = new THREE.LineBasicMaterial({ color: '#2b2016' });
  const line = (a, b) => body.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]), rig));
  const top = [0, mastH + 0.6, mastZ];
  line(top, [0, gunwale(1) + 1.6, -L / 2 + 0.2]);
  line(top, [0, sternTop + 1.8, L / 2 - 0.2]);
  for (const s of [-1, 1]) {
    line([s * 5.7, yardY, mastZ], [s * 2.0, 1.5, mastZ - 3]);
    line([s * 5.7, yardY, mastZ], [s * 1.6, 1.5, mastZ + 6]);
    line([0, 9.5, mastZ], [s * 1.8, 1.4, mastZ + 1.2]);
    line([0, 9.5, mastZ], [s * 1.8, 1.4, mastZ - 2.6]);
  }

  // oars (rowers) — two banks per side
  const oars = [];
  const oarGeo = new THREE.CylinderGeometry(0.045, 0.07, 7.2, 6);
  oarGeo.rotateZ(Math.PI / 2); oarGeo.translate(0, 0, 0);
  const bladeGeo = new THREE.BoxGeometry(1.5, 0.04, 0.42);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const u = 0.2 + (i / 11) * 0.58;
      const z = L / 2 - u * L, w = hullW(u);
      const pivot = new THREE.Group();
      pivot.position.set(side * (w + 0.02), gunwale(u) - 0.45, z);
      const shaft = new THREE.Mesh(oarGeo, wood);
      shaft.position.x = side * 2.0;
      const blade = new THREE.Mesh(bladeGeo, wood);
      blade.position.x = side * 5.4;
      pivot.add(shaft, blade);
      body.add(pivot);
      oars.push({ pivot, side, phase: i * 0.55 + (side > 0 ? 0.25 : 0) });
    }
  }
  // steering oars
  for (const s of [-1, 1]) {
    const so = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 6.2, 6), wood);
    so.position.set(s * 1.3, sternTop - 1.2, L / 2 - 1.8); so.rotation.set(-0.95, 0, s * 0.18); body.add(so);
  }

  // shields along the rail
  const shieldMat = new THREE.MeshStandardMaterial({ color: '#b8872f', roughness: 0.4, metalness: 0.6 });
  for (const side of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const u = 0.3 + i * 0.07, w = hullW(u);
      const sh = new THREE.Mesh(new THREE.CircleGeometry(0.42, 14), shieldMat);
      sh.position.set(side * (w + 0.03), gunwale(u) - 0.05, L / 2 - u * L); sh.rotation.y = side * Math.PI / 2;
      body.add(sh);
    }

  // raised stern platform + the captain
  const platform = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.9, 2.7), wood);
  platform.position.set(0, 2.05, 8.1); body.add(platform);
  const captain = createCaptain();
  captain.group.position.set(0, 3.0, 8.2);
  captain.group.scale.setScalar(1.25);
  body.add(captain.group);

  // stern lantern
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, 1.2) }));
  lantern.position.set(0, sternTop + 3.7, L / 2 - 0.2); body.add(lantern);
  const light = new THREE.PointLight('#ffb060', 0, 55, 1.6);
  light.position.copy(lantern.position); body.add(light);
  const deckLight = new THREE.PointLight('#ff9a50', 0, 22, 1.8);
  deckLight.position.set(0, 3.2, -1); body.add(deckLight);

  // --- animation state
  const st = { y: 0, pitch: 0, roll: 0, billow: 0.5 };
  const sp = sailGeo.attributes.position;

  function update(t, dt, shipX, shipZ, amp, storm, speed, night) {
    const hB = heightAt(shipX, shipZ - L * 0.42, t, amp);
    const hS = heightAt(shipX, shipZ + L * 0.42, t, amp);
    const hP = heightAt(shipX - 2, shipZ, t, amp);
    const hT = heightAt(shipX + 2, shipZ, t, amp);
    const hC = heightAt(shipX, shipZ, t, amp);
    const targetY = (hB + hS + hC * 2) / 4 - 0.1;
    st.y = damp(st.y, targetY, 7, dt);
    st.pitch = damp(st.pitch, Math.atan2(hB - hS, L * 0.84) * 0.9, 6, dt);
    st.roll = damp(st.roll, Math.atan2(hT - hP, 4) * 0.9 + Math.sin(t * 0.7) * 0.012 * (1 + storm * 3), 6, dt);
    root.position.set(shipX, st.y, shipZ);
    root.rotation.set(st.pitch, 0, st.roll, 'YXZ');

    // sail billow with wind, ripple with time
    st.billow = damp(st.billow, 0.55 + storm * 0.45 + clamp(speed * 0.05, 0, 0.3), 2, dt);
    const arr = sp.array;
    for (let i = 0; i < sp.count; i++) {
      const bx = sailBase[i * 3], by = sailBase[i * 3 + 1];
      const u = bx / SW + 0.5, v = by / SH + 0.5;
      const bulge = Math.sin(u * Math.PI) * (0.35 + 0.65 * Math.sin(v * Math.PI * 0.9 + 0.2));
      const flutter = Math.sin(t * 2.1 + u * 7 + v * 3) * 0.06 + Math.sin(t * 3.7 + v * 9) * 0.03 * (1 + storm * 2);
      arr[i * 3 + 2] = -(bulge * 2.1 * st.billow + flutter * (0.3 + v * 0.7));
    }
    sp.needsUpdate = true;
    sailGeo.computeVertexNormals();

    // rowing
    const rate = 1.1 + clamp(speed * 0.05, 0, 1.2);
    for (const o of oars) {
      const ph = t * rate * 1.6 + o.phase;
      o.pivot.rotation.y = o.side * Math.sin(ph) * 0.34;
      // blade dips into the water while sweeping aft, lifts clear on the recovery
      o.pivot.rotation.z = -o.side * (0.04 + 0.27 * (0.5 - 0.5 * Math.cos(ph)));
    }

    captain.update(t, storm, clamp(speed * 0.05, 0, 1));
    const l = night * (0.95 + Math.sin(t * 9) * 0.04 + Math.sin(t * 23) * 0.03);
    light.intensity = l * 120; deckLight.intensity = l * 55;
  }

  return { root, update, length: L, halfW: 2, sailMat };
}
