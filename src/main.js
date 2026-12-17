import './style.css';
import * as THREE from 'three';
import Lenis from 'lenis';
import gsap from 'gsap';
import { sampleEnv } from './env.js';
import { createSky } from './sky.js';
import { createOcean } from './ocean.js';
import { createShip } from './ship.js';
import { createIsland, createTemple, createLighthouse } from './islands.js';
import { createRain, createLightning } from './weather.js';
import { createPost } from './post.js';
import { Soundscape } from './audio.js';
import { createUI, projectP } from './ui.js';
import { content, TOTAL_DISTANCE as TOTAL } from './content.js';
import { clamp, damp, lerp, smooth, makeSampler, vnoise, rng } from './util.js';

const $ = (id) => document.getElementById(id);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = matchMedia('(max-width: 860px), (pointer: coarse)').matches;

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2')); } catch { return false; }
}

let lenis;
const seek = (p) => lenis && lenis.scrollTo(p * lenis.limit, { duration: 3.2, easing: (t) => 1 - Math.pow(1 - t, 3) });

/* ─────────────────────────  static fallback  ───────────────────────── */
if (!webglOK()) {
  document.body.classList.remove('loading');
  document.body.classList.add('static', 'ready');
  $('loader').remove();
  createUI({ onSeek: () => {} });
  throw new Error('WebGL2 unavailable — showing the static portfolio.');
}

document.body.classList.add('loading');

/* ─────────────────────────  renderer / scene  ───────────────────────── */
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
let pixelRatio = Math.min(devicePixelRatio, isMobile ? 1.25 : 1.75);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#ffa060', 0.0015);
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.3, 9000);

const shared = {
  uSunDir: { value: new THREE.Vector3() }, uSunColor: { value: new THREE.Color() },
  uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uSunI: { value: 1 },
};

const sky = createSky(shared); scene.add(sky);
const ocean = createOcean(shared); scene.add(ocean);
const ship = createShip(); scene.add(ship.root);
const rain = createRain(); scene.add(rain);
const lightning = createLightning(scene);

const sun = new THREE.DirectionalLight('#fff', 2); scene.add(sun, sun.target);
const moon = new THREE.DirectionalLight('#9db8ff', 0); scene.add(moon, moon.target);
const hemi = new THREE.HemisphereLight('#88aaff', '#103040', 0.5); scene.add(hemi);
const fillLight = new THREE.DirectionalLight('#ffd9b0', 0); scene.add(fillLight, fillLight.target);

/* ─────────────────────────  islands  ───────────────────────── */
const world = { islands: [], lighthouse: null };
function buildWorld() {
  const r = rng(42);
  content.projects.forEach((_, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    const isl = createIsland({ radius: 54 + ((i * 17) % 14), height: 20 + ((i * 7) % 12), seed: i * 3 + 1.7, res: isMobile ? 90 : 130, trees: 130 });
    const z = -projectP(i) * TOTAL, x = side * (102 + (i % 3) * 7);
    isl.position.set(x, 0, z);
    isl.rotation.y = r() * Math.PI * 2;
    scene.add(isl);
    world.islands.push({ obj: isl, x, z, side });
    if (i === 2) {
      // place a Greek temple on the flattest high ground
      const hf = isl.userData.heightAt; let best = null, bs = 1e9;
      for (let k = 0; k < 400; k++) {
        const px = (r() - 0.5) * 70, pz = (r() - 0.5) * 70, h = hf(px, pz);
        if (h < 6 || h > 16) continue;
        const e = 6, s = Math.abs(hf(px + e, pz) - hf(px - e, pz)) + Math.abs(hf(px, pz + e) - hf(px, pz - e));
        if (s < bs) { bs = s; best = [px, h, pz]; }
      }
      if (best) { const t = createTemple(); t.position.set(best[0], best[1] - 0.3, best[2]); t.rotation.y = -isl.rotation.y + Math.PI / 2 * 0; isl.add(t); }
    }
  });
  // distant mountains for depth
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    const m = createIsland({ radius: 230 + r() * 160, height: 90 + r() * 110, seed: 50 + i * 2.3, res: 70, trees: 0 });
    m.position.set(side * (780 + r() * 700), -2, -(i / 15) * TOTAL * 1.15 - 200);
    scene.add(m);
  }
  // lighthouse isle — the end of the voyage
  const li = createIsland({ radius: 95, height: 22, seed: 9.9, res: isMobile ? 100 : 150, trees: 90 });
  li.position.set(-24, 0, -(TOTAL + 300));
  scene.add(li);
  const hf = li.userData.heightAt; let bh = -1, bp = [0, 0];
  for (let k = 0; k < 300; k++) { const px = (r() - 0.5) * 50, pz = (r() - 0.5) * 50, h = hf(px, pz); if (h > bh) { bh = h; bp = [px, pz]; } }
  const lh = createLighthouse(); lh.position.set(bp[0], bh - 0.5, bp[1]); li.add(lh);
  world.lighthouse = lh;
}

/* ─────────────────────────  gulls  ───────────────────────── */
const gulls = [];
{
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, 1.1, 0, 0, 0, 0, -0.35], 3)); wingGeo.computeVertexNormals();
  const mat = new THREE.MeshBasicMaterial({ color: '#f4f1ea', side: THREE.DoubleSide, fog: true });
  const r = rng(5);
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group(), a = new THREE.Mesh(wingGeo, mat), b = new THREE.Mesh(wingGeo, mat);
    b.scale.x = -1; g.add(a, b); g.scale.setScalar(1.6); scene.add(g);
    gulls.push({ g, a, b, ph: r() * 6.28, rad: 22 + r() * 40, hgt: 10 + r() * 22, sp: 0.18 + r() * 0.15, cz: -r() * 30 });
  }
}

/* ─────────────────────────  post  ───────────────────────── */
const post = createPost(renderer, scene, camera, { samples: isMobile ? 0 : 4 });
post.composer.setPixelRatio(pixelRatio);
post.composer.setSize(innerWidth, innerHeight);

/* ─────────────────────────  camera rail  ───────────────────────── */
const camKeys = [
  { t: 0.00, pos: [-12, 2.6, 38], look: [-10, 6, -20],  fov: 40 },
  { t: 0.10, pos: [-16, 3.6, 30], look: [-6, 5.5, -8],  fov: 38 },
  { t: 0.20, pos: [27, 5.5, 9],   look: [-9, 6.5, -2],  fov: 42 },
  { t: 0.30, pos: [9, 2.6, 15],   look: [-2, 7, -16],   fov: 50 },
  { t: 0.345, pos: [0, 2.6, -6.5], look: [0, 44, -72],  fov: 58 },
  { t: 0.455, pos: [0, 2.6, -6.5], look: [0, 44, -72],  fov: 58 },
  { t: 0.49, pos: [-7, 5, 26],    look: [0, 4, -8],     fov: 46 },
  { t: 0.58, pos: [0, 9, 30],     look: [0, 3, -22],    fov: 54 },
  { t: 0.66, pos: [9, 4.5, 20],   look: [0, 4, -26],    fov: 50 },
  { t: 0.72, pos: [0, 5.5, 24],   look: [0, 6, -34],    fov: 48 },
  { t: 0.87, pos: [0, 5.5, 24],   look: [0, 6, -34],    fov: 48 },
  { t: 0.94, pos: [0, 12, 46],    look: [0, 5, -90],    fov: 40 },
  { t: 1.00, pos: [7, 9, 62],     look: [0, 13, -140],  fov: 36 },
];
const camSample = makeSampler(camKeys);
const camPos = new THREE.Vector3(-8, 2, 17), camLook = new THREE.Vector3(3, 4.5, -40);
const tmpV = new THREE.Vector3(), tmpL = new THREE.Vector3();

/* ─────────────────────────  state  ───────────────────────── */
const state = { target: 0, p: 0, vel: 0, t: 0, intro: 0, started: false, env: {} };
let ui, audio = new Soundscape(), soundOn = false;

function setSoundUI(on) { $('soundBtn').setAttribute('aria-pressed', String(on)); }
$('soundBtn').addEventListener('click', async () => {
  if (!audio.started) { await audio.start(); soundOn = true; } else { soundOn = !soundOn; audio.setOn(soundOn); }
  setSoundUI(soundOn);
});
lightning.onThunder = (s, d) => audio.thunder(s, d);

/* ─────────────────────────  frame  ───────────────────────── */
const sunScreen = new THREE.Vector3();
let lastNow = performance.now();
let frames = 0, acc = 0, lastP = 0;

let failures = 0, dead = false;
function toStatic(err) {
  if (dead) return; dead = true;
  console.error('Falling back to static portfolio:', err);
  document.body.classList.remove('loading');
  document.body.classList.add('static', 'ready');
  $('loader').remove();
  try { lenis && lenis.destroy(); } catch {}
}
function frame(now) {
  if (dead) return;
  requestAnimationFrame(frame);
  try { tick(now); failures = 0; } catch (e) { if (++failures > 3) toStatic(e); }
}
function tick(now) {
  const dt = Math.min((now - lastNow) / 1000, 0.05); lastNow = now;
  state.t += dt;
  lenis.raf(now);

  const prev = state.p;
  state.p = damp(state.p, state.target, 3.2, dt);
  if (Math.abs(state.p - state.target) < 1e-5) state.p = state.target;
  const p = state.p;
  state.vel = damp(state.vel, ((p - prev) / Math.max(dt, 1e-3)) * TOTAL, 4, dt);
  const speed = Math.abs(state.vel);
  const t = state.t;

  // ── environment
  const env = sampleEnv(p, state.env);
  const flash = lightning.flash;
  shared.uSunDir.value.set(...env.sunDir);
  shared.uSunColor.value.setRGB(...env.sunCol);
  shared.uZenith.value.setRGB(...env.zenith);
  shared.uHorizon.value.setRGB(...env.horizon);
  shared.uSunI.value = env.sunI;

  sky.material.uniforms.uTime.value = t;
  sky.material.uniforms.uCloud.value = env.cloud;
  sky.material.uniforms.uStorm.value = env.storm;
  sky.material.uniforms.uStars.value = env.stars;
  sky.material.uniforms.uFlash.value = flash;
  sky.material.uniforms.uMoonI.value = env.moonI;
  sky.material.uniforms.uMoonDir.value.set(...env.moonDir);

  const ou = ocean.material.uniforms;
  ou.uTime.value = t; ou.uAmp.value = env.wave; ou.uStorm.value = env.storm; ou.uFog.value = env.fog; ou.uFlash.value = flash;
  ou.uDeep.value.setRGB(...env.deep); ou.uShallow.value.setRGB(...env.shallow);
  const sunAmb = Math.max(env.sunElev, 0) / 45;
  ou.uAmbient.value.setRGB(
    env.horizon[0] * 0.55 + env.zenith[0] * 0.45 + env.sunCol[0] * sunAmb * 0.25,
    env.horizon[1] * 0.55 + env.zenith[1] * 0.45 + env.sunCol[1] * sunAmb * 0.25,
    env.horizon[2] * 0.55 + env.zenith[2] * 0.45 + env.sunCol[2] * sunAmb * 0.25,
  );

  scene.fog.color.setRGB(env.horizon[0], env.horizon[1], env.horizon[2]);
  scene.fog.density = env.fog;
  renderer.toneMappingExposure = env.exposure;

  // ── ship
  const shipZ = -p * TOTAL;
  ship.update(t, dt, 0, shipZ, env.wave, env.storm, speed, clamp(1 - env.sunI * 1.2 + env.storm * 0.4));
  ou.uShip.value.set(0, 0, shipZ);

  // ── lights (follow the ship)
  const sp = ship.root.position;
  const dayI = smooth(-3, 7, env.sunElev);
  sun.color.setRGB(env.sunCol[0], env.sunCol[1], env.sunCol[2]).lerp(new THREE.Color('#fff4e0'), clamp(env.sunElev / 40));
  sun.intensity = dayI * 3.6 * (1 - env.storm * 0.55);
  sun.position.set(sp.x + env.sunDir[0] * 200, sp.y + env.sunDir[1] * 200 + 4, sp.z + env.sunDir[2] * 200);
  sun.target.position.copy(sp);
  moon.intensity = env.moonI * 1.1 + flash * 4;
  moon.position.set(sp.x + env.moonDir[0] * 200, sp.y + env.moonDir[1] * 200, sp.z + env.moonDir[2] * 200);
  moon.target.position.copy(sp);
  hemi.color.setRGB(env.zenith[0] * 1.6, env.zenith[1] * 1.6, env.zenith[2] * 1.6);
  hemi.groundColor.setRGB(env.deep[0] * 1.5 + 0.02, env.deep[1] * 1.5 + 0.03, env.deep[2] * 1.5 + 0.04);
  hemi.intensity = 0.7 + dayI * 1.1 + env.moonI * 0.45 + flash * 3;
  // soft fill from the sunward side so the backlit hull keeps its shape
  fillLight.color.setRGB(env.horizon[0] * 1.3 + 0.1, env.horizon[1] * 1.3 + 0.1, env.horizon[2] * 1.3 + 0.1);
  fillLight.intensity = (0.4 + dayI * 1.2) * (1 - env.storm * 0.4);
  fillLight.position.set(sp.x - env.sunDir[0] * 120 + 40, sp.y + 60, sp.z - env.sunDir[2] * 120 + 60);
  fillLight.target.position.copy(sp);
  ship.sailMat.emissiveIntensity = 0.12 + env.sunI * 0.5 + env.moonI * 0.1;

  // ── weather
  const ru = rain.material.uniforms;
  ru.uTime.value = t; ru.uCam.value.copy(camera.position); ru.uAmount.value = smooth(0.22, 0.75, env.storm);
  lightning.update(dt, camera, env.storm);

  // ── lighthouse beam
  if (world.lighthouse) {
    world.lighthouse.userData.pivot.rotation.y = t * 0.55;
    world.lighthouse.userData.beamMat.uniforms.uI.value = 0.22 + (1 - env.sunI) * 1.2 + 0.15 * smooth(0.85, 1, p);
  }

  // ── gulls
  gulls.forEach((s, i) => {
    const a = t * s.sp + s.ph, vis = 1 - smooth(0.28, 0.34, p) + smooth(0.88, 0.95, p);
    s.g.visible = vis > 0.01;
    const cx = 0, cz = shipZ - 20 + s.cz;
    s.g.position.set(cx + Math.cos(a) * s.rad, s.hgt + Math.sin(a * 1.7 + i) * 2.2, cz + Math.sin(a) * s.rad * 1.4);
    s.g.rotation.y = -a + Math.PI;
    const flap = Math.sin(t * 5.2 + s.ph * 3) * 0.45;
    s.a.rotation.z = flap; s.b.rotation.z = -flap;
  });

  // ── camera rail
  const base = camSample(p);
  const ix = state.intro;
  const sway = reduceMotion ? 0 : 1;
  let px = base.pos[0], py = base.pos[1], pz = base.pos[2];
  let lx = base.look[0], ly = base.look[1], lz = base.look[2];
  // island focus (projects chapter)
  let focus = 0, fx = 0, fz = 0, fside = 0;
  for (const isl of world.islands) {
    const w = Math.exp(-Math.pow((shipZ - isl.z - 8) / 78, 2));
    if (w > focus) { focus = w; fx = isl.x; fz = isl.z; fside = isl.side; }
  }
  if (focus > 0.001) {
    px -= fside * 11 * focus; py += 2.2 * focus;
    lx = lerp(lx, fx - 0 , focus * 0.82); ly = lerp(ly, 11, focus * 0.7); lz = lerp(lz, fz - shipZ, focus * 0.7);
  }
  // opening push-in
  const e = 1 - ix;
  px += e * -6; py += e * 7; pz += e * 38;
  tmpV.set(px, py, pz).add(sp.clone().setY(0)).add(tmpL.set(0, sp.y * 0.35, 0));
  tmpL.set(lx, ly, lz).add(sp.clone().setY(0));
  camPos.x = damp(camPos.x, tmpV.x, 3.4, dt); camPos.y = damp(camPos.y, tmpV.y, 3.4, dt); camPos.z = damp(camPos.z, tmpV.z, 3.4, dt);
  camLook.x = damp(camLook.x, tmpL.x, 4.2, dt); camLook.y = damp(camLook.y, tmpL.y, 4.2, dt); camLook.z = damp(camLook.z, tmpL.z, 4.2, dt);
  camera.position.copy(camPos);
  const sh = env.storm * 0.16 * sway;
  camera.position.x += (vnoise(t * 2.1, 1) - 0.5) * sh + Math.sin(t * 0.35) * 0.08 * sway;
  camera.position.y += (vnoise(t * 2.4, 7) - 0.5) * sh + Math.sin(t * 0.5) * 0.06 * sway;
  camera.position.y = Math.max(camera.position.y, 1.3 + ocean.material.uniforms.uAmp.value * 1.1);
  camera.lookAt(camLook);
  camera.rotateZ(ship.root.rotation.z * 0.35 * sway + (vnoise(t * 1.3, 3) - 0.5) * 0.02 * env.storm * sway);
  const fov = base.fov + clamp(speed * 0.02, 0, 4) + (1 - ix) * 8;
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = damp(camera.fov, fov, 3, dt); camera.updateProjectionMatrix(); }

  if (window.__camOverride) { // dev-only inspection hook
    const o = window.__camOverride;
    camera.position.set(sp.x + o.pos[0], sp.y + o.pos[1], sp.z + o.pos[2]);
    camera.lookAt(sp.x + o.look[0], sp.y + o.look[1], sp.z + o.look[2]);
  }
  ocean.position.set(camera.position.x, 0, camera.position.z);
  sky.position.copy(camera.position);
  ou.uCam.value.copy(camera.position);

  // ── post
  sunScreen.set(env.sunDir[0], env.sunDir[1], env.sunDir[2]).multiplyScalar(1000).add(camera.position).project(camera);
  const fwd = tmpV.set(0, 0, -1).applyQuaternion(camera.quaternion);
  const facing = smooth(0.1, 0.55, fwd.x * env.sunDir[0] + fwd.y * env.sunDir[1] + fwd.z * env.sunDir[2]);
  const cu = post.cinema.uniforms;
  cu.uTime.value = t;
  cu.uSun.value.set(sunScreen.x * 0.5 + 0.5, sunScreen.y * 0.5 + 0.5);
  cu.uRays.value = env.rays * facing * smooth(-4, 2, env.sunElev) * (1 - env.storm * 0.8) * (isMobile ? 0.6 : 1);
  cu.uRayCol.value.setRGB(env.sunCol[0], env.sunCol[1], env.sunCol[2]);
  cu.uTint.value.setRGB(env.tint[0], env.tint[1], env.tint[2]);
  cu.uFlash.value = flash;
  cu.uAspect.value = camera.aspect;
  post.bloom.strength = env.bloom * (0.55 + 0.45 * ix) + flash * 1.4;
  post.bloom.threshold = lerp(1.0, 0.7, env.storm);

  post.composer.render(dt);

  // ── ui + audio
  ui.update(p, flash);
  audio.update(env, p, speed * 0.02, dt);
  document.body.classList.toggle('scrolled', p > 0.012);

  // ── adaptive quality
  acc += dt; frames++;
  if (frames === 90) {
    const avg = acc / frames; acc = 0; frames = 0;
    if (avg > 0.026 && pixelRatio > 0.8) { pixelRatio = Math.max(0.75, pixelRatio - 0.25); applySize(); }
  }
}

function applySize() {
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(innerWidth, innerHeight, false);
  post.composer.setPixelRatio(pixelRatio);
  post.composer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', applySize);

/* ─────────────────────────  boot  ───────────────────────── */
const fill = $('loaderFill'), sub = $('loaderSub');
const step = async (pct, msg, fn) => { sub.textContent = msg; fill.style.width = pct + '%'; await new Promise((r) => setTimeout(r, 60)); fn && fn(); await new Promise((r) => setTimeout(r, 120)); };

(async function boot() {
try {
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.85 });
  lenis.stop();
  lenis.on('scroll', ({ scroll, limit }) => { state.target = limit > 0 ? clamp(scroll / limit) : 0; });
  ui = createUI({ onSeek: seek });

  await step(18, 'Charting the seas…', buildWorld);
  await step(48, 'Raising the sails…');
  await step(72, 'Calling the winds…', () => { post.composer.render(0.016); });
  await step(100, 'The crew awaits.');
  requestAnimationFrame(frame);
  $('loaderActions').hidden = false;
  sub.textContent = 'Your voyage is ready.';

  const begin = async (withSound) => {
    if (state.started) return; state.started = true;
    if (withSound) { await audio.start(); soundOn = true; setSoundUI(true); }
    $('loader').classList.add('gone');
    document.body.classList.remove('loading');
    document.body.classList.add('ready');
    gsap.to(state, { intro: 1, duration: reduceMotion ? 0.1 : 7.5, ease: 'power2.inOut' });
    gsap.from('#p-hero .card > *', { y: 40, opacity: 0, duration: 2.2, stagger: 0.25, ease: 'power3.out', delay: 1.4, clearProps: 'all' });
    setTimeout(() => lenis.start(), 1200);
  };
  $('beginSound').addEventListener('click', () => begin(true));
  $('beginSilent').addEventListener('click', () => begin(false));
} catch (e) { toStatic(e); }
})();

// Debug hook for development (harmless in production)
window.__odyssey = { state, renderer, scene, camera, post, sky, ocean, ship, seek: (p) => { state.target = p; state.p = p; } };
