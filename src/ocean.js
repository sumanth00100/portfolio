import * as THREE from 'three';
import { NOISE, SKY_BASE } from './glsl.js';
import { waveUniform } from './waves.js';

const vert = /* glsl */ `
uniform float uTime, uAmp;
uniform vec4 uWaves[5];
varying vec3 vWorld;
varying vec3 vNormal;
varying float vH;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec3 disp = vec3(0.0);
  vec3 n = vec3(0.0, 1.0, 0.0);
  float sumNy = 0.0;
  for (int i = 0; i < 5; i++){
    vec4 w = uWaves[i];
    float A = w.w * uAmp;
    float k = w.z;
    float Q = 0.8 / (k * A * 5.0);
    float th = k * dot(w.xy, wp.xz) - sqrt(9.81 * k) * uTime + float(i) * 1.7;
    float c = cos(th), s = sin(th);
    disp.x += Q * A * w.x * c;
    disp.z += Q * A * w.y * c;
    disp.y += A * s;
    n.x -= w.x * k * A * c;
    n.z -= w.y * k * A * c;
    sumNy += Q * k * A * s;
  }
  n.y = 1.0 - sumNy;
  wp.xyz += disp;
  vWorld = wp.xyz;
  vNormal = normalize(n);
  vH = disp.y;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const frag = /* glsl */ `
precision highp float;
uniform float uTime, uAmp, uStorm, uFog, uFlash;
uniform vec3 uCam, uShip, uDeep, uShallow, uAmbient;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vH;
${NOISE}
${SKY_BASE}

vec2 grad(vec2 p){
  float e = 0.04;
  float n0 = fbm3(p);
  return vec2(fbm3(p + vec2(e, 0.0)) - n0, fbm3(p + vec2(0.0, e)) - n0) / e;
}

void main(){
  vec3 toCam = uCam - vWorld;
  float dist = length(toCam);
  vec3 V = toCam / dist;
  vec3 N = normalize(vNormal);

  // fine ripples, faded with distance to dodge aliasing
  float detail = exp(-dist / 170.0) * mix(0.4, 1.0, uStorm);
  vec2 q = vWorld.xz;
  if (detail > 0.035) {
    vec2 g1 = grad(q * 0.55 + vec2(uTime * 0.5, uTime * 0.85));
    vec2 g2 = grad(q * 1.6 - vec2(uTime * 0.8, uTime * 1.1));
    N = normalize(N + vec3(g1.x + g2.x * 0.55, 0.0, g1.y + g2.y * 0.55) * detail * 0.22);
  }

  float ndv = max(dot(N, V), 0.0);
  float F = 0.018 + 0.982 * pow(1.0 - ndv, 5.0);
  F = mix(F, F * 0.7, uStorm);

  vec3 R = reflect(-V, N);
  R.y = max(R.y, 0.015);
  vec3 refl = skyBase(R);
  refl *= mix(1.0, 0.55, uStorm);

  // body colour — lit by ambient sky, brighter on wave faces / crests
  float crest = clamp(vH / (1.4 * uAmp + 0.5) * 0.5 + 0.5, 0.0, 1.0);
  vec3 body = mix(uDeep, uShallow, crest * 0.8) * (0.22 + uAmbient * 1.05);
  // sun scatter through thin crests
  vec3 Ls = normalize(vec3(uSunDir.x, 0.0, uSunDir.z));
  vec3 Vs = normalize(vec3(-V.x, 0.0, -V.z));
  float sss = pow(max(dot(Ls, Vs), 0.0), 3.0) * smoothstep(0.35, 1.0, crest) * max(uSunDir.y + 0.08, 0.0);
  body += uShallow * uSunColor * uSunI * sss * 2.2;

  vec3 col = mix(body, refl, F);

  // glitter on the sun path
  float mu = max(dot(R, uSunDir), 0.0);
  col += uSunColor * uSunI * pow(mu, 1800.0) * 14.0 * (0.4 + 0.6 * detail);

  // ---- foam: crests + wake
  float foam = 0.0;
  if (dist < 650.0) {
    float nz = fbm3(q * 0.9 + uTime * 0.12);
    foam = smoothstep(0.62, 0.95, crest + (nz - 0.5) * 0.55 + uStorm * 0.12) * (0.18 + 0.82 * uStorm) * 0.9 * exp(-dist / 400.0);
  }

  float wake = 0.0, hull = 0.0;
  vec2 l = vWorld.xz - uShip.xz;           // ship local; +z is astern
  if (l.y > -14.0 && l.y < 100.0 && abs(l.x) < 34.0) {
  float behind = l.y;
  float wk = smoothstep(-2.0, 3.0, behind) * (1.0 - smoothstep(14.0, 95.0, behind));
  float width = 2.0 + 0.16 * max(behind, 0.0);
  float core = (1.0 - smoothstep(width * 0.35, width, abs(l.x))) * wk;
  float vlines = (1.0 - smoothstep(0.0, 0.8 + behind * 0.02, abs(abs(l.x) - (1.7 + 0.2 * max(behind, 0.0))))) * wk;
  float wn = fbm(l * 0.7 + vec2(uTime * 0.5, -uTime * 0.2));
  wake = clamp(core * smoothstep(0.3, 0.8, wn + 0.15) + vlines * 0.8 * smoothstep(0.35, 0.7, wn), 0.0, 1.0);
  hull = (1.0 - smoothstep(1.4, 2.7, abs(l.x))) * smoothstep(-12.5, -9.0, l.y) * (1.0 - smoothstep(9.0, 12.5, l.y));
  hull *= smoothstep(0.3, 0.75, fbm(l * 1.6 + uTime * 0.4));
  }
  float fa = clamp(foam + wake * 0.95 + hull * 0.7, 0.0, 1.0);
  vec3 foamCol = (uAmbient * 1.1 + uSunColor * uSunI * max(uSunDir.y, 0.0) * 0.9 + 0.05) * vec3(0.95, 0.98, 1.0);
  col = mix(col, foamCol, fa * 0.92);

  // ---- fog (same exp² as scene fog) toward sky colour in this direction
  float f = 1.0 - exp(-dist * dist * uFog * uFog);
  vec3 fd = normalize(vec3(-V.x, 0.03, -V.z));
  col = mix(col, skyBase(fd), f);

  col += uFlash * vec3(0.5, 0.6, 0.85) * (0.12 + F * 0.8);
  gl_FragColor = vec4(col, 1.0);
}`;

export function createOcean(shared) {
  const R = 3600, N = 240;
  const pos = new Float32Array((N + 1) * (N + 1) * 3);
  let o = 0;
  for (let j = 0; j <= N; j++) {
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1;
      pos[o++] = Math.sign(u) * Math.pow(Math.abs(u), 2.1) * R;
      pos[o++] = 0;
      pos[o++] = Math.sign(v) * Math.pow(Math.abs(v), 2.1) * R;
    }
  }
  const idx = [];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);

  const mat = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      ...shared,
      uTime: { value: 0 },
      uAmp: { value: 0.6 },
      uStorm: { value: 0 },
      uFog: { value: 0.0015 },
      uFlash: { value: 0 },
      uCam: { value: new THREE.Vector3() },
      uShip: { value: new THREE.Vector3() },
      uDeep: { value: new THREE.Color() },
      uShallow: { value: new THREE.Color() },
      uAmbient: { value: new THREE.Color() },
      uWaves: { value: waveUniform.map((w) => new THREE.Vector4(...w)) },
    },
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  return mesh;
}
