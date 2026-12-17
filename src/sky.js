import * as THREE from 'three';
import { NOISE, SKY_BASE } from './glsl.js';

const vert = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww; // pin to far plane
}`;

const frag = /* glsl */ `
precision highp float;
varying vec3 vDir;
uniform float uTime, uCloud, uStorm, uStars, uFlash, uMoonI;
uniform vec3 uMoonDir;
${NOISE}
${SKY_BASE}

void main(){
  vec3 d = normalize(vDir);
  vec3 col = skyBase(d);
  if (d.y < 0.0) col = mix(col, uHorizon * 0.6, clamp(-d.y * 10.0, 0.0, 1.0));

  // ---- stars + milky way
  if (uStars > 0.01 && d.y > -0.1) {
    float vis = smoothstep(-0.05, 0.12, d.y) * uStars;
    vec3 acc = vec3(0.0);
    for (int L = 0; L < 2; L++) {
      float sc = L == 0 ? 230.0 : 95.0;
      vec3 sp = d * sc, id = floor(sp), f = fract(sp) - 0.5;
      float r = hash13(id);
      vec3 off = (vec3(hash13(id + 1.7), hash13(id + 3.1), hash13(id + 5.9)) - 0.5) * 0.7;
      float dd = length(f - off);
      float on = step(L == 0 ? 0.955 : 0.985, r);
      float tw = 0.65 + 0.35 * sin(uTime * (1.5 + r * 4.0) + r * 60.0);
      float s = smoothstep(L == 0 ? 0.16 : 0.22, 0.0, dd) * on * tw * (L == 0 ? 1.0 : 2.2);
      vec3 tint = mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.85, 0.65), hash13(id + 9.3));
      acc += tint * s;
    }
    vec3 g = normalize(vec3(0.35, 0.55, -0.75));
    float band = exp(-pow(dot(d, g) * 2.6, 2.0));
    float neb = fbm3(d.xy * 5.0 + 3.0) * fbm3(d.yz * 6.0 + 7.0);
    float dust = smoothstep(0.25, 0.7, fbm3(d.xz * 9.0 + 2.0));
    acc += vec3(0.30, 0.36, 0.62) * band * (0.15 + neb * 1.6) * (1.0 - dust * 0.55);
    col += acc * vis * 1.6;
  }

  // ---- moon
  float md = dot(d, uMoonDir);
  if (uMoonI > 0.01 && md > 0.98) {
    vec3 pl = (d - uMoonDir * md) * 90.0;
    float crater = 0.72 + 0.28 * fbm3(pl.xy * 3.0 + pl.z * 2.0);
    float disc = smoothstep(0.99935, 0.99955, md);
    col += vec3(0.85, 0.9, 1.0) * disc * crater * 2.6 * uMoonI;
  }
  col += vec3(0.5, 0.6, 0.9) * (pow(max(md, 0.0), 160.0) * 0.35 + pow(max(md, 0.0), 14.0) * 0.05) * uMoonI;

  // ---- clouds
  float dens = 0.0;
  if (d.y > 0.0 && uCloud > 0.01) {
    vec2 cuv = d.xz / (d.y + 0.16) * 0.55 + vec2(uTime * 0.006, uTime * 0.0025);
    float c = fbm(cuv * 1.1);
    float thr = 1.02 - uCloud * 0.62;
    dens = smoothstep(thr, thr + 0.26, c);
    float cs = fbm((cuv + uSunDir.xz * 0.12) * 1.1);
    float light = clamp(0.55 + (c - cs) * 3.2, 0.0, 1.0);
    vec3 lit = uSunColor * uSunI * 0.85 + mix(uHorizon, uZenith, 0.5) * 0.9;
    vec3 dark = mix(uZenith, uHorizon, 0.35) * mix(0.55, 0.28, uStorm);
    vec3 cc = mix(dark, lit, light * (1.0 - uStorm * 0.75));
    float fade = smoothstep(0.0, 0.22, d.y);
    col = mix(col, cc, dens * fade * (0.5 + 0.45 * uStorm + 0.1 * uCloud));
    dens *= fade;
  }

  // ---- sun disc (occluded by cloud)
  float mu = dot(d, uSunDir);
  col += uSunColor * uSunI * smoothstep(0.99972, 0.99986, mu) * 28.0 * (1.0 - dens * 0.85);

  col += uFlash * vec3(0.55, 0.65, 0.95) * (0.35 + dens * 1.2);
  gl_FragColor = vec4(col, 1.0);
}`;

export function createSky(shared) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      ...shared,
      uTime: { value: 0 },
      uCloud: { value: 0.4 },
      uStorm: { value: 0 },
      uStars: { value: 0 },
      uFlash: { value: 0 },
      uMoonI: { value: 0 },
      uMoonDir: { value: new THREE.Vector3(0.3, 0.6, -0.7) },
    },
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 28), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  return mesh;
}
