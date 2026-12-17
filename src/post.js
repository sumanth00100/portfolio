import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const CinemaShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uSun: { value: new THREE.Vector2(0.5, 0.5) },
    uRays: { value: 0 },
    uRayCol: { value: new THREE.Color('#ffb070') },
    uTint: { value: new THREE.Color('#ffffff') },
    uAberr: { value: 0.012 },
    uGrain: { value: 0.035 },
    uVig: { value: 0.55 },
    uAspect: { value: 1 },
    uFlash: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: /* glsl */ `
    precision highp float;
    uniform sampler2D tDiffuse; uniform float uTime, uRays, uAberr, uGrain, uVig, uAspect, uFlash;
    uniform vec2 uSun; uniform vec3 uRayCol, uTint; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv, c = uv - 0.5;
      float r2 = dot(c * vec2(uAspect, 1.0), c * vec2(uAspect, 1.0));
      vec2 off = c * r2 * uAberr;
      vec3 col = vec3(texture2D(tDiffuse, uv + off).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - off).b);

      if (uRays > 0.001) {
        vec2 dir = (uSun - uv) / 36.0;
        vec2 p = uv + dir * h(uv * 91.7 + uTime);
        float illum = 1.0; vec3 acc = vec3(0.0);
        for (int i = 0; i < 36; i++) {
          p += dir;
          vec3 s = texture2D(tDiffuse, p).rgb;
          float l = clamp(dot(s, vec3(0.3, 0.59, 0.11)) - 1.1, 0.0, 2.5);
          acc += vec3(l * illum);
          illum *= 0.962;
        }
        col += acc * uRays * 0.02 * uRayCol;
      }

      col *= uTint;
      // gentle S-curve + saturation
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(lum), col, 1.08);
      // split tone: teal shadows, warm highlights
      col += vec3(-0.004, 0.003, 0.012) * (1.0 - smoothstep(0.0, 0.5, lum));
      col += uFlash * vec3(0.04, 0.05, 0.08);

      float vig = 1.0 - smoothstep(0.15, 0.85, sqrt(r2) * 1.12);
      col *= mix(1.0 - uVig, 1.0, vig);
      col += (h(uv * 1200.0 + uTime * 61.0) - 0.5) * uGrain * (0.6 + 0.4 * (1.0 - clamp(lum, 0.0, 1.0)));
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`,
};

export function createPost(renderer, scene, camera, { samples = 4 } = {}) {
  const size = renderer.getSize(new THREE.Vector2());
  const pr = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: THREE.HalfFloatType, samples });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.7, 0.85, 1.0);
  composer.addPass(bloom);
  const cinema = new ShaderPass(CinemaShader);
  composer.addPass(cinema);
  composer.addPass(new OutputPass());
  return { composer, bloom, cinema };
}
