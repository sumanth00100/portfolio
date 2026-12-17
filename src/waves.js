// Gerstner wave set shared between the GPU ocean and the CPU buoyancy maths.
const RAW = [
  // dirX, dirZ, wavelength, amplitude, speed multiplier
  [0.12, 1.0, 74, 1.25, 1.0],
  [-0.55, 0.85, 43, 0.7, 1.0],
  [0.78, 0.62, 24, 0.4, 1.0],
  [-0.2, 1.0, 13, 0.2, 1.0],
  [0.92, 0.25, 7.2, 0.1, 1.0],
];

export const WAVES = RAW.map(([dx, dz, len, amp, spd]) => {
  const l = Math.hypot(dx, dz);
  const k = (2 * Math.PI) / len;
  return { dx: dx / l, dz: dz / l, k, amp, w: Math.sqrt(9.81 * k) * spd };
});

export const waveUniform = WAVES.map((w) => [w.dx, w.dz, w.k, w.amp]);

const N = WAVES.length;

function displacement(x, z, t, amp, out) {
  let hx = 0, hy = 0, hz = 0;
  for (let i = 0; i < N; i++) {
    const w = WAVES[i];
    const A = w.amp * amp;
    const Q = 0.8 / (w.k * A * N);
    const th = w.k * (w.dx * x + w.dz * z) - w.w * t + i * 1.7;
    const c = Math.cos(th);
    hx += Q * A * w.dx * c;
    hz += Q * A * w.dz * c;
    hy += A * Math.sin(th);
  }
  out.x = hx; out.y = hy; out.z = hz;
  return out;
}

const tmp = { x: 0, y: 0, z: 0 };
/** Water height at world position (x, z) — inverts the horizontal Gerstner offset. */
export function heightAt(x, z, t, amp) {
  let px = x, pz = z;
  for (let i = 0; i < 2; i++) {
    displacement(px, pz, t, amp, tmp);
    px = x - tmp.x;
    pz = z - tmp.z;
  }
  displacement(px, pz, t, amp, tmp);
  return tmp.y;
}
