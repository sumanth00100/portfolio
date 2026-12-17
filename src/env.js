import * as THREE from 'three';
import { makeSampler, clamp } from './util.js';

const c = (hex) => {
  const col = new THREE.Color(hex);
  return [col.r, col.g, col.b];
};

/**
 * The voyage, as a series of keyframes along scroll progress (0 → 1).
 * Colours are linear-space; sunElev/sunAz in degrees.
 */
const KEYS = [
  { t: 0.0,  sunElev: 3,   sunAz: 14,  zenith: c('#22335c'), horizon: c('#ff9a58'), sunCol: c('#ffb067'), fog: 0.0017, cloud: 0.38, storm: 0, stars: 0.18, wave: 0.55, exposure: 0.95, bloom: 0.75, deep: c('#041c28'), shallow: c('#0f4a58'), tint: c('#fff0e0'), rays: 0.55 },
  { t: 0.14, sunElev: 11,  sunAz: 24,  zenith: c('#3a6aa8'), horizon: c('#ffd7a6'), sunCol: c('#ffd9a8'), fog: 0.0013, cloud: 0.42, storm: 0, stars: 0.0,  wave: 0.62, exposure: 0.95, bloom: 0.6,  deep: c('#052638'), shallow: c('#13667a'), tint: c('#ffffff'), rays: 0.4 },
  { t: 0.28, sunElev: 1.5, sunAz: -22, zenith: c('#40305f'), horizon: c('#ff7a45'), sunCol: c('#ff8a4c'), fog: 0.0016, cloud: 0.55, storm: 0, stars: 0.35, wave: 0.68, exposure: 0.95, bloom: 0.8,  deep: c('#071a2b'), shallow: c('#124160'), tint: c('#ffe4d2'), rays: 0.6 },
  { t: 0.38, sunElev: -14, sunAz: -22, zenith: c('#020712'), horizon: c('#0c1c38'), sunCol: c('#ff6a30'), fog: 0.0012, cloud: 0.25, storm: 0, stars: 1.0,  wave: 0.6,  exposure: 1.25, bloom: 0.9,  deep: c('#010812'), shallow: c('#07203a'), tint: c('#d8e6ff'), rays: 0.0 },
  { t: 0.49, sunElev: -20, sunAz: -22, zenith: c('#04080f'), horizon: c('#18232d'), sunCol: c('#ff6a30'), fog: 0.0020, cloud: 0.7,  storm: 0.35, stars: 0.5, wave: 0.95, exposure: 1.15, bloom: 0.8, deep: c('#02090f'), shallow: c('#0a222c'), tint: c('#c9dbe8'), rays: 0.0 },
  { t: 0.58, sunElev: -6,  sunAz: -22, zenith: c('#0c1317'), horizon: c('#3a494f'), sunCol: c('#aab8c0'), fog: 0.0034, cloud: 1.0,  storm: 1.0, stars: 0.0, wave: 1.9,  exposure: 1.4,  bloom: 0.5, deep: c('#03090c'), shallow: c('#0f2830'), tint: c('#c4d6d6'), rays: 0.0 },
  { t: 0.68, sunElev: 4,   sunAz: 32,  zenith: c('#2a3842'), horizon: c('#98968a'), sunCol: c('#ffcf94'), fog: 0.0027, cloud: 0.92, storm: 0.35, stars: 0.0, wave: 1.2, exposure: 1.0,  bloom: 0.6,  deep: c('#04121a'), shallow: c('#164650'), tint: c('#f0e8d8'), rays: 0.5 },
  { t: 0.78, sunElev: 9,   sunAz: 36,  zenith: c('#4274a4'), horizon: c('#ffc47e'), sunCol: c('#ffcc90'), fog: 0.0016, cloud: 0.55, storm: 0,   stars: 0.0, wave: 0.72, exposure: 0.95, bloom: 0.7, deep: c('#05283a'), shallow: c('#1a7f8c'), tint: c('#fff2dc'), rays: 0.65 },
  { t: 0.89, sunElev: 14,  sunAz: 20,  zenith: c('#4a86bc'), horizon: c('#ffe2b4'), sunCol: c('#ffe0b0'), fog: 0.0013, cloud: 0.45, storm: 0,   stars: 0.0, wave: 0.6,  exposure: 0.95, bloom: 0.55, deep: c('#062c40'), shallow: c('#1c8a98'), tint: c('#ffffff'), rays: 0.5 },
  { t: 1.0,  sunElev: 6,   sunAz: 30,   zenith: c('#2a4f90'), horizon: c('#ffb46c'), sunCol: c('#ffb268'), fog: 0.0011, cloud: 0.36, storm: 0,   stars: 0.12, wave: 0.46, exposure: 0.82, bloom: 0.6, deep: c('#052233'), shallow: c('#14697a'), tint: c('#fff0dc'), rays: 0.5 },
];

const sample = makeSampler(KEYS);
const D2R = Math.PI / 180;

export function sampleEnv(p, out = {}) {
  const e = sample(p);
  out.zenith = e.zenith.map((v) => Math.max(0, v));
  out.horizon = e.horizon.map((v) => Math.max(0, v));
  out.deep = e.deep.map((v) => Math.max(0, v));
  out.shallow = e.shallow.map((v) => Math.max(0, v));
  out.tint = e.tint.map((v) => Math.max(0, v));
  out.sunCol = e.sunCol.map((v) => Math.max(0, v));
  out.fog = e.fog;
  out.cloud = clamp(e.cloud);
  out.storm = clamp(e.storm);
  out.stars = clamp(e.stars);
  out.wave = Math.max(0.2, e.wave);
  out.exposure = e.exposure;
  out.bloom = Math.max(0, e.bloom);
  out.rays = clamp(e.rays);
  out.sunElev = e.sunElev;
  out.sunAz = e.sunAz;
  const el = e.sunElev * D2R, az = e.sunAz * D2R;
  out.sunDir = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
  // Sun glow fades as it sinks well below the horizon.
  out.sunI = clamp((e.sunElev + 6) / 8);
  const mel = 38 * D2R, maz = 28 * D2R;
  out.moonDir = [Math.sin(maz) * Math.cos(mel), Math.sin(mel), -Math.cos(maz) * Math.cos(mel)];
  out.moonI = clamp((-e.sunElev - 2) / 8) * (1 - out.storm * 0.9);
  return out;
}
